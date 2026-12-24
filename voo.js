/* Voo com drone: contas do plano, espaço aéreo, clima e arquivos.
   O mesmo arquivo serve ao Gerenciador, ao app de campo (app/voo.js) e à função "nuvem": altere em assets/ e copie. */
(()=>{
const K=Math.PI/180,nf=(v,d=0)=>Number(v).toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d}),pad=n=>String(n).padStart(2,'0');
/* câmera: sensor (mm), focal (mm), imagem (px), velocidade máxima no mapeamento (m/s), intervalo entre fotos (s), minutos úteis por bateria */
const CAMS={p1:{n:'câmera P1 de 35 mm',sw:35.9,f:35,iw:8192,ih:5460,v:15,it:.7,tu:35},m3e:{n:'DJI Mavic 3 Enterprise ou Matrice 4E',sw:17.3,f:12.29,iw:5280,ih:3956,v:15,it:.7,tu:32},p4r:{n:'DJI Phantom 4 RTK ou 4 Pro',sw:13.2,f:8.8,iw:5472,ih:3648,v:10,it:2.5,tu:22},a2s:{n:'DJI Air 2S',sw:13.2,f:8.38,iw:5472,ih:3648,v:10,it:2,tu:22},mini:{n:'DJI Mini 3 Pro ou 4 Pro',sw:9.6,f:6.72,iw:4032,ih:3024,v:8,it:2,tu:24}};
/* o nome do drone é livre: quando dá para reconhecer a câmera, as contas saem sozinhas */
const acha=n=>{n=String(n||'').toLowerCase();return/\bp1\b/.test(n)||/(^|\D)3[05]0(?!\d)/.test(n)&&!/\b([lz]\d|h[23]0|s1)/.test(n)?'p1':/mavic ?3 ?(e\b|ent|m\b|mul)|\bm3[em]\b|matrice ?4[et]?\b|\bm4[et]\b/.test(n)?'m3e':/phantom ?4|\bp4\b/.test(n)?'p4r':/air ?2 ?s/.test(n)?'a2s':/mini ?[34]/.test(n)?'mini':''};
const drone=n=>{const k=acha(n);if(!k)return{n};const{n:c,...x}=CAMS[k];return{n,c,...x}};
const TP={b:['Base','BASE','base','alv-base'],c:['Controle','PC','ponto de controle','alv-ctl'],x:['Verificação','PV','ponto de verificação','alv-ver']};
const AUT={pedir:'A pedir',pedida:'Pedida, aguardando',ok:'Autorizada'};
const CHK=[['aut','Autorização em mãos e dentro do horário'],['cli','Sem chuva, neblina ou vento forte'],['pla','Área e altura conferidas no controle'],['ret','Ponto de retorno gravado, com altura acima dos obstáculos'],['obs','Fios, torres e árvores observados'],['pes','Pessoas e animais fora da área'],['bat','Baterias do drone e do controle carregadas'],['car','Cartão de memória com espaço'],['hel','Hélices firmes e sem trincas'],['bas','Base ligada e pontos de controle no chão']];
const OCO=['Nenhuma','Vento forte','Chuva','Perda de sinal','Bateria fraca','Aeronave por perto','Pouso fora do ponto','Queda ou dano','Não chegou a voar','Outra'];
const AVISO='Este mapa é um alerta para planejar. Quem autoriza o voo é sempre o DECEA, pelo SARPAS. Avisos temporários (NOTAM) não aparecem aqui.';
const SARPAS='https://servicos.decea.mil.br/sarpas/',DPE=4,DPE8=8;

/* ---------- desenho em metros, em volta da área ---------- */
const caixa=R=>{let a=1/0,b=1/0,c=-1/0,d=-1/0;for(const [x,y] of R){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}return[a,b,c,d]};
const meio=R=>{const [a,b,c,d]=caixa(R);return[(a+c)/2,(b+d)/2]};
const plano=o=>{const c=111320*Math.cos(o[1]*K);return{ida:p=>[(p[0]-o[0])*c,(p[1]-o[1])*110574],volta:q=>[+(o[0]+q[0]/c).toFixed(6),+(o[1]+q[1]/110574).toFixed(6)]}};
const dentro=(p,P)=>{let d=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [x,y]=P[i],[u,v]=P[j];if((y>p[1])!==(v>p[1])&&p[0]<(u-x)*(p[1]-y)/(v-y)+x)d=!d}return d};
const dPS=(p,a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],q=x*x+y*y,t=q?Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/q)):0;return Math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*y)};
const lado=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const cruzam=(a,b,c,d)=>lado(a,b,c)*lado(a,b,d)<0&&lado(c,d,a)*lado(c,d,b)<0;
/* menor distância entre a área e outro desenho; 0 quando se tocam ou um está dentro do outro */
function perto(A,B,fechado){
  if(dentro(B[0],A)||fechado&&dentro(A[0],B))return 0;let m=1/0;const n=B.length;
  if(n===1){for(let i=0;i<A.length;i++)m=Math.min(m,dPS(B[0],A[i],A[(i+1)%A.length]));return m}
  for(let i=0;i<A.length;i++){const a=A[i],b=A[(i+1)%A.length];for(let j=0;j<(fechado?n:n-1);j++){const c=B[j],d=B[(j+1)%n];if(cruzam(a,b,c,d))return 0;m=Math.min(m,dPS(a,c,d),dPS(b,c,d),dPS(c,a,b),dPS(d,a,b))}}
  return m}
const m2=A=>{let s=0;for(let i=0;i<A.length;i++){const p=A[i],q=A[(i+1)%A.length];s+=p[0]*q[1]-q[0]*p[1]}return Math.abs(s/2)};
const casca=P=>{P=[...P].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const f=L=>{const h=[];for(const p of L){while(h.length>1&&lado(h[h.length-2],h[h.length-1],p)<=0)h.pop();h.push(p)}h.pop();return h};return P.length<3?P:[...f(P),...f([...P].reverse())]};
/* contorno em volta de pontos, com folga */
function contorno(L,folga=50){if(!L.length)return null;const T=plano(meio(L)),P=L.map(T.ida).flatMap(p=>Array.from({length:12},(_,i)=>[p[0]+folga*Math.cos(i*30*K),p[1]+folga*Math.sin(i*30*K)]));return casca(P).map(T.volta)}
/* linha paralela ao eixo, a w metros */
const desl=(P,w)=>P.map((p,i)=>{const a=P[i-1]||p,b=P[i+1]||p,n=(q,r)=>{const l=Math.hypot(r[0]-q[0],r[1]-q[1])||1;return[-(r[1]-q[1])/l,(r[0]-q[0])/l]},u=i?n(a,p):n(p,b),v=i<P.length-1?n(p,b):u;let x=u[0]+v[0],y=u[1]+v[1];const l=Math.hypot(x,y)||1;x/=l;y/=l;const k=w/Math.max(.5,x*u[0]+y*u[1]);return[p[0]+x*k,p[1]+y*k]});
/* faixa ao longo de um eixo: a área do voo de estrada */
function faixa(L,larg=100){
  const T=plano(meio(L)),P=L.map(T.ida).filter((p,i,a)=>!i||Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1])>1);if(P.length<2)return null;const w=larg/2;
  return[...desl(P,w),...desl(P,-w).reverse()].map(T.volta)}
/* pontos bem espalhados: primeiro os de controle, na borda e no meio; depois os de verificação, no que sobrou */
function distribui(area,nc,nx){
  const T=plano(meio(area)),A=area.map(T.ida),[x0,y0,x1,y1]=caixa(A),r=Math.min(x1-x0,y1-y0),folga=Math.min(25,r*.08),p=Math.max(1,Math.sqrt((x1-x0)*(y1-y0)/3000)),C=[];
  for(let x=x0+p/2;x<x1;x+=p)for(let y=y0+p/2;y<y1;y+=p){const q=[x,y];if(!dentro(q,A))continue;let d=1/0;for(let i=0;i<A.length;i++)d=Math.min(d,dPS(q,A[i],A[(i+1)%A.length]));if(d>=folga)C.push(q)}
  if(!C.length)return[];const c=C.reduce((a,q)=>[a[0]+q[0]/C.length,a[1]+q[1]/C.length],[0,0]),d=C.map(q=>Math.hypot(q[0]-c[0],q[1]-c[1])),S=[];let k=d.indexOf(Math.max(...d));d.fill(1/0);
  while(S.length<nc+nx&&S.length<C.length){S.push(C[k]);C.forEach((q,i)=>{d[i]=Math.min(d[i],Math.hypot(q[0]-C[k][0],q[1]-C[k][1]))});k=d.indexOf(Math.max(...d))}
  return S.map((q,i)=>{const [lo,la]=T.volta(q);return{lo,la,v:i<nc?'c':'x'}})}

/* ---------- contas do voo ---------- */
const cam=v=>v.cam==='outro'?{v:8,it:2,tu:20,...v.camx}:CAMS[v.cam]||CAMS.m3e;
const num=(v,d)=>{const n=parseFloat(String(v??'').replace(',','.'));return isFinite(n)?n:d};
function conta(v){
  const c=cam(v),alt=num(v.alt,0),r={},tem=v.area?.length>2,T=tem&&plano(meio(v.area)),A=tem&&v.area.map(T.ida);
  if(tem){r.m2=m2(A);r.ha=r.m2/1e4;const [a,b,c2,d]=caixa(A);r.raio=Math.max(...A.map(p=>Math.hypot(p[0]-(a+c2)/2,p[1]-(b+d)/2)))}
  if(!(alt>0&&c.sw>0&&c.f>0&&c.iw>0&&c.ih>0))return r;
  const px=r.gsd=alt*c.sw/(c.f*c.iw);r.larg=px*c.iw;r.comp=px*c.ih;const fx=r.faixa=r.larg*(1-Math.min(95,num(v.lat,70))/100),bs=r.base=r.comp*(1-Math.min(95,num(v.lon,80))/100);r.vel=Math.min(c.v,bs/c.it);
  if(!tem)return r;let dist=0,fotos=0;r.linhas=[];const fim=()=>{r.fotos=fotos;r.min=dist/r.vel/60+r.linhas.length*5/60;r.bat=Math.max(1,Math.ceil(r.min/c.tu));return r};
  /* estrada: as linhas acompanham o eixo */
  if(v.eixo?.length>1){const E=v.eixo.map(T.ida).filter((p,i,a)=>!i||Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1])>1),w=num(v.larg,100),n=Math.max(1,Math.ceil(w/fx));
    for(let i=0;i<n;i++){const L=desl(E,(i-(n-1)/2)*w/n),k=L.reduce((s,p,j)=>j?s+Math.hypot(p[0]-L[j-1][0],p[1]-L[j-1][1]):0,0)+2*bs;dist+=k+fx;fotos+=Math.ceil(k/bs)+1;r.linhas.push((i%2?L.reverse():L).map(T.volta))}return fim()}
  /* linhas no sentido mais comprido: o menor retângulo que cabe a área */
  let me=1/0,g=0;const h=casca(A);h.forEach((p,i)=>{const q=h[(i+1)%h.length],a=Math.atan2(q[1]-p[1],q[0]-p[0]);for(const t of [a,a+Math.PI/2]){const Y=h.map(z=>-z[0]*Math.sin(t)+z[1]*Math.cos(t)),w=Math.max(...Y)-Math.min(...Y);if(w<me){me=w;g=t}}});
  const co=Math.cos(g),se=Math.sin(g),B=A.map(([x,y])=>[x*co+y*se,-x*se+y*co]),[,y0,,y1]=caixa(B),n=Math.min(2000,Math.ceil((y1-y0)/fx)+1);
  for(let i=0;i<n;i++){const y=y0+(y1-y0)*Math.min(.9999,Math.max(.0001,n>1?i/(n-1):.5)),X=[];for(let k=0;k<B.length;k++){const p=B[k],q=B[(k+1)%B.length];if((p[1]>y)!==(q[1]>y))X.push(p[0]+(q[0]-p[0])*(y-p[1])/(q[1]-p[1]))}
    X.sort((a,b)=>a-b);for(let k=0;k+1<X.length;k+=2){const a=X[k]-bs,b=X[k+1]+bs;dist+=b-a+fx;fotos+=Math.ceil((b-a)/bs)+1;r.linhas.push([[a,y],[b,y]].map(([u,w])=>T.volta([u*co-w*se,u*se+w*co])))}}
  return fim()}
const tempo=m=>{m=Math.ceil(m);return m<60?`${m} min`:`${Math.floor(m/60)} h${m%60?` ${m%60} min`:''}`};

/* ---------- espaço aéreo: distâncias da ICA 100-40 (em vigor desde 1/7/2026) para aerolevantamento ---------- */
/* [até quantos metros, altura que ainda fica fora da zona restrita]; depois da última, até 120 m */
const ENT=[[1740,0],[2350,30],[2960,60],[3570,90]],CAB=[[3550,0],[4480,30],[5400,60],[6320,90]],HEL=[[1130,0],[1740,30],[2350,60],[2960,90]];
const alt1=(d,L)=>{for(const [m,h] of L)if(d<m)return h;return 120};
const setor=(p,u,r,ab)=>{const a=Math.atan2(u[1],u[0]),P=[p];for(let i=-4;i<=4;i++){const t=a+ab*K*i/4;P.push([p[0]+r*Math.cos(t),p[1]+r*Math.sin(t)])}return P};
/* pistas do aeródromo, com os 300 m além de cada cabeceira que a norma desenha */
const pistas=(a,T)=>a[5].map(([x0,y0,x1,y1])=>{const p=T.ida([x0,y0]),q=T.ida([x1,y1]),l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,u=[(q[0]-p[0])/l,(q[1]-p[1])/l];return{p,q,u,e:[[p[0]-u[0]*300,p[1]-u[1]*300],[q[0]+u[0]*300,q[1]+u[1]*300]]}});
/* terra: altitude do terreno, quando se sabe; separa a área que só começa bem acima do voo */
function confere(D,area,alt,terra){
  const o=meio(area),T=plano(o),A=area.map(T.ida),raio=Math.max(...A.map(p=>Math.hypot(...p))),L=[],km=d=>d<=0?'dentro da área':d<1000?`a ${nf(Math.round(d/10)*10)} m`:`a ${nf(d/1000,1)} km`;alt=num(alt,0);let hmax=120,termo=false,proib=false;
  const frz=(nome,d,h,o1)=>{if(h>=120)return;hmax=Math.min(hmax,h);const fora=alt>h||!h;if(fora)termo=true;
    L.push({c:fora?'wa':'in',o:o1,h,d:Math.round(d),t:`${nome}, ${km(d)}`,x:!h?'A área entra na parte em que nenhuma altura é livre. Precisa do Termo de Coordenação com o responsável.':fora?`A essa distância, só fica fora da zona restrita quem voa até ${h} m. Baixe a altura ou peça o Termo de Coordenação ao responsável.`:`Voe no máximo a ${h} m neste local. Acima disso, precisa do Termo de Coordenação.`})};
  for(const a of D.a){const c=T.ida(a);if(Math.hypot(...c)>raio+12000)continue;let h=120,d=1/0;const ab=a[4]?27:20,mg=a[4]?300:0;
    if(a[5].length)for(const r of pistas(a,T)){const e=perto(A,r.e)-mg;d=Math.min(d,e);h=Math.min(h,alt1(e,ENT));for(const [p,u] of [[r.p,[-r.u[0],-r.u[1]]],[r.q,r.u]])for(const [m,z] of CAB)if(z<h&&perto(A,setor(p,u,m+300+mg,ab),true)===0){h=z;break}}
    else{d=perto(A,[c]);h=alt1(d-900,CAB)}
    frz(`Aeródromo ${a[2]}`,Math.max(0,d),h,1)}
  for(const a of D.h){const c=T.ida(a);if(Math.hypot(...c)>raio+4000)continue;const d=perto(A,[c]);frz(`Heliponto ${a[2]}`,d,alt1(d,a[3]?ENT:HEL),2)}
  const [x0,y0,x1,y1]=caixa(area),em={p:'Área proibida',r:'Área restrita',d:'Área perigosa',h:'Rota de helicópteros'},vi=new Set();
  for(const [t,nome,inf,,g] of D.z){if(inf>=10000)continue;const [a,b,c,d]=caixa(g);if(a>x1||c<x0||b>y1||d<y0||vi.has(t+nome)||perto(A,g.map(T.ida),true)>0)continue;vi.add(t+nome);
    const ini=inf>0?` Ela começa a ${nf(inf*.3048)} m acima do nível do mar: confira a altitude do terreno.`:'';
    if(inf>0&&terra!=null&&inf*.3048-terra-300>alt){L.push({c:'in',o:3,d:0,t:`${em[t]}: ${nome}`,x:`Só começa a ${nf(inf*.3048)} m acima do nível do mar, bem acima do voo. O terreno aqui fica perto de ${nf(terra)} m.`});continue}
    if(t==='p'||t==='h')proib=true;if(t==='r')termo=true;
    L.push({c:t==='p'||t==='h'?'er':t==='r'?'wa':'in',o:0,d:0,t:`${em[t]}: ${nome}`,x:({p:'Voo de drone proibido. Mude a área.',h:'A norma não permite voo de drone cruzando rota especial de helicópteros. Mude a área.',r:'Precisa do Termo de Coordenação com quem controla a área.',d:'Não exige Termo de Coordenação, mas há risco no local. O piloto decide se aceita.'})[t]+ini})}
  if(alt>120)L.push({c:'wa',o:0,d:0,t:`Altura de ${nf(alt)} m`,x:'Acima de 120 m o pedido precisa de 8 dias corridos e de mais análise.'});
  const P={er:0,wa:1,in:2};L.sort((a,b)=>P[a.c]-P[b.c]||a.d-b.d);const n=proib?'er':termo||alt>120?'wa':L.length?'in':'ok';
  return{n,termo,h:hmax,em:D.emenda,tot:L.length,L:L.slice(0,8).map(({c,t,x})=>({c,t,x})),tit:proib?'Voo proibido neste local':termo?'Precisa de Termo de Coordenação':alt>120?'Altura acima do limite comum':hmax<120?`Atenção: voe até ${hmax} m neste local`:n==='in'?'Atenção no local':'Nenhuma restrição encontrada'}}
/* zonas para desenhar no mapa: [{c,g:[[lo,la]…]}] */
function zonas(D,area){
  const T=plano(meio(area)),R=Math.max(...area.map(T.ida).map(p=>Math.hypot(...p)))+15000,F=[],arco=(c,r,a,b,n=18)=>Array.from({length:n+1},(_,i)=>{const t=a+(b-a)*i/n;return[c[0]+r*Math.cos(t),c[1]+r*Math.sin(t)]}),poe=(c,P)=>F.push({c,g:P.map(T.volta)});
  for(const a of D.a){const c=T.ida(a);if(Math.hypot(...c)>R)continue;for(const [cor,re,rc] of [['wa',3570,6320],['er',1740,3550]]){if(!a[5].length){poe(cor,arco(c,rc,0,2*Math.PI,36));continue}
    for(const r of pistas(a,T)){const t=Math.atan2(r.u[1],r.u[0]);poe(cor,[...arco(r.e[1],re,t-Math.PI/2,t+Math.PI/2),...arco(r.e[0],re,t+Math.PI/2,t+1.5*Math.PI)]);poe(cor,setor(r.p,[-r.u[0],-r.u[1]],rc+300,a[4]?27:20));poe(cor,setor(r.q,r.u,rc+300,a[4]?27:20))}}}
  for(const a of D.h){const c=T.ida(a);if(Math.hypot(...c)<R)for(const [cor,r] of [['wa',a[3]?3570:2960],['er',a[3]?1740:1130]])poe(cor,arco(c,r,0,2*Math.PI,36))}
  const [x0,y0,x1,y1]=caixa(area);for(const [t,,inf,,g] of D.z){const [a,b,c,d]=caixa(g);if(inf<10000&&a<x1+.2&&c>x0-.2&&b<y1+.2&&d>y0-.2)F.push({c:t==='p'||t==='h'?'er':'wa',g})}
  return F}

/* ---------- datas e clima ---------- */
const dia=(s,h='12:00')=>{const [a,m,d]=String(s).split('-').map(Number),[x,y]=h.split(':').map(Number);return new Date(a,m-1,d,x,y||0)},iso=t=>`${t.getFullYear()}-${pad(t.getMonth()+1)}-${pad(t.getDate())}`,dm=s=>s?s.split('-').reverse().join('/'):'';
/* último dia para pedir no SARPAS: 4 dias corridos antes (8 acima de 120 m) */
function prazo(v){if(!v.dia)return null;const n=num(v.alt,0)>120?DPE8:DPE,d=dia(v.dia);d.setDate(d.getDate()-n);const h=dia(iso(new Date())),cedo=new Date(h);cedo.setDate(cedo.getDate()+n);return{n,ate:iso(d),faltam:Math.round((d-h)/864e5),cedo:iso(cedo)}}
const VENTO=28; // km/h a 10 m do chão; lá em cima costuma ser mais forte
const guardados=()=>{try{return JSON.parse(localStorage.getItem('voo-clima')||'{}')}catch{return{}}};
/* previsão do Instituto Meteorológico da Noruega (MET Norway), com o lugar arredondado para cerca de 1 km */
async function previsao(la,lo){
  const k=`${la.toFixed(2)},${lo.toFixed(2)}`,G=guardados(),v=G[k];if(v&&v.exp>Date.now())return v;
  try{const r=await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${la.toFixed(2)}&lon=${lo.toFixed(2)}`);if(!r.ok)throw new Error('clima '+r.status);
    const j=await r.json(),S=j.properties.timeseries.map(x=>{const i=x.data.instant.details,p=x.data.next_1_hours||x.data.next_6_hours;return p?[Date.parse(x.time),Math.round(i.wind_speed*3.6),Math.round(i.wind_from_direction),p.details?.precipitation_amount??0,x.data.next_1_hours?1:6,Math.round(i.cloud_area_fraction??0),Math.round(i.air_temperature),Math.round(i.fog_area_fraction??0)]:null}).filter(Boolean),n={t:Date.now(),exp:Math.max(Date.now()+18e5,Date.parse(r.headers.get('expires'))||0),S,z:j.geometry?.coordinates?.[2]};
    for(const q in G)if(Date.now()-G[q].t>2*864e5)delete G[q];G[k]=n;try{localStorage.setItem('voo-clima',JSON.stringify(G))}catch{}return n}
  catch(e){if(v)return v;throw e}}
const boa=h=>h.v<=VENTO&&h.ch/h.pas<.1&&h.ne<20;
function clima(P,v){
  const a=dia(v.dia,v.h0||'07:00').getTime(),b=dia(v.dia,v.h1||'17:00').getTime(),hoje=dia(iso(new Date()),'00:00').getTime(),r={t:P.t,H:[],n:''};
  if(b<hoje)return{...r,tit:'A data do voo já passou'};
  const u=P.S[P.S.length-1];if(!u||a>u[0]+216e5)return{...r,tit:'A previsão aparece 9 dias antes do voo'};
  r.H=P.S.filter(s=>s[0]<b&&s[0]+s[4]*36e5>a).map(s=>({h:s[0],v:s[1],di:['N','NE','L','SE','S','SO','O','NO'][Math.round(s[2]/45)%8],ch:s[3],pas:s[4],nu:s[5],te:s[6],ne:s[7]}));
  if(!r.H.length)return{...r,tit:'Sem previsão para esse horário'};
  r.vmax=Math.max(...r.H.map(h=>h.v));r.chuva=r.H.reduce((a,h)=>a+h.ch,0);r.te=[Math.min(...r.H.map(h=>h.te)),Math.max(...r.H.map(h=>h.te))];r.nu=Math.round(r.H.reduce((a,h)=>a+h.nu,0)/r.H.length);
  const B=r.H.map(boa),bons=B.filter(Boolean).length,m=[r.H.some(h=>h.ch/h.pas>=.1)&&'chuva',r.vmax>VENTO&&'vento forte',r.H.some(h=>h.ne>=20)&&'neblina'].filter(Boolean).join(' e ');
  r.n=bons===B.length?'ok':bons?'wa':'er';r.tit=r.n==='ok'?'Tempo bom para voar':r.n==='wa'?`Atenção: ${m} em parte do horário`:`Tempo ruim para voar: ${m}`;
  if(r.n==='wa'){let i=0,me=[0,0];while(i<B.length){if(!B[i]){i++;continue}let j=i;while(j<B.length&&B[j])j++;if(j-i>me[1]-me[0])me=[i,j];i=j}const f=t=>`${new Date(Math.min(Math.max(t,a),b)).getHours()}h`,x=r.H[me[1]-1];r.jan=`Melhor horário: ${f(r.H[me[0]].h)} às ${f(x.h+x.pas*36e5)}`}
  return r}

/* ---------- textos e arquivos ---------- */
const X=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const gms=(v,p,n)=>{const a=Math.abs(v);let s=Math.round(a*3600);const g=Math.floor(s/3600);s-=g*3600;return`${pad(g)}°${pad(Math.floor(s/60))}'${pad(s%60)}" ${v<0?n:p}`};
const lugar=v=>{const [lo,la]=meio(v.area);return{la,lo,t:`${gms(la,'N','S')}  ${gms(lo,'L','O')}`}};
/* voo de mais de um dia: dia é o primeiro e dia2, o último */
const fimV=v=>v.dia&&v.dia2>v.dia?v.dia2:v.dia||'';
const dias=v=>{const L=[];if(!v.dia)return L;const d=dia(v.dia),f=fimV(v);while(L.length<31){const s=iso(d);if(s>f)break;L.push(s);d.setDate(d.getDate()+1)}return L};
const datas=v=>{const f=fimV(v),n=dias(v).length;return n<2?dm(f):n<3?`${dm(v.dia).slice(0,5)} e ${dm(f)}`:`${dm(v.dia).slice(0,5)} a ${dm(f)}`};
const quando=v=>v.dia?`${datas(v)}${v.h0?`, das ${v.h0} às ${v.h1||'—'}`:''}`:'Sem data';
/* pts: [{n,v,la,lo}] */
function kml(nome,v,pts){const eixo=pts&&v.eixo?.length>1?v.eixo:null;pts=(pts||[]).filter(p=>p.lo!=null);const pm=p=>`    <Placemark><name>${X(p.n)}</name><description>${X(TP[p.v]?.[0]||'')}</description><Point><coordinates>${p.lo.toFixed(7)},${p.la.toFixed(7)},0</coordinates></Point></Placemark>`,A=v.area?.length>2?[...v.area,v.area[0]]:null;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2">\n<Document><name>${X(nome)} - voo</name>\n<Style id="a"><LineStyle><color>ff2a7af0</color><width>3</width></LineStyle><PolyStyle><color>332a7af0</color></PolyStyle></Style>\n${A?`  <Placemark><name>Área do voo</name><description>Altura ${X(v.alt)} m</description><styleUrl>#a</styleUrl><Polygon><tessellate>1</tessellate><outerBoundaryIs><LinearRing><coordinates>${A.map(p=>`${p[0].toFixed(7)},${p[1].toFixed(7)},0`).join(' ')}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>\n`:''}${eixo?`  <Placemark><name>Eixo</name><Style><LineStyle><color>ff00ffff</color><width>3</width></LineStyle></Style><LineString><tessellate>1</tessellate><coordinates>${eixo.map(p=>`${p[0].toFixed(7)},${p[1].toFixed(7)},0`).join(' ')}</coordinates></LineString></Placemark>\n`:''}${pts.length?`  <Folder><name>Base e pontos</name>\n${pts.map(pm).join('\n')}\n  </Folder>\n`:''}</Document>\n</kml>`}
/* só a área: é o que se envia no pedido e no programa do drone */
const nomeD=v=>v.cam==='outro'?v.camx?.n||'':cam(v).n;
function resumo(nome,v,pts=[]){
  const c=conta(v),e=v.esp,a=v.aut||{},q=k=>pts.filter(p=>p.v===k).length,L=[['Serviço',nome],['Descrição',v.desc],['Data do voo',quando(v)],['Tipo de operação','Aerolevantamento, com o drone à vista do piloto (VLOS)'],['Drone',nomeD(v)]];
  if(v.area?.length>2){const p=lugar(v);L.push(['Centro da área',`${p.t}  (${p.la.toFixed(6)}, ${p.lo.toFixed(6)})`],['Raio que cobre a área',`${nf(Math.ceil((c?.raio||0)/10)*10)} m`],['Área',`${nf(c?.ha||0,1)} ha (${nf((c?.ha||0)/100,3)} km²)`])}
  L.push(['Altura máxima do voo',`${v.alt||'—'} m (${nf(num(v.alt,0)*3.28084)} pés) acima do terreno`],['Sobreposição',`${v.lon||80}% frontal e ${v.lat||70}% lateral`]);
  if(c.gsd)L.push(['Tamanho do pixel no chão (GSD)',`${nf(c.gsd*100,1)} cm`]);if(c?.fotos)L.push(['Estimativa',`${nf(c.fotos)} fotos, ${tempo(c.min)} de voo, ${c.bat} ${c.bat===1?'bateria':'baterias'}`]);
  L.push(['Base e pontos',`${q('b')} de base, ${q('c')} de controle, ${q('x')} de verificação`],['Autorização',`${AUT[a.sit||'pedir']}${a.num?` · nº ${a.num}`:''}${a.ate?` · válida até ${dm(a.ate)}`:''}`]);
  if(e){L.push(['Espaço aéreo',`${e.tit} (dados do DECEA de ${dm(e.em)})`]);e.L.forEach(x=>L.push(['',`${x.t}. ${x.x}`]))}
  return L.filter(x=>x[1])}
const texto=(nome,v,pts)=>'PLANO DE VOO COM DRONE\r\n\r\n'+resumo(nome,v,pts).map(([a,b])=>a?`${a}: ${b}`:`  - ${b}`).join('\r\n')+`\r\n\r\n${AVISO}\r\n`;
const dur=x=>x.fim&&x.ini?Math.max(1,Math.round((x.fim-x.ini)/6e4)):0;
const soma=x=>x.tp==='chk'?`Conferência antes do voo · ${CHK.filter(c=>x.ck?.[c[0]]).length} de ${CHK.length}`:x.fim?[`Voo de ${dur(x)} min`,x.bat&&`bateria ${x.bat}`,x.nf&&`${x.nf} fotos`,x.oc&&x.oc!=='Nenhuma'&&`ocorrência: ${x.oc.toLowerCase()}`].filter(Boolean).join(' · '):'Em voo';
/* linhas para as planilhas; quem chama põe o operador e formata data e número */
const CV=['voo','inicio','fim','minutos','bateria','fotos','ocorrencia','e_decolagem','n_decolagem','precisao_m','observacao','operador'],CP=['ponto','tipo','e_plano','n_plano','altura_inicio','altura_fim','diferenca_mm','motivo','tipo_medida','equipamento','serie','inicio','fim','e_celular','n_celular','foto_ponto','foto_antena','observacao','operador'],CC=['conferencia','data',...CHK.map(c=>c[1]),'operador'];
/* m: ponto com o registro do campo; x: voo ou conferência; q: operador; h: {dh: data e hora, cn: número} */
const lP=(m,q,h)=>[m.n,TP[m.v]?.[0]||'',h.cn(m.E,3),h.cn(m.N,3),m.h0,m.h1,m.dif,m.mot,m.tipo,m.eqn,m.ser,h.dh(m.t),h.dh(m.tf),h.cn(m.fa?.E,3),h.cn(m.fa?.N,3),m.fa?`${m.n}_A.jpg`:'',m.fb?`${m.n}_B.jpg`:'',m.obs,q];
const lV=(x,q,h)=>[x.id,h.dh(x.ini),h.dh(x.fim),dur(x)||'',x.bat,x.nf,x.oc,h.cn(x.E,3),h.cn(x.N,3),x.acc,x.obs,q],lC=(x,q,h)=>[x.id,h.dh(x.t),...CHK.map(c=>x.ck?.[c[0]]?'Sim':'Não'),q];
globalThis.VOO={drone,nomeD,fimV,dias,datas,lP,lV,lC,CAMS,TP,AUT,CHK,OCO,AVISO,SARPAS,VENTO,CV,CP,CC,nf,num,cam,conta,tempo,contorno,faixa,distribui,confere,zonas,meio,dentro,dia,iso,dm,prazo,previsao,clima,boa,lugar,quando,kml,resumo,texto,dur,soma,tem:s=>!!s?.mods?.voo&&!s.mods.voo.off};
})();