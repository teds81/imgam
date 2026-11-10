-- IMGAM : partenaires et événements partenaires
-- Exécuter dans phpMyAdmin après sélection de la base imgam_school.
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

INSERT INTO partners (name, website, logo_url, description, partner_type, status, sort_order)
SELECT 'IDEA', 'https://e-ideacore.com', '/assets/partner-idea.png',
       'Impulse Digital Experience Agency.', 'Partenaire', 'published', 1
WHERE NOT EXISTS (SELECT 1 FROM partners WHERE name='IDEA');
INSERT INTO partners (name, website, logo_url, description, partner_type, status, sort_order)
SELECT 'Soaranty', 'https://soaranty-srty.com', '/assets/partner-soaranty.png',
       'Marque malagasy de maroquinerie et accessoires.', 'Partenaire', 'published', 2
WHERE NOT EXISTS (SELECT 1 FROM partners WHERE name='Soaranty');

INSERT INTO events (title, description, event_date, location, image_url, status)
SELECT 'Star Dust Event par Abby Martin',
       'Service spécialisé dans l’organisation d’événements étudiants. Depuis 2024, Star Dust Event permet aux participants de vivre des événements hors du commun, en privilégiant la qualité de l’expérience client.',
       NULL, 'Madagascar', '/assets/event-stardust.png', 'published'
WHERE NOT EXISTS (SELECT 1 FROM events WHERE title='Star Dust Event par Abby Martin');
INSERT INTO events (title, description, event_date, location, image_url, status)
SELECT 'Programme TRAIKEFA',
       'Plateforme étudiante à vocation sociale. Entreprise sociale spécialisée dans le mentorat étudiant, les événements autour de l’éducation, de la motivation et de l’insertion professionnelle. Le programme organise également des levées de fonds destinées à l’octroi de bourses universitaires aux lycéens les plus démunis à fort potentiel intellectuel.',
       NULL, 'Madagascar', '/assets/event-traikefa.png', 'published'
WHERE NOT EXISTS (SELECT 1 FROM events WHERE title='Programme TRAIKEFA');
INSERT INTO events (title, description, event_date, location, image_url, status)
SELECT 'Plateforme Haricots du Vakinankaratra – SFMT',
       'Groupement d’intérêt économique spécialisé dans l’amélioration de la nutrition. Cette plateforme d’innovation réunit les acteurs socio-économiques pour développer la chaîne de valeur du haricot. SFMT contribue à réduire la malnutrition chronique grâce à des produits nutritifs accessibles et de spécialité locale à base de haricots.',
       NULL, 'Vakinankaratra, Madagascar', '/assets/event-sfmt.png', 'published'
WHERE NOT EXISTS (SELECT 1 FROM events WHERE title='Plateforme Haricots du Vakinankaratra – SFMT');
