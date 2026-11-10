# Mise à jour IMGAM — Partenaires et événements

## Contenu ajouté
- Section publique « Nos partenaires » sur la page d’accueil : IDEA et Soaranty.
- Trois événements/initiatives publiés : Star Dust Event par Abby Martin, Programme TRAIKEFA et Plateforme Haricots du Vakinankaratra – SFMT.
- Logos et visuels fournis copiés dans `client/public/assets/`.
- Gestion des partenaires dans le tableau de bord (création, modification, suppression).
- Gestion des événements déjà présente, conservée et accessible depuis le tableau de bord.
- Les rubriques déjà administrables (formations, actualités, pages, vie étudiante, ressources, médiathèque, etc.) sont conservées.

## Mise à jour de la base de données existante
Dans phpMyAdmin :
1. Sélectionner la base `imgam_school`.
2. Importer `server/migrations/2026-11-10-partenaires-evenements.sql`.
3. Les insertions initiales utilisent `WHERE NOT EXISTS` : relancer le script ne crée pas de doublons pour les mêmes noms/titres.

Pour une nouvelle installation, la table `partners` est également déclarée dans `server/schema.sql`.

## Utilisation dans l’administration
- Ouvrir **Événements** puis cliquer sur **Ajouter** pour publier un nouvel événement.
- Ouvrir **Partenaires** puis cliquer sur **Ajouter** pour ajouter un partenaire (nom, site web, logo, description, type, ordre et statut).
- Les éléments au statut `published` sont affichés publiquement ; `draft` les conserve dans l’administration sans les afficher au public.

## Vérifications
Le ZIP d'origine a été inspecté et les fichiers modifiés. La compilation n'a pas pu être confirmée dans cet environnement : l'installation npm hors ligne ne disposait pas de toutes les dépendances et l'installation en ligne a dépassé le délai disponible. Après extraction sur votre ordinateur, lancez `npm ci`, puis `npm run build`.


## Correctifs et animations (10 novembre 2026)

- Correction du caractère `\n` littéral placé avant `function Home()` dans `client/src/App.tsx`, qui empêchait Vite de compiler l'application.
- Ajout d'une révélation progressive des titres, textes et cartes au défilement avec `IntersectionObserver`.
- Ajout de transitions de survol pour les cartes, images et boutons.
- Respect de `prefers-reduced-motion` pour les personnes ayant demandé moins d'animations dans leur système.

Après extraction, exécuter `npm install`, puis `npm run typecheck` et `npm run build`.

## Correctifs du 10 novembre 2026 (v2)
- **Animations** : le script de révélation observe désormais aussi les blocs affichés après coup (données API, changement de page) ; avant, les cartes partenaires restaient invisibles.
- **Partenaires** : carrousel de logos seuls (image uniquement), 4 visibles (3 sur tablette, 2 sur mobile), défilement d'un logo toutes les 3 s, pause au survol.
- **Logos manquants** : `partner-stardust.png` et `partner-traikefa.png` ajoutés dans `client/public/assets/`.
- **Page L'institut / Histoire** : trait bleu animé de gauche à droite entre les dates.
- **Domaines d'apprentissage** : nouvelles cartes avec icônes et niveaux ; *Création d'entreprise* = Licence (3 ans) uniquement. Pour la base : importer `server/migrations/2026-11-12-creation-entreprise-licence.sql`.
