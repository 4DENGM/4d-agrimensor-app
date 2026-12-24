/* Mapa do 4D Agrimensor: estradas do OpenStreetMap servidas pelo OpenFreeMap, que podem ficar guardadas no celular.
   Regras de uso do OpenFreeMap para guardar: a pedido da pessoa, até 3000 quadros e 50 MB por vez, no máximo 4 ao mesmo tempo. */
(()=>{
const BASE=(document.currentScript?.src||'').replace(/[^/]*$/,''); // o Gerenciador usa este mesmo arquivo, de outra pasta
const HOST='https://tiles.openfreemap.org',CX='agr4d-mapa',MODELO='agr4d-mapa-modelo',MAXQ=3000,MAXB=50*1048576;
const R=Math.PI/180,rede={modelo:'',indo:null,renovou:false};
const vazio=()=>new ArrayBuffer(0),chave=q=>`${HOST}/guardado/${q}`;

/* o endereço dos quadros muda a cada atualização do mapa */
function endereco(novo){
  if(rede.modelo&&!novo)return Promise.resolve(rede.modelo);
  return rede.indo||(rede.indo=(async()=>{
    try{const r=await fetch(HOST+'/planet',{cache:'no-cache'});if(!r.ok)throw new Error('mapa '+r.status);const u=(await r.json()).tiles[0];if(!u.startsWith(HOST+'/'))throw new Error('mapa: endereço');rede.modelo=u;try{localStorage.setItem(MODELO,u)}catch{}}
    catch(e){if(!rede.modelo)try{rede.modelo=localStorage.getItem(MODELO)||''}catch{}if(!rede.modelo)throw e}
    finally{rede.indo=null}
    return rede.modelo})());
}
async function baixa(q,signal){
  const [z,x,y]=q.split('/');
  for(let i=0;i<2;i++){
    const r=await fetch((await endereco(i>0)).replace('{z}',z).replace('{x}',x).replace('{y}',y),{signal});
    if(r.status===204)return vazio();
    if(r.ok)return r.arrayBuffer();
    if(r.status!==404)throw new Error('mapa '+r.status);
    if(rede.renovou)break;rede.renovou=true}
  return vazio(); // fora da área com dados
}
async function guardado(q){try{const r=await (await caches.open(CX)).match(chave(q));return r?r.arrayBuffer():null}catch{return null}}

/* ---------- programa do mapa, carregado só quando o mapa abre ---------- */
let prog=null;
function carrega(){return prog||(prog=new Promise((ok,no)=>{const s=document.createElement('script');s.src=BASE+'maplibre-gl.js?v=4.7.1';
  s.onload=()=>{const M=window.maplibregl;
    M.addProtocol('mapa4d',async(p,ac)=>{const q=p.url.slice(9);
      if(q.startsWith('letra/')){if(!q.endsWith('/0-255'))return{data:vazio()};const r=await fetch(BASE+(q.includes('Bold')?'letra-b.pbf':'letra-r.pbf'));return{data:r.ok?await r.arrayBuffer():vazio()}}
      return{data:await guardado(q)||await baixa(q,ac.signal)}});
    ok(M)};
  s.onerror=()=>{prog=null;s.remove();no(new Error('programa do mapa'))};document.head.append(s)}))}

/* ---------- desenho ---------- */
const COR={
  noite:{fundo:'#14171b',mato:'#172119',cidade:'#1b1e24',agua:'#17303f',pred:'#23272e',borda:'#0c0d0f',via:['#d9a066','#a98b6c','#6d737e','#4d525b'],trilha:'#6b6257',div:'#6b6f78',txt:'#dcdad4',hal:'#0c0d0f',nome:'#f4f2ec'},
  sol:{fundo:'#f7f5f0',mato:'#dfeada',cidade:'#eae7e0',agua:'#a9d3e8',pred:'#dcd8cf',borda:'#8b867b',via:['#f2a03d','#f7cf7d','#ffffff','#ffffff'],trilha:'#8a6d4a',div:'#7a776f',txt:'#33312c',hal:'#ffffff',nome:'#0b0c0e'}};
const PT={impl:'#f07a2a',ras:'#f0c23a',ok:'#2fa866',ap:'#2f86ea',item:'#8a94a6',ponto:'#e2559a'};
const larg=(a,b,c)=>['interpolate',['exponential',1.5],['zoom'],6,a,12,b,17,c];
const fc=f=>({type:'FeatureCollection',features:f});
function estilo(sol,d,eu){
  const C=COR[sol?'sol':'noite'],V=[['motorway','trunk'],['primary','secondary'],['tertiary'],['minor','service','busway']],W=[larg(1.4,4,20),larg(.9,3.2,16),larg(.5,2.2,13),larg(.1,1.1,9)],B=[larg(2.2,5.6,23),larg(1.4,4.6,19),larg(.8,3.4,16),larg(.1,1.9,11.5)];
  const via=c=>['all',['==','$type','LineString'],['in','class',...c]],r={'line-cap':'round','line-join':'round'},nm=['coalesce',['get','name:pt'],['get','name:latin'],['get','name']],negr=['Noto Sans Bold'],norm=['Noto Sans Regular'],L=(id,sl,o)=>({id,source:'est','source-layer':sl,...o});
  return{version:8,glyphs:'mapa4d://letra/{fontstack}/{range}',
    sources:{est:{type:'vector',tiles:['mapa4d://{z}/{x}/{y}'],minzoom:0,maxzoom:14},tra:{type:'geojson',data:d.tra},eu:{type:'geojson',data:eu},pts:{type:'geojson',data:d.pts}},
    layers:[
      {id:'fundo',type:'background',paint:{'background-color':C.fundo}},
      L('mato','landcover',{type:'fill',filter:['in','class','wood','grass','wetland'],paint:{'fill-color':C.mato,'fill-opacity':.8}}),
      L('cidade','landuse',{type:'fill',filter:['in','class','residential','suburb','neighbourhood','industrial','commercial'],paint:{'fill-color':C.cidade}}),
      L('agua','water',{type:'fill',paint:{'fill-color':C.agua}}),
      L('rio','waterway',{type:'line',paint:{'line-color':C.agua,'line-width':larg(.6,1.6,6)}}),
      L('pred','building',{type:'fill',minzoom:14,paint:{'fill-color':C.pred}}),
      L('divisa','boundary',{type:'line',filter:['all',['<=','admin_level',4],['!=','maritime',1]],paint:{'line-color':C.div,'line-width':1,'line-dasharray':[4,3]}}),
      L('trilha','transportation',{type:'line',minzoom:11,filter:['in','class','track','path'],paint:{'line-color':C.trilha,'line-width':larg(.5,1.3,4),'line-dasharray':[3,1.6]}}),
      L('trem','transportation',{type:'line',minzoom:10,filter:['==','class','rail'],paint:{'line-color':C.div,'line-width':1.4,'line-dasharray':[2,2]}}),
      ...[3,2,1,0].map(i=>L('b'+i,'transportation',{type:'line',filter:via(V[i]),layout:r,paint:{'line-color':C.borda,'line-width':B[i]}})),
      ...[3,2,1,0].map(i=>L('v'+i,'transportation',{type:'line',filter:via(V[i]),layout:r,paint:{'line-color':C.via[i],'line-width':W[i]}})),
      {id:'tra-b',type:'line',source:'tra',layout:r,paint:{'line-color':C.hal,'line-width':8,'line-opacity':.7}},
      {id:'tra',type:'line',source:'tra',layout:r,paint:{'line-color':PT.impl,'line-width':3.5,'line-dasharray':[2,1.4]}},
      L('via-nome','transportation_name',{type:'symbol',minzoom:13,filter:['has','name'],layout:{'symbol-placement':'line','text-field':nm,'text-font':norm,'text-size':12},paint:{'text-color':C.txt,'text-halo-color':C.hal,'text-halo-width':1.6}}),
      L('via-cod','transportation_name',{type:'symbol',minzoom:7,filter:['has','ref'],layout:{'symbol-placement':'line','symbol-spacing':320,'text-rotation-alignment':'viewport','text-field':['get','ref'],'text-font':negr,'text-size':12},paint:{'text-color':C.txt,'text-halo-color':C.hal,'text-halo-width':2.4}}),
      L('lugar','place',{type:'symbol',filter:['in','class','city','town','village','hamlet','suburb','locality','isolated_dwelling'],layout:{'text-field':nm,'text-font':negr,'text-size':['match',['get','class'],'city',17,'town',15,13],'text-max-width':8},paint:{'text-color':C.txt,'text-halo-color':C.hal,'text-halo-width':1.8}}),
      {id:'eu-raio',type:'fill',source:'eu',filter:['==','$type','Polygon'],paint:{'fill-color':'#3d8bfd','fill-opacity':.18}},
      {id:'aviso',type:'circle',source:'pts',filter:['==','av',1],paint:{'circle-radius':19,'circle-color':PT.impl,'circle-opacity':.16,'circle-stroke-color':PT.impl,'circle-stroke-width':2.5}},
      {id:'pts-n',type:'symbol',source:'pts',layout:{'icon-image':['get','i'],'icon-allow-overlap':true,'icon-ignore-placement':true,'symbol-sort-key':['get','o'],'icon-size':['interpolate',['linear'],['zoom'],10,['match',['get','o'],1,.4,2,.7,.95],15,['match',['get','o'],1,.9,2,1,1.2]]}},
      {id:'pts-t',type:'symbol',source:'pts',layout:{'text-field':['get','n'],'text-font':negr,'text-size':14,'text-anchor':'left','text-offset':[1,0],'text-optional':true,'symbol-sort-key':['-',['get','o']]},paint:{'text-color':C.nome,'text-halo-color':C.hal,'text-halo-width':2.2}},
      {id:'eu',type:'circle',source:'eu',filter:['==','$type','Point'],paint:{'circle-radius':8,'circle-color':'#3d8bfd','circle-stroke-color':'#fff','circle-stroke-width':3}}
    ]};
}
/* desenhos dos pontos: triângulo = marco, círculo = ponto, quadrado = item levantado */
function figura(id){
  const [f,c]=id.split('-'),n=56,k=document.createElement('canvas');k.width=k.height=n;const x=k.getContext('2d');x.lineJoin='round';x.lineWidth=5;x.strokeStyle='#fff';x.fillStyle=PT[c]||'#888';x.beginPath();
  if(f==='tri'){x.moveTo(28,7);x.lineTo(50,46);x.lineTo(6,46);x.closePath()}else if(f==='qua')x.rect(15,15,26,26);else x.arc(28,28,14,0,7);
  x.stroke();x.fill();if(f==='tri'){x.fillStyle='#fff';x.beginPath();x.arc(28,33,4.5,0,7);x.fill()}
  return x.getImageData(0,0,n,n);
}
/* pontos: [{k,n,la,lo,i:'tri-impl',av,o}]; trecho: [[[lo,la],…],…] */
const monta=o=>({pts:fc(o.pontos.map(({la,lo,k,n,i,av,o})=>({type:'Feature',geometry:{type:'Point',coordinates:[lo,la]},properties:{k,n,i,av:av?1:0,o:o||0}}))),tra:fc((o.trecho||[]).map(l=>({type:'Feature',geometry:{type:'LineString',coordinates:l},properties:{}})))});
function euGeo(u){
  if(!u)return fc([]);const f=[{type:'Feature',geometry:{type:'Point',coordinates:[u.lo,u.la]},properties:{}}],a=Math.min(u.acc||0,3000);
  if(a>8){const c=[];for(let i=0;i<=36;i++){const t=i*10*R;c.push([u.lo+a*Math.sin(t)/(111320*Math.cos(u.la*R)),u.la+a*Math.cos(t)/110574])}f.push({type:'Feature',geometry:{type:'Polygon',coordinates:[c]},properties:{}})}
  return fc(f);
}
async function cria(el,o){
  const M=await carrega();let sol=o.sol,d=o.dados,g=monta(d),eu=euGeo(null);
  const m=new M.Map({container:el,style:estilo(sol,g,eu),center:[-53,-15],zoom:3.4,minZoom:3,maxZoom:19,attributionControl:false,dragRotate:false,pitchWithRotate:false,touchPitch:false,fadeDuration:0,renderWorldCopies:false,...(o.cam||{})});
  m.touchZoomRotate.disableRotation();m.keyboard.disableRotation();
  m.on('styleimagemissing',e=>{if(/^(tri|cir|qua)-/.test(e.id)&&!m.hasImage(e.id))m.addImage(e.id,figura(e.id),{pixelRatio:2})});
  m.on('error',e=>console.warn('mapa',e.error?.message||e.error));
  m.on('click',e=>{const P=e.point,L=m.queryRenderedFeatures([[P.x-20,P.y-20],[P.x+20,P.y+20]],{layers:['pts-n']}).map(f=>{const q=m.project(f.geometry.coordinates);return[Math.hypot(q.x-P.x,q.y-P.y),f.properties]}).sort((a,b)=>a[0]-b[0]);if(L[0])o.toque(L[0][1].k,L[0][1].n)});
  m.on('dragstart',()=>o.solta?.());
  const F=(n,x)=>{const s=m.getSource(n);if(s)s.setData(x)};
  const api={m,
    dados(x){d=x;g=monta(d);F('pts',g.pts);F('tra',g.tra)},
    eu(u,segue){eu=euGeo(u);F('eu',eu);if(segue&&u)m.easeTo({center:[u.lo,u.la],duration:700})},
    vai(p,z=15){m.easeTo({center:[p.lo,p.la],zoom:Math.max(m.getZoom(),z),duration:700})},
    tudo(ja){const L=[...d.pontos.map(p=>[p.lo,p.la]),...(d.trecho||[]).flat()];if(!L.length)return false;const x=L.map(p=>p[0]),y=L.map(p=>p[1]);
      m.fitBounds([[Math.min(...x),Math.min(...y)],[Math.max(...x),Math.max(...y)]],{padding:{top:70,bottom:130,left:44,right:70},maxZoom:15.5,duration:ja?0:700});return true},
    tema(s){sol=s;m.setStyle(estilo(sol,g,eu),{diff:false})},
    cam:()=>({center:m.getCenter().toArray(),zoom:m.getZoom()}),
    fim(){m.remove()}};
  if(!o.cam)api.tudo(true);
  return api;
}

/* ---------- guardar para usar sem sinal ---------- */
const qx=(lo,z)=>Math.floor((lo+180)/360*2**z),qy=(la,z)=>Math.floor((1-Math.asinh(Math.tan(la*R))/Math.PI)/2*2**z);
function caixa(S,z,la0,lo0,la1,lo1,km){
  const a=km/110.574,b=km/(111.32*Math.cos((la0+la1)/2*R)),n=2**z-1;
  for(let x=Math.max(0,qx(lo0-b,z));x<=Math.min(n,qx(lo1+b,z));x++)for(let y=Math.max(0,qy(la1+a,z));y<=Math.min(n,qy(la0-a,z));y++){S.add(`${z}/${x}/${y}`);if(S.size>MAXQ)return}
}
/* escolhe a área: toda a região se couber; senão, uma faixa em volta dos pontos e do trecho; por fim, menos detalhe */
function quadros(o){
  const P=o.pontos.map(p=>[p.lo,p.la]);
  for(const l of o.trecho||[])l.forEach((p,i)=>{P.push(p);if(!i)return;const q=l[i-1],km=Math.hypot((p[0]-q[0])*111*Math.cos(p[1]*R),(p[1]-q[1])*111),n=Math.floor(km);for(let j=1;j<n;j++)P.push([q[0]+(p[0]-q[0])*j/n,q[1]+(p[1]-q[1])*j/n])});
  if(!P.length)return{L:[],zmax:0};
  let lo0=180,lo1=-180,la0=90,la1=-90;for(const [x,y] of P){lo0=Math.min(lo0,x);lo1=Math.max(lo1,x);la0=Math.min(la0,y);la1=Math.max(la1,y)}
  for(const [zmax,km] of [[14,0],[14,5],[14,3],[14,1.5],[13,3],[12,3],[11,3],[10,3],[8,3]]){
    const S=new Set();
    for(let z=3;z<=zmax&&S.size<=MAXQ;z++){if(!km||z<=8)caixa(S,z,la0,lo0,la1,lo1,z<=9?25:6);else for(const [x,y] of P){caixa(S,z,y,x,y,x,z<=10?12:km);if(S.size>MAXQ)break}}
    if(S.size<=MAXQ)return{L:[...S],zmax}}
  return{L:[],zmax:0};
}
async function guarda(o,anda){
  const {L,zmax}=quadros(o),cx=await caches.open(CX);if(!L.length)throw new Error('area');
  let i=0,feitos=0,bytes=0,erro=null,cheio=false;const ac=new AbortController();rede.renovou=false;await endereco(true);
  await Promise.all([0,1,2,3].map(async()=>{
    while(i<L.length&&!erro&&!cheio){const q=L[i++];
      try{let b;for(let t=0;;t++)try{b=await baixa(q,ac.signal);break}catch(e){if(t>1||erro)throw e;await new Promise(r=>setTimeout(r,900*(t+1)))}
        await cx.put(chave(q),new Response(b));bytes+=b.byteLength;feitos++;anda?.(feitos,L.length);if(bytes>MAXB)cheio=true}
      catch(e){if(!erro){erro=e;ac.abort()}}}}));
  if(erro)throw erro;
  return{q:feitos,bytes,zmax,parcial:cheio||zmax<14};
}
const limpa=()=>caches.delete(CX).catch(()=>{});
window.MAPA={cria,guarda,limpa,quadros,PT};
})();
