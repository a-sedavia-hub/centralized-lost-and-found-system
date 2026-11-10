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
WHERE email = 'juan.delacruz@cvsu.edu.ph';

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
