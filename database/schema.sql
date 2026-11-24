CREATE DATABASE cvsu_lost_and_found;
USE  cvsu_lost_and_found;

-- User Table --
CREATE TABLE user (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    user_role ENUM('Student','Instructor/Faculty','Admin') NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    user_status ENUM('Active','Inactive') DEFAULT 'Active',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Item Table --
CREATE TABLE item (
    item_id INT AUTO_INCREMENT PRIMARY KEY,
    item_name VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL,
    item_description TEXT,
    item_type ENUM('Lost', 'Found') NOT NULL,
    image_url VARCHAR(255) DEFAULT NULL,
    item_location VARCHAR(150) NOT NULL,
    item_status ENUM('Unclaimed','Claimed') DEFAULT 'Unclaimed',
    date_reported DATETIME DEFAULT CURRENT_TIMESTAMP,
    reporter_id INT NOT NULL,

    CONSTRAINT fk_item_user
        FOREIGN KEY (reporter_id)
        REFERENCES user(user_id)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

-- Claim Table --
CREATE TABLE claim (
    claim_id INT AUTO_INCREMENT PRIMARY KEY,
    item_id INT NOT NULL,
    claimant_id INT NOT NULL,
    proof_details TEXT NOT NULL,
    claim_status ENUM('Pending','Approved','Rejected')
        DEFAULT 'Pending',
    date_filed DATETIME DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_claim_item
        FOREIGN KEY (item_id)
        REFERENCES item(item_id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

    CONSTRAINT fk_claim_user
        FOREIGN KEY (claimant_id)
        REFERENCES user(user_id)
        ON UPDATE CASCADE
        ON DELETE CASCADE
	);

-- Notification Table --
CREATE TABLE notification (
    notification_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    notification_message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    date_created DATETIME DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_notification_user
        FOREIGN KEY (user_id)
        REFERENCES user(user_id)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

-- System Setting Table --
CREATE TABLE systemsetting (
    setting_id INT AUTO_INCREMENT PRIMARY KEY,
    setting_name VARCHAR(100) NOT NULL UNIQUE,
    setting_value TEXT,
    setting_description TEXT,
    date_updated DATETIME DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
);

-- Indexes for User --
CREATE INDEX idx_user_email 
ON user(email);

CREATE INDEX idx_user_role 
ON user(user_role);

-- Verify indexes --
SHOW INDEX FROM user;

-- Check if email search uses index --
EXPLAIN 
SELECT user_id, email, password_hash, user_role
FROM user
WHERE email = 'juan.delacruz@gmail.com';

-- Stored Procedures: Auth and Users --
DROP PROCEDURE IF EXISTS sp_login_user;
DROP PROCEDURE IF EXISTS sp_get_user_by_id;
DROP PROCEDURE IF EXISTS sp_register_user;

DELIMITER //

CREATE PROCEDURE sp_login_user(
    IN p_email VARCHAR(100)
)
BEGIN
    SELECT 
        user_id,
        full_name,
        email,
        user_role,
        password_hash
    FROM user
    WHERE email = p_email
    AND user_status = 'Active';
END //

CREATE PROCEDURE sp_get_user_by_id(
    IN p_user_id INT
)
BEGIN
    SELECT
        user_id,
        full_name,
        email,
        user_role,
        user_status,
        created_at
    FROM user
    WHERE user_id = p_user_id;
END //

CREATE PROCEDURE sp_register_user(
    IN p_full_name VARCHAR(100),
    IN p_email VARCHAR(100),
    IN p_user_role ENUM('Student','Instructor/Faculty','Admin'),
    IN p_password_hash VARCHAR(255)
)
BEGIN
    INSERT INTO user
    (
        full_name,
        email,
        user_role,
        password_hash
    )
    VALUES
    (
        p_full_name,
        p_email,
        p_user_role,
        p_password_hash
    );
END //

DELIMITER ;

-- Indexes for Items --
CREATE INDEX idx_item_date_reported 
    ON item (date_reported);

CREATE INDEX idx_item_category 
    ON item (category);

CREATE INDEX idx_item_name 
    ON item (item_name);

-- Placeholders --
SELECT
    i.item_id,
    i.item_name,
    i.category,
    i.item_description,
    i.item_type,
    i.image_url,
    i.item_location,
    i.item_status,
    i.date_reported,
    u.full_name AS reporter_name

FROM item i
JOIN user u ON u.user_id = i.reporter_id
ORDER BY i.date_reported DESC
LIMIT ? OFFSET ?;

SELECT
    i.item_id,
    i.item_name,
    i.category,
    i.item_description,
    i.item_type,
    i.image_url,
    i.item_location,
    i.item_status,
    i.date_reported,
    u.full_name AS reporter_name

FROM item i
JOIN user u ON u.user_id = i.reporter_id
WHERE (? IS NULL OR ? = '' OR i.item_name LIKE CONCAT('%', ?, '%'))
AND (? IS NULL OR ? = '' OR i.category = ?)
ORDER BY i.date_reported DESC
LIMIT ? OFFSET ?;

INSERT INTO item
    (
        item_name, category, item_description, item_type, image_url, item_location, reporter_id
    )
VALUES
    (?, ?, ?, ?, ?, ?, ?);

-- Stored Procedures: Items --
DROP PROCEDURE IF EXISTS sp_get_item_feed;
DROP PROCEDURE IF EXISTS sp_search_items;
DROP PROCEDURE IF EXISTS sp_report_item;

DELIMITER //

CREATE PROCEDURE sp_get_item_feed(
    IN p_limit INT,
    IN p_offset INT
)
BEGIN
    SELECT
        i.item_id,
        i.item_name,
        i.category,
        i.item_description,
        i.item_type,
        i.image_url,
        i.item_location,
        i.item_status,
        i.date_reported,
        u.full_name AS reporter_name
    FROM item i
    JOIN user u ON u.user_id = i.reporter_id
    ORDER BY i.date_reported DESC
    LIMIT p_limit OFFSET p_offset;
END //

CREATE PROCEDURE sp_search_items(
    IN p_query VARCHAR(100),
    IN p_category VARCHAR(50),
    IN p_limit INT,
    IN p_offset INT
)
BEGIN
    SELECT
        i.item_id,
        i.item_name,
        i.category,
        i.item_description,
        i.item_type,
        i.image_url,
        i.item_location,
        i.item_status,
        i.date_reported,
        u.full_name AS reporter_name
    FROM item i
    JOIN user u ON u.user_id = i.reporter_id
    WHERE (p_query IS NULL OR p_query = '' OR i.item_name LIKE CONCAT('%', p_query, '%'))
        AND (p_category IS NULL OR p_category = '' OR i.category = p_category)
    ORDER BY i.date_reported DESC
    LIMIT p_limit OFFSET p_offset;
END //

CREATE PROCEDURE sp_report_item(
    IN p_item_name VARCHAR(100),
    IN p_category VARCHAR(50),
    IN p_item_description TEXT,
    IN p_item_type ENUM('Lost', 'Found'),
    IN p_image_url VARCHAR(255),
    IN p_item_location VARCHAR(150),
    IN p_reporter_id INT
)
BEGIN
    INSERT INTO item
    (
        item_name, category, item_description, item_type, image_url, item_location, reporter_id
    )
    VALUES
    (
        p_item_name, p_category, p_item_description, p_item_type, p_image_url, p_item_location, p_reporter_id
    );

    SELECT LAST_INSERT_ID() AS new_item_id;
END //

DELIMITER ;

-- Placeholder --
SELECT 
    i.item_id, i.item_name, i.category, i.item_type, i.item_status, i.date_reported
FROM item i
ORDER BY i.date_reported DESC
LIMIT 10 OFFSET 0;

SELECT 
    item_id, item_name, category
FROM item
WHERE item_name LIKE CONCAT('%', 'wallet', '%')
AND category = 'Personal'
ORDER BY date_reported DESC;

EXPLAIN
SELECT item_id, item_name, date_reported
FROM item
ORDER BY date_reported DESC
LIMIT 10;

-- Indexes for Claims --

CREATE INDEX idx_claim_item_claimant_status
    ON claim (item_id, claimant_id, claim_status);

CREATE INDEX idx_claim_item_status
    ON claim (item_id, claim_status);

DROP PROCEDURE IF EXISTS sp_submit_claim;

DELIMITER //

CREATE PROCEDURE sp_submit_claim(
    IN p_item_id INT,
    IN p_claimant_id INT,
    IN p_proof_details TEXT
)
BEGIN
    DECLARE v_item_name VARCHAR(100);
    DECLARE v_item_status VARCHAR(20);
    DECLARE v_reporter_id INT;
    DECLARE v_claim_id INT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    IF p_proof_details IS NULL OR CHAR_LENGTH(TRIM(p_proof_details)) = 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Proof details are required';
    END IF;

    SELECT
        item_name,
        item_status,
        reporter_id
    INTO
        v_item_name,
        v_item_status,
        v_reporter_id
    FROM item
    WHERE item_id = p_item_id;

    IF v_item_name IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Item not found';
    END IF;

    IF v_item_status = 'Claimed' THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Item is already claimed';
    END IF;

    IF v_reporter_id IS NOT NULL AND v_reporter_id = p_claimant_id THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'You cannot claim your own reported item';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM claim
        WHERE item_id = p_item_id
          AND claimant_id = p_claimant_id
          AND claim_status = 'Pending'
    ) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'You already have a pending claim for this item';
    END IF;

    START TRANSACTION;

    INSERT INTO claim
    (
        item_id,
        claimant_id,
        proof_details,
        claim_status
    )
    VALUES
    (
        p_item_id,
        p_claimant_id,
        TRIM(p_proof_details),
        'Pending'
    );

    SET v_claim_id = LAST_INSERT_ID();

    IF v_reporter_id IS NOT NULL THEN
        INSERT INTO notification
        (
            user_id,
            notification_message
        )
        VALUES
        (
            v_reporter_id,
            CONCAT('A claim was filed for your reported item: ', v_item_name)
        );
    END IF;

    COMMIT;

    SELECT v_claim_id AS new_claim_id;

END //

DELIMITER ;

-- Claim Approval/Rejection --

DROP PROCEDURE IF EXISTS sp_review_claim;

DELIMITER //

CREATE PROCEDURE sp_review_claim(
    IN p_claim_id INT,
    IN p_claim_status VARCHAR(20)
)
BEGIN
    DECLARE v_item_id INT;
    DECLARE v_claimant_id INT;
    DECLARE v_current_status VARCHAR(20);
    DECLARE v_item_name VARCHAR(100);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    IF p_claim_status NOT IN ('Approved', 'Rejected') THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Invalid claim status. Must be Approved or Rejected';
    END IF;

    START TRANSACTION;

    SELECT
        c.item_id,
        c.claimant_id,
        c.claim_status,
        i.item_name
    INTO
        v_item_id,
        v_claimant_id,
        v_current_status,
        v_item_name
    FROM claim c
    JOIN item i
        ON i.item_id = c.item_id
    WHERE c.claim_id = p_claim_id
    FOR UPDATE;

    IF v_item_id IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Claim not found';
    END IF;

    IF v_current_status <> 'Pending' THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Claim has already been reviewed';
    END IF;

    UPDATE claim
    SET claim_status = p_claim_status
    WHERE claim_id = p_claim_id;

    IF p_claim_status = 'Approved' THEN

        UPDATE item
        SET item_status = 'Claimed'
        WHERE item_id = v_item_id;

        UPDATE claim
        SET claim_status = 'Rejected'
        WHERE item_id = v_item_id
          AND claim_id <> p_claim_id
          AND claim_status = 'Pending';

    END IF;

    INSERT INTO notification
    (
        user_id,
        notification_message
    )
    VALUES
    (
        v_claimant_id,
        CONCAT(
            'Your claim for ',
            v_item_name,
            ' was ',
            LOWER(p_claim_status),
            '.'
        )
    );

    COMMIT;

END //

DELIMITER ;