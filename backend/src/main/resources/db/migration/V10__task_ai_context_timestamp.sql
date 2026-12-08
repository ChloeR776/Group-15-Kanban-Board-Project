ALTER TABLE Task ADD COLUMN aiContextUpdatedAt DATETIME NULL;

UPDATE Task
SET aiContextUpdatedAt = taskCreationDate
WHERE (taskContext IS NOT NULL AND taskContext <> '')
   OR (aiToolUsed IS NOT NULL AND aiToolUsed <> '');