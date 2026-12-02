CREATE TABLE IF NOT EXISTS academic_calendar (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(220) NOT NULL,
  academic_year VARCHAR(20) NULL,
  starts_on DATE NOT NULL,
  ends_on DATE NULL,
  description TEXT NULL,
  status ENUM('published','draft') NOT NULL DEFAULT 'draft',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS exam_schedule (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_id BIGINT UNSIGNED NOT NULL,
  program_id BIGINT UNSIGNED NULL,
  exam_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  room VARCHAR(80) NULL,
  exam_type VARCHAR(80) NOT NULL DEFAULT 'Examen',
  status ENUM('published','draft') NOT NULL DEFAULT 'draft',
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (program_id) REFERENCES programs(id) ON DELETE SET NULL
);
