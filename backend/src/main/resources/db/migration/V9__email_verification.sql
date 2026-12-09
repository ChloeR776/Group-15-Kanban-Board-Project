CREATE TABLE IF NOT EXISTS EmailVerifications (
    emailVerificationId BIGINT PRIMARY KEY AUTO_INCREMENT,
    userId              BIGINT NOT NULL,
    tokenHash           CHAR(64) NOT NULL UNIQUE,
    expiresAt           DATETIME NOT NULL,
    createdAt           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_emailVerificationUser FOREIGN KEY (userId) REFERENCES Users(userId) ON DELETE CASCADE
) ENGINE=InnoDB;
