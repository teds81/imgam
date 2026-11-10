USE imgam_school;
INSERT INTO programs(title,slug,degree,duration,description) VALUES
('Administration','administration','Licence et Master','Licence : 3 ans · Master : 2 ans','Maîtrisez l’organisation, la gestion et le pilotage administratif des entreprises et des institutions.'),
('Finance et Comptabilité','finance-comptabilite','Licence et Master','Licence : 3 ans · Master : 2 ans','Construisez une expertise en gestion financière, comptable et en contrôle de gestion.'),
('Création d’entreprise','creation-entreprise','Licence et Master','Licence : 3 ans · Master : 2 ans','Concevez un projet entrepreneurial, créez et développez une entreprise.'),
('Marketing et Commercialisation','marketing-commercialisation','Licence et Master','Licence : 3 ans · Master : 2 ans','Maîtrisez les stratégies marketing, la vente et la relation client.'),
('Banque','banque','Licence et Master','Licence : 3 ans · Master : 2 ans','Découvrez les métiers de la banque et des institutions financières.') ON DUPLICATE KEY UPDATE degree=VALUES(degree),duration=VALUES(duration),description=VALUES(description);
