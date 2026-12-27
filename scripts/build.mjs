#!/usr/bin/env node
/**
 * Mini-générateur statique d'Area-96 (aucune dépendance).
 *
 *   src/pages/*.html     → pages (bloc <!--meta {...}--> en tête)
 *   src/partials/*.html  → morceaux partagés, inclus avec {{> nom}}
 *   src/data/*.json      → contenus éditables (départements, mises à jour)
 *   src/public/**        → copiés tels quels dans dist/
 *   site.config.js       → liens et réglages centraux
 *
 * Syntaxe des gabarits :
 *   {{ chemin.vers.valeur }}  valeur échappée (HTML)
 *   {{# nom }}                bloc HTML généré (non échappé)
 *   {{> partial }}            inclusion d'un partial
 *
 * URL publique : SITE_URL (variable d'environnement) sinon, sur Vercel,
 * l'URL de production détectée automatiquement. Sans URL, le site reste
 * fonctionnel (chemins relatifs) mais les aperçus Discord n'auront pas
 * d'image.
 */
import { readFile, writeFile, readdir, mkdir, rm, cp } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const DIST = join(ROOT, 'dist');

const config = (await import(pathToFileURL(join(ROOT, 'site.config.js')))).default;
const departments = JSON.parse(await readFile(join(SRC, 'data/departments.json'), 'utf8'));
const updates = JSON.parse(await readFile(join(SRC, 'data/updates.json'), 'utf8'))
  .sort((a, b) => b.date.localeCompare(a.date));
const events = JSON.parse(await readFile(join(SRC, 'data/events.json'), 'utf8'))
  .sort((a, b) => a.start.localeCompare(b.start));
const faq = JSON.parse(await readFile(join(SRC, 'data/faq.json'), 'utf8'));
const lexique = JSON.parse(await readFile(join(SRC, 'data/lexique.json'), 'utf8'));

/* ---------- URL du site ---------- */
function resolveSiteUrl() {
  const env = process.env;
  let url = env.SITE_URL;
  if (!url && env.VERCEL_ENV === 'production' && env.VERCEL_PROJECT_PRODUCTION_URL) {
    url = `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (!url && env.VERCEL_URL) url = `https://${env.VERCEL_URL}`;
  return (url || '').replace(/\/+$/, '');
}
const siteUrl = resolveSiteUrl();
if (!siteUrl) {
  console.warn('⚠  SITE_URL non défini : URLs canoniques et Open Graph laissées relatives.');
}
const abs = (p) => (siteUrl ? `${siteUrl}/${p.replace(/^\/+/, '')}` : p);

/* ---------- utilitaires ---------- */
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const get = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
const hash = (buf) => createHash('sha1').update(buf).digest('hex').slice(0, 8);
const frDate = (iso) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' });

// Les dates d'événements sont écrites en heure de Paris (« 2027-01-16T21:00 »).
function parisDate(local) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) {
    throw new Error(`Date d'événement invalide : « ${local} » (attendu : AAAA-MM-JJTHH:MM)`);
  }
  const utc = new Date(`${local}:00Z`);
  const paris = new Date(`${utc.toLocaleString('sv-SE', { timeZone: 'Europe/Paris' }).replace(' ', 'T')}Z`);
  return new Date(utc.getTime() - (paris.getTime() - utc.getTime()));
}
const frDateTime = (date) =>
  date.toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });

const partials = {};
for (const f of await readdir(join(SRC, 'partials'))) {
  partials[f.replace(/\.html$/, '')] = await readFile(join(SRC, 'partials', f), 'utf8');
}

function render(tpl, ctx, depth = 0) {
  if (depth > 10) throw new Error('Inclusion de partials trop profonde');
  return tpl
    .replace(/\{\{\s*>\s*([\w-]+)\s*\}\}/g, (_, n) => {
      if (!(n in partials)) throw new Error(`Partial inconnu : ${n}`);
      return render(partials[n], ctx, depth + 1);
    })
    .replace(/\{\{\s*#\s*([\w.]+)\s*\}\}/g, (_, k) => {
      const v = get(ctx.blocks, k);
      if (v === undefined) throw new Error(`Bloc inconnu : ${k}`);
      return v;
    })
    .replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, k) => {
      const v = get(ctx, k);
      if (v === undefined) throw new Error(`Variable inconnue : ${k}`);
      return esc(v);
    });
}

/* ---------- icônes ---------- */
const icon = {
  discord:
    '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.6 5.3A17 17 0 0 0 15.4 4l-.5 1.1a15.7 15.7 0 0 0-5.8 0L8.6 4a17 17 0 0 0-4.2 1.3C1.8 9.3 1 13.2 1.4 17a17 17 0 0 0 5.2 2.6l1.1-1.8c-.6-.2-1.2-.5-1.7-.8l.4-.3a12 12 0 0 0 11.2 0l.4.3c-.5.3-1.1.6-1.7.8l1.1 1.8a17 17 0 0 0 5.2-2.6c.4-4.4-.7-8.3-3-11.7ZM8.7 14.8c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1-.8 2.1-1.9 2.1Zm6.6 0c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1-.8 2.1-1.9 2.1Z"/></svg>',
  play:
    '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5.2 2 2 14.6 18.8 22 22 9.4 5.2 2Zm8.6 12.9-4.6-1.2 1.2-4.6 4.6 1.2-1.2 4.6Z"/></svg>',
  arrow: '<svg class="ico ico-s" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  lock:
    '<svg class="ico ico-lock" viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10.5" rx="1.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2.5"/></svg>',
};

/* ---------- blocs générés ---------- */
const NAV = [
  ['index.html', 'Accueil', 'index'],
  ['informations.html', 'Le Site-96', 'informations'],
  ['regles.html', 'Règlement', 'regles'],
  ['archives.html', 'Archives', 'archives'],
  ['communaute.html', 'Communauté', 'communaute'],
  ['aide.html', 'Aide', 'aide'],
];

const ext = 'target="_blank" rel="noopener noreferrer"';

function btnRoblox(extra = '') {
  return config.links.roblox
    ? `<a class="btn btn-primary ${extra}" href="${esc(config.links.roblox)}" ${ext}>${icon.play}<span>Rejoindre le jeu</span></a>`
    : `<span class="btn btn-primary is-disabled ${extra}" aria-disabled="true" title="Le lien du jeu sera publié prochainement">${icon.play}<span>Jeu bientôt disponible</span></span>`;
}
function btnDiscord(extra = '') {
  return `<a class="btn btn-discord ${extra}" href="${esc(config.links.discord)}" ${ext}>${icon.discord}<span>Rejoindre le Discord</span></a>`;
}

/* ---------- Portail Archives ---------- */
const archives = config.archives ?? {};
const archivesUrl = String(archives.url ?? '').trim();
// URL absolue (autre domaine / sous-domaine) → nouvel onglet ; chemin → même onglet.
const archivesExternal = /^(https?:)?\/\//i.test(archivesUrl);
const archivesAttrs = archivesUrl
  ? `href="${esc(archivesUrl)}"${archivesExternal ? ` ${ext}` : ''}`
  : '';
const newTabHint = archivesExternal ? '<span class="sr"> (nouvel onglet)</span>' : '';

function btnArchives(extra = '', label = 'Accéder aux Archives') {
  return archivesUrl
    ? `<a class="btn btn-archives ${extra}" ${archivesAttrs}>${icon.lock}<span>${label}</span>${newTabHint}</a>`
    : `<span class="btn btn-archives is-disabled ${extra}" aria-disabled="true" title="Le portail Archives sera ouvert prochainement">${icon.lock}<span>Portail bientôt disponible</span></span>`;
}


const STATUS_LABEL = { ok: 'NOMINAL', warn: 'VIGILANCE', alert: 'BRÈCHE' };
const status = config.status;
const statusBlock = `<div class="status status-${esc(status.level)}" role="status">
  <span class="status-led" aria-hidden="true"></span>
  <span class="status-k">Statut du site</span><span class="status-v">${esc(status.site)}</span>
  <span class="status-sep" aria-hidden="true">//</span>
  <span class="status-v">${esc(status.containment)}</span>
  <span class="status-code" aria-hidden="true">[${STATUS_LABEL[status.level] ?? '—'}]</span>
</div>`;

/* ---------- Compteurs en direct ----------
   Masqués par défaut ; site.js les affiche quand il a reçu un vrai chiffre. */
const liveBlock = config.live.endpoint
  ? `<ul class="live" data-live="${esc(config.live.endpoint)}" hidden>
  <li data-live-key="players" hidden><span class="live-led" aria-hidden="true"></span><strong></strong> <span data-one="joueur en jeu" data-many="joueurs en jeu"></span></li>
  <li data-live-key="discordOnline" hidden><span class="live-led live-led-discord" aria-hidden="true"></span><strong></strong> <span data-one="membre connecté sur Discord" data-many="membres connectés sur Discord"></span></li>
</ul>`
  : '';

/* ---------- Recrutements ----------
   "recruitment" dans departments.json : "open", "closed", ou null (rien d'affiché). */
const RECRUITMENT = { open: 'Recrutement ouvert', closed: 'Recrutement fermé' };
function recruitmentBadge(d) {
  if (d.recruitment == null) return '';
  if (!RECRUITMENT[d.recruitment]) throw new Error(`Recrutement invalide pour ${d.id} : « ${d.recruitment} »`);
  return `<span class="recruit recruit-${d.recruitment}">${RECRUITMENT[d.recruitment]}</span>`;
}

const departmentsBlock = departments
  .map(
    (d, i) => `<details class="dossier reveal" id="${esc(d.id)}"${i === 0 ? ' open' : ''}>
  <summary>
    <span class="dossier-code">${esc(d.code)}</span>
    <span class="dossier-name">${esc(d.name)}</span>
    ${recruitmentBadge(d)}
    <span class="dossier-toggle" aria-hidden="true"></span>
  </summary>
  <div class="dossier-body">
    <p class="dossier-lead">${esc(d.description)}</p>
    <div class="dossier-cols">
      <div><h3 class="label">Missions</h3><ul class="ticks">${d.missions.map((m) => `<li>${esc(m)}</li>`).join('')}</ul></div>
      <div><h3 class="label">Grades</h3><p class="mono">${d.ranks.map(esc).join(' › ')}</p>
      <h3 class="label">Accès</h3><p>${esc(d.access)}</p></div>
    </div>
  </div>
</details>`,
  )
  .join('\n');

const departmentsTeaser = departments
  .map(
    (d) => `<a class="card card-link reveal" href="informations.html#${esc(d.id)}">
  <span class="card-top"><span class="mono muted">${esc(d.code)}</span>${recruitmentBadge(d)}</span>
  <h3>${esc(d.name)}</h3><p>${esc(d.short)}</p>
  <span class="card-more">Ouvrir le dossier ${icon.arrow}</span>
</a>`,
  )
  .join('\n');

const TAG_CLASS = { Ajout: 'add', Modification: 'mod', Correction: 'fix', Événement: 'evt', 'À venir': 'next' };
const renderUpdate = (u, compact = false) => `<article class="log reveal" id="${esc(u.id)}">
  <header class="log-head">
    <span class="log-ver">${esc(u.version)}</span>
    <time datetime="${esc(u.date)}">${frDate(u.date)}</time>
    <span class="log-scope">${esc(u.scope)}</span>
  </header>
  <h3>${esc(u.title)}</h3>
  <ul class="log-list">${(compact ? u.changes.slice(0, 3) : u.changes)
    .map((c) => `<li><span class="tag tag-${TAG_CLASS[c.type] ?? 'mod'}">${esc(c.type)}</span>${esc(c.text)}</li>`)
    .join('')}</ul>${compact ? `<a class="more" href="archives.html#${esc(u.id)}">Lire le journal complet ${icon.arrow}</a>` : ''}
</article>`;

/* ---------- événements ----------
   site.js retire les événements terminés entre deux mises en ligne. */
const eventsBlock = `<div class="grid grid-2" data-events>
${events
  .map((e) => {
    const start = parisDate(e.start);
    const end = e.end ? parisDate(e.end) : new Date(start.getTime() + 2 * 3600 * 1000);
    if (end <= start) throw new Error(`Événement « ${e.title} » : la fin précède le début`);
    return `<article class="card" data-end="${end.toISOString()}">
  <span class="card-top"><time class="mono event-date" datetime="${start.toISOString()}">${frDateTime(start)}</time></span>
  <h3>${esc(e.title)}</h3><p>${esc(e.description)}</p>
</article>`;
  })
  .join('\n')}
</div>
<p class="muted" data-events-empty${events.length ? ' hidden' : ''}>Aucun événement programmé pour le moment. Les prochains seront annoncés ici et sur le Discord.</p>`;

/* ---------- aide ---------- */
const faqBlock = faq
  .map(
    (f) => `<details class="dossier reveal" id="${esc(f.id)}">
  <summary><h3 class="faq-q">${esc(f.question)}</h3><span class="dossier-toggle" aria-hidden="true"></span></summary>
  <div class="dossier-body"><p class="dossier-lead">${esc(f.answer)}</p>${
    f.link ? `<a class="more" href="${esc(f.link.href)}">${esc(f.link.label)} ${icon.arrow}</a>` : ''
  }</div>
</details>`,
  )
  .join('\n');

const lexiqueBlock = lexique
  .map(
    (g) => `<div class="reveal"><h3 class="label">${esc(g.group)}</h3><dl>${g.terms
      .map((t) => `<div><dt>${esc(t.term)}</dt><dd>${esc(t.definition)}</dd></div>`)
      .join('')}</dl></div>`,
  )
  .join('\n');

/* ---------- construction ---------- */
await rm(DIST, { recursive: true, force: true });
await mkdir(DIST, { recursive: true });
await cp(join(SRC, 'public'), DIST, { recursive: true });

const assetV = {
  css: hash(await readFile(join(SRC, 'public/assets/css/style.css'))),
  js: hash(await readFile(join(SRC, 'public/assets/js/site.js'))),
};

const pages = (await readdir(join(SRC, 'pages'))).filter((f) => f.endsWith('.html'));
const sitemap = [];
// Image d'aperçu propre à une page : assets/img/og/<page>.jpg (voir scripts/og.mjs).
const ogImages = new Set(await readdir(join(SRC, 'public/assets/img/og')));

for (const file of pages) {
  const raw = await readFile(join(SRC, 'pages', file), 'utf8');
  const m = raw.match(/^\s*<!--meta\s*([\s\S]*?)-->/);
  if (!m) throw new Error(`Bloc <!--meta--> manquant dans ${file}`);
  const meta = JSON.parse(m[1]);
  const body = raw.slice(m[0].length);
  const path = file === 'index.html' ? '' : file;
  const ogName = file.replace(/\.html$/, '.jpg');
  const ogImage = abs(ogImages.has(ogName) ? `assets/img/og/${ogName}` : 'assets/img/og-image.jpg');
  const fullTitle = meta.title ? `${meta.title} — ${config.fullName}` : config.fullName;

  const ctx = {
    site: config,
    siteUrl,
    assetV,
    year: new Date().getFullYear(),
    page: {
      bodyClass: '',
      ...meta,
      file,
      fullTitle,
      robots: meta.noindex ? 'noindex' : 'index,follow',
    },
    blocks: {
      nav: NAV.map(
        ([href, label, id]) =>
          `<a href="${href}"${id === meta.nav ? ' aria-current="page"' : ''}>${label}</a>`,
      ).join(''),
      base: meta.base ? '<base href="/">' : '',
      canonicalTag: siteUrl && !meta.noindex ? `<link rel="canonical" href="${esc(abs(path))}">` : '',
      absoluteMeta: siteUrl
        ? [
            `<meta property="og:url" content="${esc(abs(path) || `${siteUrl}/`)}">`,
            `<meta property="og:image" content="${esc(ogImage)}">`,
            '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">',
            `<meta property="og:image:alt" content="${esc(fullTitle)}">`,
            `<meta name="twitter:image" content="${esc(ogImage)}">`,
          ].join('\n')
        : '',
      btnRoblox: btnRoblox(),
      btnDiscord: btnDiscord(),
      btnDiscordSm: btnDiscord('btn-sm'),
      btnArchives: btnArchives(),
      archivesLink: archivesUrl ? `<a ${archivesAttrs}>Portail Archives${newTabHint}</a>` : '',
      status: statusBlock,
      live: liveBlock,
      events: eventsBlock,
      faq: faqBlock,
      lexique: lexiqueBlock,
      departments: departmentsBlock,
      departmentsTeaser,
      updates: updates.map((u) => renderUpdate(u)).join('\n'),
      updatesLatest: updates.slice(0, 2).map((u) => renderUpdate(u, true)).join('\n'),
      robloxGroup: config.links.robloxGroup
        ? `<a href="${esc(config.links.robloxGroup)}" ${ext}>Groupe Roblox</a>`
        : '',
      icon,
    },
  };

  const html = render(partials.layout.replace('{{# content }}', () => body), ctx);
  await writeFile(join(DIST, file), html);
  if (!meta.noindex) sitemap.push({ path, priority: path ? '0.7' : '1.0' });
  console.log(`✓ ${file}`);
}

/* ---------- robots.txt & sitemap.xml ---------- */
const today = new Date().toISOString().slice(0, 10);
if (siteUrl) {
  await writeFile(
    join(DIST, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap
      .map((s) => `  <url><loc>${esc(abs(s.path) || `${siteUrl}/`)}</loc><lastmod>${today}</lastmod><priority>${s.priority}</priority></url>`)
      .join('\n')}\n</urlset>\n`,
  );
}
await writeFile(
  join(DIST, 'robots.txt'),
  `User-agent: *\nAllow: /\n${siteUrl ? `\nSitemap: ${siteUrl}/sitemap.xml\n` : ''}`,
);

console.log(`\nSite généré dans dist/ ${siteUrl ? `pour ${siteUrl}` : '(sans URL absolue)'}`);
