(async()=>{
const $=i=>document.getElementById(i),NB='\u00a0',pc=x=>Math.round(x*100)+NB+'%',fr=(x,d=2)=>x.toFixed(d).replace('.',',').replace('-','−'),num=s=>parseFloat(String(s).replace(',','.')),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const{mat,sum,fit,won}=Model,O=['o1','oN','o2','oO','oU'],STAKE=10,KEY='labo-roma-v1';
let base;try{base=await(await fetch('data.json')).json()}catch(e){$('ti').textContent='Données indisponibles. Vérifie ta connexion, puis rouvre l\'app.';return}
let S={odds:{},abs:{},res:{},bets:[]};try{S={...S,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));return true}catch(e){return false}};
const T=s=>new Date(s+'T12:00').getTime(),gap=(a,b)=>Math.round((T(b)-T(a))/864e5),day=s=>new Date(s+'T12:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'}),now=()=>{const d=new Date;return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const key=f=>f.h+'-'+f.a,isH=f=>f.h=='Roma',FX=base.fixtures;
let D,cur,bets={};
// Les résultats saisis ici s'ajoutent aux données ; un résultat déjà présent dans data.json a priorité.
const build=()=>{D=JSON.parse(JSON.stringify(base));const L=[...FX].sort((a,b)=>a.d<b.d?-1:1);
 for(const f of L){const r=S.res[key(f)];if(!r||base.results[key(f)])continue;const[h,a]=r.s,s=D.seasons.at(-1),us=isH(f)?h:a,th=isH(f)?a:h;
  D.results[key(f)]=r;s.n++;us>th?s.w++:us==th?s.d++:s.l++;s.gf+=us;s.ga+=th;D.teamGoals+=us;D.players.forEach(p=>p.g+=r.p?.[p.n]||0);
  for(const[t,x,y]of[[f.h,h,a],[f.a,a,h]])D.form[t]=[...D.form[t],[x>y?'V':x==y?'N':'D',`${f.h} ${h}-${a} ${f.a}`]].slice(-5);
  if(f.d>D.last[0])D.last=[f.d,'Serie A',isH(f)?f.a:f.h]}
 for(const b of S.bets){const r=D.results[b.k];if(r&&b.w==null){const f=FX.find(x=>key(x)==b.k);b.w=won(b.c,r.s,r.p,isH(f));b.auto=1}}save()};
const next=()=>FX.findIndex(f=>!D.results[key(f)]);
const drawList=()=>{$('fx').innerHTML=FX.map((f,i)=>{const r=D.results[key(f)];return`<option value="${i}">${esc(f.h)} ${r?r.s.join('-'):'–'} ${esc(f.a)}, ${day(f.d)}</option>`}).join('');$('fx').value=cur};
const row=(n,p)=>`<div class="r"><span>${n}</span><div><i style="width:${p*100}%"></i></div><b>${pc(p)}</b><span>${fr(1/p)}</span></div>`;
const context=f=>{const opp=isH(f)?f.a:f.h;
 $('fo').innerHTML=['Roma',opp].map(t=>{const l=D.form[t],p=l.reduce((s,x)=>s+({V:3,N:1,D:0})[x[0]],0);return`<div class="fr"><strong>${esc(t)}</strong> : ${p} points sur 15<div class="fo">${l.map(x=>`<b class="${x[0]}" title="${esc(x[1])}">${x[0]}</b>`).join('')}</div><span class="m">Dernier match connu : ${esc(l.at(-1)[1])}</span></div>`}).join('');
 const all=[base.last,...D.cups,...FX.map(x=>[x.d,'Serie A',isH(x)?x.a:x.h])].sort((a,b)=>a[0]<b[0]?-1:1),pv=all.filter(x=>x[0]<f.d).pop(),nx=all.find(x=>x[0]>f.d),L=[];
 if(pv){const g=gap(pv[0],f.d);L.push(`${g} jours depuis le match précédent (${pv[1]}, ${pv[2]})${pv[1]!='Serie A'&&g<=4?' : fatigue possible':''}.`)}
 if(nx){const g=gap(f.d,nx[0]);L.push(`Match suivant ${g} jours après (${nx[1]}, ${nx[2]})${nx[1]!='Serie A'&&g<=4?' : rotation possible':''}.`)}
 if(D.cups.length&&f.d>D.cups.at(-1)[0])L.push('Les tours suivants en coupes ne sont pas encore connus.');
 L.push(...(D.notes[key(f)]||['Absences : à vérifier avant le match, puis à décocher dans Analyse.']));$('fa').innerHTML=L.map(x=>`<li>${esc(x)}</li>`).join('')};
const verdict=()=>{const b=bets[$('bt').value],o=num($('bo').value);$('bm').textContent='';if(!b)return;if(!(b.p>0)){$('vd').textContent='Ce joueur est noté absent.';return}if(!(o>1)){$('vd').textContent=`Cote juste : ${fr(1/b.p)}. Entre la cote proposée.`;return}const e=b.p*o-1;$('vd').textContent=`Cote juste : ${fr(1/b.p)}. `+(e>0?`Au-dessus : +${fr(e*10)} € attendus pour 10 €, si l'estimation est exacte.`:`En dessous : ${fr(e*10)} € attendus pour 10 €.`)};
const draw=()=>{const f=FX[cur],k=key(f),home=isH(f),o=O.map(i=>num($(i).value)),ok=o.every(x=>x>1),done=D.results[k];let l=[f.l1,f.l2],q;if(ok){const r=fit(o);l=r.l;q=r.q}
 const M=mat(...l);q=q||[sum(M,(i,j)=>i>j),sum(M,(i,j)=>i==j),sum(M,(i,j)=>i<j)];const best=q.indexOf(Math.max(...q));
 $('ti').textContent=done?`${f.h} ${done.s.join('-')} ${f.a}`:best==1?'Le nul est le plus probable':`${best?f.a:f.h} gagne dans ${pc(q[best])} des cas`;
 $('big').innerHTML=q.map((p,i)=>`<div class="${i==1?'n':(i==0)==home?'g':'p'}" style="flex:${p} 1 0"><b>${Math.round(p*100)}</b><span>${i==1?'Nul':esc(i?f.a:f.h)}</span></div>`).join('');
 $('src').textContent=(done?'Match terminé. ':'')+(ok?'Calculé à partir des cotes, marge du bookmaker retirée.':'Estimation provisoire du modèle seul. Saisis les 5 cotes pour affiner.');
 $('on').textContent=ok?(!S.odds[k]&&f.o?`Cotes relevées le ${day(D.oddsDate)}. Mets-les à jour avant le match.`:'Cotes enregistrées sur cet appareil.'):'Renseigne les 5 cotes de ton bookmaker.';
 const top=[];for(let i=0;i<7;i++)for(let j=0;j<7;j++)top.push([M[i][j],i,j]);top.sort((a,b)=>b[0]-a[0]);
 $('st').textContent=`Score le plus probable${NB}: ${top[0][1]}-${top[0][2]}, seulement ${pc(top[0][0])}`;$('ax').textContent=`Chaque score en %. Lignes : buts ${f.h}. Colonnes : buts ${f.a}.`;
 let h='<div class="x"></div>'+[0,1,2,3,4,5].map(j=>`<div class="x">${j}</div>`).join('');for(let i=0;i<6;i++){h+=`<div class="x">${i}</div>`;for(let j=0;j<6;j++){const c=M[i][j]/top[0][0];h+=`<div style="background:color-mix(in srgb,var(--gold) ${Math.round(c*100)}%,var(--soft));color:${c>.45?'#2a0a10':'var(--ink)'}">${fr(M[i][j]*100,1)}</div>`}}$('hm').innerHTML=h;
 const ov=n=>sum(M,(i,j)=>i+j>n),L=[['Plus de 1,5',ov(1),'O:1.5'],['Plus de 2,5',ov(2),'O:2.5'],['Moins de 2,5',1-ov(2),'U:2.5'],['Plus de 3,5',ov(3),'O:3.5'],['Les 2 marquent',sum(M,(i,j)=>i&&j),'B'],['Roma marque 2+',sum(M,(i,j)=>(home?i:j)>1),'R:2']];
 $('bu').innerHTML=L.map(x=>row(x[0],x[1])).join('')+`<p class="m" style="margin-top:12px">Buts attendus : ${esc(f.h)} ${fr(l[0],1)}, ${esc(f.a)} ${fr(l[1],1)}.</p>`;
 const ab=S.abs[k]||[],lr=home?l[0]:l[1],P=D.players.map(p=>({n:p.n,on:!ab.includes(p.n),v:1-Math.exp(-lr*(p.g+15*p.k)/(D.teamGoals+15))})).sort((a,b)=>b.v-a.v);
 $('sc').innerHTML=P.map((p,i)=>`<div class="r"><label><input type="checkbox" id="pl${i}" data-n="${esc(p.n)}" ${p.on?'checked':''}>${esc(p.n)}</label><div><i style="width:${p.on?p.v*100:0}%"></i></div><b>${p.on?pc(p.v):'–'}</b><span>${p.on?fr(1/p.v):''}</span></div>`).join('');
 $('sp').textContent=`Selon la part de chacun dans les ${D.teamGoals} buts en championnat, ramenée à un niveau prudent. Partie non testée sur 10 ans.`;
 bets={};[['Victoire '+f.h,q[0],'H'],['Match nul',q[1],'N'],['Victoire '+f.a,q[2],'A'],...L,...P.map(p=>[p.n+' buteur',p.on?p.v:0,'P:'+p.n]),...top.slice(0,10).map(t=>[`Score exact ${t[1]}-${t[2]}`,t[0],`S:${t[1]}-${t[2]}`])].forEach(x=>bets[x[2]]={n:x[0],p:x[1]});
 const c=$('bt').value;$('bt').innerHTML=Object.entries(bets).map(([c,b])=>`<option value="${esc(c)}">${esc(b.n)}</option>`).join('');$('bt').value=c in bets?c:['H','N','A'][best];$('ba').disabled=!!done||f.d<now();$('ba').textContent=$('ba').disabled?'Match déjà joué':'Ajouter au journal fictif';
 const sb=top.find(x=>best==0?x[1]>x[2]:best==1?x[1]==x[2]:x[1]<x[2]),pl=P.find(p=>p.on);
 const lv=p=>p>=.6?'Assez probable':p>=.45?'Environ une chance sur deux':p>=.25?'Incertain':'Très incertain';
 $('pm').textContent=`${f.h} – ${f.a}, ${day(f.d)}`;$('l1').textContent=`Victoire ${f.h}`;$('l2').textContent=`Victoire ${f.a}`;
 $('su').innerHTML=[['Résultat',best==1?'Match nul':'Victoire '+(best?f.a:f.h),q[best]],['Score exact',`${f.h} ${sb[1]}-${sb[2]} ${f.a}`,sb[0]],['Buteur',pl?pl.n:'Aucun joueur coché',pl?pl.v:0]].map(x=>`<div class="pl"><span>${x[0]}</span><em>${lv(x[2])}</em><strong>${esc(x[1])}</strong><b>${pc(x[2])}</b><div><i style="width:${x[2]*100}%"></i></div></div>`).join('');
 $('sn').textContent=(ok?'':'Provisoire, sans les cotes. ')+(q[best]<.5?'Match ouvert : moins d\'une chance sur deux. ':'')+`Le score exact sera faux environ ${Math.round((1-sb[0])*10)} fois sur 10.`;
 context(f);verdict()};
const load=i=>{cur=i;const f=FX[i],k=key(f),o=S.odds[k]||f.o||[],r=D.results[k];O.forEach((x,j)=>$(x).value=o[j]??'');$('rh').textContent=f.h;$('ra').textContent=f.a;$('r1').value=r?r.s[0]:'';$('r2').value=r?r.s[1]:'';
 $('rs').innerHTML=D.players.map((p,j)=>`<label>${esc(p.n)}<select id="rp${j}">${[0,1,2,3,4,5].map(n=>`<option ${(r?.p?.[p.n]||0)==n?'selected':''}>${n}</option>`).join('')}</select></label>`).join('');
 $('rv').textContent=r?'Corriger le résultat':'Valider le résultat';$('rv').disabled=!!base.results[k];$('rm').textContent=!r&&f.d<now()?'Ce match est passé : saisis le résultat.':'';drawList();draw()};
$('fx').onchange=e=>load(+e.target.value);
let tm;O.forEach(i=>$(i).oninput=()=>{S.odds[key(FX[cur])]=O.map(x=>$(x).value);save();clearTimeout(tm);tm=setTimeout(draw,200)});
$('sc').onchange=e=>{const k=key(FX[cur]),n=e.target.dataset.n,id=e.target.id;S.abs[k]=(S.abs[k]||[]).filter(x=>x!=n);if(!e.target.checked)S.abs[k].push(n);save();draw();$(id)?.focus()};
$('bt').onchange=$('bo').oninput=verdict;
$('ba').onclick=()=>{const c=$('bt').value,b=bets[c],o=num($('bo').value);if(!(b.p>0)||!(o>1)){$('bm').textContent=b.p>0?'Entre d\'abord une cote supérieure à 1.':'Ce joueur est noté absent.';return}S.bets.push({id:Date.now(),k:key(FX[cur]),d:FX[cur].d,c,n:b.n,p:b.p,o,w:null});const ok=save();journal();$('bo').value='';verdict();$('bm').textContent=ok?`Ajouté : ${b.n} à ${fr(o)}.`:'Ajouté, mais cet appareil refuse l\'enregistrement : copie ta sauvegarde.'};
$('rv').onclick=()=>{const f=FX[cur],k=key(f),s=[$('r1').value,$('r2').value];if(s.some(x=>!/^\d{1,2}$/.test(x))){$('rm').textContent='Entre les deux scores.';return}if(f.d>now()){$('rm').textContent=`Ce match se joue le ${day(f.d)}.`;return}
 const p={};D.players.forEach((x,j)=>{const n=+$('rp'+j).value;if(n)p[x.n]=n});const us=+s[isH(f)?0:1];if(Object.values(p).reduce((a,b)=>a+b,0)>us){$('rm').textContent=`Trop de buteurs : la Roma a marqué ${us} but${us>1?'s':''}.`;return}
 S.res[k]={s:s.map(Number),p};S.bets.forEach(b=>{if(b.k==k&&b.auto){b.w=null;delete b.auto}});build();journal();bilan();const n=next();load(n<0?cur:n);$('rm').textContent=`${f.h} ${s.join('-')} ${f.a} enregistré.`;scrollTo(0,0)};
const gain=b=>b.w==null?0:b.w?STAKE*(b.o-1):-STAKE,eur=x=>(x>0?'+':'')+fr(x,2)+NB+'€';
const curve=()=>{const v=$('jg'),d=S.bets.filter(b=>b.w!=null).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.id-b.id),W=v.clientWidth;v.style.display=d.length>1?'block':'none';if(d.length<2||!W)return;let t=0;const y=[0,...d.map(b=>t+=gain(b))],lo=Math.min(...y),hi=Math.max(...y),R=hi-lo||1,X=i=>4+i*(W-84)/(y.length-1),Y=n=>14+(hi-n)/R*160;v.setAttribute('viewBox',`0 0 ${W} 190`);v.innerHTML=`<path d="M4 ${Y(0)}H${W-80}" stroke="var(--mute)" stroke-dasharray="3 4"/><path d="M${y.map((n,i)=>X(i)+' '+Y(n)).join('L')}" fill="none" stroke="var(--bar)" stroke-width="3" stroke-linejoin="round"/><circle cx="${X(y.length-1)}" cy="${Y(t)}" r="5" fill="var(--bar)"/><text x="${W-72}" y="${Y(t)+5}" fill="currentColor" font-size="14" font-weight="700">${eur(t)}</text>`};
const journal=()=>{const d=S.bets.filter(b=>b.w!=null),g=d.reduce((s,b)=>s+gain(b),0),w=d.filter(b=>b.w).length;
 $('jk').innerHTML=S.bets.length?[[eur(g),'de solde fictif'],[d.length?fr(g/(d.length*STAKE)*100,0)+NB+'%':'–','de rendement'],[`${w} sur ${d.length}`,`gagnés, ${fr(d.reduce((s,b)=>s+b.p,0),1)} attendus`],[S.bets.length-d.length,'en attente']].map(x=>`<div><b>${x[0]}</b>${x[1]}</div>`).join(''):'';
 $('jl').innerHTML=S.bets.length?(d.length<50?`<p class="m">${d.length} pari${d.length>1?'s':''} réglé${d.length>1?'s':''} : attends-en au moins 50 avant de juger la méthode.</p>`:'')+[...S.bets].reverse().map(b=>`<div class="b"><div><strong>${esc(b.n)}</strong><br><span class="m">${esc(b.k.replace('-',' – '))}, ${day(b.d)}. Cote ${fr(b.o)}, estimé à ${pc(b.p)}.</span></div><b>${b.w==null?'En attente':eur(gain(b))}</b><div class="a">${b.w==null?`<button data-id="${b.id}" data-v="1">Gagné</button><button class="alt" data-id="${b.id}" data-v="0">Perdu</button>`:b.auto?'':`<button class="alt" data-id="${b.id}" data-v="n">Remettre en attente</button>`}<button class="alt" data-id="${b.id}" data-v="x">Supprimer</button></div></div>`).join(''):`<div class="empty"><h2>Aucun pari pour l'instant</h2><p>Dans Analyse, choisis un pari, entre la cote et ajoute-le. Il se réglera seul quand tu saisiras le score.</p><button data-go>Tester un pari</button></div>`;curve()};
$('jl').onclick=e=>{const t=e.target.closest('button');if(!t)return;if('go'in t.dataset){location.hash='analyse';return}const i=S.bets.findIndex(b=>b.id==t.dataset.id),v=t.dataset.v;if(i<0)return;if(v=='x'){if(t.dataset.ok)S.bets.splice(i,1);else{t.dataset.ok=1;t.textContent='Confirmer la suppression';return}}else{S.bets[i].w=v=='n'?null:v=='1'}save();journal()};
$('bc').onclick=async()=>{$('bk').value=JSON.stringify(S);try{await navigator.clipboard.writeText($('bk').value);$('bs').textContent='Sauvegarde copiée.'}catch(e){$('bk').select();$('bs').textContent='Le texte est sélectionné : copie-le.'}};
$('br').onclick=()=>{try{const x=JSON.parse($('bk').value),ob=o=>o&&typeof o=='object'&&!Array.isArray(o);if(!ob(x.odds)||!ob(x.abs)||!ob(x.res)||!Array.isArray(x.bets))throw 0;
 const res={};for(const f of FX){const r=x.res[key(f)];if(r&&r.s?.length==2&&r.s.every(Number.isInteger))res[key(f)]={s:r.s,p:ob(r.p)?r.p:{}}}
 S={odds:x.odds,abs:x.abs,res,bets:x.bets.filter(b=>b.p>0&&b.o>1&&FX.some(f=>key(f)==b.k)).map(b=>({id:+b.id||0,k:b.k,d:FX.find(f=>key(f)==b.k).d,c:String(b.c),n:String(b.n),p:+b.p,o:+b.o,w:b.w==null?null:!!b.w,...(b.auto?{auto:1}:{})}))};build();journal();bilan();load(Math.max(0,next()));$('bs').textContent=`Restauré : ${S.bets.length} paris.`}catch(e){$('bs').textContent='Ce texte n\'est pas une sauvegarde valide.'}};
const bilan=()=>{$('cal').innerHTML=[['Moins de 30 %',.241,.094,53],['30 à 45 %',.376,.349,86],['45 à 60 %',.525,.597,124],['60 à 75 %',.660,.802,96],['Plus de 75 %',.795,.905,21]].map(c=>`<div class="c"><span>${c[0].replace(' %',NB+'%')}<br><span class="m">${c[3]} matchs</span></span><div><div><i class="e" style="width:${c[1]*58}%"></i>${pc(c[1])} prévus</div><div><i style="width:${c[2]*58}%"></i><b>${pc(c[2])} gagnés</b></div></div></div>`).join('');
 $('se').innerHTML=[...D.seasons].reverse().map(s=>`<tr><td>${s.s}-${String(s.s+1).slice(2)}</td><td>${s.w}</td><td>${s.d}</td><td>${s.l}</td><td>${s.gf}-${s.ga}</td><td>${fr((3*s.w+s.d)/s.n)}</td></tr>`).join('');
 $('ft').textContent=`Données arrêtées au ${day(base.updated)}, plus les résultats saisis dans l'app. Sources : football-data (jeux publics GitHub), Wikipédia, forzaroma.info. Dates susceptibles de changer.`};
const V=['match','analyse','journal','bilan'],route=()=>{const h=V.includes(location.hash.slice(1))?location.hash.slice(1):'match';V.forEach(v=>$('v-'+v).hidden=v!=h);document.querySelector('.top').style.display=h=='match'||h=='analyse'?'':'none';document.querySelectorAll('nav a').forEach(a=>a.getAttribute('href')=='#'+h?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));document.body.dataset.v=h;scrollTo(0,0);if(h=='journal')curve()};
addEventListener('hashchange',route);const ro=new ResizeObserver(()=>curve());ro.observe($('v-journal'));
build();load(Math.max(0,next()));journal();bilan();route();
if('serviceWorker'in navigator&&self===top&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
