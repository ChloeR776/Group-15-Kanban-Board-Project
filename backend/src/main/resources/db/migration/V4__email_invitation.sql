CREATE TABLE Email_Invitation (
                                  inviteId   BIGINT AUTO_INCREMENT PRIMARY KEY,
                                  boardId    BIGINT NOT NULL,
                                  email       VARCHAR(255) NOT NULL,
                                  tokenHash  CHAR(64) NOT NULL UNIQUE,
                                  invitedBy  BIGINT NOT NULL,
                                  expiresAt  TIMESTAMP NOT NULL,
                                  acceptedAt TIMESTAMP NULL,
                                  createdAt  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                  FOREIGN KEY (boardId)   REFERENCES Board(boardId) ON DELETE CASCADE,
                                  FOREIGN KEY (invitedBy) REFERENCES Users(userId)
                                );

ALTER TABLE Users
    ADD COLUMN emailNotifications BOOLEAN NOT NULL DEFAULT TRUE;