SET NAMES utf8mb4;
USE imgam_school;

-- =====================================================================
-- 1) Matières « Matière 1 » à « Matière 100 » (noms provisoires, à renommer ensuite dans Administration > Cours)
--    Licence : 40 matières  -> L1 : 11 obligatoires (1-11) · L2 : 14 (12-25) · L3 : 15 (26-40)
--    Master  : 45 matières  -> M1 : 20 (41-60) · M2 : 25 (61-85)
--    86 à 100 : matières supplémentaires sans niveau défini.
--    La colonne « semester » contient le niveau (L1, L2, L3, M1, M2). Rejouable sans risque.
-- =====================================================================
INSERT INTO courses(program_id,title,code,description,teacher,semester,status)
SELECT NULL, CONCAT('Matière ', n), CONCAT('MAT-', LPAD(n,3,'0')),
  CASE
    WHEN n BETWEEN 1 AND 11 THEN 'Licence 1 · matière obligatoire'
    WHEN n BETWEEN 12 AND 25 THEN 'Licence 2 · matière au choix'
    WHEN n BETWEEN 26 AND 40 THEN 'Licence 3 · matière au choix'
    WHEN n BETWEEN 41 AND 60 THEN 'Master 1'
    WHEN n BETWEEN 61 AND 85 THEN 'Master 2'
    ELSE 'Matière supplémentaire'
  END,
  NULL,
  CASE
    WHEN n BETWEEN 1 AND 11 THEN 'L1'
    WHEN n BETWEEN 12 AND 25 THEN 'L2'
    WHEN n BETWEEN 26 AND 40 THEN 'L3'
    WHEN n BETWEEN 41 AND 60 THEN 'M1'
    WHEN n BETWEEN 61 AND 85 THEN 'M2'
    ELSE NULL
  END,
  'published'
FROM (
  SELECT a.d*10 + b.d + 1 AS n
  FROM (SELECT 0 d UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9) a
  CROSS JOIN (SELECT 0 d UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9) b
) nums
WHERE NOT EXISTS (SELECT 1 FROM courses c WHERE c.code = CONCAT('MAT-', LPAD(nums.n,3,'0')))
ORDER BY n;

-- =====================================================================
-- 2) Numéros matricule : 5 chiffres, de 00001 à 50117 (dernier attribué), le suivant sera 50118.
--    Les anciens formats « IMG-2026-00001 » sont convertis en « 00001 ».
--    UPDATE IGNORE : en cas de doublon après conversion, la ligne est laissée telle quelle (à corriger à la main).
-- =====================================================================
UPDATE IGNORE students SET matricule = LPAD(SUBSTRING_INDEX(matricule,'-',-1),5,'0') WHERE matricule REGEXP '^IMG-[0-9]{4}-[0-9]{1,5}$';
UPDATE IGNORE students SET matricule = LPAD(matricule,5,'0') WHERE matricule REGEXP '^[0-9]{1,4}$';
UPDATE IGNORE student_registry SET matricule = LPAD(SUBSTRING_INDEX(matricule,'-',-1),5,'0') WHERE matricule REGEXP '^IMG-[0-9]{4}-[0-9]{1,5}$';
UPDATE IGNORE student_registry SET matricule = LPAD(matricule,5,'0') WHERE matricule REGEXP '^[0-9]{1,4}$';
UPDATE bulletin_entries SET matricule = LPAD(SUBSTRING_INDEX(matricule,'-',-1),5,'0') WHERE matricule REGEXP '^IMG-[0-9]{4}-[0-9]{1,5}$';
UPDATE bulletin_entries SET matricule = LPAD(matricule,5,'0') WHERE matricule REGEXP '^[0-9]{1,4}$';

-- Dernier matricule attribué (information) ; le serveur génère ensuite 50118, 50119…
INSERT INTO settings(setting_key,setting_value) VALUES ('last_matricule','50117')
ON DUPLICATE KEY UPDATE setting_value=GREATEST(CAST(setting_value AS UNSIGNED),50117);
