// Construit le site puis vérifie le résultat : npm test
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const SITE_URL = 'https://exemple.test';
const pages = new Map();
const ids = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));

before(async () => {
  execFileSync(process.execPath, ['scripts/build.mjs'], { cwd: ROOT, env: { ...process.env, SITE_URL } });
  for (const f of (await readdir(DIST)).filter((n) => n.endsWith('.html'))) {
    pages.set(f, await readFile(join(DIST, f), 'utf8'));
  }
});

test('aucun lien interne cassé (pages, ancres, fichiers)', () => {
  const broken = [];
  for (const [file, html] of pages) {
    const body = html.replace(/<svg[\s\S]*?<\/svg>/g, '');
    for (const [, url] of body.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
      if (/^(https?:|\/\/|mailto:)/.test(url) || url === '/') continue;
      const [path, hash] = url.split('#');
      const target = path.split('?')[0] || file;
      if (!existsSync(join(DIST, target))) broken.push(`${file} → ${url}`);
      else if (hash && !ids(pages.get(target)).has(hash)) broken.push(`${file} → ${url} (ancre absente)`);
    }
  }
  assert.deepEqual(broken, []);
});

test('aucun identifiant en double dans une page', () => {
  for (const [file, html] of pages) {
    const all = [...html.replace(/<svg[\s\S]*?<\/svg>/g, '').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(all).size, all.length, file);
  }
});

test("chaque page a un titre, une description et une image d'aperçu qui existe", () => {
  for (const [file, html] of pages) {
    assert.match(html, /<title>[^<]+<\/title>/, file);
    assert.match(html, /<meta name="description" content="[^"]+">/, file);
    const image = html.match(/property="og:image" content="([^"]+)"/)?.[1];
    assert.ok(image?.startsWith(`${SITE_URL}/`), file);
    assert.ok(existsSync(join(DIST, image.slice(SITE_URL.length))), `${file} : ${image}`);
  }
});

test("chaque page publique, sauf l'accueil, a sa propre image d'aperçu", () => {
  for (const [file, html] of pages) {
    if (file === 'index.html' || file === '404.html') continue;
    assert.ok(html.includes(`/assets/img/og/${file.replace('.html', '.jpg')}`), `${file} : lancer « npm run og »`);
  }
});

test('patch notes : dates et types valides', async () => {
  const updates = JSON.parse(await readFile(join(ROOT, 'src/data/updates.json'), 'utf8'));
  for (const u of updates) {
    assert.match(u.date, /^\d{4}-\d{2}-\d{2}$/, u.id);
    for (const c of u.changes) assert.ok(['Ajout', 'Modification', 'Correction', 'Événement', 'À venir'].includes(c.type), `${u.id} : ${c.type}`);
  }
});
