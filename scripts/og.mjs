#!/usr/bin/env node
/**
 * Images d'aperçu Discord (1200×630), une par page → src/public/assets/img/og/
 *
 * À relancer seulement après avoir ajouté une page ou changé un titre :
 *   npx --yes --package=playwright -- playwright install chromium   (une seule fois)
 *   npm run og
 * Les images sont enregistrées dans le dépôt : la mise en ligne n'a pas besoin
 * de Playwright.
 */
import { readFile, readdir, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');

const SRC = join(dirname(fileURLToPath(import.meta.url)), '../src');
const ASSETS = join(SRC, 'public/assets');
const OUT = join(ASSETS, 'img/og');

const dataUrl = async (file, type) => `data:${type};base64,${(await readFile(join(ASSETS, file))).toString('base64')}`;
const hero = await dataUrl('img/hero.jpg', 'image/jpeg');
const logo = await dataUrl('img/logo.png', 'image/png');
const bebas = await dataUrl('fonts/bebas-neue-latin-400-normal.woff2', 'font/woff2');
const mono = await dataUrl('fonts/jetbrains-mono-latin-600-normal.woff2', 'font/woff2');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const html = (title) => `<!DOCTYPE html><meta charset="utf-8"><style>
@font-face{font-family:Bebas;src:url(${bebas})}@font-face{font-family:Mono;src:url(${mono})}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;position:relative;overflow:hidden;color:#e9e6df;background:#07080a url(${hero}) right center/auto 112%}
body::before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#07080a 52%,rgba(7,8,10,.7) 60%,transparent 78%)}
main{position:absolute;inset:0;padding:64px 72px;display:flex;flex-direction:column}
.brand{display:flex;align-items:center;gap:22px;font:400 60px/1 Bebas;letter-spacing:.06em}.brand img{width:112px}
h1{font:400 106px/.95 Bebas;letter-spacing:.02em;max-width:640px;margin:auto 0;text-wrap:balance}
h1 span{white-space:nowrap}
p{font:600 24px/1.3 Mono;color:#f2a93b}
</style><main><div class="brand"><img src="${logo}" alt="">AREA-96</div><h1>${esc(title).replace(/\S+-\S+/g, '<span>$&</span>')}</h1><p>SCP Roleplay sur Roblox</p></main>`;

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const file of (await readdir(join(SRC, 'pages'))).filter((f) => f.endsWith('.html'))) {
  const raw = await readFile(join(SRC, 'pages', file), 'utf8');
  const meta = JSON.parse(raw.match(/<!--meta\s*([\s\S]*?)-->/)[1]);
  if (!meta.title || meta.noindex) continue; // l'accueil garde assets/img/og-image.jpg
  await page.setContent(html(meta.title));
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(OUT, file.replace(/\.html$/, '.jpg')), type: 'jpeg', quality: 84 });
  console.log(`✓ og/${file.replace(/\.html$/, '.jpg')}`);
}
await browser.close();
