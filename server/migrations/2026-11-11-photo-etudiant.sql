USE imgam_school;
-- Photo de profil de l'étudiant (icône utilisateur de l'espace étudiant).
-- Ajoute la colonne seulement si elle n'existe pas déjà (rejouable).
SET @has := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='students' AND COLUMN_NAME='photo_url');
SET @sql := IF(@has=0, 'ALTER TABLE students ADD COLUMN photo_url VARCHAR(500) NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
