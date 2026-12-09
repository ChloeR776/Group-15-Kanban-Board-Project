ALTER TABLE Task ADD COLUMN taskPosition INT NOT NULL DEFAULT 0;

UPDATE Task t
JOIN (SELECT taskId,
             ROW_NUMBER() OVER (PARTITION BY assignedBoard, taskStatus ORDER BY taskId) - 1 AS columnPosition
      FROM Task) ordered ON ordered.taskId = t.taskId
SET t.taskPosition = ordered.columnPosition;
