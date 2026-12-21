# Area-96 — site officiel

Site vitrine d'**Area-96**, jeu SCP Roleplay sur Roblox. Site 100 % statique (HTML/CSS/JS),
généré par un petit script Node **sans aucune dépendance**.

## Modifier le contenu

| Je veux changer…                                  | Fichier                        |
|---------------------------------------------------|--------------------------------|
| Lien du jeu Roblox, lien Discord, statut du site  | `site.config.js`               |
| URL du portail Archives, niveaux et catégories   | `site.config.js` (`archives`)  |
| Départements (textes, grades, niveaux)            | `src/data/departments.json`    |
| Patch notes / mises à jour                        | `src/data/updates.json`        |
| Texte d'une page (règlement, lore…)               | `src/pages/*.html`             |
| En-tête, pied de page, balises SEO                | `src/partials/*.html`          |
| Styles, scripts, images, polices                  | `src/public/assets/`           |

Pour ajouter un patch note, copiez un bloc dans `updates.json` et changez `id`, `version`,
`date` (AAAA-MM-JJ), `title` et `changes`. Types disponibles : `Ajout`, `Modification`,
`Correction`, `Événement`.

## Générer et prévisualiser

```bash
npm run build                                 # génère dist/
SITE_URL=https://area96.fr npm run build      # avec l'URL publique (Open Graph, sitemap)
npm run preview                               # build + serveur local
```

`SITE_URL` sert aux URLs absolues (balise canonical, image d'aperçu Discord, `sitemap.xml`).
Aucune URL n'est écrite en dur dans le code. Tous les liens internes sont relatifs.

## Déploiement

### Vercel (actuel)
`vercel.json` lance `npm run build` et publie `dist/`. Sans `SITE_URL`, l'URL de production
Vercel est détectée automatiquement. Après passage sur un domaine personnalisé, ajoutez
`SITE_URL=https://votre-domaine.fr` dans *Project Settings → Environment Variables*.

### Portail Archives
Le portail Archives (dépôt `archive-site-area-96`) est une application séparée. Son adresse est
définie une seule fois dans `site.config.js` → `archives.url` et sert au bouton du menu, à
l'accueil, à la page Archives et au pied de page :
- URL complète (`https://archives.area96.fr`) : ouverture dans un nouvel onglet
  (`target="_blank" rel="noopener noreferrer"`) ;
- chemin (`/archives/`) : même onglet, si le portail est servi sous le même domaine ;
- vide (`''`) : bouton « Portail bientôt disponible ».

Les niveaux (`Public` à `Top secret`) et les catégories doivent rester identiques à ceux du portail.

### IONOS (futur)
- **Domaine IONOS pointé vers Vercel** : ajoutez le domaine dans Vercel (*Settings → Domains*),
  puis créez chez IONOS les enregistrements DNS indiqués par Vercel. Définissez ensuite `SITE_URL`.
- **Hébergement web IONOS** : lancez `SITE_URL=https://votre-domaine.fr npm run build`, puis envoyez
  le **contenu** du dossier `dist/` (y compris le fichier caché `.htaccess`) à la racine de
  l'hébergement par SFTP. Le `.htaccess` gère la page 404, le HTTPS, la compression et le cache.
- **Portail Archives** : lors du changement de domaine, mettez à jour `archives.url` puis relancez
  le build. Côté portail, pensez aussi à `NEXTAUTH_URL` et à l'URL de redirection OAuth Discord.
