CREATE DATABASE cvsu_lost_and_found;
USE  cvsu_lost_and_found;

--User Table--
CREATE TABLE User (
    UserID INT AUTO_INCREMENT PRIMARY KEY,
    FullName VARCHAR(100) NOT NULL,
    Email VARCHAR(100) NOT NULL UNIQUE,
    Role ENUM('Student','Instructor/Faculty','Admin') NOT NULL,
    PasswordHash VARCHAR(255) NOT NULL,
    Status ENUM('Active','Inactive') DEFAULT 'Active',
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

--Item Table--
CREATE TABLE Item (
    ItemID INT AUTO_INCREMENT PRIMARY KEY,
    ItemName VARCHAR(100) NOT NULL,
    Category VARCHAR(50) NOT NULL,
    Description TEXT,
    ItemType ENUM('Lost', 'Found') NOT NULL,
    ImageURL VARCHAR(255) DEFAULT NULL,
    Location VARCHAR(150) NOT NULL,
    Status ENUM('Unclaimed','Claimed') DEFAULT 'Unclaimed',
    DateReported DATETIME DEFAULT CURRENT_TIMESTAMP,
    ReporterID INT NOT NULL,

    CONSTRAINT FK_Item_User
        FOREIGN KEY (ReporterID)
        REFERENCES User(UserID)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

--Claim Table--
CREATE TABLE Claim (
    ClaimID INT AUTO_INCREMENT PRIMARY KEY,
    ItemID INT NOT NULL,
    ClaimantID INT NOT NULL,
    ProofDetails TEXT NOT NULL,
    ClaimStatus ENUM('Pending','Approved','Rejected')
        DEFAULT 'Pending',
    DateFiled DATETIME DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT FK_Claim_Item
        FOREIGN KEY (ItemID)
        REFERENCES Item(ItemID)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

    CONSTRAINT FK_Claim_User
        FOREIGN KEY (ClaimantID)
        REFERENCES User(UserID)
        ON UPDATE CASCADE
        ON DELETE CASCADE
	);

--Notification Table--
CREATE TABLE Notification (
    NotificationID INT AUTO_INCREMENT PRIMARY KEY,
    UserID INT NOT NULL,
    Message TEXT NOT NULL,
    IsRead BOOLEAN DEFAULT FALSE,
    DateCreated DATETIME DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT FK_Notification_User
        FOREIGN KEY (UserID)
        REFERENCES User(UserID)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

--System Setting Table--
CREATE TABLE SystemSetting (
    SettingID INT AUTO_INCREMENT PRIMARY KEY,
    SettingName VARCHAR(100) NOT NULL UNIQUE,
    SettingValue TEXT,
    Description TEXT,
    DateUpdated DATETIME DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
);