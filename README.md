# Labo Roma
App web installable (iPad, iPhone, Android, ordinateur). Aucun outil à installer, aucune compilation.

## Mise en ligne avec GitHub Pages
1. Crée un dépôt public `labo-roma` sur GitHub.
2. « Add file » puis « Upload files » : dépose le contenu de ce dossier, avec les sous-dossiers `fonts` et `icons`.
3. Settings, Pages : source « Deploy from a branch », branche `main`, dossier `/ (root)`.
4. Ouvre l'adresse affichée dans Safari, puis Partager, « Sur l'écran d'accueil ».

Le code et `data.json` sont publics. Les cotes, résultats saisis et paris fictifs restent sur ton appareil.

## Fichiers
- `data.json` : calendrier, forme, saisons, buteurs, absences. Il est actualisé cinq fois par jour par GitHub Actions.
- `model.js` : calcul des probabilités et règlement des paris.
- `app.js`, `app.css`, `index.html` : l'interface.
- `scripts/update.py` : mise à jour automatique depuis Bzzoiro Sports Data. La clé est dans le secret `BSD_TOKEN`.
- `sw.js` : fonctionnement hors ligne.
