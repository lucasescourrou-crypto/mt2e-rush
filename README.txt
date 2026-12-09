MT2E RUSH - site autonome (jeu + classement en ligne)

Contenu
  index.html                      le jeu complet (un seul fichier)
  netlify/functions/scores.mjs    le classement en ligne (fonction Netlify + Netlify Blobs)
  package.json                    installe @netlify/blobs au déploiement
  netlify.toml                    dit à Netlify : pas de build, publier ce dossier

Mise en ligne : voir les étapes dans la conversation, ou :
  1. Créer un dépôt GitHub "mt2e-rush" et y envoyer ces fichiers.
  2. Netlify > Add new project > Import an existing project > GitHub > mt2e-rush > Deploy.
  3. Site configuration > Change site name > mt2e-rush (si libre).
  4. Test : https://<nom>.netlify.app/api/scores?b=ranked  doit afficher  []

Limites du classement
  - Pas de compte : n'importe qui peut reprendre un pseudo.
  - Les contrôles (distance max, temps minimal, 1 envoi / 15 s) bloquent les triches
    grossières, pas une fausse requête bien faite.
  - Maj+I (invincible en jeu, choix du monde dans le menu) : partie non classée.
