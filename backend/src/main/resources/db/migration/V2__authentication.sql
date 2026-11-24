
-- Enables 2FA support
ALTER TABLE Users
    ADD COLUMN totpSecret  VARCHAR(64) NULL,
    ADD COLUMN totpEnabled BOOLEAN NOT NULL DEFAULT FALSE;

-- Replace seed data passwords with hashed ones
UPDATE Users SET userPassword = '$2a$10$wHavSPnFdFA9MpZG1Tu0HuogCMxyTl5ARon.L/D/qJH03OV1FCLQO' WHERE userEmail = 'testEmail@test.com';
UPDATE Users SET userPassword = '$2a$10$BZiWX9tWXHlGIB6ZKvpO1O2TvqOaBHdI.g7lwiRgx3IdzhLdEnG6C' WHERE userEmail = 'testAdmin@test.com';
UPDATE Users SET userPassword = '$2a$10$yzpvUTvFNpLk6eKPMZFTpO2IM/bN6D4h/kAn1WUMFXGVrliO8fQo2' WHERE userEmail = 'testDeveloper@test.com';
UPDATE Users SET userPassword = '$2a$10$SHzSQS3cJN3gQr8w4GRK8ufcbHNhdHxho41JTRKz0udWesk9NAbDa' WHERE userEmail = 'testUser@test.com';

-- Only allow valid roles
ALTER TABLE Board_Users
    ADD CONSTRAINT chk_userRole CHECK (userRole IN ('Guest', 'Developer', 'Administrator', 'Owner'));