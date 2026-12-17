# Mappemiam

Les plats du monde : on touche un pays, on découvre son plat, on le cuisine.

- `public/` : le site (HTML et JavaScript, sans étape de build). Les recettes sont dans `public/recettes.js`, les photos dans `public/photos/`.
- `supabase/migrations/` : la base qui sauvegarde favoris et passeport avec un code, sans compte.
- `wrangler.jsonc` : la configuration Cloudflare Workers.

Commande de déploiement : `npx wrangler deploy`. Aucune commande de build.

Photos : Wikimedia Commons, auteur et licence sous chaque recette. Carte : jsVectorMap (MIT).
