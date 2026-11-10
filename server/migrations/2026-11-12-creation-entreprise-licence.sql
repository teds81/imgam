USE imgam_school;
-- Création d'entreprise : Licence (3 ans) uniquement, pas de Master.
UPDATE programs SET degree='Licence', duration='Licence : 3 ans' WHERE slug='creation-entreprise';
