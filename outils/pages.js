// Génère les pages statiques lisibles par Google :
//   public/p/<id>/index.html  une vraie page recette par plat (photo, ingrédients, étapes, données Recipe)
//   public/p/index.html       la liste de tous les plats, par pays
//   public/en/p/...           les mêmes pages en anglais (si public/en.js existe)
//   public/sitemap.xml et public/robots.txt
// À relancer après chaque changement de plats : node outils/pages.js
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', 'public');
const SITE = 'https://mappemiam.mehdizero740.workers.dev';
eval(fs.readFileSync(path.join(R, 'recettes.js'), 'utf8').replace('const PLATS', 'globalThis.PLATS'));

const e = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const duree = m => m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : '');
const iso8601 = m => 'PT' + (m >= 60 ? Math.floor(m / 60) + 'H' : '') + (m % 60 ? (m % 60) + 'M' : '');
const CSS = `:root{color-scheme:light dark;--bg:light-dark(#f6bd1b,#2b0f2e);--ink:light-dark(#2b0f2e,#fff1cf);--page:light-dark(#fffaf0,#1c0a1e);--mut:light-dark(#6b5560,#cbb9a8);--red:light-dark(#b4232c,#f6bd1b);--redink:light-dark(#fff,#2b0f2e)}
*{box-sizing:border-box}body{margin:0;background:var(--page);color:var(--ink);font:17px/1.6 system-ui,sans-serif}
header{background:var(--bg)}header div,main,footer{max-width:760px;margin:auto;padding:14px 18px}header div{display:flex;justify-content:space-between;align-items:center}header a{font:800 22px system-ui;text-decoration:none;color:var(--ink)}header a.l{font:600 15px system-ui;text-decoration:underline}
h1{font-size:clamp(30px,7vw,44px);line-height:1.1;margin:6px 0 10px}h2{margin:28px 0 8px}a{color:inherit}
img{display:block;width:100%;max-height:480px;object-fit:cover;border-radius:16px}.pays{font-weight:700;color:var(--mut)}.info{color:var(--mut)}
.b{display:inline-block;margin:18px 0 4px;padding:12px 22px;border-radius:99px;background:var(--red);color:var(--redink);font-weight:700;text-decoration:none}
ol li,ul li{margin:6px 0}footer{color:var(--mut);font-size:14px;padding-bottom:40px}`;

/* Données anglaises (outils/anglais.js produit public/en.js) */
let EN = null;
try { eval(fs.readFileSync(path.join(R, 'en.js'), 'utf8').replace('const EN', 'EN')); } catch { }
const UEN = { 'c. à s.': ['tbsp', 'tbsp'], 'c. à c.': ['tsp', 'tsp'], bouquet: ['bunch', 'bunches'], bouquets: ['bunch', 'bunches'], botte: ['bunch', 'bunches'], tranches: ['slice', 'slices'], dose: ['sachet', 'sachets'] };

const LANGS = {
  fr: { pre: '', NIV: ['', 'Facile', 'Moyen', 'Pour un jour de repos'], veg: ' · Végétarien', porc: ' · Contient du porc', pour4: ' · pour 4 personnes', yield: '4 personnes',
    titre: p => `${p.nom}, recette traditionnelle (${p.pays}) · Mappemiam`, cuisiner: 'Cuisiner avec Mappemiam (portions, minuteur)', ing: 'Ingrédients', prep: 'Préparation',
    autres: n => `Autres plats : ${n}`, pied: '<a href="/p/">Tous les plats</a> · <a href="/credits.html">Crédits photos</a> · <a href="/">Ouvrir la carte du monde</a>',
    autreLang: ['/en', 'English'], tousT: 'Tous les plats du monde, pays par pays · Mappemiam', tousD: (n, c) => `${n} recettes traditionnelles de ${c} pays, en français, avec photo, ingrédients et étapes.`,
    tousH: (n, c) => `<h1>Tous les plats du monde</h1><p>${n} recettes de ${c} pays.</p>`, app: '/', desc: t => t.split(/(?<=\.) (?=La photo|Sur la photo)/)[0], dec: ',' },
  en: { pre: '/en', NIV: ['', 'Easy', 'Medium', 'For a day off'], veg: ' · Vegetarian', porc: ' · Contains pork', pour4: ' · serves 4', yield: '4 servings',
    titre: p => `${p.nom}, traditional recipe (${p.pays}) · Mappemiam`, cuisiner: 'Cook it with Mappemiam (servings, timer)', ing: 'Ingredients', prep: 'Method',
    autres: n => `More dishes from ${n}`, pied: '<a href="/en/p/">All dishes</a> · <a href="/credits.html">Photo credits</a> · <a href="/?lang=en">Open the world map</a>',
    autreLang: ['', 'Français'], tousT: 'All the world’s dishes, country by country · Mappemiam', tousD: (n, c) => `${n} traditional recipes from ${c} countries, with photos, ingredients and steps.`,
    tousH: (n, c) => `<h1>All the world’s dishes</h1><p>${n} recipes from ${c} countries.</p>`, app: '/?lang=en', desc: t => t.split(/(?<=\.) (?=The photo|In the photo)/)[0], dec: '.' }
};

const today = new Date().toISOString().slice(0, 10), urls = [`${SITE}/`];
const traduire = p => { const x = EN.plats[p.id] || {}; return { ...p, pays: EN.pays[p.iso] || p.pays, nom: x.n || p.nom, txt: x.t || p.txt, eta: x.e || p.eta, note: x.o, ing: p.ing.map(([q, u, n]) => [q, u, EN.ing[n] || n]) }; };

for (const [lg, L] of Object.entries(LANGS)) {
  if (lg === 'en' && !EN) continue;
  const liste = lg === 'en' ? PLATS.map(traduire) : PLATS;
  const nombre = n => { const a = Math.floor(n), f = n - a, g = { .25: '¼', .5: '½', .75: '¾' }[f]; return g ? (a || '') + g : String(Math.round(n * 10) / 10).replace('.', L.dec); };
  const qte = ([q, u, n]) => {
    if (!q) return n[0].toUpperCase() + n.slice(1);
    let v = q; if (u === 'g' && v >= 1000) return `${String(v / 1000).replace('.', L.dec)} kg ${n}`;
    if (lg === 'en' && u === 'cl') { v = v * 10; return `${v >= 1000 ? v / 1000 + ' l' : v + ' ml'} ${n}`; }
    if (lg === 'en' && UEN[u]) u = UEN[u][v > 1 ? 1 : 0]; else u = u.replace(/^(bouquet|tranche|dose|botte)s?$/, (_, m) => m + (v >= 2 ? 's' : ''));
    return `${nombre(v)}${u ? ' ' + u : ''} ${n}`;
  };
  const page = (title, description, canon, alt, body, extraHead = '') => `<!doctype html><html lang="${lg}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(title)}</title><meta name="description" content="${e(description)}"><link rel="canonical" href="${canon}">${EN ? `
<link rel="alternate" hreflang="${lg}" href="${canon}"><link rel="alternate" hreflang="${lg === 'fr' ? 'en' : 'fr'}" href="${alt}">` : ''}
<link rel="icon" href="/icone-192.png"><meta name="theme-color" content="#f6bd1b">${extraHead}
<style>${CSS}</style></head><body><header><div><a href="${L.app}">Mappemiam</a>${EN ? `<a class="l" href="${alt.replace(SITE, '')}" hreflang="${lg === 'fr' ? 'en' : 'fr'}">${L.autreLang[1]}</a>` : ''}</div></header><main>${body}</main>
<footer>${L.pied}</footer></body></html>`;
  const autreURL = u => SITE + LANGS[lg === 'fr' ? 'en' : 'fr'].pre + u;
  const parPays = {};
  for (const p of liste) (parPays[p.pays] = parPays[p.pays] || []).push(p);
  for (const p of liste) {
    const url = `${SITE}${L.pre}/p/${p.id}/`, t = `${p.nom} (${p.pays})`, d = L.desc(p.txt);
    const ld = {
      '@context': 'https://schema.org', '@type': 'Recipe', name: p.nom, description: d, image: [`${SITE}/photos/${p.id}.jpg`], inLanguage: lg,
      recipeCuisine: p.pays, totalTime: iso8601(p.min), recipeYield: L.yield,
      recipeIngredient: p.ing.map(qte), recipeInstructions: p.eta.map(x => ({ '@type': 'HowToStep', text: x })),
      ...(p.tags.includes('veg') ? { suitableForDiet: 'https://schema.org/VegetarianDiet' } : {})
    };
    const autres = parPays[p.pays].filter(x => x.id !== p.id);
    const head = `<meta property="og:type" content="article"><meta property="og:site_name" content="Mappemiam"><meta property="og:title" content="${e(t)}"><meta property="og:description" content="${e(d)}">
<meta property="og:image" content="${SITE}/photos/${p.id}.jpg"><meta property="og:url" content="${url}"><meta property="og:locale" content="${lg === 'fr' ? 'fr_FR' : 'en_GB'}"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`;
    const body = `<img src="/photos/${p.id}.jpg" alt="${e(p.nom)}" width="1000" height="800">
<p class="pays">${e(p.pays)}</p><h1>${e(p.nom)}</h1>
<p class="info">${duree(p.min)} · ${L.NIV[p.niv]}${p.tags.includes('veg') ? L.veg : ''}${p.tags.includes('porc') ? L.porc : ''}${L.pour4}</p>
<p>${e(d)}</p><a class="b" href="${L.app}#${p.id}">${L.cuisiner}</a>
<h2>${L.ing}</h2><ul>${p.ing.map(i => `<li>${e(qte(i))}</li>`).join('')}</ul>
<h2>${L.prep}</h2><ol>${p.eta.map(x => `<li>${e(x)}</li>`).join('')}</ol>
${autres.length ? `<h2>${e(L.autres(p.pays))}</h2><ul>${autres.map(x => `<li><a href="${L.pre}/p/${x.id}/">${e(x.nom)}</a></li>`).join('')}</ul>` : ''}`;
    const dir = path.join(R, L.pre.slice(1), 'p', p.id); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), page(L.titre(p), d, url, autreURL(`/p/${p.id}/`), body, head));
    urls.push(url);
  }
  const pays = Object.keys(parPays).sort((a, b) => a.localeCompare(b, lg));
  fs.writeFileSync(path.join(R, L.pre.slice(1), 'p', 'index.html'), page(L.tousT, L.tousD(liste.length, pays.length), `${SITE}${L.pre}/p/`, autreURL('/p/'),
    L.tousH(liste.length, pays.length) +
    pays.map(n => `<h2>${e(n)}</h2><ul>${parPays[n].map(x => `<li><a href="${L.pre}/p/${x.id}/">${e(x.nom)}</a></li>`).join('')}</ul>`).join('')));
  urls.push(`${SITE}${L.pre}/p/`);
  console.log(lg, liste.length, 'pages recette,', pays.length, 'pays');
}

fs.writeFileSync(path.join(R, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map(u => `<url><loc>${u}</loc><lastmod>${today}</lastmod></url>`).join('\n') + '\n</urlset>\n');
fs.writeFileSync(path.join(R, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
