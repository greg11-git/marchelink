# Marchélink

Marchélink est un MVP web B2B panafricain pour les offres d’entreprises, les commandes, le transport et leur suivi. Les profils et les secteurs couvrent les entreprises de toute taille, des commerces aux acheteurs industriels. Les formulaires proposent les 54 pays d’Afrique et les monnaies africaines prises en charge, dont XAF, XOF, NGN, GHS, KES, ZAR et ZWG. Les prix restent dans la devise de l’offre et ne sont pas convertis.

## Démarrer

La version vérifiée du projet utilise Node.js 24.24.0 et SQLite intégré à Node. La version de référence est inscrite dans `.node-version`. Tailwind sert à reconstruire la feuille de style.

Sur ce PC, une copie de Node.js 24.24.0 vérifiée est installée dans `node_modules/.bin` pour les commandes npm du projet. Une réinstallation complète de `node_modules` peut supprimer cette copie. Pour une nouvelle installation, utilisez la version de référence ou une mise à jour de sécurité compatible.

```sh
npm start
```

Ouvrez http://localhost:4175. Le serveur crée une base SQLite locale dans `data/marchelink.sqlite`. Les changements sont enregistrés de façon transactionnelle. Au premier lancement local, une ancienne base `store.json` présente dans le même dossier est importée.

`npm test` vérifie les accès, les sessions et le parcours de commande sur une base temporaire distincte.

## Accès aux comptes locaux

Chaque compte demande son propre mot de passe. Les anciens accès partagés ont été désactivés. Pour activer le compte administrateur local, depuis un terminal privé dans le dossier du projet, exécutez cette commande puis ouvrez le lien affiché.

```powershell
npm.cmd run reset-link -- admin@marchelink.demo
```

Ce lien expire après 15 minutes. Chaque nouveau lien annule le précédent. Une fois le mot de passe choisi, connectez-vous avec l’adresse du compte et ce mot de passe. Utilisez la même commande en remplaçant l’adresse pour activer les autres comptes ou réinitialiser un mot de passe après vérification de l’identité du demandeur. En production, utilisez le même environnement que le serveur. La commande exige un terminal interactif et un accès à la base. Transmettez le lien uniquement à son destinataire par un canal privé.

- Fournisseur : `fournisseur@marchelink.demo`
- Fournisseur de Lagos (Chidi Okafor) : `lagos@marchelink.demo`
- Acheteur : `acheteur@marchelink.demo`
- Transporteur : `transport@marchelink.demo`
- Administration : `admin@marchelink.demo`

Les acheteurs et fournisseurs s’inscrivent depuis l’écran de connexion. Les fournisseurs doivent être approuvés dans la console d’administration avant de publier des offres. Dans « Demandes de livraison », l’administrateur peut inviter un nouveau transporteur. Son lien personnel lui permet de choisir son mot de passe. L’affectation devient disponible après activation du compte et acceptation de la commande. Les comptes connectés peuvent changer leur mot de passe dans « Profil » puis « Connexion et sécurité ».

## Fonctions présentes

- Authentification par mot de passe haché avec scrypt. Le navigateur conserve un cookie HttpOnly. Le serveur conserve l’empreinte du jeton de session, vérifie son expiration et révoque la session à la déconnexion. Les limites de tentatives par compte et par adresse réseau sont conservées dans SQLite.
- Profils entreprise multi-pays, catalogue multi-secteurs, filtres et prix affichés dans la devise du fournisseur.
- Annuaire de fournisseurs approuvés, filtrable par entreprise, pays et secteur. Les notes et indices de fiabilité ne s’affichent que lorsque les avis modérés et l’historique de commandes fournissent assez de données ; aucun score fictif n’est créé.
- CRUD d’offres, minimums de commande, stock indicatif et frais de livraison visibles.
- Comparaison d’offres, commandes mono-fournisseur, réservation de stock, propositions de prix/quantité et accord de l’acheteur.
- Conversations liées aux commandes, compteur individuel de messages non lus, accusé de lecture et alerte dans l’application pendant que la session est ouverte. Le navigateur vérifie l’arrivée de messages toutes les 10 secondes ; une notification système n’apparaît que si l’utilisateur a déjà accordé cette permission.
- Déclaration de paiement sans conservation de fonds, suivi des livraisons et affectation des transporteurs.
- Confirmation de réception ou de retrait, signalements après livraison, avis soumis à modération, validation de fournisseurs, console d’administration, export CSV et journal d’audit.
- Tableau de bord responsive et shell PWA avec cache des fichiers de l’interface.

## Configuration des données et des sessions

`PORT`, `HOST` et `DATABASE_PATH` se configurent dans l’environnement du processus. `.env.example` donne les noms des paramètres. `npm start` utilise les valeurs de l’environnement. Les fichiers `.env` privés et les bases de données locales sont ignorés par Git. Le serveur publie uniquement les fichiers de l’interface autorisés.

Pour une instance de production :

1. Configurez `NODE_ENV=production`, puis `APP_ORIGIN` avec l’adresse HTTPS publique exacte, sans barre finale. Le proxy local termine HTTPS avec un certificat valide et redirige HTTP vers HTTPS avant transmission à Node. Il doit écraser les en-têtes entrants `Host` avec le nom public, `X-Forwarded-Proto` avec le protocole réellement utilisé et `X-Real-IP` avec l’adresse du client. Gardez le port Node privé sur la boucle locale. Une requête sans indication HTTPS est refusée en production. Si l’adresse du client manque, les visiteurs du proxy partagent la même limite.
2. Utilisez un volume persistant privé. Par défaut, la production utilise `data/marchelink.production.sqlite`. Elle refuse une base de démonstration.
3. Au premier démarrage, fournissez `INITIAL_ADMIN_EMAIL` et un `INITIAL_ADMIN_PASSWORD` unique de 15 à 256 caractères via les secrets de l’hébergeur. Après la création du compte administrateur, retirez ces variables. Les démarrages suivants utilisent le compte enregistré. L’inscription publique accepte les acheteurs et les fournisseurs.

Les commandes conservent le prix et la devise convenus. Le serveur vérifie le montant d’un paiement déclaré et empêche un double enregistrement. La personne qui valide le paiement dans la console doit vérifier la réception réelle des fonds auprès de la banque ou du partenaire. Le rapprochement bancaire automatique reste à intégrer.

La console d’administration affiche les incidents de sécurité et se met à jour toutes les dix secondes lorsqu’elle est ouverte. Le serveur regroupe les événements par type et par source pseudonymisée sur des périodes fixes de quinze minutes. Il conserve jusqu’à 2 000 groupes pendant 30 jours au maximum et émet des alertes structurées sur sa sortie d’erreur. La surveillance externe dépend de l’hébergement.

Le MVP utilise SQLite. `db/schema.sql` décrit un schéma PostgreSQL cible. Une instance unique et un volume persistant sont nécessaires pour les photos, les sessions et les commandes.

## Photos, promotions et connexion par code

- Un fournisseur approuvé peut joindre une photo PNG, JPEG ou WebP de 1 Mio maximum à une offre. Le serveur décode l’image, limite ses dimensions à 6 000 × 6 000 pixels, puis la réencode en WebP sans les métadonnées. La photo est enregistrée dans SQLite et supprimée avec l’offre.
- L’administrateur crée des codes promotionnels dans la console avec une remise de 1 à 50 %, une date d’expiration et un nombre maximal d’utilisations. Le serveur calcule la remise sur le sous-total des produits et la fige dans la commande. Une négociation ultérieure recalcule cette remise au même pourcentage. Les utilisations sont comptées dès la commande, y compris si elle est annulée.
- Dans « Profil », activez les codes d’une application d’authentification après avoir confirmé votre mot de passe. Ajoutez la clé personnelle affichée dans l’application de votre choix, puis confirmez avec son code. Les connexions suivantes demandent le mot de passe et un code à six chiffres. Le code change toutes les 30 secondes. La demande de deuxième étape expire après cinq minutes. Ce fonctionnement suit [RFC 6238](https://www.rfc-editor.org/info/rfc6238/) et ne dépend ni d’un service de courriel ni d’un domaine. Les clés des comptes sont chiffrées dans SQLite avec `data/.totp-encryption-key`. Sauvegardez ce fichier avec les bases du dossier. Si un utilisateur perd son application, un exploitant qui a vérifié son identité peut lui fournir un lien de réinitialisation personnel. La réinitialisation supprime les codes de son ancienne application.

## Mise en ligne

La base de données reste sur cet ordinateur dans `data/`. Une adresse HTTPS temporaire peut être créée avec [Cloudflare Quick Tunnel](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) vers un serveur local en mode production. Cette adresse change à chaque démarrage et cesse de fonctionner lorsque le tunnel ou l’ordinateur s’arrête. Cloudflare indique que cette formule sert aux essais. Pour une adresse publique stable, il faudra un domaine et un tunnel Cloudflare permanent relié à ce même serveur local. Sauvegardez régulièrement le fichier SQLite.

Les accès locaux de démonstration ne sont pas transférés au service public. Le premier administrateur est créé depuis `INITIAL_ADMIN_EMAIL` et `INITIAL_ADMIN_PASSWORD` sur une nouvelle base locale. Le serveur retire ensuite le mot de passe initial de son environnement. Vérifiez la connexion, une commande, une photo et l’activation de l’application d’authentification sur l’adresse publique avant de diffuser le lien.

Pour activer l’administrateur de la prévisualisation locale, exécutez ces commandes dans un terminal privé du projet, puis ouvrez le lien affiché pour choisir votre mot de passe. Remplacez l’adresse HTTPS et l’adresse e-mail d’exemple par celles de votre instance.

```powershell
$env:NODE_ENV = 'production'
$env:APP_ORIGIN = 'https://votre-adresse-https.example'
$env:DATABASE_PATH = (Resolve-Path 'data/marchelink.public-preview.sqlite').Path
npm.cmd run reset-link -- adresse-admin@example.com
```

Le lien expire après 15 minutes. Ce terminal n’a pas besoin de connaître le mot de passe initial créé au premier démarrage.
