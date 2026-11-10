USE imgam_school;
-- Les documents déposés par les étudiants sont privés (« Mes documents ») : plus de validation
-- par l'administration. Les documents déjà déposés deviennent simplement disponibles.
UPDATE student_documents SET status='validated' WHERE status<>'validated';
