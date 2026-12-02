# IMGAM — plateforme de gestion d'établissement

Refonte de la maquette statique vers une application React + TypeScript + Tailwind CSS + Vite avec API Node.js / Express et base MySQL.

## Architecture

- `client/` : site public, espace étudiant et interface d'administration (React, TypeScript, Tailwind, Vite).
- `server/` : API Express, authentification JWT, gestion des rôles et import des médias avec Multer.
- `server/schema.sql` : structure MySQL et premières formations de démonstration.
- `client/public/assets/` : photographies et logo de la maquette IMGAM d'origine.

## Prérequis

Node.js 20.16+ (ou 22.3+), npm, MySQL 8+.

## Installation

1. Pour une nouvelle installation, importer `server/schema.sql` dans MySQL (ce script crée `imgam_school`). Si tu as déjà créé la base avec une archive précédente, exécuter aussi `server/migrations/2026-11-03-school-workflows.sql` puis `server/migrations/2026-11-03-imgam-ivandry-formations.sql`, puis `server/migrations/2026-11-04-bulletins-import.sql`, puis `server/migrations/2026-11-05-matricules-comptes.sql` (ces deux dernières sont idempotentes, rejouables sans risque).
2. Copier `.env.example` vers `.env`, puis renseigner les paramètres MySQL et une vraie valeur `JWT_SECRET` longue et aléatoire.
3. À la racine du projet : `npm install`.
4. Créer le compte administrateur : `npx tsx server/create-admin.ts contact@imgam.ovh 'VotreMotDePasseLong' 'Nom administrateur'`.
5. Démarrer en développement : `npm run dev`.
   - Frontend : http://localhost:5173
   - API : http://localhost:4000/api/health

## Médias

Dans Administration > Médiathèque > Importer un média. Formats acceptés : JPG, PNG, WEBP, GIF, MP4, WEBM, MOV/QuickTime et PDF. Limite actuelle : 150 Mo par fichier. Les fichiers sont stockés dans `server/uploads/` et leurs métadonnées en MySQL. Prévoir un stockage objet (S3 compatible) et une sauvegarde du dossier uploads en production.

## Rôles

- `admin` : accès complet, y compris suppression.
- `staff` : gestion courante sans suppression.
- `student` : accès à son espace personnel et à ses données pédagogiques.

## Fonctionnalités livrées dans cette version

- Site public responsive avec le logo et les photos d'origine, formations, admissions, vie étudiante, actualités et agenda.
- Administration multi-rubriques : étudiants, comptes/personnel, formations, cours, inscriptions, notes, présences, emplois du temps, affectations individuelles de cours, actualités, événements, médiathèque, ressources, pages, messages, notifications, documents étudiants, années académiques et journal d'activité.
- Création d'un compte étudiant depuis l'administration avec génération automatique du matricule.
- Demande d'accès publique : création d'un compte en attente et d'une inscription en attente ; l'administration peut valider ou refuser le dossier. La validation active le compte et envoie une notification.
- Notes contrôlées sur 20, notifications à la publication, relevé étudiant par période et impression du relevé.
- Dépôt de pièces justificatives depuis l'espace étudiant ; validation ou rejet par l'administration.
- Import de photos, vidéos et PDF dans la médiathèque ; aperçu vidéo, ouverture et copie de l'URL pour réutilisation dans les contenus.
- Ajout guidé depuis les formulaires d’administration : coller du texte ou importer un PDF (texte, tableau ou scan), vérifier les champs détectés et les corriger avant d’enregistrer. Le type de rubrique est choisi par l’administrateur et n’est jamais changé automatiquement. L’OCR en français et anglais s’active sur le premier scan et met ses modèles en cache dans `server/tesseract-cache/`.
- Journal d'activité pour les créations, modifications, suppressions et décisions d'inscription.
- Authentification JWT, mots de passe hachés avec bcrypt et rôles admin / staff / student.

## Parcours d'utilisation

1. Une personne candidate via **Inscription** et choisit une formation.
2. La demande apparaît dans **Administration > Inscriptions** avec le statut `pending`.
3. Un administrateur ou membre du personnel autorisé valide/refuse la demande. En cas de validation, le compte est activé.
4. L'administration peut aussi créer directement un étudiant depuis **Étudiants**, ou un compte de membre du personnel depuis **Personnel & comptes** (réservé à l'admin).
5. Ajouter les cours, puis utiliser **Affectations de cours** pour attribuer un cours à un étudiant précis, ou rattacher le cours à une formation.
6. Saisir notes, présences et emplois du temps. Les notes publiées déclenchent une notification dans l'espace étudiant.
7. Les étudiants déposent leurs justificatifs depuis **Mes documents** ; l'administration traite les documents depuis **Documents étudiants**.
8. Importer les médias dans **Médiathèque**, copier leur URL, puis la coller dans le champ d'image d'une actualité, d'un événement ou d'une page.

## À finaliser avant mise en production

- Confirmer les informations officielles (coordonnées, formations, tarifs, calendrier, règles d'admission et documents demandés) avec l'établissement.
- Mettre en place HTTPS, sauvegardes automatisées de MySQL et `server/uploads`, stockage objet, antivirus/inspection des fichiers et limitation des tentatives de connexion.
- Configurer l'envoi d'emails et la procédure de réinitialisation du mot de passe.
- Faire une revue des droits par profil, tester les scénarios réels avec une base MySQL, et effectuer des tests automatisés avant l'ouverture aux étudiants.
- Les notes et moyennes sont actuellement calculées sur une échelle de 20 avec pondération par coefficient ; confirmer le règlement pédagogique officiel avant usage des bulletins.

## Connexion étudiant (numéro matricule)

L'espace étudiant se connecte avec le **numéro matricule** attribué à la création du dossier, puis le mot de passe choisi lors de la demande de compte (ou communiqué par l'administration). Le matricule est généré automatiquement au format `IMG-AAAA-00001`. Il est renvoyé à l'écran après une demande d'inscription et après la création d'un étudiant depuis l'administration.

La route `POST /api/auth/login` reçoit `{ "identifier": "00001", "password": "..." }` et recherche le matricule dans `students`, puis authentifie le compte lié dans `users`. Pour les administrateurs et le personnel, l'adresse email reste acceptée dans le même champ. Les demandes étudiantes doivent être validées par l'administration avant la première connexion.

## Design

La présentation du site public reprend la maquette IMGAM fournie : palette bleu marine/bleu institutionnel/blanc, typographies DM Sans et Playfair Display, photos d'origine du campus et des étudiants, et mise en page aérée. Les fonctionnalités sont ajoutées dans cette identité visuelle plutôt que de remplacer le design par un nouveau thème.

## Accès aux espaces

- Site public : `http://localhost:5173/`
- Connexion commune : `http://localhost:5173/connexion`
- Administration : après connexion avec le compte admin, l’application redirige vers `http://localhost:5173/admin` (on peut aussi ouvrir cette adresse directement).
- Espace étudiant : après connexion avec le matricule et le mot de passe, redirection vers `http://localhost:5173/etudiant` (adresse directe possible).

Pour créer ou réinitialiser le compte administrateur, depuis le dossier du projet après configuration de MySQL et du fichier `.env`, exécuter : `npx tsx server/create-admin.ts contact@imgam.ovh 'VotreMotDePasseLong' 'Administrateur IMGAM'`. Remplace l’adresse et le mot de passe par tes propres identifiants (10 caractères minimum). Il n’existe pas de mot de passe admin universel préinstallé. Pour les étudiants, créer leur compte dans Administration > Étudiants : le système affiche le matricule généré. Une demande publique via Inscription reste en attente de validation par l’administration.

## Comptes étudiants et import des dossiers (PDF)

### Création de compte (page `/inscription`)

Formulaire IMGAM : nom d'utilisateur, mot de passe (8 caractères, 1 chiffre, 1 minuscule, 1 majuscule, 1 caractère spécial), courriel + confirmation, prénom, nom, ville, pays, niveau, matricule, filière. Connexion ensuite par matricule, nom d'utilisateur ou courriel.

- Matricule **connu** (présent dans un PDF importé ou dans _Administration > Matricules autorisés_) et nom concordant : compte actif immédiatement, résultats déjà visibles.
- Matricule **inconnu** ou nom différent : demande en attente, à accepter dans _Administration > Inscriptions_. À l'acceptation, tout ce qui a été importé pour ce matricule est rattaché au compte.

### Import (Administration > Import PDF)

Le PDF peut contenir plusieurs étudiants ; il est lu par matricule : **notes**, **moyenne / rang / décision**, **année d'étude**, **filière**, **parcours** (section « PARCOURS ») et **vie étudiante** (section « VIE ÉTUDIANTE » ou lignes `Sport : …`, `Musique : …`, `Club : …`, `Art : …`).

1. Importer le PDF (généré par ordinateur, 40 Mo max).
2. Vérifier le brouillon : tout est modifiable (matricule, notes, cours associé, parcours, activités…).
3. Valider : étudiant avec compte actif → publié dans son espace + notification ; étudiant sans compte → conservé en base et publié automatiquement à la création / activation de son compte. Réimporter le même semestre remplace les notes (pas de doublon).

Les lignes de notes sont associées au cours existant si le code ou le nom correspond. Si aucune matière ne correspond, une matière est créée à partir du code et du libellé du PDF au moment de la publication, dans la formation reconnue. Les PDF scannés (images) ne sont pas lus automatiquement : l'OCR n'est pas activé.
API : `GET/POST /api/admin/bulletins…` (rôles `admin` et `staff` ; suppression d'un import réservée à `admin`). Production : `npm run build` puis `npm start`.

### Vérification avec le PDF de démonstration

Le dossier `documents-test/` contient `bulletin_fictif_zoniaina_teddy.pdf` (matricule `00001`, notes et matières entièrement fictives).

1. Se connecter à l'administration et ouvrir **Import PDF**.
2. Importer le PDF de démonstration : le brouillon doit détecter 1 étudiant et 11 lignes de notes.
3. Vérifier le matricule `00001`, le nom, la formation Administration, le niveau L1 et la moyenne.
4. Cliquer sur **Valider**. Si le compte étudiant `00001` est actif, les 11 notes sont publiées immédiatement. Si aucun compte actif n'existe, le bulletin est conservé et sera rattaché lors de la création/activation du compte portant ce matricule.
5. Se connecter à l'espace étudiant avec le matricule `00001` et le mot de passe du compte pour consulter les résultats.

## Mise à jour du 6 novembre 2026

- Domaines d'apprentissage corrigés partout : Administration, Finance et Comptabilité, Création d'entreprise, Marketing et Commercialisation, Banque. Sur une base existante, exécuter `server/migrations/2026-11-06-domaines-apprentissage.sql` (les anciennes formations sont renommées, pas supprimées).
- Images : tous les champs image/fichier de l'administration (actualités, événements, formations, pages, ressources) ont un bouton « Importer depuis l'ordinateur » avec aperçu.
- Contact : même carte que la page Institut. Institut : en-tête retiré. Vie étudiante redessinée (sport, musique, sortie de promotion).
- Lien Facebook dans `client/src/siteInfo.ts`. Les actualités de secours (`HIGHLIGHTS`) disparaissent dès qu'une actualité est publiée.

## Mise à jour du 7 novembre 2026

- Espace étudiant : les notifications sont accessibles par une cloche en haut à droite (badge = non lues, « Tout marquer comme lu »).
- Contact : les numéros (WhatsApp, scolarité) et le lien Facebook ne s'affichent qu'une seule fois sur la page (carte seule en bas, numéros du pied de page masqués).
- Nouvelles photos : affichage des résultats, salle de cours, campus, interview, Président (page Institut). Chaque page utilise désormais des images différentes.
- Habillage : bandeau d'accueil, cartes, boutons, en-tête fixe, cartes de direction avec photo du Président.

## Mise à jour du 8 novembre 2026

- Administration : les champs « ID cours / ID formation / ID étudiant » sont remplacés par des listes de noms (l'ID n'est utilisé qu'en interne). Le jour de l'emploi du temps est choisi par son nom.
- Base de données : exécuter `server/migrations/2026-11-07-vie-etudiante-actualites.sql` sur une base existante (nouvelle table `student_life` + 3 actualités réelles : sport, musique, sortie de promotion). Rejouable sans risque.
- La page « Vie étudiante » lit désormais ses photos dans la base (Administration > Vie étudiante : ajouter, remplacer ou réordonner les photos par rubrique).

## Matières et matricules (mise à jour du 8 novembre)

- **Matières** : 100 matières provisoires « Matière 1 » à « Matière 100 » (codes `MAT-001` à `MAT-100`) à renommer dans _Administration > Cours_. Le champ _Niveau_ indique L1 (matières 1-11, obligatoires), L2 (12-25), L3 (26-40), M1 (41-60), M2 (61-85) ; 86 à 100 sont sans niveau. Licence : 40 matières à valider, Master : 45.
- **Matricules** : 5 chiffres, de `00001` à `50117` (dernier attribué) ; le prochain généré par l'administration est `50118`. Les anciens formats `IMG-AAAA-NNNNN` sont convertis.
- Sur une base existante, exécuter `server/migrations/2026-11-08-matieres-matricules.sql` (rejouable sans risque).

## Espace étudiant : documents et détail des notes

- **Mes documents** : à la validation d'un bulletin importé, les pages de l'étudiant (et seulement les siennes) sont extraites du PDF et ajoutées à « Mes documents » (fichier `releve-entry-<id>.pdf`). Les bulletins déjà publiés sont ajoutés à l'ouverture de la page. Nécessite `npm install` (nouvelle dépendance `pdf-lib`).
- **Détail de mes notes** : sous « Mes cours », tableau par semestre (matière, code, coefficient, note, points, appréciation, moyenne, rang, décision).

## Suppression d'un document par l'étudiant

Dans l'espace étudiant, chaque document de « Mes documents » a une icône corbeille (avec confirmation). Le fichier est effacé du serveur ; un bulletin importé supprimé n'est pas recréé à la prochaine ouverture de la page, et les notes de l'étudiant restent dans son relevé.
Sur une base existante, exécuter `server/migrations/2026-11-09-suppression-documents.sql` (rejouable sans risque).

## Mise à jour du 10 novembre 2026 — documents étudiants privés

- Les documents déposés par les étudiants dans « Mes documents » ne sont plus envoyés à l'administration : ils restent visibles uniquement dans l'espace de l'étudiant, sans validation. La rubrique « Documents étudiants » a été retirée de l'administration.
- Sur une base existante, exécuter `server/migrations/2026-11-10-documents-prives.sql` (les documents déjà déposés deviennent simplement disponibles).

## Mise à jour du 11 novembre 2026 — photo de profil étudiant

- Dans l'espace étudiant, le cercle utilisateur fonctionne comme une photo de profil de réseau social : un clic ouvre un menu (Voir la photo, Importer/Changer la photo, Supprimer la photo) ; après le choix d'une image, un recadrage circulaire (glisser + zoom) permet de la cadrer avant l'enregistrement (JPG, PNG ou WEBP, enregistrée en 512 px). Elle s'affiche aussi à côté de son nom dans l'en-tête. Il peut la changer ou la supprimer.
- Sur une base existante, exécuter `server/migrations/2026-11-11-photo-etudiant.sql` (ajoute la colonne `students.photo_url` si elle manque).

## Mise à jour du 12 novembre 2026 — menu mobile

- Le menu hamburger glisse de droite à gauche sous l'en-tête (qui reste visible, le bouton devient une croix), avec la même couleur que l'en-tête et un panneau plat. Le reste du site est flouté ; un clic sur le flou, sur la croix, sur un lien ou sur Échap referme le menu.

## Mise à jour du 24 novembre 2026 — calendrier et examens

- Espace étudiant : affichage du calendrier académique publié, de l'emploi des examens (date, horaires et salle) et de l'emploi de cours déjà disponible (jour, horaires et salle).
- Administration : rubriques « Calendrier académique » et « Examens » pour créer, modifier et publier les informations.
- Sur une base existante, exécuter `server/migrations/2026-11-24-calendrier-examens.sql`. Les calendriers et examens restent en brouillon jusqu'à leur publication.

## Mise à jour du 25 novembre 2026 — remplacement des salles

- L’administration affiche les cours, jours, horaires et salles ainsi que les examens, dates, horaires et salles.
- Réenregistrer le même cours, la même formation, le même jour et le même créneau remplace la salle de cours précédente. Pour les examens, le remplacement est fait sur le même cours, la même formation, la même date et le même horaire. Le portail étudiant recharge les salles quand il revient au premier plan et toutes les minutes.
- Sur une base existante, exécuter d'abord `server/migrations/2026-11-24-calendrier-examens.sql`, puis `server/migrations/2026-11-25-remplacement-salles-emplois.sql`. La seconde migration conserve la ligne la plus récemment ajoutée lorsque des créneaux identiques existent déjà.

## Exemples fictifs pour tester l’espace étudiant

- Dans l’administration, ouvrir « Étudiants », « Cours & salles par jour », « Calendrier académique », « Examens », « Vie étudiante » ou « Ressources », puis cliquer sur « Charger les données fictives de test ».
- Cette action idempotente charge les cours Banque L3 et leurs salles, le calendrier 2026-2027, trois examens de décembre 2026, des activités et une ressource fictives. Elle ajoute aussi un parcours d’essai pour Teddy (matricule 00001) et rattache ce compte à Banque L3 si ce matricule existe.
- Les exemples sont réservés aux essais et indiqués comme fictifs dans l’espace étudiant. Vérifier que la base a reçu les migrations du calendrier/examens et de la vie étudiante.

## Historique d’activité

- Dans « Journal d’activité », un administrateur peut cliquer sur « Supprimer l’historique ». Une confirmation est demandée avant l’effacement définitif.

## Import de contenu par PDF ou texte

- Dans une rubrique de l’administration, cliquer sur **Ajouter depuis PDF / texte**, coller du texte ou choisir un PDF. L’analyse propose des champs et, si elle repère plusieurs tableaux, une ligne à utiliser. Relire les champs avant de les enregistrer.
- Les PDF scannés passent par l’OCR. Le serveur doit pouvoir télécharger une fois les modèles de langue français et anglais; ils sont ensuite conservés localement. En cas d’échec OCR, le document reste consultable dans l’aperçu et les champs peuvent être saisis manuellement.
- L’import ne publie ni n’enregistre rien directement : l’administrateur choisit la rubrique, vérifie les valeurs préremplies et confirme l’enregistrement du formulaire.

## Adresse e-mail du site — contact@imgam.ovh

- L'adresse affichée sur le site (page Contact, pied de page, institut) et celle qui reçoit les messages du formulaire Contact est **contact@imgam.ovh**.
- Les messages restent enregistrés dans l'administration (« Messages »). Pour qu'ils arrivent aussi par courriel, renseigner dans `.env` les lignes `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`… (modèle dans `.env.example`) ; `CONTACT_TO` vaut `contact@imgam.ovh` par défaut.
