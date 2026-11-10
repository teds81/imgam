USE imgam_school;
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
