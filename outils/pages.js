// Génère les pages statiques lisibles par Google :
//   public/p/<id>/index.html  une vraie page recette par plat (photo, ingrédients, étapes, données Recipe)
//   public/p/index.html       la liste de tous les plats, par pays
//   public/sitemap.xml et public/robots.txt
// À relancer après chaque changement de plats : node outils/pages.js
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', 'public');
const SITE = 'https://mappemiam.mehdizero740.workers.dev';
eval(fs.readFileSync(path.join(R, 'recettes.js'), 'utf8').replace('const PLATS', 'globalThis.PLATS'));

const e = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const NIV = ['', 'Facile', 'Moyen', 'Pour un jour de repos'];
const duree = m => m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : '');
const nombre = n => { const a = Math.floor(n), f = n - a, g = { .25: '¼', .5: '½', .75: '¾' }[f]; return g ? (a || '') + g : String(Math.round(n * 10) / 10).replace('.', ','); };
const qte = ([q, u, n]) => {
  if (!q) return n[0].toUpperCase() + n.slice(1);
  let v = q; if (u === 'g' && v >= 1000) return `${String(v / 1000).replace('.', ',')} kg ${n}`;
  u = u.replace(/^(bouquet|tranche|dose|botte)s?$/, (_, m) => m + (v >= 2 ? 's' : ''));
  return `${nombre(v)}${u ? ' ' + u : ''} ${n}`;
};
const iso8601 = m => 'PT' + (m >= 60 ? Math.floor(m / 60) + 'H' : '') + (m % 60 ? (m % 60) + 'M' : '');
const desc = p => p.txt.split(/(?<=\.) (?=La photo|Sur la photo)/)[0];

const CSS = `:root{color-scheme:light dark;--bg:light-dark(#f6bd1b,#2b0f2e);--ink:light-dark(#2b0f2e,#fff1cf);--page:light-dark(#fffaf0,#1c0a1e);--mut:light-dark(#6b5560,#cbb9a8);--red:light-dark(#b4232c,#f6bd1b);--redink:light-dark(#fff,#2b0f2e)}
*{box-sizing:border-box}body{margin:0;background:var(--page);color:var(--ink);font:17px/1.6 system-ui,sans-serif}
header{background:var(--bg)}header div,main,footer{max-width:760px;margin:auto;padding:14px 18px}header a{font:800 22px system-ui;text-decoration:none;color:var(--ink)}
h1{font-size:clamp(30px,7vw,44px);line-height:1.1;margin:6px 0 10px}h2{margin:28px 0 8px}a{color:inherit}
img{display:block;width:100%;max-height:480px;object-fit:cover;border-radius:16px}.pays{font-weight:700;color:var(--mut)}.info{color:var(--mut)}
.b{display:inline-block;margin:18px 0 4px;padding:12px 22px;border-radius:99px;background:var(--red);color:var(--redink);font-weight:700;text-decoration:none}
ol li,ul li{margin:6px 0}footer{color:var(--mut);font-size:14px;padding-bottom:40px}`;

const page = (title, description, canon, body, extraHead = '') => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(title)}</title><meta name="description" content="${e(description)}"><link rel="canonical" href="${canon}">
<link rel="icon" href="/icone-192.png"><meta name="theme-color" content="#f6bd1b">${extraHead}
<style>${CSS}</style></head><body><header><div><a href="/">Mappemiam</a></div></header><main>${body}</main>
<footer><a href="/p/">Tous les plats</a> · <a href="/credits.html">Crédits photos</a> · <a href="/">Ouvrir la carte du monde</a></footer></body></html>`;

const parPays = {};
for (const p of PLATS) (parPays[p.pays] = parPays[p.pays] || []).push(p);

for (const p of PLATS) {
  const url = `${SITE}/p/${p.id}/`, t = `${p.nom} (${p.pays})`, d = desc(p);
  const titre = `${p.nom}, recette traditionnelle (${p.pays}) · Mappemiam`;
  const ld = {
    '@context': 'https://schema.org', '@type': 'Recipe', name: p.nom, description: d, image: [`${SITE}/photos/${p.id}.jpg`],
    recipeCuisine: p.pays, totalTime: iso8601(p.min), recipeYield: '4 personnes',
    recipeIngredient: p.ing.map(qte), recipeInstructions: p.eta.map(x => ({ '@type': 'HowToStep', text: x })),
    ...(p.tags.includes('veg') ? { suitableForDiet: 'https://schema.org/VegetarianDiet' } : {})
  };
  const autres = parPays[p.pays].filter(x => x.id !== p.id);
  const head = `<meta property="og:type" content="article"><meta property="og:site_name" content="Mappemiam"><meta property="og:title" content="${e(t)}"><meta property="og:description" content="${e(d)}">
<meta property="og:image" content="${SITE}/photos/${p.id}.jpg"><meta property="og:url" content="${url}"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`;
  const body = `<img src="/photos/${p.id}.jpg" alt="${e(p.nom)}" width="1000" height="800">
<p class="pays">${e(p.pays)}</p><h1>${e(p.nom)}</h1>
<p class="info">${duree(p.min)} · ${NIV[p.niv]}${p.tags.includes('veg') ? ' · Végétarien' : ''}${p.tags.includes('porc') ? ' · Contient du porc' : ''} · pour 4 personnes</p>
<p>${e(d)}</p><a class="b" href="/#${p.id}">Cuisiner avec Mappemiam (portions, minuteur)</a>
<h2>Ingrédients</h2><ul>${p.ing.map(i => `<li>${e(qte(i))}</li>`).join('')}</ul>
<h2>Préparation</h2><ol>${p.eta.map(x => `<li>${e(x)}</li>`).join('')}</ol>
${autres.length ? `<h2>Autres plats : ${e(p.pays)}</h2><ul>${autres.map(x => `<li><a href="/p/${x.id}/">${e(x.nom)}</a></li>`).join('')}</ul>` : ''}`;
  const dir = path.join(R, 'p', p.id); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), page(titre, d, url, body, head));
}

const pays = Object.keys(parPays).sort((a, b) => a.localeCompare(b, 'fr'));
fs.writeFileSync(path.join(R, 'p', 'index.html'), page('Tous les plats du monde, pays par pays · Mappemiam',
  `${PLATS.length} recettes traditionnelles de ${pays.length} pays, en français, avec photo, ingrédients et étapes.`, `${SITE}/p/`,
  `<h1>Tous les plats du monde</h1><p>${PLATS.length} recettes de ${pays.length} pays.</p>` +
  pays.map(n => `<h2>${e(n)}</h2><ul>${parPays[n].map(x => `<li><a href="/p/${x.id}/">${e(x.nom)}</a></li>`).join('')}</ul>`).join('')));

const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(R, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  [`${SITE}/`, `${SITE}/p/`, ...PLATS.map(p => `${SITE}/p/${p.id}/`)].map(u => `<url><loc>${u}</loc><lastmod>${today}</lastmod></url>`).join('\n') + '\n</urlset>\n');
fs.writeFileSync(path.join(R, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(PLATS.length, 'pages recette,', pays.length, 'pays');
