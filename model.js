// Calculs : loi de Poisson corrigée (Dixon-Coles), calée sur les cotes du marché.
const Model=(()=>{
const F=[1];for(let i=1;i<11;i++)F[i]=F[i-1]*i;
const mat=(a,b)=>{const A=F.map((f,i)=>Math.exp(-a)*a**i/f),B=F.map((f,i)=>Math.exp(-b)*b**i/f),r=-.06,M=A.map(x=>B.map(y=>x*y));
 M[0][0]*=1-a*b*r;M[0][1]*=1+a*r;M[1][0]*=1+b*r;M[1][1]*=1-r;const s=M.flat().reduce((x,y)=>x+y);return M.map(l=>l.map(v=>v/s))};
const sum=(M,f)=>{let s=0;M.forEach((l,i)=>l.forEach((v,j)=>{if(f(i,j))s+=v}));return s};
let G;const grid=()=>{if(G)return G;G=[];for(let a=.2;a<4.6;a+=.05)for(let b=.2;b<4.6;b+=.05){const M=mat(a,b);G.push([a,b,sum(M,(i,j)=>i>j),sum(M,(i,j)=>i==j),sum(M,(i,j)=>i<j),sum(M,(i,j)=>i+j>2)])}return G};
// Cotes [1, N, 2, plus de 2,5, moins de 2,5] -> probabilités sans marge et buts attendus
const fit=o=>{let q=o.slice(0,3).map(x=>1/x);const s=q[0]+q[1]+q[2];q=q.map(x=>x/s);const t=(1/o[3])/(1/o[3]+1/o[4]);let best=9,R;
 for(const g of grid()){const e=(g[2]-q[0])**2+(g[3]-q[1])**2+(g[4]-q[2])**2+(g[5]-t)**2;if(e<best){best=e;R=g}}return{l:[R[0],R[1]],q}};
// Un pari est-il gagné ? score [domicile, extérieur], buteurs de la Roma {nom: buts}
const won=(c,s,sc,home)=>{const[h,a]=s,[k,v]=c.split(':');switch(k){case'H':return h>a;case'N':return h==a;case'A':return h<a;case'O':return h+a>+v;case'U':return h+a<+v;case'B':return h>0&&a>0;case'R':return(home?h:a)>=+v;case'S':return v==h+'-'+a;case'P':return(sc?.[v]||0)>0}};
// Prédiction complète d'un match, commune à l'app et à la notification
const num=s=>parseFloat(String(s).replace(',','.'));
const predict=(D,f,odds,absents)=>{const o=(odds||[]).map(num),ok=o.length==5&&o.every(x=>x>1),home=f.h=='Roma';let l=[f.l1,f.l2],q;if(ok){const r=fit(o);l=r.l;q=r.q}
 const M=mat(...l);q=q||[sum(M,(i,j)=>i>j),sum(M,(i,j)=>i==j),sum(M,(i,j)=>i<j)];const best=q.indexOf(Math.max(...q)),top=[];
 for(let i=0;i<7;i++)for(let j=0;j<7;j++)top.push([M[i][j],i,j]);top.sort((a,b)=>b[0]-a[0]);
 const score=top.find(x=>best==0?x[1]>x[2]:best==1?x[1]==x[2]:x[1]<x[2]),lr=home?l[0]:l[1];
 const P=D.players.map(p=>({n:p.n,on:!absents.includes(p.n),v:1-Math.exp(-lr*(p.g+15*p.k)/(D.teamGoals+15))})).sort((a,b)=>b.v-a.v);
 return{ok,home,l,q,M,best,top,score,P,scorer:P.find(p=>p.on)}};
return{mat,sum,fit,won,predict}})();
if(typeof module!='undefined')module.exports=Model;
