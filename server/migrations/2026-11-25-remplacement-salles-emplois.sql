-- Keep the newest room assignment when an identical class slot already exists.
DELETE older
FROM timetable AS older
JOIN timetable AS newer
  ON newer.course_id = older.course_id
 AND newer.program_id <=> older.program_id
 AND newer.day_of_week = older.day_of_week
 AND newer.start_time = older.start_time
 AND newer.end_time = older.end_time
 AND newer.id > older.id;

DELETE older
FROM exam_schedule AS older
JOIN exam_schedule AS newer
  ON newer.course_id = older.course_id
 AND newer.program_id <=> older.program_id
 AND newer.exam_date = older.exam_date
 AND newer.start_time = older.start_time
 AND newer.end_time = older.end_time
 AND newer.id > older.id;

SET @has_column = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'timetable' AND column_name = 'program_scope'
);
SET @ddl = IF(@has_column = 0,
  'ALTER TABLE timetable ADD COLUMN program_scope BIGINT UNSIGNED GENERATED ALWAYS AS (IFNULL(program_id,0)) STORED AFTER program_id',
  'SELECT 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @has_index = (
  SELECT COUNT(*) FROM information_schema.statistics
  WHERE table_schema = DATABASE() AND table_name = 'timetable' AND index_name = 'uq_timetable_slot'
);
SET @ddl = IF(@has_index = 0,
  'ALTER TABLE timetable ADD UNIQUE INDEX uq_timetable_slot(course_id,program_scope,day_of_week,start_time,end_time)',
  'SELECT 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @has_column = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'exam_schedule' AND column_name = 'program_scope'
);
SET @ddl = IF(@has_column = 0,
  'ALTER TABLE exam_schedule ADD COLUMN program_scope BIGINT UNSIGNED GENERATED ALWAYS AS (IFNULL(program_id,0)) STORED AFTER program_id',
  'SELECT 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @has_index = (
  SELECT COUNT(*) FROM information_schema.statistics
  WHERE table_schema = DATABASE() AND table_name = 'exam_schedule' AND index_name = 'uq_exam_schedule_slot'
);
SET @ddl = IF(@has_index = 0,
  'ALTER TABLE exam_schedule ADD UNIQUE INDEX uq_exam_schedule_slot(course_id,program_scope,exam_date,start_time,end_time)',
  'SELECT 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
