SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS imgam_school CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE imgam_school;
CREATE TABLE IF NOT EXISTS users(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, full_name VARCHAR(160) NOT NULL,email VARCHAR(190) NOT NULL UNIQUE,password_hash VARCHAR(255) NOT NULL,role ENUM('admin','staff','student') NOT NULL DEFAULT 'student',status ENUM('active','inactive','pending') NOT NULL DEFAULT 'active',created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS students(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,user_id BIGINT UNSIGNED NOT NULL UNIQUE,matricule VARCHAR(50) NOT NULL UNIQUE,phone VARCHAR(40),address TEXT,program_id BIGINT UNSIGNED NULL,level VARCHAR(80),academic_year VARCHAR(20),FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS programs(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,title VARCHAR(180) NOT NULL,slug VARCHAR(190) UNIQUE,degree VARCHAR(100),duration VARCHAR(80),description TEXT,image_url VARCHAR(500),status ENUM('published','draft') DEFAULT 'published',created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS courses(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,program_id BIGINT UNSIGNED NULL,title VARCHAR(180) NOT NULL,code VARCHAR(50),description TEXT,teacher VARCHAR(160),semester VARCHAR(50),status ENUM('published','draft') DEFAULT 'published',FOREIGN KEY(program_id) REFERENCES programs(id) ON DELETE SET NULL);
CREATE TABLE IF NOT EXISTS enrollments(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,student_id BIGINT UNSIGNED NOT NULL,program_id BIGINT UNSIGNED NOT NULL,academic_year VARCHAR(20),status ENUM('pending','approved','rejected') DEFAULT 'pending',created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(student_id) REFERENCES students(id) ON DELETE CASCADE,FOREIGN KEY(program_id) REFERENCES programs(id));
CREATE TABLE IF NOT EXISTS grades(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,student_id BIGINT UNSIGNED NOT NULL,course_id BIGINT UNSIGNED NOT NULL,score DECIMAL(5,2),coefficient DECIMAL(4,2) DEFAULT 1,term VARCHAR(80),comment TEXT,FOREIGN KEY(student_id) REFERENCES students(id) ON DELETE CASCADE,FOREIGN KEY(course_id) REFERENCES courses(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS attendance(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,student_id BIGINT UNSIGNED NOT NULL,course_id BIGINT UNSIGNED NOT NULL,attendance_date DATE NOT NULL,status ENUM('present','absent','late','excused') NOT NULL,FOREIGN KEY(student_id) REFERENCES students(id) ON DELETE CASCADE,FOREIGN KEY(course_id) REFERENCES courses(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS timetable(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,course_id BIGINT UNSIGNED NOT NULL,program_id BIGINT UNSIGNED NULL,program_scope BIGINT UNSIGNED GENERATED ALWAYS AS (IFNULL(program_id,0)) STORED,day_of_week TINYINT NOT NULL,start_time TIME NOT NULL,end_time TIME NOT NULL,room VARCHAR(80),teacher VARCHAR(160),UNIQUE KEY uq_timetable_slot(course_id,program_scope,day_of_week,start_time,end_time),FOREIGN KEY(course_id) REFERENCES courses(id) ON DELETE CASCADE,FOREIGN KEY(program_id) REFERENCES programs(id) ON DELETE SET NULL);
CREATE TABLE IF NOT EXISTS academic_calendar(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,title VARCHAR(220) NOT NULL,academic_year VARCHAR(20),starts_on DATE NOT NULL,ends_on DATE NULL,description TEXT,status ENUM('published','draft') DEFAULT 'draft',created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS exam_schedule(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,course_id BIGINT UNSIGNED NOT NULL,program_id BIGINT UNSIGNED NULL,program_scope BIGINT UNSIGNED GENERATED ALWAYS AS (IFNULL(program_id,0)) STORED,exam_date DATE NOT NULL,start_time TIME NOT NULL,end_time TIME NOT NULL,room VARCHAR(80),exam_type VARCHAR(80) DEFAULT 'Examen',status ENUM('published','draft') DEFAULT 'draft',UNIQUE KEY uq_exam_schedule_slot(course_id,program_scope,exam_date,start_time,end_time),FOREIGN KEY(course_id) REFERENCES courses(id) ON DELETE CASCADE,FOREIGN KEY(program_id) REFERENCES programs(id) ON DELETE SET NULL);
CREATE TABLE IF NOT EXISTS news(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,title VARCHAR(220) NOT NULL,slug VARCHAR(240),category VARCHAR(80),summary TEXT,body LONGTEXT,image_url VARCHAR(500),published_at DATETIME NULL,status ENUM('published','draft') DEFAULT 'draft',created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS events(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,title VARCHAR(220) NOT NULL,description TEXT,event_date DATETIME,location VARCHAR(180),image_url VARCHAR(500),status ENUM('published','draft') DEFAULT 'draft',created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS media(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,original_name VARCHAR(255) NOT NULL,file_name VARCHAR(255) NOT NULL,mime_type VARCHAR(120) NOT NULL,file_size BIGINT UNSIGNED NOT NULL,url VARCHAR(500) NOT NULL,media_type ENUM('image','video','document') NOT NULL,alt_text VARCHAR(255),uploaded_by BIGINT UNSIGNED NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(uploaded_by) REFERENCES users(id) ON DELETE SET NULL);
CREATE TABLE IF NOT EXISTS pages(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,page_key VARCHAR(100) NOT NULL UNIQUE,title VARCHAR(220) NOT NULL,content LONGTEXT,hero_image VARCHAR(500),status ENUM('published','draft') DEFAULT 'published',updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS resources(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,title VARCHAR(220) NOT NULL,description TEXT,file_url VARCHAR(500),resource_type VARCHAR(80),visibility ENUM('all','students','staff') DEFAULT 'students',created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS messages(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,name VARCHAR(160),email VARCHAR(190),subject VARCHAR(220),message TEXT,status ENUM('new','read','archived') DEFAULT 'new',created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS notifications(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,user_id BIGINT UNSIGNED NULL,title VARCHAR(220) NOT NULL,message TEXT,kind VARCHAR(50) DEFAULT 'info',is_read BOOLEAN DEFAULT FALSE,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS partners (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 name VARCHAR(180) NOT NULL,
 website VARCHAR(500) NULL,
 logo_url VARCHAR(500) NULL,
 description TEXT NULL,
 partner_type VARCHAR(100) DEFAULT 'Partenaire',
 status ENUM('published','draft') NOT NULL DEFAULT 'published',
 sort_order INT NOT NULL DEFAULT 0,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS settings(setting_key VARCHAR(120) PRIMARY KEY,setting_value LONGTEXT);
INSERT INTO programs(title,slug,degree,duration,description) VALUES ('Administration','administration','Licence et Master','Licence : 3 ans · Master : 2 ans','Maîtrisez l’organisation, la gestion et le pilotage administratif des entreprises et des institutions.'),('Finance et Comptabilité','finance-comptabilite','Licence et Master','Licence : 3 ans · Master : 2 ans','Construisez une expertise en gestion financière, comptable et en contrôle de gestion.'),('Création d’entreprise','creation-entreprise','Licence et Master','Licence : 3 ans · Master : 2 ans','Concevez un projet entrepreneurial, créez et développez une entreprise.'),('Marketing et Commercialisation','marketing-commercialisation','Licence et Master','Licence : 3 ans · Master : 2 ans','Maîtrisez les stratégies marketing, la vente et la relation client.'),('Banque','banque','Licence et Master','Licence : 3 ans · Master : 2 ans','Découvrez les métiers de la banque et des institutions financières.') ON DUPLICATE KEY UPDATE degree=VALUES(degree),duration=VALUES(duration),description=VALUES(description);

CREATE TABLE IF NOT EXISTS academic_years(
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 label VARCHAR(20) NOT NULL UNIQUE,
 starts_on DATE NULL,
 ends_on DATE NULL,
 is_current BOOLEAN DEFAULT FALSE,
 status ENUM('planned','active','closed') DEFAULT 'planned',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS student_documents(
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 student_id BIGINT UNSIGNED NOT NULL,
 title VARCHAR(220) NOT NULL,
 document_type VARCHAR(80) NOT NULL,
 file_url VARCHAR(500) NOT NULL,
 status ENUM('submitted','validated','rejected') DEFAULT 'submitted',
 reviewed_by BIGINT UNSIGNED NULL,
 review_note TEXT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 reviewed_at DATETIME NULL,
 FOREIGN KEY(student_id) REFERENCES students(id) ON DELETE CASCADE,
 FOREIGN KEY(reviewed_by) REFERENCES users(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS audit_logs(
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 user_id BIGINT UNSIGNED NULL,
 action VARCHAR(80) NOT NULL,
 entity VARCHAR(80) NOT NULL,
 entity_id BIGINT UNSIGNED NULL,
 details JSON NULL,
 ip_address VARCHAR(45) NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE SET NULL,
 INDEX idx_audit_created(created_at),
 INDEX idx_audit_entity(entity,entity_id)
);
CREATE TABLE IF NOT EXISTS course_assignments(
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 course_id BIGINT UNSIGNED NOT NULL,
 student_id BIGINT UNSIGNED NOT NULL,
 academic_year VARCHAR(20) NOT NULL,
 assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_course_student_year(course_id,student_id,academic_year),
 FOREIGN KEY(course_id) REFERENCES courses(id) ON DELETE CASCADE,
 FOREIGN KEY(student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS bulletin_imports (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    original_file_name VARCHAR(255) NOT NULL,
    stored_file_name VARCHAR(255) NOT NULL,

    total_students INT DEFAULT 0,
    processed_students INT DEFAULT 0,
    total_grades INT DEFAULT 0,

    status ENUM(
        'uploaded',
        'processing',
        'processed',
        'failed'
    ) DEFAULT 'uploaded',

    error_log LONGTEXT NULL,

    imported_by BIGINT UNSIGNED NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (imported_by)
        REFERENCES users(id)
        ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS student_report_cards (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    student_id BIGINT UNSIGNED NOT NULL,
    import_id BIGINT UNSIGNED NOT NULL,

    semester VARCHAR(50),
    academic_year VARCHAR(20),

    average_score DECIMAL(5,2),

    rank_position INT,

    decision ENUM(
        'admis',
        'rattrapage',
        'redoublement'
    ) NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (student_id)
        REFERENCES students(id)
        ON DELETE CASCADE,

    FOREIGN KEY (import_id)
        REFERENCES bulletin_imports(id)
        ON DELETE CASCADE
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

    decision ENUM(
        'admis',
        'rattrapage',
        'redoublement'
    ),

    generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (student_id)
        REFERENCES students(id)
        ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ocr_jobs (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    import_id BIGINT UNSIGNED NOT NULL,

    engine_name VARCHAR(100),

    total_pages INT DEFAULT 0,

    processing_time DECIMAL(10,2),

    status ENUM(
        'pending',
        'running',
        'completed',
        'failed'
    ) DEFAULT 'pending',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (import_id)
        REFERENCES bulletin_imports(id)
        ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS import_errors (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    import_id BIGINT UNSIGNED NOT NULL,

    error_type VARCHAR(100),
    student_identifier VARCHAR(100),

    description TEXT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (import_id)
        REFERENCES bulletin_imports(id)
        ON DELETE CASCADE
);

ALTER TABLE students
ADD COLUMN national_id VARCHAR(100) NULL;

ALTER TABLE students
ADD COLUMN photo_url VARCHAR(500) NULL;

ALTER TABLE student_documents
ADD COLUMN import_id BIGINT UNSIGNED NULL;

ALTER TABLE student_documents
ADD CONSTRAINT fk_document_import
FOREIGN KEY (import_id)
REFERENCES bulletin_imports(id)
ON DELETE SET NULL;

ALTER TABLE grades
ADD COLUMN academic_year VARCHAR(20) NULL;

ALTER TABLE grades
ADD COLUMN import_id BIGINT UNSIGNED NULL;

ALTER TABLE grades
ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE grades
ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
ON UPDATE CURRENT_TIMESTAMP;

ALTER TABLE grades
ADD CONSTRAINT fk_grade_import
FOREIGN KEY (import_id)
REFERENCES bulletin_imports(id)
ON DELETE SET NULL;

CREATE INDEX idx_grade_student
ON grades(student_id);

CREATE INDEX idx_grade_course
ON grades(course_id);

CREATE INDEX idx_report_student
ON student_report_cards(student_id);

CREATE INDEX idx_import_status
ON bulletin_imports(status);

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
  status ENUM('matched','waiting','stored','unmatched','validated','skipped') NOT NULL DEFAULT 'unmatched',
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

-- Formulaire de création de compte étudiant + données du PDF
ALTER TABLE users ADD COLUMN username VARCHAR(60) NULL, ADD UNIQUE KEY uq_users_username (username);
ALTER TABLE students ADD COLUMN first_name VARCHAR(100) NULL, ADD COLUMN last_name VARCHAR(100) NULL, ADD COLUMN city VARCHAR(120) NULL, ADD COLUMN country VARCHAR(80) NULL;
ALTER TABLE bulletin_entries ADD COLUMN study_year VARCHAR(150) NULL, ADD COLUMN program_name VARCHAR(190) NULL;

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

-- Vie étudiante et actualités réelles (voir migrations/2026-11-07-vie-etudiante-actualites.sql)
CREATE TABLE IF NOT EXISTS student_life(
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 section VARCHAR(40) NOT NULL,
 title VARCHAR(220) NOT NULL,
 description TEXT,
 image_url VARCHAR(500),
 sort_order INT NOT NULL DEFAULT 0,
 status ENUM('published','draft') DEFAULT 'published',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 INDEX idx_student_life(section,sort_order)
);

-- Actualités réelles (photos fournies par l'IMGAM). Rejouable : n'insère que ce qui manque.
INSERT INTO news(title,category,summary,image_url,published_at,status)
SELECT t.title,t.category,t.summary,t.image_url,t.published_at,'published' FROM (
 SELECT 'La sortie de promotion' AS title,'Sortie de promotion' AS category,'Les diplômés de l’IMGAM réunis pour célébrer la fin de leur parcours.' AS summary,'/assets/imgam-sortie-promotion.jpg' AS image_url,NOW() AS published_at
 UNION ALL SELECT 'La musique à l’IMGAM','Musique','Chorale, chanteurs et instrumentistes : les talents musicaux de l’IMGAM sur scène.','/assets/imgam-musique-choeur.jpg',NOW() - INTERVAL 1 MINUTE
 UNION ALL SELECT 'Les matchs de l’IMGAM','Sport','L’équipe de basket de l’IMGAM sur le terrain : esprit d’équipe, discipline et fair-play.','/assets/imgam-sport-match.jpg',NOW() - INTERVAL 2 MINUTE
) t WHERE NOT EXISTS (SELECT 1 FROM news n WHERE n.title=t.title);

-- Vie étudiante (photos réelles). Rejouable.
INSERT INTO student_life(section,title,description,image_url,sort_order)
SELECT t.section,t.title,t.description,t.image_url,t.sort_order FROM (
 SELECT 'sport' AS section,'L’équipe de basket de l’IMGAM' AS title,'Photo d’équipe' AS description,'/assets/imgam-equipe-basket.png' AS image_url,1 AS sort_order
 UNION ALL SELECT 'sport','Un temps mort pendant un match','Match de basket','/assets/imgam-sport-match.jpg',2
 UNION ALL SELECT 'musique','Saxophonistes en répétition','Musique','/assets/imgam-musique-saxophone.jpg',1
 UNION ALL SELECT 'musique','La chorale sur scène','Musique','/assets/imgam-musique-choeur.jpg',2
 UNION ALL SELECT 'ceremonie','Cérémonie de sortie de promotion de l’IMGAM','Sortie de promotion','/assets/imgam-sortie-promotion.jpg',1
 UNION ALL SELECT 'galerie','Étudiants en salle de cours','Campus','/assets/imgam-salle-de-classe.jpg',1
 UNION ALL SELECT 'galerie','Étudiants qui se retrouvent entre deux cours','Campus','/assets/imgam-campus-banc.jpg',2
 UNION ALL SELECT 'galerie','Interview sur le campus','Campus','/assets/imgam-interview-campus.jpg',3
 UNION ALL SELECT 'galerie','La cour du campus d’Ivandry','Campus','/assets/imgam-cour-campus.jpg',4
 UNION ALL SELECT 'galerie','Le bâtiment de l’IMGAM','Campus','/assets/imgam-facade-campus.jpg',5
) t WHERE NOT EXISTS (SELECT 1 FROM student_life s WHERE s.section=t.section AND s.title=t.title);

-- ===== Matières 1 à 100 et matricules à 5 chiffres (2026-11-08) =====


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
