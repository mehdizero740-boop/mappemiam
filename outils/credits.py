# Génère public/credits.html à partir de public/recettes.js
import json,subprocess,html,urllib.parse,os
R=os.path.join(os.path.dirname(__file__),'..','public')
js="const fs=require('fs');eval(fs.readFileSync('%s/recettes.js','utf8').replace('const PLATS','globalThis.PLATS'));console.log(JSON.stringify(PLATS.map(p=>[p.id,p.nom,p.pays,p.credit])))"%R
P=json.loads(subprocess.check_output(['node','-e',js]))
P.sort(key=lambda x:(x[2],x[1]))
rows=[];ia=[]
for i,nom,pays,c in P:
    a,lic,src=c
    if not src: ia.append(f'{html.escape(nom)} ({html.escape(pays)})');continue
    url=src if src.startswith('http') else 'https://commons.wikimedia.org/wiki/File:'+urllib.parse.quote(src)
    rows.append(f'<li><a href="/#{i}">{html.escape(nom)}</a> ({html.escape(pays)}) : {html.escape(a)}, {html.escape(lic)}, <a href="{url}" rel="noopener">original</a></li>')
out=f'''<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Crédits photos – Mappemiam</title><meta name="robots" content="noindex">
<style>body{{font:15px/1.5 system-ui,sans-serif;max-width:760px;margin:0 auto;padding:20px;color:#222}}a{{color:#b4532a}}li{{margin:4px 0}}h1{{font-size:22px}}p{{color:#555}}</style></head><body>
<p><a href="/">← Retour à Mappemiam</a></p><h1>Crédits photos</h1>
<p>Les photos viennent de Wikimedia Commons et de Flickr, sous licences libres. Elles ont été recadrées. Voici l’auteur et la licence de chacune.</p>
<ul>{"".join(rows)}</ul>
<h2 style="font-size:18px">Illustrations</h2><p>Images générées par IA, fournies par Mehdi : {", ".join(ia)}.</p>
</body></html>'''
open(os.path.join(R,'credits.html'),'w',encoding='utf8').write(out)
print(len(rows),'crédits,',len(ia),'illustrations')
