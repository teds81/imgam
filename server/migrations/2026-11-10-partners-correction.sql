-- IMGAM : correction du classement des partenaires (migration idempotente)
USE imgam_school;

-- Ajouter les partenaires sans créer de doublons si le script est relancé.
INSERT INTO partners (name, website, logo_url, description, partner_type, status, sort_order)
SELECT 'IDEA', 'https://e-ideacore.com/', '/assets/partner-idea.png',
       'Agence digitale et marketing.', 'Agence digitale et marketing', 'published', 1
WHERE NOT EXISTS (SELECT 1 FROM partners WHERE name = 'IDEA');

INSERT INTO partners (name, website, logo_url, description, partner_type, status, sort_order)
SELECT 'Soaranty', 'https://soaranty-srty.com/', '/assets/partner-soaranty.png',
       'Fabrication artisanale de sacs de luxe à Madagascar.', 'Maroquinerie artisanale', 'published', 2
WHERE NOT EXISTS (SELECT 1 FROM partners WHERE name = 'Soaranty');

INSERT INTO partners (name, website, logo_url, description, partner_type, status, sort_order)
SELECT 'Star Dust Event', NULL, '/assets/partner-stardust.png',
       'Partenaire de l’IMGAM dans l’univers de l’événementiel.', 'Partenaire', 'published', 3
WHERE NOT EXISTS (SELECT 1 FROM partners WHERE name = 'Star Dust Event');

INSERT INTO partners (name, website, logo_url, description, partner_type, status, sort_order)
SELECT 'Programme TRAIKEFA', NULL, '/assets/partner-traikefa.png',
       'Programme partenaire contribuant aux initiatives de l’IMGAM.', 'Programme partenaire', 'published', 4
WHERE NOT EXISTS (SELECT 1 FROM partners WHERE name = 'Programme TRAIKEFA');

INSERT INTO partners (name, website, logo_url, description, partner_type, status, sort_order)
SELECT 'Plateforme Haricots du Vakinankaratra – SFMT', NULL, '/assets/partner-haricots.png',
       'Partenaire autour de la filière haricot dans la région du Vakinankaratra.', 'Partenaire', 'published', 5
WHERE NOT EXISTS (SELECT 1 FROM partners WHERE name = 'Plateforme Haricots du Vakinankaratra – SFMT');

-- Retirer les trois partenaires de la table des événements s'ils y avaient été enregistrés.
DELETE FROM events
WHERE LOWER(title) IN (
  LOWER('Star Dust Event'),
  LOWER('Programme TRAIKEFA'),
  LOWER('Plateforme Haricots du Vakinankaratra – SFMT')
);

-- Harmoniser également les fiches déjà présentes.
UPDATE partners SET website='https://e-ideacore.com/', logo_url='/assets/partner-idea.png',
 description='Agence digitale et marketing.', partner_type='Agence digitale et marketing', status='published', sort_order=1
WHERE name='IDEA';
UPDATE partners SET website='https://soaranty-srty.com/', logo_url='/assets/partner-soaranty.png',
 description='Fabrication artisanale de sacs de luxe à Madagascar.', partner_type='Maroquinerie artisanale', status='published', sort_order=2
WHERE name='Soaranty';
UPDATE partners SET website=NULL, logo_url='/assets/partner-stardust.png',
 description='Partenaire de l’IMGAM dans l’univers de l’événementiel.', status='published', sort_order=3
WHERE name='Star Dust Event';
UPDATE partners SET website=NULL, logo_url='/assets/partner-traikefa.png',
 description='Programme partenaire contribuant aux initiatives de l’IMGAM.', status='published', sort_order=4
WHERE name='Programme TRAIKEFA';
UPDATE partners SET website=NULL, logo_url='/assets/partner-haricots.png',
 description='Partenaire autour de la filière haricot dans la région du Vakinankaratra.', status='published', sort_order=5
WHERE name='Plateforme Haricots du Vakinankaratra – SFMT';

DELETE FROM events
WHERE LOWER(title) LIKE '%star dust%'
   OR LOWER(title) LIKE '%traikefa%'
   OR LOWER(title) LIKE '%haricots du vakinankaratra%';
