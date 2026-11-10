USE imgam_school;
-- Corrige les domaines d'apprentissage : Administration, Finance et Comptabilité,
-- Création d'entreprise, Marketing et Commercialisation, Banque.
-- Les anciennes formations sont RENOMMÉES (et non supprimées) pour conserver
-- les inscriptions, cours et étudiants déjà rattachés. Rejouable sans risque.
UPDATE programs SET title='Administration',slug='administration',description='Maîtrisez l’organisation, la gestion et le pilotage administratif des entreprises et des institutions.' WHERE slug='gestion-management' AND NOT EXISTS(SELECT 1 FROM (SELECT id FROM programs WHERE slug='administration') x);
UPDATE programs SET title='Marketing et Commercialisation',slug='marketing-commercialisation',description='Maîtrisez les stratégies marketing, la vente et la relation client.' WHERE slug='marketing-communication' AND NOT EXISTS(SELECT 1 FROM (SELECT id FROM programs WHERE slug='marketing-commercialisation') x);
UPDATE programs SET title='Banque',slug='banque',description='Découvrez les métiers de la banque et des institutions financières.' WHERE slug='informatique-gestion' AND NOT EXISTS(SELECT 1 FROM (SELECT id FROM programs WHERE slug='banque') x);
UPDATE programs SET title='Finance et Comptabilité',slug='finance-comptabilite',description='Construisez une expertise en gestion financière, comptable et en contrôle de gestion.' WHERE slug='comptabilite-finance' AND NOT EXISTS(SELECT 1 FROM (SELECT id FROM programs WHERE slug='finance-comptabilite') x);
UPDATE programs SET title='Création d’entreprise',slug='creation-entreprise',description='Concevez un projet entrepreneurial, créez et développez une entreprise.' WHERE slug='creation-gestion-entreprise' AND NOT EXISTS(SELECT 1 FROM (SELECT id FROM programs WHERE slug='creation-entreprise') x);
INSERT INTO programs(title,slug,degree,duration,description) VALUES
('Administration','administration','Licence et Master','Licence : 3 ans · Master : 2 ans','Maîtrisez l’organisation, la gestion et le pilotage administratif des entreprises et des institutions.'),
('Finance et Comptabilité','finance-comptabilite','Licence et Master','Licence : 3 ans · Master : 2 ans','Construisez une expertise en gestion financière, comptable et en contrôle de gestion.'),
('Création d’entreprise','creation-entreprise','Licence et Master','Licence : 3 ans · Master : 2 ans','Concevez un projet entrepreneurial, créez et développez une entreprise.'),
('Marketing et Commercialisation','marketing-commercialisation','Licence et Master','Licence : 3 ans · Master : 2 ans','Maîtrisez les stratégies marketing, la vente et la relation client.'),
('Banque','banque','Licence et Master','Licence : 3 ans · Master : 2 ans','Découvrez les métiers de la banque et des institutions financières.')
ON DUPLICATE KEY UPDATE degree=VALUES(degree),duration=VALUES(duration),description=VALUES(description);
