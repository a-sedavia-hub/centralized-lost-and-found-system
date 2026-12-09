USE cvsu_lost_and_found;

-- =========================================================
-- WEEK 5 DATABASE MIGRATION
-- Compatible with the latest schema supplied for review.
-- Recommended: MySQL 8.0 / InnoDB.
-- =========================================================


-- =========================================================
-- 1. BACKUP EXISTING DATA
-- Run this BEFORE modifying the original tables.
-- =========================================================

CREATE TABLE IF NOT EXISTS w5_backup_user LIKE user;
CREATE TABLE IF NOT EXISTS w5_backup_item LIKE item;
CREATE TABLE IF NOT EXISTS w5_backup_claim LIKE claim;
CREATE TABLE IF NOT EXISTS w5_backup_password_reset LIKE password_reset;


-- Preserve a one-time snapshot.
-- These statements do not overwrite an existing backup.

INSERT INTO w5_backup_user
SELECT *
FROM user
WHERE NOT EXISTS (
    SELECT 1 FROM w5_backup_user
);

INSERT INTO w5_backup_item
SELECT *
FROM item
WHERE NOT EXISTS (
    SELECT 1 FROM w5_backup_item
);

INSERT INTO w5_backup_claim
SELECT *
FROM claim
WHERE NOT EXISTS (
    SELECT 1 FROM w5_backup_claim
);

INSERT INTO w5_backup_password_reset
SELECT *
FROM password_reset
WHERE NOT EXISTS (
    SELECT 1 FROM w5_backup_password_reset
);


-- Backup existing foreign-key rules.

CREATE TABLE IF NOT EXISTS w5_backup_fk_rules AS
SELECT
    constraint_name,
    table_name,
    referenced_table_name,
    update_rule,
    delete_rule
FROM information_schema.referential_constraints
WHERE constraint_schema = 'cvsu_lost_and_found'
AND table_name IN (
    'item',
    'claim',
    'password_reset'
);


-- Verify backup counts.

SELECT 'user' AS table_name, COUNT(*) AS rows_saved
FROM w5_backup_user

UNION ALL

SELECT 'item', COUNT(*)
FROM w5_backup_item

UNION ALL

SELECT 'claim', COUNT(*)
FROM w5_backup_claim

UNION ALL

SELECT 'password_reset', COUNT(*)
FROM w5_backup_password_reset;


-- =========================================================
-- 2. CHANGE CLAIM FOREIGN KEY TO ON DELETE RESTRICT
-- =========================================================

-- Check the existing FK rule.

SELECT
    constraint_name,
    table_name,
    referenced_table_name,
    delete_rule
FROM information_schema.referential_constraints
WHERE constraint_schema = DATABASE()
AND table_name = 'claim'
AND constraint_name = 'fk_claim_item';


-- Drop the existing FK only if it is not already RESTRICT.

SET @fk_delete_rule = (
    SELECT delete_rule
    FROM information_schema.referential_constraints
    WHERE constraint_schema = DATABASE()
    AND table_name = 'claim'
    AND constraint_name = 'fk_claim_item'
    LIMIT 1
);

SET @sql = IF(
    @fk_delete_rule IS NOT NULL
    AND @fk_delete_rule <> 'RESTRICT',

    'ALTER TABLE claim DROP FOREIGN KEY fk_claim_item',

    'SELECT ''Claim FK already has the required rule or is absent'' AS info'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- Create the FK if it does not already exist
-- with the required RESTRICT behavior.

SET @fk_correct = (
    SELECT COUNT(*)
    FROM information_schema.referential_constraints
    WHERE constraint_schema = DATABASE()
    AND table_name = 'claim'
    AND constraint_name = 'fk_claim_item'
    AND referenced_table_name = 'item'
    AND delete_rule = 'RESTRICT'
);

SET @sql = IF(
    @fk_correct = 0,

    'ALTER TABLE claim
     ADD CONSTRAINT fk_claim_item
     FOREIGN KEY (item_id)
     REFERENCES item(item_id)
     ON UPDATE CASCADE
     ON DELETE RESTRICT',

    'SELECT ''Claim FK is already correct'' AS info'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- Verify the new FK.

SELECT
    constraint_name,
    table_name,
    referenced_table_name,
    update_rule,
    delete_rule
FROM information_schema.referential_constraints
WHERE constraint_schema = DATABASE()
AND table_name = 'claim';


-- =========================================================
-- 3. CREATE CLAIM INDEX
-- =========================================================

SET @idx_exists = (
    SELECT COUNT(*)
    FROM information_schema.statistics
    WHERE table_schema = DATABASE()
    AND table_name = 'claim'
    AND index_name = 'idx_claim_item_status'
);

SET @sql = IF(
    @idx_exists = 0,

    'CREATE INDEX idx_claim_item_status
     ON claim(item_id, claim_status)',

    'SELECT ''Claim index already exists'' AS info'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- =========================================================
-- 4. ADD ITEM UPDATED_AT COLUMN
-- =========================================================

SET @col_missing = (
    SELECT COUNT(*) = 0
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
    AND table_name = 'item'
    AND column_name = 'updated_at'
);

SET @sql = IF(
    @col_missing,

    'ALTER TABLE item
     ADD COLUMN updated_at DATETIME
     DEFAULT CURRENT_TIMESTAMP
     ON UPDATE CURRENT_TIMESTAMP
     AFTER date_reported',

    'SELECT ''item.updated_at already exists'' AS info'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- Backfill historical timestamps only when the column
-- was newly added.

SET @sql = IF(
    @col_missing,

    'UPDATE item
     SET updated_at = date_reported
     WHERE item_id > 0',

    'SELECT ''updated_at backfill skipped'' AS info'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- =========================================================
-- 5. CREATE ITEM STATUS VALIDATION TRIGGER
-- =========================================================

DROP TRIGGER IF EXISTS trg_item_status_check;

DELIMITER //

CREATE TRIGGER trg_item_status_check
BEFORE UPDATE ON item
FOR EACH ROW
BEGIN

    IF NEW.item_status = 'Claimed'
       AND OLD.item_status <> 'Claimed'

       AND NOT EXISTS (
           SELECT 1
           FROM claim
           WHERE item_id = NEW.item_id
           AND claim_status = 'Approved'
       )

    THEN

        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT =
        'Item can only be Claimed when a claim is Approved';

    END IF;

END //

DELIMITER ;


-- =========================================================
-- 6. CREATE ITEM DELETION PROCEDURE
-- =========================================================

DROP PROCEDURE IF EXISTS sp_delete_item;

DELIMITER //

CREATE PROCEDURE sp_delete_item(
    IN p_item_id INT
)
BEGIN

    DECLARE v_locked_item_id INT DEFAULT NULL;
    DECLARE v_total INT DEFAULT 0;

    DECLARE CONTINUE HANDLER FOR NOT FOUND
        SET v_locked_item_id = NULL;


    -- Verify that the item exists and lock its row.

    SELECT item_id
    INTO v_locked_item_id
    FROM item
    WHERE item_id = p_item_id
    FOR UPDATE;


    IF v_locked_item_id IS NULL THEN

        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Item not found';

    END IF;


    -- Check whether the item has claim history.

    SELECT COUNT(*)
    INTO v_total
    FROM claim
    WHERE item_id = p_item_id;


    IF v_total > 0 THEN

        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT =
        'Cannot delete item: existing claim history';

    END IF;


    -- Delete only if no claims exist.
    -- The RESTRICT foreign key provides additional protection.

    DELETE FROM item
    WHERE item_id = p_item_id;


END //

DELIMITER ;


-- =========================================================
-- 7. DATA CONSISTENCY CHECKS
-- These queries identify inconsistencies.
-- They do not automatically modify existing records.
-- =========================================================


-- Claimed items without an approved claim.

SELECT
    i.item_id,
    i.item_name,
    i.item_status
FROM item i
WHERE i.item_status = 'Claimed'
AND NOT EXISTS (
    SELECT 1
    FROM claim c
    WHERE c.item_id = i.item_id
    AND c.claim_status = 'Approved'
);


-- Unclaimed items with an approved claim.

SELECT
    i.item_id,
    i.item_name,
    i.item_status
FROM item i
WHERE i.item_status = 'Unclaimed'
AND EXISTS (
    SELECT 1
    FROM claim c
    WHERE c.item_id = i.item_id
    AND c.claim_status = 'Approved'
);


-- Items with multiple approved claims.

SELECT
    item_id,
    COUNT(*) AS approved_claims
FROM claim
WHERE claim_status = 'Approved'
GROUP BY item_id
HAVING COUNT(*) > 1;


-- =========================================================
-- 8. FINAL STRUCTURE VERIFICATION
-- =========================================================

SHOW COLUMNS FROM item;

SHOW INDEX FROM claim;

SHOW CREATE TABLE claim;

SHOW CREATE TRIGGER trg_item_status_check;

SHOW CREATE PROCEDURE sp_delete_item;


-- Confirm that only the original password-reset table
-- is being used.

SHOW TABLES LIKE 'password_reset';
SHOW TABLES LIKE 'password_resets';