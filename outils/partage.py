# Génère public/p/<id>/index.html : une page d'aperçu (photo, titre) pour chaque plat, qui renvoie vers /#<id>.
# À relancer après chaque ajout de plats : python3 outils/partage.py
import re,os,html,shutil,json
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));SITE='https://mappemiam.mehdizero740.workers.dev'
s=open(f'{R}/public/recettes.js',encoding='utf8').read()
pays={}
for b in re.split(r"\n(?=\{id:')",s):
    m=re.match(r"\{id:'([^']+)',iso:'([A-Z]+)'",b)
    if not m:continue
    i,iso=m.groups();pm=re.search(r"pays:'([^']+)'",b)
    if pm:pays[iso]=pm[1]
    nom=re.search(r"nom:'((?:[^'\\]|\\.)*)'",b)[1].replace("\\'","'");txt=re.search(r'txt:"((?:[^"\\]|\\.)*)"',b)[1]
    txt=re.split(r'(?<=\.) (?=La photo)',txt)[0]
    out=f'{R}/public/p/{i}';os.makedirs(out,exist_ok=True);e=html.escape;t=f'{nom} ({pays[iso]})'
    open(f'{out}/index.html','w',encoding='utf8').write(f'''<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(t)} · Mappemiam</title><meta name="description" content="{e(txt)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="Mappemiam"><meta property="og:title" content="{e(t)}"><meta property="og:description" content="{e(txt)}">
<meta property="og:image" content="{SITE}/photos/{i}.jpg"><meta property="og:url" content="{SITE}/p/{i}/"><meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="{SITE}/#{i}"><meta http-equiv="refresh" content="0;url=/#{i}"><script>location.replace('/#{i}')</script></head>
<body style="font-family:system-ui;padding:24px"><a href="/#{i}">Voir la recette : {e(t)}</a></body></html>''')
print(len(os.listdir(f'{R}/public/p')),'pages')
