// Envoie la prédiction la veille d'un match de Serie A. N'affiche jamais le code de notification.
const fs=require('fs'),Model=require('../model.js');
const D=JSON.parse(fs.readFileSync('data.json','utf8')),TEST=process.env.TEST=='true',DRY=process.env.DRY=='1',F='notified.json';
const day=t=>new Date(t).toLocaleDateString('sv-SE',{timeZone:'Europe/Rome'}),now=process.env.NOW?Date.parse(process.env.NOW):Date.now();
const [y,m,d]=day(now).split('-').map(Number),tomorrow=new Date(Date.UTC(y,m-1,d+1)).toISOString().slice(0,10),key=f=>f.h+'-'+f.a;
const open=D.fixtures.filter(f=>!D.results[key(f)]),f=TEST?open[0]:open.find(f=>f.d==tomorrow);
if(!f){console.log('Pas de match de Serie A demain.');process.exit()}
const id=key(f)+'|'+f.d,last=fs.existsSync(F)?JSON.parse(fs.readFileSync(F,'utf8')).last:'';
if(!TEST&&last==id){console.log('Rappel déjà envoyé.');process.exit()}
const p=Model.predict(D,f,f.o,D.out?.[key(f)]||[]),pc=x=>Math.round(x*100)+' %';
const res=p.best==1?'Match nul':'Victoire '+(p.best?f.a:f.h);
const msg={title:`${TEST?'Essai : ':'Demain'+(f.t?` à ${f.t.replace(':',' h ')}`:'')+' : '}${f.h} – ${f.a}`,body:`${res} ${pc(p.q[p.best])}. Score ${p.score[1]}-${p.score[2]} (${pc(p.score[0])}).${p.scorer?` Buteur : ${p.scorer.n} ${pc(p.scorer.v)}.`:''}${p.ok?'':' Estimation provisoire, sans les cotes.'}`,tag:id};
console.log(msg.title,'|',msg.body);
if(DRY)process.exit();
if(!process.env.PUSH_CONFIG){console.log('Rappel non activé : secret PUSH_CONFIG absent.');process.exit()}
let c;try{c=JSON.parse(Buffer.from(process.env.PUSH_CONFIG.trim(),'base64').toString());if(!c.s.endpoint||!c.prv)throw 0}catch(e){console.error('Le secret PUSH_CONFIG est incomplet : recopie le code depuis l\'app.');process.exit(1)}
const wp=require('web-push');wp.setVapidDetails('https://brunospqr.github.io',c.pub,c.prv);
wp.sendNotification(c.s,JSON.stringify(msg),{TTL:64800,urgency:'high'}).then(r=>{console.log('Notification acceptée, code',r.statusCode);if(!TEST)fs.writeFileSync(F,JSON.stringify({last:id}))}).catch(e=>{console.error('Échec de l\'envoi, code',e.statusCode||e.code||'inconnu',e.statusCode==404||e.statusCode==410?': réactive le rappel dans l\'app et remplace PUSH_CONFIG.':String(e.body||'').slice(0,120));process.exit(1)});
