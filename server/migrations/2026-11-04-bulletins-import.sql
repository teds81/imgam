SET NAMES utf8mb4;
USE imgam_school;

-- Tables d'import (sans effet si elles existent déjà)
CREATE TABLE IF NOT EXISTS bulletin_imports (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  original_file_name VARCHAR(255) NOT NULL,
  stored_file_name VARCHAR(255) NOT NULL,
  total_students INT DEFAULT 0,
  processed_students INT DEFAULT 0,
  total_grades INT DEFAULT 0,
  status ENUM('uploaded','processing','processed','failed') DEFAULT 'uploaded',
  error_log LONGTEXT NULL,
  imported_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (imported_by) REFERENCES users(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS student_report_cards (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT UNSIGNED NOT NULL,
  import_id BIGINT UNSIGNED NOT NULL,
  semester VARCHAR(50),
  academic_year VARCHAR(20),
  average_score DECIMAL(5,2),
  rank_position INT,
  decision ENUM('admis','rattrapage','redoublement') NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (import_id) REFERENCES bulletin_imports(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS student_results (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT UNSIGNED NOT NULL,
  semester VARCHAR(50),
  academic_year VARCHAR(20),
  average_score DECIMAL(5,2),
  total_points DECIMAL(10,2),
  total_coefficients DECIMAL(10,2),
  rank_position INT,
  decision ENUM('admis','rattrapage','redoublement'),
  generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS import_errors (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  import_id BIGINT UNSIGNED NOT NULL,
  error_type VARCHAR(100),
  student_identifier VARCHAR(100),
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (import_id) REFERENCES bulletin_imports(id) ON DELETE CASCADE
);

-- Brouillon à vérifier avant publication
CREATE TABLE IF NOT EXISTS bulletin_entries (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  import_id BIGINT UNSIGNED NOT NULL,
  page_start INT NULL,
  page_end INT NULL,
  matricule VARCHAR(50) NULL,
  student_id BIGINT UNSIGNED NULL,
  student_name VARCHAR(190) NULL,
  semester VARCHAR(50) NULL,
  academic_year VARCHAR(20) NULL,
  average_score DECIMAL(5,2) NULL,
  rank_position INT NULL,
  decision ENUM('admis','rattrapage','redoublement') NULL,
  status ENUM('matched','unmatched','validated','skipped') NOT NULL DEFAULT 'unmatched',
  validated_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (import_id) REFERENCES bulletin_imports(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE SET NULL,
  INDEX idx_entry_import(import_id,status)
);
CREATE TABLE IF NOT EXISTS bulletin_entry_lines (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  entry_id BIGINT UNSIGNED NOT NULL,
  label VARCHAR(220) NOT NULL,
  course_id BIGINT UNSIGNED NULL,
  coefficient DECIMAL(4,2) NULL,
  score DECIMAL(5,2) NOT NULL,
  FOREIGN KEY (entry_id) REFERENCES bulletin_entries(id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL
);

-- Colonnes ajoutées à grades seulement si elles manquent
DROP PROCEDURE IF EXISTS imgam_add_column;
DELIMITER //
CREATE PROCEDURE imgam_add_column(IN tbl VARCHAR(64), IN col VARCHAR(64), IN ddl VARCHAR(255))
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=tbl AND COLUMN_NAME=col) THEN
    SET @sql = CONCAT('ALTER TABLE `', tbl, '` ADD COLUMN `', col, '` ', ddl);
    PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
  END IF;
END//
DELIMITER ;
CALL imgam_add_column('grades','academic_year','VARCHAR(20) NULL');
CALL imgam_add_column('grades','import_id','BIGINT UNSIGNED NULL');
DROP PROCEDURE imgam_add_column;
