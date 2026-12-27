# Area-96 — site officiel

Site vitrine d'**Area-96**, jeu SCP Roleplay sur Roblox. Site 100 % statique (HTML/CSS/JS),
généré par un petit script Node **sans aucune dépendance**.

## Modifier le contenu

| Je veux changer…                                  | Fichier                        |
|---------------------------------------------------|--------------------------------|
| Lien du jeu Roblox, lien Discord, statut du site  | `site.config.js`               |
| URL du portail Archives                          | `site.config.js` (`archives`)  |
| Départements (textes, grades)                     | `src/data/departments.json`    |
| Patch notes / mises à jour                        | `src/data/updates.json`        |
| Recrutement ouvert ou fermé, par département      | `src/data/departments.json` (`recruitment`) |
| Événements                                        | `src/data/events.json`         |
| Questions fréquentes, lexique                     | `src/data/faq.json`, `src/data/lexique.json` |
| Compteurs joueurs / Discord                       | `site.config.js` (`live`)      |
| Texte d'une page (règlement, lore…)               | `src/pages/*.html`             |
| En-tête, pied de page, balises SEO                | `src/partials/*.html`          |
| Styles, scripts, images, polices                  | `src/public/assets/`           |

Pour ajouter un patch note, copiez un bloc dans `updates.json` et changez `id`, `version`,
`date` (AAAA-MM-JJ), `title` et `changes`. Types disponibles : `Ajout`, `Modification`,
`Correction`, `Événement`, `À venir`.

Pour un patch note du jeu, mettez `"scope": "Jeu"`.

**Recrutements** : `"recruitment"` vaut `"open"`, `"closed"` ou `null` (aucun badge affiché).

**Événements** : ajoutez un bloc dans `events.json`, en heure de Paris. `end` est facultatif
(2 h par défaut). Un événement terminé disparaît tout seul.

```json
[{ "title": "Brèche générale", "start": "2027-01-16T21:00", "end": "2027-01-16T23:00", "description": "Scénario ouvert à tous." }]
```

**Images d'aperçu Discord** : une par page, dans `src/public/assets/img/og/`. Après avoir ajouté une
page ou changé un titre, relancez `npm run og` (voir `scripts/og.mjs`).

## Générer et prévisualiser

```bash
npm run build                                 # génère dist/
SITE_URL=https://area96.fr npm run build      # avec l'URL publique (Open Graph, sitemap)
npm run preview                               # build + serveur local
npm test                                      # liens, aperçus, données, compteurs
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
définie une seule fois dans `site.config.js` → `archives.url` et sert au bouton « Accéder aux Archives »
de la page Archives et au lien du pied de page :
- URL complète (`https://archives.area96.fr`) : ouverture dans un nouvel onglet
  (`target="_blank" rel="noopener noreferrer"`) ;
- chemin (`/archives/`) : même onglet, si le portail est servi sous le même domaine ;
- vide (`''`) : bouton « Portail bientôt disponible ».

### IONOS (futur)
- **Domaine IONOS pointé vers Vercel** : ajoutez le domaine dans Vercel (*Settings → Domains*),
  puis créez chez IONOS les enregistrements DNS indiqués par Vercel. Définissez ensuite `SITE_URL`.
- **Hébergement web IONOS** : lancez `SITE_URL=https://votre-domaine.fr npm run build`, puis envoyez
  le **contenu** du dossier `dist/` (y compris le fichier caché `.htaccess`) à la racine de
  l'hébergement par SFTP. Le `.htaccess` gère la page 404, le HTTPS, la compression et le cache.
- **Compteurs en direct** : `api/live.js` tourne sur Vercel. Sur l'hébergement IONOS, gardez le projet
  Vercel et mettez son adresse complète dans `site.config.js` → `live.endpoint`.
- **Portail Archives** : lors du changement de domaine, mettez à jour `archives.url` puis relancez
  le build. Côté portail, pensez aussi à `NEXTAUTH_URL` et à l'URL de redirection OAuth Discord.
