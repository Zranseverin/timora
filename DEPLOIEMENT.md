# Déploiement de TIMORA

Le workflow `.github/workflows/deploy.yml` utilise un environnement GitHub par branche. Chaque push sur `dev` ou `main` déclenche un transfert réel après installation, lint et compilation. Les autres branches sont ignorées.

## Configuration

Dans **Settings → Environments**, créer `dev` et `main`. Utiliser deux destinations distinctes. Pour chaque environnement, renseigner les valeurs suivantes.

| Type | Nom | Valeur |
| --- | --- | --- |
| Secret | SSH_HOST | Domaine ou IPv4 du serveur SSH |
| Secret | SSH_USER | Compte de déploiement |
| Secret | SSH_PRIVATE_KEY | Clé privée multiligne dont la clé publique est autorisée sur le serveur |
| Secret | SSH_PASSPHRASE | Phrase secrète de la clé, facultative |
| Secret | SSH_KNOWN_HOSTS | Ligne OpenSSH vérifiée auprès de l’hébergeur, par exemple `[serveur.exemple.fr]:5022 ssh-ed25519 CLE_PUBLIQUE_DU_SERVEUR` |
| Secret | SSH_SERVER_DIR | Chemin absolu du dossier web existant, par exemple `/home/timora/public_html/` |
| Variable | SSH_PORT | Port SSH, par défaut `5022`. Pour le port 22, utiliser le nom d’hôte seul dans known_hosts |
| Variable | SITE_URL | Origine HTTPS publique, par exemple `https://dev.exemple.fr`, sans sous-dossier |

Le compte SSH doit pouvoir écrire dans le dossier cible et exécuter rsync. Le site doit servir les fichiers index.html des répertoires. Le workflow prépare les trois routes React pour permettre leur ouverture directe. Il remplace les fichiers de même nom et conserve les anciens fichiers absents du nouveau build.

## Première exécution

1. Publier le workflow sur la branche par défaut du dépôt. Pour éviter un transfert lors du premier push sur main ou dev, inclure `[skip ci]` dans le message de ce commit.
2. Dans **Actions → Déploiement SSH TIMORA → Run workflow**, sélectionner une branche contenant le workflow et laisser la simulation cochée. Contrôler les fichiers annoncés dans les journaux rsync.
3. Relancer sur dev en décochant la simulation. Vérifier le résumé du déploiement et ouvrir les pages `/login`, `/password-oublier` et `/reset-password`. Répéter sur main.

Le contrôle HTTPS compare le contenu public de `/deployment-version.txt` au SHA du commit. Un échec de ce contrôle après transfert ne restaure pas automatiquement la version précédente.
