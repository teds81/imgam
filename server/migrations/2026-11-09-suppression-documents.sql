SET NAMES utf8mb4;
USE imgam_school;

-- Mémorise les bulletins générés automatiquement que l'étudiant a supprimés de « Mes documents »,
-- pour qu'ils ne soient pas recréés à la prochaine ouverture de la page.
CREATE TABLE IF NOT EXISTS student_document_removed (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT UNSIGNED NOT NULL,
  file_url VARCHAR(190) NOT NULL,
  removed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_removed_document (student_id, file_url),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);
