# Marchélink — contrôle avant lancement

**31 décembre 2026 · Application locale, serveur Node.js, interface web et SQLite**

La version locale fonctionne sur la boucle locale de l’ordinateur. Les tests ont utilisé des bases temporaires et des comptes fictifs. Les parcours en configuration de production ont été testés en simulant les en-têtes du proxy local. Le domaine public, le certificat et le rapprochement bancaire restent à vérifier sur l’infrastructure de déploiement.

## Vingt contrôles

| # | Contrôle | Résultat et vérification |
|---|---|---|
| 1 | Authentification | Connexion par adresse et mot de passe. Les raccourcis par rôle ont été retirés. Les cinq comptes locaux préchargés demandent un mot de passe individuel. |
| 2 | Mots de passe | Hachage scrypt avec sel aléatoire, N = 32 768, r = 8 et p = 3. Un mot de passe neuf doit contenir de 15 à 256 caractères. Les anciens comptes personnels passent au nouveau format après connexion réussie. |
| 3 | Tentatives | Compteurs persistants dans SQLite. Huit tentatives par adresse de compte et 60 demandes d’authentification par adresse réseau sur 15 minutes. Huit inscriptions par adresse réseau en une heure. Les tests vérifient le seuil et l’isolation des compteurs. |
| 4 | Administration | Inscription publique limitée à acheteur ou fournisseur. Contrôle serveur des décisions, de la consultation des incidents, des invitations de livreurs et de l’export CSV. Un profil ordinaire reçoit un refus sur les fonctions administratives. |
| 5 | Confidentialité | Vérification du propriétaire ou du participant pour les commandes et les conversations. Le livreur reçoit ses missions, les adresses nécessaires et le détail logistique. Tests avec un deuxième acheteur et un livreur. |
| 6 | Secrets du navigateur | Recherche de clés et d’identifiants dans les sources livrées. Les réponses de compte excluent le sel et le hachage. Les huit fichiers publics sont désignés explicitement. Le cache hors ligne se limite aux ressources de l’interface. |
| 7 | Base de données et SQL | Valeurs liées aux requêtes préparées. Les noms des tables proviennent de listes internes. Transactions, contrôle de révision et vérification du mode de la base. Stockage hors du dossier public. SQLite reste en clair sur disque. Le chiffrement du volume et des sauvegardes dépend de l’hébergement. |
| 8 | HTTPS | En production, origine HTTPS exacte, contrôle de l’hôte et du protocole annoncé par le proxy local, HSTS sur un an. Une requête marquée HTTP a été refusée. La démonstration locale utilise HTTP sur 127.0.0.1. |
| 9 | Formulaires | Contrôle des champs par opération, des types, des longueurs, des nombres et des décisions avant modification. Tests sur les quantités négatives, le stock, les rôles et les champs supplémentaires. |
| 10 | XSS et export | Encodage des valeurs dans les gabarits et utilisation de texte pour les alertes. Une entreprise avec apostrophe, esperluette et chevrons est affichée comme texte. Les cellules CSV à risque sont neutralisées. |
| 11 | Journal et surveillance | Les incidents sont regroupés par motif et source pseudonymisée sur 15 minutes. Alerte dès le premier refus administrateur, blocage de débit ou incident serveur, et au cinquième événement identique. La console se rafraîchit toutes les 10 secondes. Les avertissements serveur peuvent être collectés par l’hébergeur. |
| 12 | Configuration et débogage | Contrôles du port, de l’adresse d’écoute, de l’environnement, du chemin de données et de l’origine. La production refuse l’inspecteur actif, les indicateurs de débogage et la désactivation de la vérification TLS. |
| 13 | CORS | L’API refuse une origine étrangère. Les tests vérifient aussi l’absence d’autorisation CORS générale. |
| 14 | En-têtes | Politique de sécurité du contenu avec scripts locaux, protection contre les cadres et la détection de type, isolation des ressources et politique de référent restrictive. Les styles intégrés restent autorisés pour l’interface actuelle. |
| 15 | Sessions | Cookie HttpOnly et SameSite=Lax, préfixe __Host- et Secure en production. Empreinte du jeton côté serveur, expiration à 12 heures. Déconnexion, suspension et changement de mot de passe vérifiés. |
| 16 | CSRF | Origine exacte et en-tête de l’application pour les écritures. Toute écriture avec session valide exige aussi un jeton propre à cette session. Test d’une action avec et sans ce jeton. |
| 17 | Récupération | Lien personnel à usage unique valable 15 minutes, dont seule l’empreinte est enregistrée. Un nouveau lien remplace le précédent. Tests d’expiration, de consommation et de fermeture des sessions. Émission depuis le terminal privé de l’exploitant. |
| 18 | Fichiers | Les photos d’offres utilisent une route dédiée limitée à 1 Mio, avec décodage et réencodage WebP. Les autres formulaires restent limités à 16 Kio. Les fichiers privés, la base, le code serveur et les chemins non publiés ont été contrôlés. |
| 19 | Prix et paiements | Le serveur recalcule les totaux et contrôle le stock, la version de l’offre, la devise et le montant. Deux déclarations simultanées produisent un seul enregistrement. La confirmation reste une décision administrative après vérification effective des fonds. |
| 20 | Dépendances et historique | L’audit npm rapporte zéro vulnérabilité connue. Sharp sert au traitement des photos et deux dépendances directes servent à la compilation Tailwind. L’examen des objets Git a identifié des accès de démonstration et d’anciens secrets de développement désormais inopérants. |

## Actions vérifiées

**Résultat local — 17 tests réussis sur 17 sous Node.js 24.24.0.** La page d’accueil locale et la prévisualisation HTTPS ont répondu avec le statut 200 et la politique de sécurité du contenu. Le contrôle de santé local a réussi. SQLite a retourné `ok` au contrôle rapide et aucune violation de clé étrangère. Les cinq profils préchargés de la base de démonstration attendent leur activation individuelle et la connexion directe de démonstration est désactivée.

Les 15 tests automatisés vérifient les réponses du serveur, le rendu des écrans avec les données des quatre rôles et la présence des traitements associés aux actions et formulaires. Dans le navigateur, le contrôle manuel a porté sur l’inscription d’un acheteur, l’affichage de caractères spéciaux, la conservation de la session après actualisation, la modification du profil et la déconnexion.

| Espace | Parcours exercés |
|---|---|
| Acheteur | Annuaire, catalogue, demande de commande, annulation, acceptation et refus de proposition, échanges, lecture des messages, paiement, réception, réclamation et avis |
| Fournisseur | Accès après validation, création, mise à jour et retrait d’une offre, gestion du stock, réponse, proposition et préparation de commande |
| Transporteur | Activation par invitation, consultation des missions, collecte, trajet, livraison et changement de mot de passe |
| Administration | Examen des fournisseurs, suspension, invitation et affectation, validation et refus d’un paiement, résolution d’un litige, modération des avis, incidents et export CSV |

Depuis le contrôle initial, les photos d’offres, les codes promotionnels et les codes d’application d’authentification ont été ajoutés. Leur test d’intégration porte le total à **17 tests réussis sur 17**. Les photos sont décodées et réencodées en WebP. Les codes promotionnels sont plafonnés, expirent et sont comptés transactionnellement. Le code d’authentification est demandé après le mot de passe, limité en tentatives et protégé contre la réutilisation. Les clés personnelles sont chiffrées avec une clé locale distincte. Les paiements, les invitations et les alertes externes requièrent respectivement une vérification humaine, une transmission privée et un éventuel service de supervision. Aucun fonds n’a été transféré.

## Recherche de secrets

L’examen initial a inclus les 89 objets Git trouvés au moment du contrôle, dont 63 contenus de fichiers, ainsi que les fichiers du projet hors dépendances, données, journaux et dossiers temporaires. Avant de rendre le dépôt public, un contrôle supplémentaire a parcouru tous les objets Git référencés et les fichiers suivis. Aucun fichier `.env`, base SQLite, clé privée ou jeton de fournisseur connu n’y a été détecté. La recherche a utilisé des motifs de clés de fournisseurs, jetons, clés privées, affectations de secrets et URL avec identifiants. Elle peut manquer une valeur de format inhabituel.

Les références détectées comprennent un ancien mot de passe partagé de démonstration, des exemples de configuration et d’anciennes valeurs de secours. Le serveur refuse les accès partagés et utilise des sessions révocables. Aucune clé réelle de service externe n’a été identifiée pour révocation. Les comptes de prestataires ne font pas partie du contrôle.

## Exploitation

La version Node.js installée initialement sur le PC était 24.14.1. Pour Marchélink, la distribution Windows x64 de Node.js 24.24.0 a été vérifiée avec l’empreinte SHA-256 publiée et la signature Authenticode, puis installée localement dans le projet. La version de référence est inscrite dans `.node-version`. [Bulletin de sécurité Node.js du 9 décembre 2026](https://nodejs.org/en/blog/vulnerability/december-2026-security-releases)

Les instructions de démarrage, d’activation des comptes et de configuration du proxy se trouvent dans [le guide du projet](README.md). Pour reproduire les contrôles locaux, exécutez `npm test` puis `npm audit`. Le contrôle porte sur cette version du code et les scénarios décrits. La base de données reste sur l’ordinateur de l’utilisateur. La prévisualisation dispose d’une adresse HTTPS temporaire. Une adresse publique permanente demande un tunnel stable et un domaine.

Les choix de hachage, de récupération de compte et de protection des écritures s’appuient sur les guides OWASP. [Mots de passe](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) · [Récupération](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) · [Protection CSRF](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
