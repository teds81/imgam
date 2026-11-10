SET NAMES utf8mb4;
USE imgam_school;

-- Matricules connus de l'école (créés par l'import PDF ou ajoutés par l'administration).
-- Un étudiant peut créer son compte avec un matricule de cette liste.
CREATE TABLE IF NOT EXISTS student_registry (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  matricule VARCHAR(50) NOT NULL UNIQUE,
  full_name VARCHAR(190) NULL,
  program_id BIGINT UNSIGNED NULL,
  level VARCHAR(80) NULL,
  academic_year VARCHAR(20) NULL,
  source ENUM('pdf','admin') NOT NULL DEFAULT 'admin',
  student_id BIGINT UNSIGNED NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (program_id) REFERENCES programs(id) ON DELETE SET NULL,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE SET NULL
);

-- waiting : matricule connu mais sans compte actif (en attente de validation admin)
-- stored  : validé par l'admin, notes conservées en base jusqu'à la création du compte
ALTER TABLE bulletin_entries
  MODIFY status ENUM('matched','waiting','stored','unmatched','validated','skipped') NOT NULL DEFAULT 'unmatched';

-- Les bulletins déjà importés sans compte deviennent « waiting » et alimentent la liste des matricules.
UPDATE bulletin_entries SET status='waiting' WHERE status='unmatched' AND matricule IS NOT NULL AND matricule<>'';
INSERT IGNORE INTO student_registry(matricule,full_name,academic_year,source)
  SELECT matricule,MAX(student_name),MAX(academic_year),'pdf' FROM bulletin_entries
  WHERE status='waiting' AND matricule IS NOT NULL AND matricule<>'' GROUP BY matricule;

-- ===== Formulaire de création de compte étudiant + données du PDF (parcours, année d'étude, vie étudiante) =====
DROP PROCEDURE IF EXISTS imgam_add_column;
DROP PROCEDURE IF EXISTS imgam_add_unique;
DELIMITER //
CREATE PROCEDURE imgam_add_column(IN tbl VARCHAR(64), IN col VARCHAR(64), IN ddl VARCHAR(255))
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=tbl AND COLUMN_NAME=col) THEN
    SET @sql = CONCAT('ALTER TABLE `', tbl, '` ADD COLUMN `', col, '` ', ddl);
    PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
  END IF;
END//
CREATE PROCEDURE imgam_add_unique(IN tbl VARCHAR(64), IN idx VARCHAR(64), IN col VARCHAR(64))
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=tbl AND INDEX_NAME=idx) THEN
    SET @sql = CONCAT('ALTER TABLE `', tbl, '` ADD UNIQUE KEY `', idx, '` (`', col, '`)');
    PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
  END IF;
END//
DELIMITER ;

CALL imgam_add_column('users','username','VARCHAR(60) NULL');
CALL imgam_add_unique('users','uq_users_username','username');
CALL imgam_add_column('students','first_name','VARCHAR(100) NULL');
CALL imgam_add_column('students','last_name','VARCHAR(100) NULL');
CALL imgam_add_column('students','city','VARCHAR(120) NULL');
CALL imgam_add_column('students','country','VARCHAR(80) NULL');
CALL imgam_add_column('bulletin_entries','study_year','VARCHAR(150) NULL');
CALL imgam_add_column('bulletin_entries','program_name','VARCHAR(190) NULL');
DROP PROCEDURE imgam_add_column;
DROP PROCEDURE imgam_add_unique;

-- Brouillon : parcours et vie étudiante lus dans le PDF
CREATE TABLE IF NOT EXISTS bulletin_entry_extras (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  entry_id BIGINT UNSIGNED NOT NULL,
  section ENUM('parcours','vie_etudiante') NOT NULL,
  category VARCHAR(40) NOT NULL DEFAULT 'autre',
  title VARCHAR(220) NOT NULL,
  details VARCHAR(500) NULL,
  academic_year VARCHAR(20) NULL,
  FOREIGN KEY (entry_id) REFERENCES bulletin_entries(id) ON DELETE CASCADE,
  INDEX idx_extra_entry(entry_id)
);

-- Données publiées dans le compte de l'étudiant
CREATE TABLE IF NOT EXISTS student_profile_items (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT UNSIGNED NOT NULL,
  section ENUM('parcours','vie_etudiante') NOT NULL,
  category VARCHAR(40) NOT NULL DEFAULT 'autre',
  title VARCHAR(220) NOT NULL,
  details VARCHAR(500) NULL,
  academic_year VARCHAR(20) NULL,
  import_id BIGINT UNSIGNED NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (import_id) REFERENCES bulletin_imports(id) ON DELETE SET NULL,
  INDEX idx_profile_student(student_id,section)
);
