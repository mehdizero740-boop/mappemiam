// Construit public/en.js à partir des traductions de outils/en/
const fs=require('fs'),D=__dirname+'/en/';
eval(fs.readFileSync(__dirname+'/../public/recettes.js','utf8').replace('const PLATS','globalThis.PLATS'));
const fr=fs.readFileSync(D+'ing_fr.txt','utf8').split('\n'),en=fs.readFileSync(D+'ing_en.txt','utf8').replace(/\n$/,'').split('\n');
if(fr.length!==en.length)throw Error('ingrédients: '+fr.length+' fr / '+en.length+' en');
const ing={};fr.forEach((f,i)=>ing[f]=en[i]);
const plats={},err=[];
for(const f of fs.readdirSync(D).filter(f=>/^en\d+\.json$/.test(f)).sort())Object.assign(plats,JSON.parse(fs.readFileSync(D+f,'utf8')));
for(const[id,x]of Object.entries(plats)){const p=PLATS.find(p=>p.id===id);if(!p){err.push('id inconnu '+id);continue}
 if(x.e.length!==p.eta.length)err.push(id+' étapes '+x.e.length+'/'+p.eta.length);if(!!x.o!==!!p.note)err.push(id+' note');if(!x.n||!x.t)err.push(id+' vide')}
const manque=PLATS.filter(p=>!plats[p.id]).map(p=>p.id),ingManque=[...new Set(PLATS.flatMap(p=>p.ing.map(i=>i[2])))].filter(n=>!(n in ing));
const dn=new Intl.DisplayNames(['en'],{type:'region'}),FIX={PS:'Palestine',CD:'DR Congo',CG:'Republic of the Congo',TR:'Turkey',BA:'Bosnia and Herzegovina',ST:'São Tomé and Príncipe',CI:'Ivory Coast',TT:'Trinidad and Tobago',KN:'Saint Kitts and Nevis',LC:'Saint Lucia',VC:'Saint Vincent and the Grenadines',AG:'Antigua and Barbuda',CZ:'Czech Republic',VA:'Vatican City',FM:'Micronesia',MM:'Myanmar'};
const pays={};for(const p of PLATS)pays[p.iso]=FIX[p.iso]||dn.of(p.iso);
fs.writeFileSync(__dirname+'/../public/en.js','/* Mappemiam en anglais */\nconst EN='+JSON.stringify({pays,ing,plats})+';\n');
console.log('anglais:',Object.keys(plats).length,'plats traduits,',manque.length,'manquants,',ingManque.length,'ingrédients manquants',err.length?'ERREURS '+err.join('; '):'ok');
if(err.length)process.exit(1);
