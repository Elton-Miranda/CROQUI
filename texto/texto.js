// ==========================================
// CROQUI POR TEXTO (TEXTO.JS)
// ==========================================
// O técnico escreve o que fez e a folha se desenha sozinha.
// lerMsg: entende a mensagem | lerTraj: entende o trajeto escrito
// lerMapa: aproveita o mapeamento do GPS | desenha: monta a folha | pdf: gera o PDF
{
const $=i=>document.getElementById(i),N=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),E=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const M2=`oc 123456, cabo 02, primária 205, cnl 11274, at FM
técnico Equipe B
endereço Rua das Acácias, 120
troquei cabo do poste 6 ao 12
troquei ctop 2003
conector 4`;
const T2=`rua R. das Acácias, 9 postes, vão 35
ctop 2001 verde poste 2 portas 01-08
ctop 2002 amarela poste 7 portas 09-16
vira à direita: R. dos Ipês, 5 postes, vãos 30, 32, 35, 28, 30
xm postes 2, 5
ctop 2003 branca poste 4 portas 17-24`;
const SV=[['DROP PROV/CÉU',/drop.*(prov|ceu)/],['IDENTIFICAÇÃO',/identific/],['TROCA CTO',/troca\w*\s+(de\s+)?cto|cto\w*\s+trocada/],['ETIQ. DROP',/etiq/],['CONECTOR',/conector/],['POSTE RET FIO',/ret\w*\.?\s*(de\s+)?fio|poste ret/],['RET FIBRA VIVO MET',/ret\w*\.?\s*(de\s+)?fibra/],['TENSIONAMENTO',/tension/],['PONTEAMENTO',/pontea/]];
// Trajetos guardados por primária: texto, ou {pontos,trechos} vindo do mapa com GPS
const KEY='croqui_texto_trajetos_v1',KMSG='croqui_texto_mensagem_v1',KMAPA='croqui_mapeamento_v1',KPERFIL='croqui_perfil_tecnico',METROS_POR_PONTEAMENTO=3,CURVATURA=0.30; // CURVATURA: metros a mais em cada vão quando não há sobra informada
let base={};
const n2=v=>v.toLocaleString('pt-BR',{maximumFractionDigits:2,useGrouping:false,minimumFractionDigits:Math.abs(v-Math.round(v))<.005?0:2});try{Object.assign(base,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const hoje=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+String(d.getFullYear()).slice(2)};

function lerMsg(t){
 const r={h:{},s:{},obs:[],troc:[],nao:[],cabo:[],pt:null};let ult=null;
 const linhas=t.split('\n');
 for(const L0 of linhas){const L=L0.trim(),n=N(L);if(!L)continue;let m;
  if(m=n.match(/^(tecnicos?|tec)\b[\s:.]*/)){r.h.TECNICO=L.slice(m[0].length);continue}
  if(m=n.match(/^(endereco|end)\b[\s:.]*/)){r.h.END=L.slice(m[0].length);continue}
  if(m=n.match(/^obs\w*[\s:.]*/)){r.obs.push({t:L.slice(m[0].length)});ult=null;continue}
  for(const s0 of L.split(/;|,(?!\d)/)){const s=s0.trim();let q=N(s);if(!s)continue;
   const k=(re,c)=>{const x=q.match(re);if(x){r.h[c]=x[1].toUpperCase();q=q.replace(x[0],' ');return 1}};
   const pend=/precisa|necessari|falta|pendente/.test(q),c=q.match(/ctop?\s*[-:]?\s*(\d{2,6}|branca|azul|vermelha|lilas|amarela|laranja|marrom|preta|verde(?:\s*\d)?)/);
   if(pend){ult={c:c&&c[1],t:s};r.obs.push(ult);continue}
   if(/defeito|quebrad|queimad|rompi|danific/.test(q)){if(c||!ult){ult={c:c&&c[1],t:s};r.obs.push(ult)}else ult.t+=', '+s;continue}
   const fx=q.match(/postes?\s*(\d+)\s*(?:ao?|ate|-)\s*(?:o\s*)?(?:poste\s*)?(\d+)/),tr=fx?[Math.min(+fx[1],+fx[2]),Math.max(+fx[1],+fx[2])]:/tod[oa]|inteir/.test(q)?[1,1e9]:null;
   const sb=q.match(/\bsobra\w*\s*(?:de\s*)?(\d+(?:[.,]\d+)?)\s*(cm|m)?|(\d+(?:[.,]\d+)?)\s*(cm|m(?:etros?)?)?\s*de sobra/),sob=sb?+(sb[1]||sb[3]).replace(',','.')/((sb[2]||sb[4])=='cm'?100:1):null;
   if(sb)q=q.replace(sb[0],' ');
   if(sb&&!/\bcabo\b/.test(q)){const u=r.cabo[r.cabo.length-1];if(u&&u.v)u.sb=(u.sb||0)+sob;else r.nao.push(s+' (escreva a sobra depois do cabo instalado)');continue}
   if(/\bcabo\b/.test(q)&&/troqu|trocad|substitu|lanc|instal|passei|retir/.test(q)){
    if(!tr){r.nao.push(s+' (diga "todo" ou "do poste 2 ao 7")');continue}
    const so=/lanc|instal|passei/.test(q),ret=/retir/.test(q);    const mt=q.match(/(\d+(?:[.,]\d+)?)\s*m(?:etros?|ts?)?\b/);r.cabo.push({a:tr[0],b:tr[1],v:!ret||so,z:!so||ret,m:mt&&+mt[1].replace(',','.'),sb:!ret||so?sob:null});
    if(mt&&ret&&!so)r.s['RET FIBRA VIVO MET']=mt[1];continue}
   const sv=SV.find(v=>v[1].test(q)||(v[0]=='TROCA CTO'&&/troqu|trocad|trocar/.test(q)&&/cto/.test(q)));
   if(sv){if(sv[0]=='TROCA CTO'){const todas=[...q.matchAll(/\d{3,6}/g)].map(x=>x[0]),z=q.match(/\b\d{1,2}\b/);
      const ids=todas.length?todas:c&&!/^\d/.test(c[1])?[c[1]]:[];r.troc.push(...ids);r.s[sv[0]]=(+r.s[sv[0]]||0)+(ids.length||+(z&&z[0])||1)}
     else{const z=q.match(/\d+(?:[.,]\d+)?/);if(z){r.s[sv[0]]=z[0];if(sv[0]=='PONTEAMENTO')r.pt=tr||[1,1e9,1]}else r.nao.push(s+' (faltou a quantidade)')}continue}
   let a=k(/\b(?:data)?\s*(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\b/,'DATA');
   for(const[re,c]of[[/\boc\s*:?\s*([\w-]*\d[\w-]*)/,'OC'],[/\bid\s*:?\s*([\w-]*\d[\w-]*)/,'ID'],[/\b(?:cabo|cb)\s*:?\s*(\d+)/,'CB'],[/\b(?:primaria|prim|sp)\s*:?\s*(\d+)/,'SP'],[/\blt\s*:?\s*([\w-]+)/,'LT'],[/\bcnl\s*:?\s*(\d+)/,'CNL'],[/\bspr\s*:?\s*([\w-]+)/,'SPR'],[/\bes\s*:?\s*([\w-]+)/,'ES'],[/\bat\s*:?\s*([\w-]+)/,'AT']])a=k(re,c)||a;
   if(!a||/\w{3}/.test(q))r.nao.push(s)}}
 return r}

const rot=(d,g)=>{const a=g*Math.PI/180;return[d[0]*Math.cos(a)-d[1]*Math.sin(a),d[0]*Math.sin(a)+d[1]*Math.cos(a)]};
function lerTraj(t){ // grupos (separados por "continua embaixo") > correntes > trechos de postes
 const G=[],nao=[];let g,ch,seg,main;const novo=()=>{g={ch:[],q:G.length>0};G.push(g);ch=main=null;seg=null};novo();
 for(const L0 of t.split('\n')){const L1=L0.trim();if(!L1)continue;const vm=N(L1).match(/[,\s]*vaos?\s*(?:de\s*)?((?:\d+(?:[.,]\d+)?\s*m?[\s,;]*)+)$/),L=vm?L1.slice(0,vm.index):L1,n=N(L),vs=vm?vm[1].match(/\d+([.,]\d+)?/g).map(v=>+v.replace(',','.')):[];
  if(/^continua/.test(n)){if(g.ch.length)novo();continue}
  let m=n.match(/^ctop?\s*-?\s*(\w+)/);
  if(m){const p=n.match(/poste\s*(\d+)/),f=n.match(/portas?\s*(\d+\s*[-a]\s*\d+)/),i=p&&seg?seg.p[+p[1]-1]:null;
   if(!i){nao.push(L);continue}
   const cor=L.slice(m[0].length).replace(/\s*(poste|portas?)\s.*$/i,'').trim();
   i.c={n:m[1],cor,f:f?f[1].replace(/\s*[-a]\s*/,'-'):''};continue}
  if(m=n.match(/^(xm|xc|madeira|concreto)\b/)){const z=[...n.matchAll(/\d+/g)].map(x=>seg&&seg.p[+x[0]-1]);if(!z.length||z.some(x=>!x)){nao.push(L);continue}z.forEach(p=>p.k=/^(xm|mad)/.test(m[1])?'xm':'xc');continue}
  const q=n.match(/(\d+)\s*postes?\s*(xm|xc)?\s*$/),k=n.match(/^(rua|segue|vira|ramal)\b/);
  if(!k||!q||+q[1]<1||+q[1]>60){nao.push(L);continue}
  const sg=/esquerda/.test(n)?-1:1;let nome=L.replace(/[,\s]*\d+\s*postes?\s*(xm|xc)?\s*$/i,''),org=null,d;
  nome=k[1]=='rua'?nome.replace(/^rua\s*:?\s*/i,''):nome.includes(':')?nome.slice(nome.indexOf(':')+1).trim():'';
  if(k[1]=='ramal'){const p=n.match(/poste\s*(\d+)/);org=p&&seg&&seg.p[+p[1]-1];if(!org){nao.push(L);continue}
   d=rot(seg.d,sg*(/voltando/.test(n)?135:90));ch={p:[org],ramal:1};g.ch.push(ch)}
  else if(!seg){d=[1,0];ch={p:[]};g.ch.push(ch)}
  else{d=k[1]=='vira'?rot(seg.d,sg*90):seg.d;org=ch.p[ch.p.length-1]}
  const fimG=()=>{const a=G[G.length-2],c=a&&a.ch[0];return c&&c.p[c.p.length-1]};
  seg={d,nome,p:[],o:org};
  for(let i=0;i<+q[1];i++){const b=org||{x:-1,y:0},ant=seg.p[i-1]||org||(g.q&&fimG())||null,ne=i-(seg.p[0]&&!seg.p[0].pv?1:0),o={pv:ant,m:ant?(vs.length>1?vs[ne]:vs[0])||0:0,x:b.x+d[0]*(i+1),y:b.y+d[1]*(i+1),d,k:q[2]||'xc'};seg.p.push(o);ch.p.push(o)}
  if(vm&&/vaos/.test(vm[0])&&vs.length==1&&/,\d/.test(vm[1])&&seg.p.filter(p=>p.pv).length>1)nao.push(L1+' (separe os vãos com vírgula e espaço: 35, 40)');
  if(vs.length>1&&vs.length!=seg.p.filter(p=>p.pv).length)nao.push(L1+' (informou '+vs.length+' vãos para '+seg.p.filter(p=>p.pv).length+')');
  (ch.s=ch.s||[]).push(seg)}
 const P=[];
 for(const h of G){const own=[...new Set(h.ch.flatMap(c=>c.p))];if(!own.length)continue;let mx=0,my=0;const x0=Math.min(...own.map(p=>p.x));
  if(P.length){const W=Math.max(...P.map(p=>p.x),12),w=Math.max(...own.map(p=>p.x));ach:for(my=3;my<200;my+=.5)for(mx=-x0;mx+w<=Math.max(W,w-x0);mx+=.5)
    if(own.every(p=>P.every(o=>Math.hypot(p.x+mx-o.x,p.y+my-o.y)>=2.9)))break ach}
  own.forEach(p=>{p.x+=mx;p.y+=my});P.push(...own)}
 P.forEach((p,i)=>p.i=i+1);
 return{G:G.filter(g=>g.ch.length),P,nao}}

// Mapeamento do GPS (feito no app principal) vira o mesmo formato do trajeto por texto
function lerMapa(m){
 const P=[],id={},ch=[],R=6371000,g=Math.PI/180,p0=m.pontos[0],k=Math.cos(p0.lat*g);
 m.pontos.forEach((q,i)=>{const p={x:(q.lng-p0.lng)*g*R*k,y:-(q.lat-p0.lat)*g*R,d:[1,0],k:/xm/i.test(q.tipo)?'xm':'xc',i:i+1,rua:q.rua||'',pv:null,m:0},c=q.caixa;
  if(c)p.c={t:c.tipo,n:String(c.num||'').replace(/^ctop?\W*/i,''),cor:c.corNome||'',f:String(c.contagem||'')};id[q.id]=p;P.push(p)});
 const ds=m.trechos.map(t=>Math.hypot(id[t.de].x-id[t.para].x,id[t.de].y-id[t.para].y)).filter(d=>d>0).sort((a,b)=>a-b),u=ds[ds.length>>1]||30;P.forEach(p=>{p.x/=u;p.y/=u});
 for(const t of m.trechos){const a=id[t.de],b=id[t.para],l=Math.hypot(b.x-a.x,b.y-a.y)||1;b.pv=a;b.cabo=!!t.editada;b.m=t.editada?+t.metragem||0:l*u;b.d=[(b.x-a.x)/l,(b.y-a.y)/l];
  let c=ch.find(c=>c.p[c.p.length-1]==a);if(!c){c={p:[a],ramal:ch.some(c=>c.p.includes(a))};if(!c.ramal)a.d=b.d;ch.push(c)}c.p.push(b)}
 P.filter(p=>!ch.some(c=>c.p.includes(p))).forEach(p=>ch.push({p:[p]}));
 for(const c of ch){c.s=[];let s=null;c.p.forEach((p,i)=>{if(c.ramal&&!i)return;if(!s||s.nome!=p.rua||s.d[0]*p.d[0]+s.d[1]*p.d[1]<.8){s={nome:p.rua,d:p.d,p:[],o:i?c.p[i-1]:null};c.s.push(s)}s.p.push(p)})}
 return{G:[{ch}],P,nao:[]}}

// Vãos do poste a ao poste b, seguindo o cabo (inclusive por ramal). Cada vão é o poste em que ele termina.
function vaos(T,a,b){
 if(b>=1e9)return new Set(T.P.filter(p=>p.pv));
 const acha=i=>T.P.find(p=>p.i==i),A=acha(a),B=acha(b);if(!A||!B)return null;
 const sobe=p=>{const l=[];for(;p;p=p.pv)l.push(p);return l},x=sobe(A),y=sobe(B),c=x.find(p=>y.includes(p));if(!c)return null;
 return new Set([...x.slice(0,x.indexOf(c)),...y.slice(0,y.indexOf(c))])}

function desenha(r,T){
 const B='#24338f',R='#a8142f',K='#111',W=1120;let o='',usa={};
 const tx=(x,y,s,z=14,c=K,a='start',w=400,ex='')=>o+=`<text x="${x}" y="${y}" font-size="${z}" fill="${c}" text-anchor="${a}" font-weight="${w}" ${ex}>${E(s)}</text>`;
 const ln=(a,b,c,d,s=K,w=1.5)=>o+=`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${s}" stroke-width="${w}"/>`;
 const bx=(x,y,w,h,f='none')=>o+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" stroke="${K}" stroke-width="1.5"/>`;
 bx(20,16,1080,32);tx(560,38,'CROQUI PRIMÁRIAS OFENSORAS E OCORRÊNCIAS FTTX',18,K,'middle',700);
 const H=['DATA','ID','OC','CB/SP','LT','CNL','ES','AT','SPR'],v={...r.h,'CB/SP':[r.h.CB,r.h.SP].filter(Boolean).join(' / ')};
 H.forEach((h,i)=>{bx(20+i*120,48,120,42,'none');tx(80+i*120,62,h,12,K,'middle');tx(80+i*120,83,v[h]||'',17,B,'middle',600)});
 [['TECNICO',90],['END',112]].forEach(([h,y])=>{bx(20,y,1080,22,'none');tx(28,y+16,h,12);tx(110,y+16,v[h]||'',15,B,'start',600)});
 const D={x:20,y:150,w:1080,h:425};
 if(T.P.length){const xs=T.P.map(p=>p.x),ys=T.P.map(p=>p.y),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const px=100,py=58,u=Math.min((D.w-2*px)/Math.max(x1-x0,1),(D.h-2*py-16)/Math.max(y1-y0,1),85),ox=D.x+(D.w-(x1-x0)*u)/2-x0*u,oy=D.y+(D.h-(y1-y0)*u)/2+8-y0*u,X=p=>ox+p.x*u,Y=p=>oy+p.y*u;
  const off=(P,k)=>P.map((p,i)=>{const a=P[i-1]||p,b=P[i+1]||p,f=(a,b)=>{const l=Math.hypot(b.x-a.x,b.y-a.y)||1;return[-(b.y-a.y)/l,(b.x-a.x)/l]};
    let m=i?f(a,p):f(p,b),n=i<P.length-1?f(p,b):m,q=1+m[0]*n[0]+m[1]*n[1]||1;return[X(p)+k*(m[0]+n[0])/q,Y(p)+k*(m[1]+n[1])/q]});
  const pl=(a,c)=>o+=`<polyline points="${a.map(q=>q.map(z=>z.toFixed(1))).join(' ')}" fill="none" stroke="${c}" stroke-width="2"/>`;
  const f=Math.max(9,Math.min(13,u*.26)),gap=15,lab=[];
  T.G.forEach((g,gi)=>{g.ch.forEach(c=>{const P=c.p,q0=P.map(p=>[X(p),Y(p)]),q1=off(P,gap),den=(i,t)=>!!t.set&&t.set.has(P[i]);
    const es=P.map((p,i)=>i?(r.cabo.some(t=>t.v&&den(i,t))?1:0)+(r.cabo.some(t=>t.z&&den(i,t))?2:0):-1);
    for(let i=1,j;i<P.length;i=j){for(j=i+1;j<P.length&&es[j]==es[i];)j++;const e=es[i];if(e==0)pl(q0.slice(i-1,j),'#8a8f9c');if(e&2)pl(q0.slice(i-1,j),B);if(e&1)pl((e&2?q1:q0).slice(i-1,j),R)}
    usa.v|=es.some(e=>e>0&&e&1);usa.z|=es.some(e=>e>0&&e&2);usa.e|=es.includes(0);
    for(let i=1;i<P.length;i++){if(!r.pt||!den(i,{set:r.pt.set})||r.pt[2]&&r.cabo.some(t=>t.v)&&!(es[i]&1))continue;usa.p=1;const q=es[i]==3?q1:q0;o+=`<circle cx="${(q[i][0]+q[i-1][0])/2}" cy="${(q[i][1]+q[i-1][1])/2}" r="4" fill="#fff" stroke="${R}" stroke-width="1.5"/>`}
    P.slice(c.ramal?1:0).forEach((p,pi,PP)=>{const nx=PP[pi+1],cv=nx&&nx.d[0]*p.d[0]+nx.d[1]*p.d[1]<.9?9:0,n=[p.d[1],-p.d[0]];tx(X(p)+n[0]*13,Y(p)+n[1]*9+4,p.k,f,B,'middle',600);usa[p.k]=1;tx(X(p)-n[0]*8-p.d[0]*cv,Y(p)-n[1]*8-p.d[1]*cv+3,p.i,8,'#6b7080','middle')});
    c.s.forEach((s,si)=>{if(!s.nome||!s.p.length)return;const vv=c.s[si+1],ini=!!s.o,a=ini?s.o:s.p[0],b=s.p[s.p.length-1],k=gap+17,len=Math.hypot(X(b)-X(a),Y(b)-Y(a)),fs=ini&&vv?Math.max(9,Math.min(f+1,(len-70)/(s.nome.length*.68))):f+1,sh=si&&!vv?Math.max(0,s.nome.length*fs*.35+38-len/2):0,hw=s.nome.length*fs*.36+gap+6,mx=(X(a)+X(b))/2,my=(Y(a)+Y(b))/2,
     cr=g.ch.filter(z=>z.ramal&&s.p.includes(z.p[0])&&s.d[0]*z.s[0].d[1]-s.d[1]*z.s[0].d[0]>0).map(z=>(X(z.p[0])-mx)*s.d[0]+(Y(z.p[0])-my)*s.d[1]).find(v=>Math.abs(v)<hw),
     sf=sh||(cr===undefined?0:cr+hw),cx=mx-s.d[1]*k+s.d[0]*sf,cy=my+s.d[0]*k+s.d[1]*sf;let ang=Math.atan2(s.d[1],s.d[0])*180/Math.PI;if(ang>90.1)ang-=180;if(ang<-90)ang+=180;
     tx(cx,cy+4,s.nome.toUpperCase(),fs,B,'middle',600,`transform="rotate(${ang.toFixed(1)} ${cx} ${cy})"`)});
    P.forEach(p=>p.c&&lab.push(p))});
   const mk=(p)=>{const n=[p.d[1],-p.d[0]],a=[X(p)+n[0]*22+p.d[0]*14,Y(p)+n[1]*22+p.d[1]*14],b=[X(p)-n[0]*34+p.d[0]*14,Y(p)-n[1]*34+p.d[1]*14];ln(...a,...b,B);[a,b].forEach(z=>{o+=`<circle cx="${z[0]}" cy="${z[1]}" r="9" fill="#fff" stroke="${B}" stroke-width="1.5"/>`;tx(z[0],z[1]+4,gi+(g.q?0:1),12,B,'middle',700)})};
   if(g.q){const p=g.ch[0].p[0];mk({...p,d:[-1,0]})}
   if(T.G[gi+1]){const p=g.ch[0].p;mk(p[p.length-1])}});
  for(const p of lab){const c=p.c,n=[p.d[1],-p.d[0]],w=f*5.6,sx=n[0]>.3?1:-1,fim=T.P.every(z=>z.x<=p.x)&&n[1]<-.5,L=Math.abs(n[1])>.9;
   const s=fim?1:sx,ax=X(p)+s*(fim?42:L?14:27),yy=Y(p)+(L?(n[1]<0?-(f*2.6+14):f*2+20):n[1]>.3?14:-8),ex=ax+s*w;
   ln(X(p),Y(p),ax,yy,R);ln(ax,yy,ex,yy,R);o+=`<rect x="${s>0?ex:ex-9}" y="${yy-5}" width="9" height="9" fill="#fff" stroke="${R}" stroke-width="2"/>`;
   const mx=(ax+ex)/2,y=yy;tx(mx,y-f-4,c.cor.toUpperCase(),f,R,'middle',600);tx(mx,y-3,c.t&&c.t!='CTOP'?c.t:'CTOP-'+c.n,f,R,'middle',700);if(!c.t||c.t=='CTOP')tx(mx,y+f+1,'SP '+(r.h.SP||''),f,R,'middle');tx(mx,y+2*f+2,c.f,f,R,'middle');
   const ob=r.obs.findIndex(z=>z.p===p),tr=r.trp.includes(p);
   if(ob>=0||tr){o+=`<rect x="${Math.min(ax,ex)-5}" y="${y-2*f-6}" width="${w+10}" height="${4*f+13}" rx="8" fill="none" stroke="#d97800" stroke-width="2.5"/>`;const zx=Math.min(ax,ex)-5,zy=y-2*f-6;o+=`<circle cx="${zx}" cy="${zy}" r="9" fill="#d97800"/>`;tx(zx,zy+4,ob>=0?ob+1:'T',12,'#fff','middle',700)}}
 }else tx(560,360,'Esta primária ainda não tem trajeto. Descreva por texto ou use o mapa com GPS.',18,'#555','middle');
 const ob=[...r.obs.map((z,i)=>(i+1)+'. '+(z.p?'CTOP-'+z.p.c.n+' ('+z.p.c.cor+'): ':'')+z.t),...r.trp.map(p=>'T. CTOP-'+p.c.n+' ('+p.c.cor+') trocada')];
 if(ob.length){tx(28,602,'OBSERVAÇÕES',12);let y=622;ob.forEach(s=>{let l='';for(const w of(s+' \n').split(' ')){if(w=='\n'||(l+w).length>76){if(y<745)tx(28,y,l,15,B,'start',600);y+=20;l='   '}if(w!='\n')l+=w+' '}})}
 {let x=28;const it=(s,c,w,b)=>{if(c=='o')o+=`<circle cx="${x+9}" cy="770" r="4" fill="#fff" stroke="${R}" stroke-width="1.5"/>`;else if(c)ln(x,770,x+20,770,c,2);else tx(x,774,b,12,B,'start',600);tx(x+26,774,s,12);x+=w};
  if(usa.v)it('Cabo instalado',R,125);if(usa.z)it('Cabo substituído',B,138);if(usa.e)it('Cabo existente','#8a8f9c',128);if(usa.p)it('Ponteamento','o',112);if(usa.xc)it('Poste concreto','',122,'XC');if(usa.xm)it('Poste madeira','',120,'XM')}
 SV.forEach(([h],i)=>{const y=585+i*22;bx(820,y,170,22);bx(990,y,110,22);tx(826,y+15,h+':',11.5);tx(1045,y+16,r.s[h]??'',15,B,'middle',700)});
 return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 792" font-family="Arial,Helvetica,sans-serif" role="img" aria-label="Croqui da primária ${E(r.h.SP||'')}"><rect width="${W}" height="792" fill="#fff"/>${o}</svg>`}

// PDF A4 deitado com a folha em 290 dpi
function pdf(jpg,w,h){const e=new TextEncoder(),ps=[],pos=[];let n=0;const put=x=>{const b=typeof x=='string'?e.encode(x):x;ps.push(b);n+=b.length},ob=(k,...x)=>{pos[k]=n;put(k+' 0 obj\n');x.forEach(put);put('\nendobj\n')};
 const c='q 841.89 0 0 595.28 0 0 cm /I Do Q';put('%PDF-1.4\n');ob(1,'<</Type/Catalog/Pages 2 0 R>>');ob(2,'<</Type/Pages/Kids[3 0 R]/Count 1>>');
 ob(3,'<</Type/Page/Parent 2 0 R/MediaBox[0 0 841.89 595.28]/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>');
 ob(4,`<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>\nstream\n`,jpg,'\nendstream');ob(5,`<</Length ${c.length}>>\nstream\n${c}\nendstream`);
 const x=n;put('xref\n0 6\n0000000000 65535 f \n'+[1,2,3,4,5].map(k=>String(pos[k]).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);return new Blob(ps,{type:'application/pdf'})}
let prim=null,svg='',nome='croqui';
function render(){const r=lerMsg($('msg').value);r.h.DATA=r.h.DATA||hoje();
 if((r.h.SP||'')!==prim){prim=r.h.SP||'';const b=base[prim];$('traj').value=typeof b=='string'?b:''}
 const doMapa=base[prim]&&base[prim].pontos,T=doMapa?lerMapa(base[prim]):lerTraj($('traj').value),nota=[];
 $('porTexto').hidden=!!doMapa;$('porMapa').hidden=!doMapa;
 if(doMapa)$('infoMapa').textContent='Trajeto da primária '+prim+' vindo do mapa: '+T.P.length+' postes, '+n2(T.P.reduce((s,p)=>s+p.m,0))+' m.';
 r.cabo.forEach(t=>t.set=vaos(T,t.a,t.b));if(r.pt)r.pt.set=vaos(T,r.pt[0],r.pt[1]);
 // Regra: cabo = distância entre postes + sobra (sem sobra, +30 cm por vão). Ponteamento = cabo ÷ 3, sem arredondar
 const inst=r.cabo.filter(t=>t.v&&t.set&&t.set.size);
 if(inst.length){let m=0,ex=0,nv=0,sb=0,sem=false;const ja=new Set();
  for(const t of inst){if(t.sb!=null)sb+=t.sb;if(t.m){m+=t.m;t.set.forEach(p=>ja.add(p));continue}
   for(const p of t.set){if(ja.has(p))continue;ja.add(p);if(!p.m){sem=true;continue}m+=p.m;if(t.sb==null&&!p.cabo){ex+=CURVATURA;nv++}}}
  const tot=m+ex+sb,q=tot/METROS_POR_PONTEAMENTO,tem=r.s.PONTEAMENTO,
   conta=n2(m)+' m'+(nv?' + '+n2(ex)+' m de curvatura ('+nv+' × '+n2(CURVATURA)+')':'')+(sb?' + '+n2(sb)+' m de sobra':'')+(nv||sb?' = '+n2(tot)+' m':'')+' de cabo';
  if(tem==null&&sem)nota.push('Para calcular o ponteamento, informe os metros. Ex.: "troquei 210m de cabo do poste 2 ao 7".');
  else if(tem==null){r.s.PONTEAMENTO=n2(q);r.pt=[1,1e9,1];r.pt.set=vaos(T,1,1e9);nota.push('Ponteamento: '+conta+' ÷ '+METROS_POR_PONTEAMENTO+' = '+n2(q)+'.')}
  else if(!sem&&Math.abs(+String(tem).replace(',','.')-q)>1)nota.push('Você informou '+tem+' de ponteamento. Pela metragem ('+conta+') seriam '+n2(q)+'.')}
 const cs=T.P.filter(p=>p.c),acha=c=>cs.find(p=>N(p.c.n)==c||N(p.c.cor).replace(/\s/g,'')==c.replace(/\s/g,'')),sem=[];
 r.obs.forEach(z=>{if(z.c){z.p=acha(z.c);if(!z.p)sem.push(z.c)}});r.trp=[];r.troc.forEach(c=>{const p=acha(c);p?r.trp.push(p):sem.push(c)});
 svg=desenha(r,T);$('folha').innerHTML=svg;nome='croqui_'+(prim||'sem_primaria')+'_'+r.h.DATA.replace(/\D/g,'-');
 const li=[];if(prim&&!T.P.length)li.push('Primária '+prim+' sem trajeto cadastrado. Descreva uma vez por texto ou use o mapa com GPS.');
 const fora=[...r.cabo.map(t=>[t.a,t.b,t.set]),...(r.pt?[[r.pt[0],r.pt[1],r.pt.set]]:[])].filter(t=>T.P.length&&!t[2]);if(fora.length)li.push('Não achei esse trecho no trajeto (postes 1 a '+T.P.length+'): '+fora.map(t=>t[0]+' ao '+t[1]).join(', '));if(sem.length)li.push('CTOP não encontrada no trajeto: '+sem.join(', '));if(r.nao.length)li.push('Não entendi: '+r.nao.join(' | '));if(T.nao.length)li.push('Não entendi no trajeto: '+T.nao.join(' | '));
 $('aviso').innerHTML=li.length?'<ul>'+li.map(x=>'<li class="bad">'+E(x)+'</li>').join('')+'</ul>':!$('msg').value.trim()?'':'<b>Folha pronta.</b> Campos não informados ficam em branco.';
 $('nota').textContent=nota.join(' ');try{localStorage.setItem(KMSG,$('msg').value)}catch(e){}}
$('msg').oninput=render;
const guarda=()=>{try{localStorage.setItem(KEY,JSON.stringify(base))}catch(e){$('st').textContent='O celular não deixou guardar o trajeto.'}};
$('traj').oninput=()=>{if(prim){base[prim]=$('traj').value;guarda()}render()};
$('ex2').onclick=()=>{$('msg').value=M2;if(!base['205'])base['205']=T2;prim=null;render()};
$('limpa').onclick=()=>{$('msg').value=perfil();prim=null;render();$('msg').focus()};
function perfil(){try{const p=JSON.parse(localStorage.getItem(KPERFIL)||'null'),n=p&&p.inputEncarregado;return n?'técnico '+n+'\n':''}catch(e){return''}}
$('usarMapa').onclick=()=>{let m=null;try{m=JSON.parse(localStorage.getItem(KMAPA)||'null')}catch(e){}
 const ok=m&&Array.isArray(m.pontos)&&m.pontos.length>1&&Array.isArray(m.trechos);
 $('stMapa').textContent=!prim?'Escreva antes o número da primária na mensagem.':!ok?'Nenhum mapeamento neste celular. Toque em "Abrir o mapa", marque os postes e volte aqui.':'';
 if(!prim||!ok)return;
 const v=new Set(m.pontos.map(p=>p.id));base[prim]={pontos:m.pontos.map(({id,lat,lng,tipo,rua,caixa})=>({id,lat,lng,tipo,rua,caixa})),trechos:m.trechos.filter(t=>v.has(t.de)&&v.has(t.para)).map(({de,para,metragem,editada})=>({de,para,metragem,editada}))};guarda();render()};
$('voltaTexto').onclick=()=>{if(!confirm('Apagar o trajeto do mapa desta primária e escrever por texto?'))return;delete base[prim];guarda();prim=null;render()};
['troquei cabo do poste ','troquei cabo todo','oc ','endereço ','ponteamento ','tensionamento ','ret fibra ','poste ret fio ','conector ','troquei ctop ','precisa trocar ctop ','etiq drop ','drop prov ','identificação '].forEach(w=>{const b=document.createElement('button');b.textContent=w.trim();b.style.flex='none';b.onclick=()=>{const m=$('msg');m.value=m.value.replace(/\s*$/,m.value.trim()?'\n':'')+w;m.focus();m.setSelectionRange(m.value.length,m.value.length);render()};$('chips').append(b)});
try{$('msg').value=localStorage.getItem(KMSG)||perfil()}catch(e){}
render();

function gerarPdf(){return new Promise((ok,erro)=>{const i=new Image();i.onerror=erro;i.onload=()=>{const c=document.createElement('canvas');c.width=3360;c.height=2376;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,3360,2376);g.drawImage(i,0,0,3360,2376);
 c.toBlob(async b=>{try{ok(new File([pdf(new Uint8Array(await b.arrayBuffer()),3360,2376)],nome+'.pdf',{type:'application/pdf'}))}catch(e){erro(e)}},'image/jpeg',.92)};
 i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('<svg ','<svg width="3360" height="2376" '))})}
$('salvar').onclick=async()=>{try{const f=await gerarPdf(),a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);$('st').textContent='PDF gerado: '+f.name}catch(e){$('st').textContent='Não foi possível gerar o PDF.'}};
try{if(navigator.canShare&&navigator.canShare({files:[new File(['x'],'x.pdf',{type:'application/pdf'})]}))$('enviar').hidden=false}catch(e){}
$('enviar').onclick=async()=>{try{await navigator.share({files:[await gerarPdf()]})}catch(e){if(e.name!='AbortError')$('st').textContent='Não foi possível enviar. Use Salvar PDF.'}};

// Sem internet: usa o mesmo service worker do app e guarda também estes arquivos
if('serviceWorker'in navigator&&location.protocol!='file:')navigator.serviceWorker.register('../sw.js').then(()=>navigator.serviceWorker.ready).then(async()=>{
 if(!navigator.serviceWorker.controller)await new Promise(r=>{navigator.serviceWorker.addEventListener('controllerchange',r,{once:true});setTimeout(r,4000)});
 for(const u of['./','./texto.css','./texto.js','./manifest.json'])fetch(u).catch(()=>{})}).catch(()=>{});
}
