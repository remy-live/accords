# Boîte aux lettres d'Accords (Cloudflare, offre gratuite)

Elle sert aux bacs par Internet (iPhone, ou envoi de loin). Les morceaux y arrivent **déjà chiffrés** par l'appli :
la boîte ne peut pas les lire. Un envoi relevé est effacé ; un envoi jamais relevé disparaît au bout de 30 jours.

## Mise en route (≈ 10 min, une seule fois)
1. Crée un compte gratuit sur **dash.cloudflare.com**.
2. **Stockage** : menu *Storage & Databases → KV* → **Create** → nom : `accords-boite`.
3. **Programme** : menu *Workers & Pages* → **Create** → *Worker* → nom : `accords-boite` → **Deploy**.
4. **Code** : bouton **Edit code** → efface tout → colle le contenu de `worker.js` → **Deploy**.
5. **Lien avec le stockage** : dans le Worker, *Settings → Bindings* → **Add** → *KV namespace* →
   nom de variable : `BOX` (en majuscules) → espace : `accords-boite` → **Deploy**.
6. **Vérifier** : ouvre `https://accords-boite.<ton-compte>.workers.dev/hello` dans le navigateur.
   Tu dois voir : `{"accords":1,"box":1}`.
7. Envoie cette adresse (sans `/hello`) à Claude : elle est mise dans l'appli.

Limites de l'offre gratuite : 100 000 requêtes et 1 000 envois par jour, 1 Go stocké. Largement assez pour démarrer.
