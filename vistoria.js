/* Vistoria visual de bueiros e galerias: listas de escolha, regras e planilha Excel.
   O mesmo arquivo serve ao app de campo (app/vistoria.js) e ao Gerenciador: altere em assets/ e copie. */
(()=>{
const SIT=['Avaliado','Soterrado','Sem condição de avaliar'];
const MOT=['Risco para a equipe','Sem acesso','Submerso','Mato alto','Propriedade fechada','Outro motivo'];
const COND=['Bom','Regular','Ruim','Crítico','Não existe','Não visível'];
const AGUA=['Seco','Água parada','Água corrente'];
const ACAO=['Nenhuma','Limpeza','Reparo','Substituição','Intervenção urgente'];
const ONDE=['Montante','Jusante','Montante e jusante','Corpo','Todo o dispositivo'];
const ASS=['Até 25%','25% a 50%','50% a 75%','Mais de 75%'];
const PROB=[['as','Assoreado'],['ob','Obstruído'],['es','Estrangulado'],['se','Selado'],['tr','Trincado'],['qu','Quebrado'],['er','Erosão'],['fe','Ferragem exposta'],['ju','Juntas abertas'],['de','Tubo desalinhado'],['af','Aterro afundado'],['ve','Vegetação']];
const PN=Object.fromEntries(PROB);
const P_BU=[['mb','Boca montante'],['ma','Ala montante'],['mc','Calçada montante'],['co','Corpo'],['jb','Boca jusante'],['ja','Ala jusante'],['jc','Calçada jusante']];
const P_CX=[['gr','Grelha ou tampa'],['cx','Caixa'],['co','Tubo de ligação']];
const caixa=t=>t==='Boca de lobo'||t==='Caixa coletora';
const partes=t=>caixa(t)?P_CX:P_BU;
const novo=()=>({sit:'',mot:'',pt:{},pr:{},agua:'',acao:''});
const e=x=>!!(x&&x.modo==='v'&&x.vis);
/* a condição geral é a pior nota entre as partes */
const geral=x=>{const v=x.vis;if(v.sit!=='Avaliado')return v.sit;const L=partes(x.tipo).map(p=>v.pt[p[0]]);return['Crítico','Ruim','Regular','Bom'].find(c=>L.includes(c))||'Não informada'};
const probs=x=>x.vis.sit==='Avaliado'?PROB.filter(p=>x.vis.pr[p[0]]):[];
const resumo=x=>geral(x)+(x.vis.sit===SIT[2]&&x.vis.mot?`: ${x.vis.mot.toLowerCase()}`:probs(x).length?`: ${probs(x).map(([k,n])=>n.toLowerCase()+(k==='as'&&x.vis.pr.as.p?` (${x.vis.pr.as.p.toLowerCase()})`:'')).join(', ')}`:'');
const principais=x=>x.vis.sit!=='Avaliado'?[['mon','Foto do local'],['jus','Outra vista']]:caixa(x.tipo)?[['mon','Visão geral'],['jus','Detalhe']]:[['mon','Montante'],['jus','Jusante']];
const nomeFoto=(x,f)=>PN[f.r]||Object.fromEntries(principais(x))[f.r]||'Complementar';
/* o que falta para salvar: [campo, aviso] ou nada */
function falta(x){
  const v=x.vis,tem=r=>x.fotos.some(f=>f.r===r);
  if(!v.sit)return['sit','Escolha a situação'];
  if(v.sit===SIT[2])return v.mot?null:['mot','Escolha o motivo'];
  if(!tem('mon')&&!tem('jus'))return['fotos',v.sit==='Soterrado'?'Tire uma foto do local':'Tire pelo menos uma foto principal'];
  if(v.sit==='Soterrado')return null;
  const p=partes(x.tipo).find(p=>!v.pt[p[0]]);if(p)return['pt.'+p[0],`Falta avaliar: ${p[1].toLowerCase()}`];
  const q=probs(x).find(p=>!tem(p[0]));if(q)return['pr-'+q[0],`Tire a foto que comprova: ${q[1].toLowerCase()}`];
  return v.agua?null:['agua','Escolha a situação da água'];
}

/* ---------- Excel (.xlsx montado aqui mesmo, sem programa de fora) ---------- */
const COR='1F5A66',CLARO='DCEAEC',LINHA='A9BDC1',EDITA='FFF8E1',NOTA={Bom:['D5EBD8','1E5B2A'],Regular:['FFF0C2','6B4E00'],Ruim:['FBD9C0','8A3B00'],'Crítico':['F4C1BE','8C1610'],Soterrado:['DDD3C8','4B3621'],'Sem condição de avaliar':['E1E3E8','3E4350']};
const CRC=Uint32Array.from({length:256},(_,i)=>{for(let k=8;k--;)i=i&1?i>>>1^0xEDB88320:i>>>1;return i>>>0});
const crc=u=>{let c=~0;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^c>>>8;return~c>>>0};
function zip(arqs){
  const E=new TextEncoder(),P=[],D=[];let pos=0,tam=0;const H=(n,f)=>{const d=new DataView(new ArrayBuffer(n));let p=0;f((v,b)=>{b===2?d.setUint16(p,v,true):d.setUint32(p,v,true);p+=b});return new Uint8Array(d.buffer)};
  const h=new Date(),dt=(h.getFullYear()-1980)<<9|h.getMonth()+1<<5|h.getDate(),hr=h.getHours()<<11|h.getMinutes()<<5;
  for(const[n,t]of arqs){const N=E.encode(n),B=typeof t==='string'?E.encode(t):t,c=crc(B),meio=w=>{w(20,2);w(0x800,2);w(0,2);w(hr,2);w(dt,2);w(c,4);w(B.length,4);w(B.length,4);w(N.length,2);w(0,2)};
    P.push(H(30,w=>{w(0x04034b50,4);meio(w)}),N,B);const p=pos;D.push(H(46,w=>{w(0x02014b50,4);w(20,2);meio(w);w(0,2);w(0,2);w(0,2);w(0,4);w(p,4)}),N);pos+=30+N.length+B.length;tam+=46+N.length}
  return new Blob([...P,...D,H(22,w=>{w(0x06054b50,4);w(0,2);w(0,2);w(arqs.length,2);w(arqs.length,2);w(tam,4);w(pos,4);w(0,2)})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
const X=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const col=i=>{let s='';for(i++;i;i=(i-1)/26|0)s=String.fromCharCode(65+(i-1)%26)+s;return s};
const CAB='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',NS='xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"',RL='http://schemas.openxmlformats.org/officeDocument/2006/relationships',PR='http://schemas.openxmlformats.org/package/2006/relationships';
function estilos(){
  const F=['<font><sz val="11"/><name val="Calibri"/><family val="2"/></font>'],P=['<fill><patternFill patternType="none"/></fill>','<fill><patternFill patternType="gray125"/></fill>'],B=['<border><left/><right/><top/><bottom/><diagonal/></border>'],NF=[],XF=['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'];
  const id=(L,x)=>{let i=L.indexOf(x);if(i<0)i=L.push(x)-1;return i},lado=n=>`<${n} style="thin"><color rgb="FF${LINHA}"/></${n}>`;
  const st=({b=0,z=10,c='1B2326',f='',n='',h='left',v='center',w=1,bd=1,i=0}={})=>id(XF,`<xf numFmtId="${n?164+id(NF,n):0}" fontId="${id(F,`<font>${b?'<b/>':''}${i?'<i/>':''}<sz val="${z}"/><color rgb="FF${c}"/><name val="Calibri"/><family val="2"/></font>`)}" fillId="${f?id(P,`<fill><patternFill patternType="solid"><fgColor rgb="FF${f}"/><bgColor indexed="64"/></patternFill></fill>`):0}" borderId="${bd?id(B,`<border>${['left','right','top','bottom'].map(lado).join('')}<diagonal/></border>`):0}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${h}" vertical="${v}"${w?' wrapText="1"':''}/></xf>`);
  const xml=()=>`${CAB}<styleSheet ${NS}>${NF.length?`<numFmts count="${NF.length}">${NF.map((x,i)=>`<numFmt numFmtId="${164+i}" formatCode="${X(x)}"/>`).join('')}</numFmts>`:''}<fonts count="${F.length}">${F.join('')}</fonts><fills count="${P.length}">${P.join('')}</fills><borders count="${B.length}">${B.join('')}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${XF.length}">${XF.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><dxfs count="${Object.keys(NOTA).length}">${Object.values(NOTA).map(([f,c])=>`<dxf><font><b/><color rgb="FF${c}"/></font><fill><patternFill patternType="solid"><fgColor rgb="FF${f}"/><bgColor rgb="FF${f}"/></patternFill></fill></dxf>`).join('')}</dxfs></styleSheet>`;
  return{st,xml};
}
function folha(px){
  const R=[],H={},M=[],I=[],Q=[],CF=[],DV=[];
  const cel=(r,c,v,s,fx)=>{const a=`r="${col(c)}${r}" s="${s}"`,nu=typeof v==='number'&&isFinite(v);(R[r]||(R[r]=[]))[c]=fx?`<c ${a}${nu?'':' t="str"'}><f>${X(fx)}</f><v>${nu?v:X(v??'')}</v></c>`:v==null||v===''?`<c ${a}/>`:nu?`<c ${a}><v>${v}</v></c>`:`<c ${a} t="inlineStr"><is><t xml:space="preserve">${X(v)}</t></is></c>`};
  const une=(r,c,n,v,s,fx,l=1)=>{for(let y=0;y<l;y++)for(let k=0;k<n;k++)cel(r+y,c+k,null,s);cel(r,c,v,s,fx);if(n>1||l>1)M.push(`${col(c)}${r}:${col(c+n-1)}${r+l-1}`)};
  /* foto dentro de uma caixa de c0 a c0+n colunas na linha r, inteira e centralizada */
  const foto=(r,c0,n,img,txt)=>{const bw=px.slice(c0,c0+n).reduce((a,b)=>a+b)-16,bh=H[r]/.75-8,k=Math.min(bw/img.w,bh/img.h),w=img.w*k,h=img.h*k;let x=(bw-w)/2+10,c=c0;while(x>=px[c])x-=px[c++];
    I.push({r:r-1,c,x:Math.round(x*9525),y:Math.round(((bh-h)/2+4)*9525),w:Math.round(w*9525),h:Math.round(h*9525),img,txt})};
  const cond=ref=>CF.push(`<conditionalFormatting sqref="${ref}">${Object.keys(NOTA).map((n,i)=>`<cfRule type="cellIs" dxfId="${i}" priority="${CF.length*10+i+1}" operator="equal"><formula>"${X(n)}"</formula></cfRule>`).join('')}</conditionalFormatting>`);
  const lista=(ref,L)=>DV.push(`<dataValidation type="list" allowBlank="1" showErrorMessage="1" errorTitle="Opção fora da lista" error="Escolha uma das opções da lista." sqref="${ref}"><formula1>"${X(L.join(','))}"</formula1></dataValidation>`);
  const xml=({paisagem=0,escala=0,vista='',filtro='',rodape=''}={})=>`${CAB}<worksheet ${NS} xmlns:r="${RL}">${escala?'':'<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>'}<sheetViews><sheetView showGridLines="0" workbookViewId="0">${vista}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${px.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${(w/7).toFixed(4)}" customWidth="1"/>`).join('')}</cols><sheetData>${R.map((L,r)=>`<row r="${r}"${H[r]?` ht="${H[r]}" customHeight="1"`:''}>${L.filter(Boolean).join('')}</row>`).filter(Boolean).join('')}</sheetData>${filtro?`<autoFilter ref="${filtro}"/>`:''}${M.length?`<mergeCells count="${M.length}">${M.map(m=>`<mergeCell ref="${m}"/>`).join('')}</mergeCells>`:''}${CF.join('')}${DV.length?`<dataValidations count="${DV.length}">${DV.join('')}</dataValidations>`:''}<printOptions horizontalCentered="1"/><pageMargins left="0.35" right="0.35" top="0.4" bottom="0.5" header="0.2" footer="0.25"/><pageSetup paperSize="${paisagem?8:9}" ${escala?`scale="${escala}"`:'fitToWidth="2" fitToHeight="0"'} orientation="${paisagem?'landscape':'portrait'}"/><headerFooter><oddFooter>&amp;L&amp;8${X(rodape.replace(/&/g,'&&'))}&amp;R&amp;8Página &amp;P de &amp;N</oddFooter></headerFooter>${Q.length?`<rowBreaks count="${Q.length}" manualBreakCount="${Q.length}">${Q.map(r=>`<brk id="${r}" max="16383" man="1"/>`).join('')}</rowBreaks>`:''}${I.length?'<drawing r:id="rId1"/>':''}</worksheet>`;
  return{H,I,Q,cel,une,foto,cond,lista,xml};
}
/* foto menor para o arquivo não pesar */
async function reduz(b){
  const m=await createImageBitmap(b),k=Math.min(1,1000/Math.max(m.width,m.height)),w=Math.round(m.width*k),h=Math.round(m.height*k),c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(m,0,0,w,h);m.close();
  const j=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.8));return{w,h,u:new Uint8Array(await j.arrayBuffer())};
}
const num=v=>{const n=parseFloat(String(v??'').replace(',','.'));return isFinite(n)?n:null};
const serial=t=>t?+((t-new Date(t).getTimezoneOffset()*6e4)/864e5+25569).toFixed(6):null;
const m2=v=>v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const dma=t=>new Date(t).toLocaleDateString('pt-BR');

/* o = {itens, serv, mun, cli, fuso, foto(x,f) → Blob ou nada, anda(feitas,total)}; cada item leva o nome do operador em x.quem */
async function planilha(o){
  const IT=o.itens.filter(e),n=IT.length,{st,xml:estXml}=estilos(),midia=[];let faltou=0,feitas=0;
  const total=IT.reduce((a,x)=>a+x.fotos.length,0),img=new Map();
  const TF=IT.flatMap(x=>x.fotos.map(f=>[x,f]));let pf=0;
  await Promise.all([0,1,2,3].map(async()=>{while(pf<TF.length){const[x,f]=TF[pf++];let b=null;try{b=await o.foto(x,f);if(b){const m=await reduz(b);m.n=midia.push(m);img.set(f,m)}}catch(er){console.warn('foto',er);b=null}if(!b)faltou++;o.anda?.(++feitas,total)}}));
  const S={tit:st({b:1,z:15,c:'FFFFFF',f:COR,h:'left'}),titD:st({b:1,z:13,c:'FFFFFF',f:COR,h:'right'}),sec:st({b:1,z:10,c:COR,f:CLARO}),rot:st({z:9,c:'54666A'}),val:st({b:1}),valC:st({b:1,h:'center'}),cabC:st({b:1,z:9,c:'FFFFFF',f:COR,h:'center'}),n2:st({b:1,n:'#,##0.00'}),n0:st({b:1,n:'0" m"'}),dt:st({b:1,n:'dd/mm/yyyy hh:mm'}),cx:st({h:'center',c:'8A979A'}),leg:st({z:9,h:'center',c:'54666A'}),obs:st({v:'top'}),nota:st({z:8.5,c:'54666A',bd:0,i:1}),ass:st({z:9,h:'center',v:'bottom',c:'54666A'}),
    ed:st({b:1,f:EDITA}),l:st({z:9}),lc:st({z:9,h:'center'}),lb:st({z:9,b:1,h:'center'}),l2:st({z:9,n:'#,##0.00',h:'right'}),l0:st({z:9,n:'0',h:'center'}),lg:st({z:9,n:'0.000000',h:'right'}),ld:st({z:9,n:'dd/mm/yyyy hh:mm',h:'center'}),q:st({b:1,h:'center',n:'0'})};

  /* ---- Lista: uma linha por dispositivo, com listas de escolha para o ajuste no escritório ---- */
  const temCx=IT.some(x=>caixa(x.tipo)),temBu=IT.some(x=>!caixa(x.tipo)),PT=[...(temBu?P_BU:[['co','Tubo de ligação']]),...(temCx?P_CX.slice(0,2):[])];
  const COL=[
    ['fi','Ficha',46,'lb',(x,i)=>i+1,'IDENTIFICAÇÃO'],['id','Item',62,'lb',x=>x.id],['dt','Data e hora',104,'ld',x=>serial(x.t)],['ti','Tipo',104,'l',x=>x.tipo],['li','Linhas',62,'lc',x=>x.lin],
    ['di','Diâmetro (m)',66,'l2',x=>x.tipo==='Bueiro tubular'?num(x.dia==='Outro'?x.diaO:x.dia):null],['la','Largura (m)',60,'l2',x=>x.tipo==='Bueiro tubular'?null:num(x.lar)],['al','Altura (m)',60,'l2',x=>x.tipo==='Bueiro tubular'?null:num(x.alt)],['ma','Material',84,'lc',x=>x.mat],
    ['E','E (m)',82,'l2',x=>x.E??null,'LOCALIZAÇÃO'],['N','N (m)',92,'l2',x=>x.N??null],['lat','Latitude',80,'lg',x=>x.la==null?null:+x.la.toFixed(7)],['lon','Longitude',80,'lg',x=>x.lo==null?null:+x.lo.toFixed(7)],['pre','Precisão (m)',62,'l0',x=>x.la==null?null:num(x.acc)],
    ['si','Situação',150,'lc',x=>x.vis.sit,'AVALIAÇÃO'],['mo','Motivo',130,'lc',x=>x.vis.sit===SIT[2]?x.vis.mot:''],
    ...PT.map(([k,t])=>['p_'+k,t,70,'lc',x=>x.vis.sit==='Avaliado'&&partes(x.tipo).some(p=>p[0]===k)?x.vis.pt[k]:'']),
    ['ge','Condição geral',150,'lb',geral],
    ...PROB.map(([k,t],i)=>['q_'+k,t,82,'lc',x=>probs(x).some(p=>p[0]===k)?x.vis.pr[k].o||'Sim':'',i?'':'PROBLEMAS ENCONTRADOS']),
    ['ap','Seção assoreada',80,'lc',x=>probs(x).length&&x.vis.pr.as?x.vis.pr.as.p:''],
    ['ag','Água',84,'lc',x=>x.vis.sit==='Avaliado'?x.vis.agua:'','CONCLUSÃO'],['ac','Ação sugerida',124,'lc',x=>x.vis.acao],['ob','Observação',240,'l',x=>x.obs],['op','Vistoriado por',104,'l',x=>x.quem],['po','Ponto da coletora',74,'lc',x=>x.pc],['fo','Fotos',50,'l0',x=>x.fotos.length]];
  const K=Object.fromEntries(COL.map((c,i)=>[c[0],col(i)])),L1=3,L2=n+2,W=folha(COL.map(c=>c[2])),faixa=k=>`${K[k]}${L1}:${K[k]}${L2}`;
  W.H[1]=18;W.H[2]=30;COL.forEach((c,i)=>{if(c[5]){let j=i+1;while(j<COL.length&&!COL[j][5])j++;W.une(1,i,j-i,c[5],S.sec)}W.cel(2,i,c[1],S.cabC)});
  const p0=K['p_'+PT[0][0]],p1=K['p_'+PT[PT.length-1][0]];
  IT.forEach((x,i)=>{const r=L1+i;W.H[r]=Math.max(18,Math.min(120,Math.ceil(String(x.obs||'').length/44)*12.5+4));
    COL.forEach((c,j)=>{const P=`${p0}${r}:${p1}${r}`,fx=c[0]==='ge'?`IF(${K.si}${r}<>"Avaliado",${K.si}${r},IF(COUNTIF(${P},"Crítico")>0,"Crítico",IF(COUNTIF(${P},"Ruim")>0,"Ruim",IF(COUNTIF(${P},"Regular")>0,"Regular",IF(COUNTIF(${P},"Bom")>0,"Bom","Não informada")))))`:'';W.cel(r,j,c[4](x,i),S[c[3]],fx)})});
  W.lista(faixa('si'),SIT);W.lista(faixa('mo'),MOT);W.lista(`${p0}${L1}:${p1}${L2}`,COND);W.lista(`${K.q_as}${L1}:${K.q_ve}${L2}`,['Sim',...ONDE]);W.lista(faixa('ap'),ASS);W.lista(faixa('ag'),AGUA);W.lista(faixa('ac'),ACAO);W.lista(faixa('ma'),['Concreto','PEAD','Metálico (chapa)','Alvenaria','Outro']);
  W.cond(`${p0}${L1}:${p1}${L2}`);W.cond(faixa('ge'));W.cond(faixa('si'));

  /* ---- Resumo: dados do serviço, preenchidos uma vez, e contagens ---- */
  const A=folha(Array(12).fill(60)),D={},Li=k=>`Lista!$${K[k]}$${L1}:$${K[k]}$${L2}`;let r=1;
  A.H[1]=30;A.une(1,0,12,'VISTORIA VISUAL DE BUEIROS E GALERIAS',S.tit);r=2;
  A.une(r++,0,12,'DADOS DO SERVIÇO',S.sec);
  const ts=IT.map(x=>x.t).filter(Boolean),a0=ts.length?dma(Math.min(...ts)):'',a1=ts.length?dma(Math.max(...ts)):'';
  [['serv','Serviço',o.serv],['tre','Trecho',''],['mun','Município',o.mun],['cli','Contratante',o.cli],['per','Período da vistoria',a0===a1?a0:`${a0} a ${a1}`],['eq','Vistoriado por',[...new Set(IT.map(x=>x.quem).filter(Boolean))].join(', ')],['rt','Responsável técnico',''],['reg','Registro profissional',''],['ref','Referencial',`SIRGAS 2000 / UTM, fuso ${o.fuso||21}S`]].forEach(([k,t,v])=>{A.H[r]=18;A.une(r,0,3,t,S.rot);A.une(r,3,9,v,S.ed);D[k]=[`Resumo!$D$${r}`,v||''];r++});
  r++;A.une(r++,0,12,'QUANTIDADES',S.sec);
  A.H[r]=18;A.une(r,0,9,'Dispositivos vistoriados',S.rot);A.une(r,9,3,n,S.q,`COUNT(${Li('fi')})`);r++;
  A.une(r,0,6,'Condição geral',S.cabC);A.une(r++,6,6,'Ação sugerida',S.cabC);
  const c0=r,NG=[...Object.keys(NOTA)];
  NG.forEach((g,i)=>{A.H[r]=16;A.une(r,0,4,g,S.val);A.une(r,4,2,IT.filter(x=>geral(x)===g).length,S.q,`COUNTIF(${Li('ge')},"${g}")`);const a=ACAO[i];A.une(r,6,4,a||'',S.rot);A.une(r,10,2,a?IT.filter(x=>x.vis.acao===a).length:null,S.q,a?`COUNTIF(${Li('ac')},"${a}")`:'');r++});
  A.cond(`A${c0}:D${r-1}`);r++;A.une(r++,0,12,'PROBLEMAS ENCONTRADOS (quantidade de dispositivos)',S.sec);
  for(let i=0;i<6;i++){A.H[r]=16;[0,6].forEach((c,j)=>{const[k,t]=PROB[i+j*6];A.une(r,c,4,t,S.rot);A.une(r,c+4,2,IT.filter(x=>probs(x).some(p=>p[0]===k)).length,S.q,`COUNTIF(${Li('q_'+k)},"?*")`)});r++}
  r++;['Vistoria visual de campo, sem ensaios e sem cálculo estrutural. Não substitui a inspeção de engenharia.','Coordenadas obtidas com o celular, na precisão indicada em cada ficha, e por isso sem cota. Para projeto, use o ponto medido com GNSS e processado.','A condição geral é a pior nota entre as partes avaliadas.'].forEach(t=>{A.H[r]=26;A.une(r++,0,12,t,S.nota)});

  /* ---- Fichas: uma por página, ligadas à Lista pelo número da ficha ---- */
  const F=folha(Array(12).fill(60)),fora=[];r=1;
  IT.forEach((x,i)=>{
    const v=x.vis,r0=r,chave=`$L$${r0}`,ax=k=>`INDEX(${Li(k)},MATCH(${chave},${Li('fi')},0))`,cm=Object.fromEntries(COL.map(c=>[c[0],c[4](x,i)]));
    const puxa=(rr,c,w,k,s)=>{const q=cm[k];F.une(rr,c,w,q==null||q===''?'–':q,s||S.val,`IFERROR(IF(${ax(k)}="","–",${ax(k)}),"–")`)},par=(rr,c,t,k,s,a=2,b=4)=>{F.une(rr,c,a,t,S.rot);puxa(rr,c+a,b,k,s)},sec=t=>{F.H[r]=15;F.une(r++,0,12,t,S.sec)};
    const doResumo=(rr,c,t,k)=>{F.une(rr,c,2,t,S.rot);F.une(rr,c+2,4,D[k][1]||'–',S.val,`IF(${D[k][0]}="","–",${D[k][0]})`)};
    F.H[r]=28;F.une(r,0,9,'FICHA DE VISTORIA VISUAL DE CAMPO',S.tit);F.une(r,9,2,'Ficha nº',S.titD);F.cel(r,11,i+1,S.titD);r++;
    doResumo(r,0,'Serviço','serv');doResumo(r++,6,'Trecho','tre');doResumo(r,0,'Município','mun');doResumo(r++,6,'Contratante','cli');
    sec('1. IDENTIFICAÇÃO');par(r,0,'Item','id');par(r++,6,'Tipo','ti');par(r,0,'Linhas','li');par(r++,6,'Material','ma');
    F.une(r,0,2,'Diâmetro (m)',S.rot);puxa(r,2,2,'di',S.n2);F.une(r,4,2,'Largura (m)',S.rot);puxa(r,6,2,'la',S.n2);F.une(r,8,2,'Altura (m)',S.rot);puxa(r++,10,2,'al',S.n2);
    sec('2. LOCALIZAÇÃO');par(r,0,'E (m)','E',S.n2);par(r++,6,'N (m)','N',S.n2);par(r,0,'Data e hora','dt',S.dt);par(r++,6,'Precisão','pre',S.n0);
    F.une(r,0,2,'Referencial',S.rot);F.une(r,2,4,D.ref[1],S.val,D.ref[0]);par(r++,6,'Ponto coletora','po');
    sec('3. REGISTRO FOTOGRÁFICO');const PF=principais(x),us=[];PF.forEach(([k])=>us.push(x.fotos.find(f=>f.r===k)));us.forEach((f,j)=>{if(!f)us[j]=x.fotos.find(f=>!f.r&&!us.includes(f))});
    F.H[r]=204;[0,1].forEach(j=>{const f=us[j],m=f&&img.get(f),t=f?.r?nomeFoto(x,f):f?'Complementar':PF[j][1];F.une(r,j*6,6,m?null:f?'Foto não disponível nesta cópia':'Sem foto',S.cx);if(m)F.foto(r,j*6,6,m,`${x.id} ${t}`);F.une(r+1,j*6,6,t,S.leg)});r+=2;
    x.fotos.filter(f=>!us.includes(f)).forEach(f=>fora.push([x,f,i+1]));
    sec('4. AVALIAÇÃO');F.une(r,0,2,'Situação',S.rot);puxa(r,2,4,'si',S.valC);F.une(r,6,2,'Condição geral',S.rot);puxa(r,8,4,'ge',S.valC);F.cond(`C${r}:L${r}`);r++;
    if(v.sit!==SIT[0]&&v.sit===SIT[2]){F.une(r,0,2,'Motivo',S.rot);puxa(r++,2,10,'mo')}
    const p2=r;if(caixa(x.tipo))P_CX.forEach(([k,t])=>{F.une(r,0,4,t,S.rot);puxa(r++,4,8,'p_'+k,S.valC)});
    else{['Parte','Montante','Jusante'].forEach((t,j)=>F.une(r,j*4,4,t,S.cabC));r++;[['Boca','b'],['Ala','a'],['Calçada','c']].forEach(([t,k])=>{F.une(r,0,4,t,S.rot);puxa(r,4,4,'p_m'+k,S.valC);puxa(r++,8,4,'p_j'+k,S.valC)});F.une(r,0,4,'Corpo',S.rot);puxa(r++,4,8,'p_co',S.valC)}
    F.cond(`E${p2}:L${r-1}`);
    sec('5. PROBLEMAS ENCONTRADOS');for(let q=0;q<6;q++){[0,1].forEach(j=>{const[k,t]=PROB[q+j*6],y=cm['q_'+k];F.une(r,j*6,3,t,S.rot);F.une(r,j*6+3,3,y||(v.sit==='Avaliado'?'Não':'–'),y?S.val:S.val,`IFERROR(IF(${ax('q_'+k)}="",IF(${ax('si')}="Avaliado","Não","–"),${ax('q_'+k)}),"–")`)});r++}
    F.une(r,0,3,'Seção assoreada',S.rot);puxa(r,3,3,'ap');F.une(r,6,3,'Água',S.rot);puxa(r++,9,3,'ag');
    sec('6. CONCLUSÃO');F.une(r,0,3,'Ação sugerida',S.rot);puxa(r++,3,9,'ac');F.H[r]=Math.max(36,Math.min(150,Math.ceil(String(x.obs||'').length/88)*13+8));F.une(r,0,3,'Observação',S.rot);puxa(r++,3,9,'ob',S.obs);
    F.H[r]=40;F.une(r,0,6,`Vistoriado por: ${x.quem||''}`,S.ass,`IFERROR("Vistoriado por: "&${ax('op')},"–")`);F.une(r,6,6,'Responsável técnico:',S.ass,`"Responsável técnico: "&${D.rt[0]}&IF(${D.reg[0]}="",""," · "&${D.reg[0]})`);
    F.Q.push(r);r++;
  });
  F.Q.pop();

  /* ---- Fotos: comprovação de cada problema e fotos complementares ---- */
  const G=folha(Array(12).fill(60));r=1;let nq=0;
  if(fora.length){G.H[1]=28;G.une(r++,0,12,'FOTOS DOS PROBLEMAS E COMPLEMENTARES',S.tit);
    for(let i=0;i<fora.length;i+=2){G.H[r]=204;G.H[r+1]=28;[0,1].forEach(j=>{const g=fora[i+j];if(!g)return;const[x,f,nf]=g,m=img.get(f),t=nomeFoto(x,f),q=x.vis.pr[f.r];G.une(r,j*6,6,m?null:'Foto não disponível nesta cópia',S.cx);if(m)G.foto(r,j*6,6,m,`${x.id} ${t}`);
        G.une(r+1,j*6,6,`Ficha ${nf} · ${x.id} · ${t}${q&&q.o?` (${q.o.toLowerCase()})`:''}\n${dma(f.t)}${f.E==null?'':` · E ${m2(f.E)} · N ${m2(f.N)}`}`,S.leg)});r+=2;if(++nq%3===0&&i+2<fora.length)G.Q.push(r-1)}}

  const nomeS=String(o.serv||'').replace(/[\/\\:*?"<>|]/g,'').trim(),rod=`Vistoria visual · ${nomeS}`;
  const FS=[['Resumo',A,{escala:88,rodape:rod}],['Fichas',F,{escala:88,rodape:rod}],['Lista',W,{paisagem:1,filtro:`A2:${col(COL.length-1)}${L2}`,vista:'<pane xSplit="2" ySplit="2" topLeftCell="C3" activePane="bottomRight" state="frozen"/>',rodape:rod}],...(fora.length?[['Fotos',G,{escala:88,rodape:rod}]]:[])];
  const CT='application/vnd.openxmlformats-officedocument.',arqs=[],tipos=[];let nd=0;
  const REL=L=>`${CAB}<Relationships xmlns="${PR}">${L.map(([i,t,a])=>`<Relationship Id="${i}" Type="${RL}/${t}" Target="${a}"/>`).join('')}</Relationships>`;
  FS.forEach(([,f,op],i)=>{arqs.push([`xl/worksheets/sheet${i+1}.xml`,f.xml(op)]);tipos.push([`/xl/worksheets/sheet${i+1}.xml`,CT+'spreadsheetml.worksheet+xml']);
    if(!f.I.length)return;nd++;arqs.push([`xl/worksheets/_rels/sheet${i+1}.xml.rels`,REL([['rId1','drawing',`../drawings/drawing${nd}.xml`]])],[`xl/drawings/_rels/drawing${nd}.xml.rels`,REL(f.I.map((q,k)=>[`rId${k+1}`,'image',`../media/foto${q.img.n}.jpg`]))]);tipos.push([`/xl/drawings/drawing${nd}.xml`,CT+'drawing+xml']);
    arqs.push([`xl/drawings/drawing${nd}.xml`,`${CAB}<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${RL}">${f.I.map((q,k)=>`<xdr:oneCellAnchor><xdr:from><xdr:col>${q.c}</xdr:col><xdr:colOff>${q.x}</xdr:colOff><xdr:row>${q.r}</xdr:row><xdr:rowOff>${q.y}</xdr:rowOff></xdr:from><xdr:ext cx="${q.w}" cy="${q.h}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${k+2}" name="Foto ${k+1}" descr="${X(q.txt)}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId${k+1}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${q.w}" cy="${q.h}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`).join('')}</xdr:wsDr>`])});
  midia.forEach(m=>arqs.push([`xl/media/foto${m.n}.jpg`,m.u]));
  const iL=FS.findIndex(f=>f[0]==='Lista');
  arqs.unshift(['[Content_Types].xml',`${CAB}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/xl/workbook.xml" ContentType="${CT}spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${CT}spreadsheetml.styles+xml"/>${tipos.map(([p,t])=>`<Override PartName="${p}" ContentType="${t}"/>`).join('')}</Types>`],
    ['_rels/.rels',REL([['rId1','officeDocument','xl/workbook.xml']])],
    ['xl/workbook.xml',`${CAB}<workbook ${NS} xmlns:r="${RL}"><sheets>${FS.map(([t],i)=>`<sheet name="${t}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="${iL}" hidden="1">Lista!$A$2:$${col(COL.length-1)}$${L2}</definedName><definedName name="_xlnm.Print_Titles" localSheetId="${iL}">Lista!$A:$B,Lista!$1:$2</definedName></definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`],
    ['xl/_rels/workbook.xml.rels',REL([...FS.map((_,i)=>[`rId${i+1}`,'worksheet',`worksheets/sheet${i+1}.xml`]),['rId99','styles','styles.xml']])],['xl/styles.xml',estXml()]);
  return{nome:`Vistoria - ${nomeS||'bueiros'}.xlsx`,blob:zip(arqs),faltou,n};
}
window.VIS={SIT,MOT,COND,AGUA,ACAO,ONDE,ASS,PROB,PN,partes,caixa,novo,e,geral,probs,resumo,principais,nomeFoto,falta,planilha};
})();
