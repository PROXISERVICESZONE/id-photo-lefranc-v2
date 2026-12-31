# ID PHOTO LEFRANC — étape 1

## Lancer
`npm install` puis `npm start`, ouvrir http://localhost:3000

## Déployer sur Render
Mettre le dossier sur GitHub, créer un « Web Service » : build `npm install`, start `npm start`.
Aucune variable d'environnement à cette étape (PORT est fourni par Render). HTTPS inclus, nécessaire à la caméra.

## Architecture cible
- public/ : interface, caméra, recadrage, planches (Canvas, dans le téléphone)
- server.js : Express ; puis /api/formats, /api/orders, /api/webhooks/fedapay, /admin
- data : base PostgreSQL (formats, tarifs, commandes)
- stockage temporaire privé, suppression automatique
- IA de fond : modèle de segmentation (à choisir ; vérifier licence, qualité cheveux, mémoire requise)
- paiement : FedaPay, confirmé par webhook signé côté serveur ; fichier final délivré seulement après

## Étapes suivantes
2. Fond IA avec avant/après  3. Formats officiels sourcés + réglages  4. Détection du visage et contrôle qualité
5. PDF, conseils  6. Paiement  7. Admin, comptes, sécurité

## Configuration externe à prévoir
Compte marchand FedaPay (vérifier les moyens réellement proposés, dont Celtiis Cash), compte Render, base de données.

## Paiement FedaPay (Render, pas Netlify Drop)
Variables à saisir dans Render (Environment), jamais dans le code ni sur GitHub :
- FEDAPAY_SECRET_KEY : clé secrète sandbox
- FEDAPAY_ENV : sandbox (puis live avec la clé live)
- PRICE_SINGLE=300, PRICE_SHEET=500 (facultatif)
Numéros de test (doc FedaPay) : 64000001 succès, 64000000 échec.
Limites : commandes en mémoire (1 h) ; webhook et historique à ajouter avec une base de données.
