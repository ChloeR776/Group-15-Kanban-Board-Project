CREATE DATABASE IF NOT EXISTS kanban;
USE kanban;

CREATE TABLE IF NOT EXISTS Users (
                                     userId          BIGINT PRIMARY KEY AUTO_INCREMENT,
                                     username        VARCHAR(50) NOT NULL UNIQUE,
                                     userEmail       VARCHAR(255) NOT NULL UNIQUE,
                                     userPassword    VARCHAR(256) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Board (
                                     boardId           BIGINT PRIMARY KEY AUTO_INCREMENT,
                                     boardName         TEXT NOT NULL,
                                     presentationLink  VARCHAR(2083),
                                     demoLink          VARCHAR(2083),
                                     reportLink        VARCHAR(2083),
                                     documentationLink VARCHAR(2083)

) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Task (
                                    taskId           BIGINT PRIMARY KEY AUTO_INCREMENT,
                                    taskName         VARCHAR(50) NOT NULL,
                                    taskDescription  TEXT,
                                    taskCreationDate TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
                                    taskDueDate      DATETIME,
                                    taskContext      TEXT,
                                    aiToolUsed       VARCHAR(50),
                                    assignedBoard    BIGINT NOT NULL,
                                    typeLabel        VARCHAR(25),
                                    taskAssignee     BIGINT,
                                    CONSTRAINT fk_assignedBoard FOREIGN KEY (assignedBoard) REFERENCES Board(boardId),
                                    CONSTRAINT fk_taskAssignee FOREIGN KEY (taskAssignee) REFERENCES Users(userId)

) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Board_Users (
                                           userId   BIGINT,
                                           boardId  BIGINT,
                                           userRole VARCHAR(50) NOT NULL DEFAULT 'Guest',
                                           PRIMARY KEY(userId, boardId),
                                           CONSTRAINT fk_userId FOREIGN KEY (userId) REFERENCES Users(userId),
                                           CONSTRAINT fk_boardId FOREIGN KEY (boardId) REFERENCES Board(boardId)

) ENGINE=InnoDB;

INSERT INTO Users (username, userEmail, userPassword) VALUE ('Test', 'testEmail@test.com', 'Test');
INSERT INTO Users (username, userEmail, userPassword) VALUE ('Admin', 'testAdmin@test.com', 'Admin');
INSERT INTO Users (username, userEmail, userPassword) VALUE ('Developer', 'testDeveloper@test.com', 'Developer');
INSERT INTO Users (username, userEmail, userPassword) VALUE ('Guest', 'testUser@test.com', 'Guest');

INSERT INTO Board (boardName) VALUE ('Test Board');
INSERT INTO Board (boardName) VALUE ('Test Board 2');

INSERT INTO Task (taskName,taskDueDate, aiToolUsed, taskAssignee, assignedBoard) VALUE ('Test Task',CURRENT_TIMESTAMP,'Claude',2,1);
INSERT INTO Task (taskName, taskDueDate, aiToolUsed, taskContext, assignedBoard) VALUE ('Test Task 2', CURRENT_TIMESTAMP, 'ChatGPT', 'This is the task context', 1);
INSERT INTO Task (taskName, taskDueDate, aiToolUsed, taskContext, assignedBoard) VALUE ('Test Task 3', CURRENT_TIMESTAMP, 'ChatGPT', 'This is the task context', 2);

INSERT INTO Board_Users (boardId, userId, userRole) VALUES (1,1, 'Owner');
INSERT INTO Board_Users (boardId, userId, userRole) VALUES (1,2, 'Administrator');INSERT INTO Task (taskName, taskDueDate, aiToolUsed, taskContext, assignedBoard) VALUE ('Test Task 2', CURRENT_TIMESTAMP, 'ChatGPT', 'This is the task context', 1);

INSERT INTO Board_Users (boardId, userId, userRole) VALUES (1,3, 'Developer');
INSERT INTO Board_Users (boardId, userId) VALUES (1,4);
INSERT INTO Board_Users (boardId, userId) VALUES (2,1);
INSERT INTO Board_Users (boardId, userId, userRole) VALUES (2,2,'Developer');
INSERT INTO Board_Users (boardId, userId, userRole) VALUES (2,3, 'Administrator');
INSERT INTO Board_Users (boardId, userId, userRole) VALUES (2,4, 'Owner');