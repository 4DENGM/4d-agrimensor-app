/* Voo com drone: o que o escritório manda para a equipe (autorização, área ou eixo, pontos de controle e recado), a previsão do dia e os arquivos.
   O mesmo arquivo serve ao Gerenciador, ao app de campo (app/voo.js) e à função "nuvem": altere em assets/ e copie.
   As contas de plano de voo e de espaço aéreo estão guardadas em ferramentas/voo-calculos.js, para os próximos aplicativos. */
(()=>{
const nf=(v,d=0)=>Number(v).toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d}),pad=n=>String(n).padStart(2,'0');
const X=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ALV='alv-ctl'; // desenho do ponto de controle no mapa

/* v = mods.voo: {desc, area, mais (outras áreas), tra (linhas), aut:{p: páginas}}; eixo é a linha única dos serviços antigos */
const areas=v=>v?.area?.length>2?[v.area,...(v.mais||[])]:[];
const linhas=v=>v?.tra?.length?v.tra:v?.eixo?.length>1?[v.eixo]:[];
/* o que há para a equipe, em palavras; vazio = serviço sem voo */
const resumo=s=>{const v=s?.mods?.voo||{},n=(s?.mar||[]).filter(m=>m.v).length;return[(v.aut?.p?.length||v.aut?.gd)&&'Autorização',areas(v).length&&'Área',linhas(v).length&&'Eixo',n&&`${n} ${n===1?'ponto':'pontos'} de controle`,v.desc&&'Recado'].filter(Boolean)};
const tem=s=>resumo(s).length>0;
/* caixa em volta de tudo: [lon mín, lat mín, lon máx, lat máx] */
function caixa(v,pts=[]){const L=[...areas(v).flat(),...linhas(v).flat()],P=L.length?L:pts.filter(p=>p.lo!=null).map(p=>[p.lo,p.la]);if(!P.length)return null;let a=1/0,b=1/0,c=-1/0,d=-1/0;for(const [x,y] of P){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}return[a,b,c,d]}
const onde=(v,pts)=>{const c=caixa(v,pts);return c&&{lo:(c[0]+c[2])/2,la:(c[1]+c[3])/2}};
const ha=A=>A.reduce((t,a)=>{const k=111320*Math.cos(a[0][1]*Math.PI/180)*110574;let s=0;for(let i=0;i<a.length;i++){const p=a[i],q=a[(i+1)%a.length];s+=(p[0]-a[0][0])*(q[1]-a[0][1])-(q[0]-a[0][0])*(p[1]-a[0][1])}return t+Math.abs(s/2)*k/1e4},0);

/* ---------- datas e clima ---------- */
const dia=(s,h='12:00')=>{const [a,m,d]=String(s).split('-').map(Number),[x,y]=h.split(':').map(Number);return new Date(a,m-1,d,x,y||0)},iso=t=>`${t.getFullYear()}-${pad(t.getMonth()+1)}-${pad(t.getDate())}`,dm=s=>s?s.split('-').reverse().join('/'):'';
const guardados=()=>{try{return JSON.parse(localStorage.getItem('voo-clima')||'{}')}catch{return{}}};
/* previsão do Instituto Meteorológico da Noruega (MET Norway), com o lugar arredondado para cerca de 1 km; sem internet, vale a última lida */
async function previsao(la,lo){
  const k=`${la.toFixed(2)},${lo.toFixed(2)}`,G=guardados(),v=G[k];if(v&&v.exp>Date.now())return v;
  try{const r=await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${la.toFixed(2)}&lon=${lo.toFixed(2)}`);if(!r.ok)throw new Error('clima '+r.status);
    const j=await r.json(),S=j.properties.timeseries.map(x=>{const i=x.data.instant.details,p=x.data.next_1_hours||x.data.next_6_hours;return p?[Date.parse(x.time),Math.round(i.wind_speed*3.6),Math.round(i.wind_from_direction),p.details?.precipitation_amount??0,x.data.next_1_hours?1:6,Math.round(i.cloud_area_fraction??0),Math.round(i.air_temperature)]:null}).filter(Boolean),n={t:Date.now(),exp:Math.max(Date.now()+18e5,Date.parse(r.headers.get('expires'))||0),S};
    for(const q in G)if(Date.now()-G[q].t>9*864e5)delete G[q];G[k]=n;try{localStorage.setItem('voo-clima',JSON.stringify(G))}catch{}return n}
  catch(e){if(v)return v;throw e}}
/* o dia de trabalho em uma linha; depois das 17 h, já é o de amanhã */
function clima(P,agora=Date.now()){
  const n=new Date(agora),am=n.getHours()>=17,d=new Date(n.getFullYear(),n.getMonth(),n.getDate()+(am?1:0),6).getTime(),a=Math.max(agora,d),b=d+12*36e5,H=(P?.S||[]).filter(s=>s[0]<b&&s[0]+s[4]*36e5>a);if(!H.length)return'';
  const T=H.map(s=>s[6]),ch=H.reduce((t,s)=>t+s[3],0),l=new Date(P.t);
  return`${am?'Amanhã':'Hoje'}: ${Math.min(...T)} a ${Math.max(...T)} °C · vento até ${Math.max(...H.map(s=>s[1]))} km/h · ${ch>=.1?`chuva ${nf(ch,1)} mm`:'sem chuva'}${agora-P.t>6*36e5?` · lida em ${pad(l.getDate())}/${pad(l.getMonth()+1)} às ${pad(l.getHours())}h`:''}`}

/* ---------- arquivos ---------- */
const pos=p=>`${p[0].toFixed(7)},${p[1].toFixed(7)},0`;
/* pts: [{n,nm,la,lo}] */
function kml(nome,v,pts){const A=areas(v),L=linhas(v),P=(pts||[]).filter(p=>p.lo!=null),q=(t,i,n)=>n>1?`${t} ${i+1}`:t;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2">\n<Document><name>${X(nome)} - voo</name>\n<Style id="a"><LineStyle><color>ff2a7af0</color><width>3</width></LineStyle><PolyStyle><color>332a7af0</color></PolyStyle></Style>\n<Style id="e"><LineStyle><color>ff00ffff</color><width>3</width></LineStyle></Style>\n${A.map((a,i)=>`  <Placemark><name>${q('Área do voo',i,A.length)}</name><styleUrl>#a</styleUrl><Polygon><tessellate>1</tessellate><outerBoundaryIs><LinearRing><coordinates>${[...a,a[0]].map(pos).join(' ')}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>\n`).join('')}${L.map((l,i)=>`  <Placemark><name>${q('Eixo',i,L.length)}</name><styleUrl>#e</styleUrl><LineString><tessellate>1</tessellate><coordinates>${l.map(pos).join(' ')}</coordinates></LineString></Placemark>\n`).join('')}${P.length?`  <Folder><name>Pontos de controle</name>\n${P.map(p=>`    <Placemark><name>${X(p.n)}</name>${p.nm?`<description>${X(p.nm)}</description>`:''}<Point><coordinates>${pos([p.lo,p.la])}</coordinates></Point></Placemark>`).join('\n')}\n  </Folder>\n`:''}</Document>\n</kml>`}
/* planilha dos pontos; h: {dh: data e hora, cn: número} */
const CP=['ponto','nome','e','n','situacao','concluido_em','operador'],lP=(m,h)=>[m.n,m.nm||'',h.cn(m.E,3),h.cn(m.N,3),m.st==='ok'?'Concluído':'',m.st==='ok'?h.dh(m.tf):'',m.st==='ok'?m.quem||'':''];
/* registros da versão anterior, que marcava decolagem e conferência */
const soma=x=>x.tp==='chk'?'Conferência antes do voo':'Voo registrado';
globalThis.VOO={ALV,nf,areas,linhas,resumo,tem,caixa,onde,ha,dia,iso,dm,previsao,clima,kml,CP,lP,soma};
})();