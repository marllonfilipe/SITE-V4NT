/* eslint-disable no-undef, @typescript-eslint/no-unused-vars, no-empty */
/* ===== Admin + materiais ===== */
const FT={pdf:"PDF",doc:"DOC",link:"LINK"},ADMU={name:"Administrador"};
const BUMP={n:"Pacote de templates comerciais",d:"Playbooks, planilhas e scripts",p:97},COUPON={code:"VANT10",pct:10};
const MARKET_CONFIG=window.__VANT_MARKETPLACE_CONFIG__||{provider:"local",namespace:"vant.marketplace.v3",localAdminEmails:[]};
const dataAdapter=window.VantMarketplaceData.createAdapter(MARKET_CONFIG);
const MARKET_LIVE=dataAdapter.provider==="firebase";
if(MARKET_LIVE){document.querySelector("body>footer").innerHTML='<span class="demo-pill">VANT ACADEMY</span> Método, execução e tecnologia para transformar sua operação comercial.'}
const autoRules=[
 {id:"matricula",n:"Boas-vindas após matrícula",d:"Registra o evento quando uma matrícula aprovada é criada.",trigger:"Matrícula aprovada",channel:"E-mail + WhatsApp",delay:"Imediato",template:"Bem-vindo à VANT Academy! Seu acesso já está liberado.",enabled:true},
 {id:"conclusao",n:"Conclusão e certificado",d:"Registra a conclusão quando todas as aulas forem marcadas.",trigger:"Mentoria concluída",channel:"E-mail",delay:"Imediato",template:"Parabéns! Seu certificado VANT Academy já está disponível.",enabled:true},
 {id:"inatividade",n:"Lembrete de continuidade",d:"Regra preparada para 7 dias sem atividade; envio depende de agenda e e-mail externos.",trigger:"7 dias sem acesso",channel:"WhatsApp",delay:"7 dias",template:"Sentimos sua falta! Retome de onde parou na sua trilha.",enabled:false},
 {id:"checkout",n:"Recuperação de checkout",d:"Lembrete para retomar compras não concluídas.",trigger:"Checkout abandonado",channel:"E-mail + WhatsApp",delay:"1 hora",template:"Sua vaga ainda está reservada. Conclua sua inscrição.",enabled:false}
];
const couponsList=[{code:COUPON.code,pct:COUPON.pct,active:true,uses:0,limit:100,expires:"2027-12-31",mentoriaId:"all",mentoriaName:"Todas as mentorias",productName:"Todos os produtos"}];
const bumpsList=[{n:BUMP.n,d:BUMP.d,p:BUMP.p,productName:"Todos os produtos",active:true}];
let prodFormOpen=false,prodSub="catalogo",prodModalId=0,couponModalIdx=-1,bumpModalIdx=-1,liveSub="chat",liveSelKey="",reqModalId="",reqSearch="",reqFilter="all",planSubTab="academy",planEdId="",planModalId="",miniPlanModalIdx=-1,autoFormOpen=false,stuSub="lista",studentDetailIdx=-1,mentModalId=0,studentSearch="",mentSearch="",prodSearch="",couponSearch="",bumpSearch="",flowSearch="",liveSearch="",planSearch="",admMenuOpen=false,liveReplyCourseId=1,mentSub="lista";
const admSearchBar=(id,val,ph,compact=false)=>`<label class="adm-srch"${compact?' style="min-height:36px;padding:0 10px;min-width:0"':""}><svg width="${compact?15:16}" height="${compact?15:16}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg><input id="${id}" type="search" value="${esc(val)}" placeholder="${esc(ph)}" aria-label="${esc(ph)}"></label>`;
const MENTOR_WELCOME="Conte seu desafio comercial e receba um plano de estudo personalizado.";
let autoLog=[],mentorHistory=[{role:"bot",text:MENTOR_WELCOME}];
const intelligence=window.VantIntelligence.createEngine({catalog:PUB,isOwned:id=>own.has(id),progress:id=>prog[id]||0,completed:id=>(done[id]||new Set()).size});
const revenueScore=()=>intelligence.revenueScore();
const recommendCourse=query=>intelligence.recommend(query);
const mentorAnswer=q=>intelligence.answer(q);
function renderMentor(){renderAiTutor()}
function sendMentor(){sendAiTutor()}
function queueAutomation(kind,context){const r=autoRules.find(x=>x.id===kind);if(!r||!r.enabled)return;autoLog.unshift({kind,n:r.n,context,time:new Date().toLocaleString("pt-BR"),status:"Registrado"});autoLog=autoLog.slice(0,30);void saveSharedState()}
function automationTab(){
 const fq=flowSearch.trim().toLowerCase(),list=autoRules.filter(r=>!fq||`${r.n} ${r.d||""} ${r.trigger||""} ${r.channel||""}`.toLowerCase().includes(fq));
 const form=autoFormOpen?`<form class="a-sec" id="adm-flow-form" style="margin-bottom:20px"><div class="a-ttl" style="margin-bottom:14px"><div><h3 style="margin:0">Novo fluxo de automação</h3></div><button type="button" class="btn s sm" data-a="flow-cancel">Cancelar</button></div><div class="g2"><label class="fld">Nome do fluxo<input id="fl-n" required placeholder="Ex.: Boas-vindas VIP"></label><label class="fld">Gatilho<select id="fl-tr"><option>Matrícula aprovada</option><option>Checkout abandonado</option><option>7 dias sem acesso</option><option>Mentoria concluída</option><option>Chamado aberto (VANT Care)</option><option>Chamado resolvido (VANT Care)</option></select></label><label class="fld">Canal de envio<select id="fl-ch"><option>E-mail + WhatsApp</option><option>E-mail</option><option>WhatsApp</option><option>Notificação interna</option></select></label><label class="fld">Atraso<select id="fl-dl"><option>Imediato</option><option>1 hora</option><option>24 horas</option><option>7 dias</option></select></label></div><label class="fld">Mensagem / Template<textarea id="fl-tp" rows="3" required placeholder="Use {{aluno}} e {{mentoria}} para personalizar…"></textarea></label><button class="btn p" type="submit">Salvar fluxo</button></form>`:"";
 return `<div class="a-pg"><div class="a-ttl"><div><span class="tag">AUTOMAÇÕES</span><h1 style="margin-top:6px">Fluxos e automações</h1></div><button class="btn p" data-a="flow-new">${autoFormOpen?"Fechar formulário":"＋ Novo fluxo"}</button></div>${form}<div style="margin-bottom:16px">${admSearchBar("adm-flow-q",flowSearch,"Buscar fluxo por nome, gatilho ou canal…")}</div><div class="a-pn adm-table-wrap" style="padding:0;margin-bottom:20px"><table class="care-table"><thead><tr><th>Fluxo</th><th>Gatilho e canal</th><th>Atraso</th><th>Status</th><th>Ações</th></tr></thead><tbody>${list.map(r=>`<tr><td><b>${esc(r.n)}</b><small style="display:block;color:#8d8d8d">${esc(r.d||r.template||"")}</small></td><td><b>${esc(r.trigger||"Evento")}</b><small style="display:block;color:#8d8d8d">${esc(r.channel||"E-mail")}</small></td><td>${esc(r.delay||"Imediato")}</td><td><span class="tag ${r.enabled?"g":""}">${r.enabled?"Ativo":"Pausado"}</span></td><td><div class="btns"><button class="sw" role="switch" aria-checked="${r.enabled}" aria-label="${esc(r.n)}" data-a="auto" data-id="${esc(r.id)}"></button><button class="a-x" data-a="flow-del" data-id="${esc(r.id)}" aria-label="Remover fluxo">✕</button></div></td></tr>`).join("")||`<tr><td colspan="5" class="care-muted">Nenhum fluxo encontrado.</td></tr>`}</tbody></table></div><section class="a-sec"><h3>Eventos registrados</h3><div class="auto-log">${autoLog.length?autoLog.map(x=>`<div class="auto-event"><small>${esc(x.time)}</small><div><b>${esc(x.n)}</b><small>${esc(x.context)}</small></div><small>${esc(x.status)}</small></div>`).join(""):`<p style="color:var(--steel);margin:0">Nenhum evento registrado nesta sessão.</p>`}</div></section></div>`;
}
function userStateData(){return{own:[...own],prog:{...prog},done:Object.fromEntries(Object.entries(done).map(([k,v])=>[k,[...(v||[])]])),user:{...user},orders:[...orders],prefs:prefs.map(x=>[...x]),mentorHistory,aiChats:safeAiChats(aiChats),activeAiChatId,membership:membershipState(),mentorThreads:safeThreads(mentorThreads),mentorRequests:safeRequests(mentorRequests)}}
function sharedStateData(){return{catalog:M.map(m=>({...m,L:m.L.map(l=>[l[0],l[1],l[2]&&!String(l[2]).startsWith("blob:")?l[2]:"",l[3]||""]),F:(m.F||[]).map(f=>({id:f.id,t:f.t,n:f.n,u:f.u,fn:f.fn,sz:f.sz})),mentor:P[m.id],lv:LV[m.id]})),subscriptionPlans:subscriptionPlansState(),couponsList:couponsList.map(c=>({...c})),bumpsList:bumpsList.map(b=>({...b})),bump:{...BUMP},coupon:{...COUPON},autoRules:autoRules.map(x=>({id:x.id,enabled:x.enabled})),autoLog,stats:{...S},students:[...ST],activity:[...LOG]}}
function resetUserState(identity={name:"",email:""}){own.clear();Object.keys(prog).forEach(k=>delete prog[k]);Object.keys(done).forEach(k=>delete done[k]);Object.assign(user,{name:identity.name||"",email:identity.email||"",co:"",role:"",phone:"",whatsappOptIn:false});orders.splice(0);prefs.forEach((x,i)=>x[2]=i<2?1:0);mentorHistory=[{role:"bot",text:MENTOR_WELCOME}];aiChats=[];activeAiChatId="";membership={planId:"none",status:"inactive",renewalAt:"",granted:[],purchased:[],liveCredits:0};mentorThreads={};mentorRequests=[]}
async function saveUserState(){try{await dataAdapter.saveUserState(userStateData())}catch(e){console.warn("Não foi possível salvar os dados desta conta.",e)}}
async function saveSharedState(){try{await dataAdapter.saveSharedState(sharedStateData())}catch(e){console.warn("Não foi possível salvar o catálogo compartilhado.",e)}}
function saveState(){if(document.body.classList.contains("adm"))void saveSharedState();else void saveUserState()}
async function loadUserState(identity){resetUserState(identity);try{const [s,workspace]=await Promise.all([dataAdapter.loadUserState(),dataAdapter.loadMentorWorkspace()]);if(!s){await saveUserState();return}own.clear();(s.own||[]).forEach(x=>own.add(+x));Object.assign(prog,s.prog||{});Object.entries(s.done||{}).forEach(([k,v])=>done[k]=new Set(v));Object.assign(user,s.user||{});if(identity){user.email=identity.email;if(!user.name)user.name=identity.name}if(Array.isArray(s.orders))orders.splice(0,orders.length,...s.orders);if(Array.isArray(s.prefs))s.prefs.forEach((x,i)=>{if(prefs[i])prefs[i][2]=x[2]});mentorHistory=Array.isArray(s.mentorHistory)&&s.mentorHistory.length?s.mentorHistory:mentorHistory;aiChats=safeAiChats(s.aiChats,mentorHistory);activeAiChatId=String(s.activeAiChatId||aiChats[aiChats.length-1]?.id||"");mentorThreads=safeThreads(s.mentorThreads);mentorRequests=safeRequests(s.mentorRequests);(workspace?.messages||[]).forEach(message=>{const key=String(Number(message.courseId)),thread=mentorThreads[key]||=[],next={role:message.role==="mentor"?"mentor":"student",text:message.text,at:message.createdAt},signature=item=>`${item.role}|${item.text}|${item.at}`;if(!thread.some(item=>signature(item)===signature(next)))thread.push(next);mentorThreads[key]=thread.slice(-30)});const requestsById=new Map([...(mentorRequests||[]),...(workspace?.requests||[])].map(request=>[String(request.id),request]));mentorRequests=safeRequests([...requestsById.values()]);applyMembership(s.membership||{purchased:[...own]})}catch(e){console.warn("Dados da conta ignorados.",e)}}
async function loadSharedState(){try{const s=await dataAdapter.loadSharedState();if(!s)return;if(Array.isArray(s.catalog)&&s.catalog.length){M.splice(0,M.length,...s.catalog.map(x=>{const m={...x};delete m.mentor;delete m.lv;return m}));s.catalog.forEach(x=>{P[x.id]=x.mentor||P[x.id]||mkP(x.id);LV[x.id]=x.lv||LV[x.id]||"Iniciante"})}configureSubscriptionPlans(s.subscriptionPlans);if(Array.isArray(s.couponsList)&&s.couponsList.length)couponsList.splice(0,couponsList.length,...s.couponsList);if(Array.isArray(s.bumpsList)&&s.bumpsList.length)bumpsList.splice(0,bumpsList.length,...s.bumpsList);Object.assign(BUMP,s.bump||{});Object.assign(COUPON,s.coupon||{});(s.autoRules||[]).forEach(x=>{const r=autoRules.find(y=>y.id===x.id);if(r)r.enabled=!!x.enabled});autoLog=Array.isArray(s.autoLog)?s.autoLog:[];if(s.stats)Object.assign(S,s.stats);if(Array.isArray(s.students))ST.splice(0,ST.length,...s.students);if(Array.isArray(s.activity))LOG.splice(0,LOG.length,...s.activity)}catch(e){console.warn("Catálogo compartilhado ignorado.",e)}}
async function loadPlanCatalog(){try{configureSubscriptionPlans(await dataAdapter.loadSubscriptionPlans())}catch(e){console.warn("Planos mantidos com a configuração padrão.",e)}}
async function loadPublicCatalog(){try{const res=await dataAdapter.loadPublicCatalog();if(!res)return;if(Array.isArray(res.catalog)&&res.catalog.length){res.catalog.forEach(doc=>{const id=Number(doc.id),ex=fm(id);const price=Number.isFinite(Number(doc.price))&&Number(doc.price)>0?Number(doc.price):Math.round((Number(doc.priceCents)||0)/100);if(ex){if(doc.title)ex.t=doc.title;if(doc.category)ex.cat=doc.category;if(price>0)ex.price=price;if(doc.description)ex.d=doc.description;if(Array.isArray(doc.lessons)&&doc.lessons.length)ex.L=doc.lessons.map(l=>Array.isArray(l)?l:[l.title,l.duration,l.videoUrl||undefined,l.videoName||undefined]);if(Array.isArray(doc.materials))ex.F=doc.materials;ex.pub=doc.published!==false;if(doc.linkedMentoriaName)ex.linkedMentoriaName=doc.linkedMentoriaName}else if(Number.isFinite(id)&&doc.title){M.push({id,t:doc.title,cat:doc.category||"Operação e processo",price:price||497,d:doc.description||"",L:Array.isArray(doc.lessons)?doc.lessons.map(l=>Array.isArray(l)?l:[l.title,l.duration,l.videoUrl||undefined,l.videoName||undefined]):[],F:Array.isArray(doc.materials)?doc.materials:[],pub:doc.published!==false,linkedMentoriaId:doc.linkedMentoriaId||id,linkedMentoriaName:doc.linkedMentoriaName||doc.title})}if(doc.mentor)P[id]=Object.assign(P[id]||mkP(id),doc.mentor);if(doc.level)LV[id]=doc.level})}if(res.bump){if(res.bump.name)BUMP.n=res.bump.name;if(res.bump.description)BUMP.d=res.bump.description;const bp=Number(res.bump.price)||Math.round((Number(res.bump.priceCents)||0)/100);if(bp>=0)BUMP.p=bp;if(Array.isArray(res.bump.items)&&res.bump.items.length){bumpsList.splice(0,bumpsList.length,...res.bump.items.map(b=>({n:b.name,d:b.description||"",p:Number(b.price)||Math.round((Number(b.priceCents)||0)/100),productName:b.productName||"Todos os produtos",active:b.active!==false})))}}}catch(e){console.warn("Catálogo público mantido no padrão.",e)}}
let role="aluno",aTab="painel",aFil="all",ed=null,pubT="aula",pubM=1,pubFile=null,pubVid=null,pubVidUrl="",pubTitle="",pubDur=20,pubUrl="",pubLog=[],pubOk=null,fid=100;
const fm=id=>M.find(m=>m.id==id),nL=()=>M.reduce((a,m)=>a+m.L.length,0),nF=()=>M.reduce((a,m)=>a+m.F.length,0),ico=t=>`<span class="ft ${t}">${FT[t]}</span>`;
const R=n=>"R$ "+Math.round(n).toLocaleString("pt-BR"),fs=n=>n>1e6?(n/1e6).toFixed(1)+" MB":Math.max(1,Math.round(n/1e3))+" KB";
const mkP=id=>({s:["#C68A5E","#F0C8A8","#D9A47C","#8a5a3c"][id%4],h:"#2a1a12",st:["short","long","bun"][id%3],c:"#2a2d33"}),mkC=id=>["#FF7A00","#FFB000","#FF5A00"][id%3];
M.forEach(m=>m.F=[]);
fm(1).F=[{id:1,t:"pdf",n:"Playbook Revenue Engine"},{id:2,t:"doc",n:"Template de diagnóstico comercial"},{id:3,t:"link",n:"Planilha de forecast (Google Sheets)",u:"https://docs.google.com/spreadsheets"}];
fm(2).F=[{id:4,t:"pdf",n:"Checklist de etapas do pipeline"},{id:5,t:"link",n:"Gravação do encontro ao vivo",u:"https://example.com"}];
function miniPdf(t){t=t.normalize("NFD").replace(/[^\x20-\x7E]/g,"").replace(/[()\\]/g,"");const s=`BT /F1 24 Tf 72 720 Td (${t}) Tj ET`,o=["<</Type/Catalog/Pages 2 0 R>>","<</Type/Pages/Kids[3 0 R]/Count 1>>","<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>",`<</Length ${s.length}>>\nstream\n${s}\nendstream`,"<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>"];let p="%PDF-1.4\n",x=[];o.forEach((b,i)=>{x.push(p.length);p+=`${i+1} 0 obj\n${b}\nendobj\n`});const xr=p.length;p+="xref\n0 6\n0000000000 65535 f \n"+x.map(n=>String(n).padStart(10,"0")+" 00000 n \n").join("")+`trailer<</Size 6/Root 1 0 R>>\nstartxref\n${xr}\n%%EOF`;return new Blob([p],{type:"application/pdf"})}
function crc(u){const t=crc.t||(crc.t=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;return c>>>0}));let r=-1;for(const b of u)r=t[(r^b)&255]^(r>>>8);return(r^-1)>>>0}
function zip(fs){const en=new TextEncoder(),ch=[],cd=[];let off=0;
 fs.forEach(([n,s])=>{const nb=en.encode(n),d=en.encode(s),cr=crc(d),lh=new DataView(new ArrayBuffer(30));
  lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint32(14,cr,true);lh.setUint32(18,d.length,true);lh.setUint32(22,d.length,true);lh.setUint16(26,nb.length,true);
  ch.push(new Uint8Array(lh.buffer),nb,d);
  const ce=new DataView(new ArrayBuffer(46));ce.setUint32(0,0x02014b50,true);ce.setUint16(4,20,true);ce.setUint16(6,20,true);ce.setUint16(8,0x0800,true);ce.setUint32(16,cr,true);ce.setUint32(20,d.length,true);ce.setUint32(24,d.length,true);ce.setUint16(28,nb.length,true);ce.setUint32(42,off,true);
  cd.push(new Uint8Array(ce.buffer),nb);off+=30+nb.length+d.length});
 const cs=cd.reduce((a,x)=>a+x.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,fs.length,true);e.setUint16(10,fs.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
 return new Blob([...ch,...cd,new Uint8Array(e.buffer)],{type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"})}
function docxBlob(t){const x=s=>String(s).replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c])),p=s=>`<w:p><w:r><w:t xml:space="preserve">${x(s)}</w:t></w:r></w:p>`,h='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 return zip([["[Content_Types].xml",h+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],["_rels/.rels",h+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],["word/document.xml",h+`<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${p(t)}${p("Material VANT Academy · Growth T3ck")}</w:body></w:document>`]])}
function dataBlob(d){const [h,b]=d.split(","),bin=atob(b),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new Blob([u],{type:(h.match(/:(.*?);/)||[])[1]||"application/octet-stream"})}
async function dl(mid,f){const m=fm(mid),a=m&&m.F.find(x=>x.id==f);if(!a)return;
 if(!own.has(+mid)&&!document.body.classList.contains("adm"))return toast("Compre a mentoria para baixar os materiais.");
 if(a.t==="link"){const l=document.createElement("a");l.href=a.u;l.target="_blank";l.rel="noopener";document.body.appendChild(l);l.click();l.remove();return}
 const nm=a.fn||a.n.replace(/[\\/:*?"<>|]/g,"")+(a.t==="pdf"?".pdf":".docx"),data=a.d?dataBlob(a.d):(a.t==="pdf"?miniPdf(a.n):docxBlob(a.n));
 let ds=null;try{ds=window.claude&&claude.use?await claude.use("downloads"):null}catch(_){}
 if(ds){try{await ds.save({filename:nm,data});toast("Arquivo salvo: "+nm)}catch(e){if(!e||e.code!=="declined")toast("Não foi possível baixar este arquivo.")}return}
 const h=URL.createObjectURL(data),l=document.createElement("a");l.href=h;l.download=nm;document.body.appendChild(l);l.click();l.remove();toast("Download iniciado: "+nm)}
function pickFile(cb){const i=document.createElement("input");i.type="file";i.accept=".pdf,.docx";i.onchange=()=>{const f=i.files[0];if(!f)return;if(f.size>8e6)return toast("Arquivo acima de 8 MB.");const r=new FileReader();r.onload=()=>cb({fn:f.name,d:r.result,sz:f.size,t:/\.pdf$/i.test(f.name)?"pdf":"doc"});r.readAsDataURL(f)};i.click()}
function pickVideo(cb,courseId=0,scope="protected"){const i=document.createElement("input");i.type="file";i.accept="video/*";i.onchange=async()=>{const f=i.files[0];if(!f)return;if(MARKET_LIVE&&courseId){try{toast("Enviando vídeo para o Storage…");const up=await dataAdapter.uploadCourseVideo(courseId,f,scope);cb({fn:up.fn,u:up.url,sz:up.sz});toast("Vídeo enviado para verificação de segurança.")}catch(err){toast(err?.message||"Falha ao enviar vídeo.")}return}cb({fn:f.name,u:URL.createObjectURL(f),sz:f.size})};i.click()}
function resolveVideoSource(raw){
 const url=String(raw||"").trim();if(!url)return null;
 if(url.startsWith("storage://"))return{type:"storage",path:url.slice(10)};
 if(url.startsWith("blob:"))return{type:"video",src:url};
 if(!/^https?:\/\//i.test(url))return null;
 const yt=url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,20})/);
 if(yt)return{type:"iframe",provider:"YouTube",src:`https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0`};
 const vm=url.match(/(?:player\.)?vimeo\.com\/(?:video\/)?([0-9]{5,15})/);
 if(vm)return{type:"iframe",provider:"Vimeo",src:`https://player.vimeo.com/video/${vm[1]}`};
 if(/mediadelivery\.net\/embed|pandavideo\.com|player\.mux\.com|embed/i.test(url))return{type:"iframe",provider:"Streaming",src:url};
 return{type:"video",src:url,hls:/\.m3u8(\?|$)/i.test(url)};
}
function completePlayerLesson(id,k){
 const m=fm(id);if(!m)return;
 if(!own.has(id)){const st=$("#p-stage");if(st&&typeof renderFimPrevia==="function")st.innerHTML=renderFimPrevia(m);return}
 (done[id]=done[id]||new Set()).add(k);setLessonTime(id,k,0);getS(id).w+=(parseInt(m.L[k]?.[1])||0)/60;prog[id]=Math.round(done[id].size/m.L.length*100);if(prog[id]===100)queueAutomation("conclusao",m.t);saveState();toast(prog[id]===100?"Mentoria concluída. Certificado liberado.":"Aula concluída");player(id,Math.min(k+1,m.L.length-1));
}
function mountNativeVideo(sc,src,id,k){
 sc.innerHTML=`<video controls playsinline preload="metadata" src="${esc(src)}" style="position:absolute;inset:0;width:100%;height:100%;background:#000"></video>`;
 const v=sc.querySelector("video"),seek=$("#seek");if(!v)return;
 let lastSave=0,lastPersist=0;
 v.addEventListener("loadedmetadata",()=>{const sv=getLessonTime(id,k);if(sv>2&&v.duration&&sv<v.duration-2)try{v.currentTime=sv}catch(_){}});
 v.addEventListener("timeupdate",()=>{if(seek&&v.duration)seek.style.width=Math.min(100,Math.round((v.currentTime/v.duration)*100))+"%";const now=Date.now();if(now-lastSave>2500){lastSave=now;setLessonTime(id,k,Math.floor(v.currentTime));if(now-lastPersist>10000){lastPersist=now;saveState()}}});
 v.addEventListener("pause",()=>{if(v.currentTime>1&&(!v.duration||v.currentTime<v.duration-1)){setLessonTime(id,k,Math.floor(v.currentTime));saveState()}});
 v.addEventListener("ended",()=>completePlayerLesson(id,k));
 v.addEventListener("error",()=>{sc.innerHTML='<p style="color:var(--steel);padding:20px;text-align:center">Não foi possível reproduzir este vídeo aqui. Verifique o formato (MP4/WebM/HLS) ou a URL.</p>'});
}
const matLi=(m,ok)=>m.F.map(f=>`<li><div>${ico(f.t)}${esc(f.n)}</div>${ok?`<button class="dlb" data-a="dl" data-m="${m.id}" data-f="${f.id}">${f.t==="link"?"Abrir ↗":"⬇ Baixar"}</button>`:`<span>🔒 Após a compra</span>`}</li>`).join("");
const _dt=detail;detail=function(id){if(!fm(id))return;_dt(id);const m=cur,buy=document.querySelector("#ov .buy");if(m.F.length)document.querySelector("#ov .m-body>div").insertAdjacentHTML("beforeend",`<h3 style="margin-top:20px">Materiais para download · ${m.F.length}</h3><ul class="les">${matLi(m,own.has(m.id))}</ul>`);if(buy)buy.insertAdjacentHTML("beforeend",`<hr style="border:0;border-top:1px solid #2c2f35;margin:16px 0"><button class="btn s" data-support="${m.id}">${hasAccess(m.id)?"Conversar e agendar ao vivo":"Conhecer atendimento do mentor"}</button><small style="display:block;color:var(--steel);margin-top:9px">Chat por mentoria e solicitação de encontro com ${esc(P[m.id]?.n||"o mentor")}.</small>`)};
const _p2=player;player=function(id,li){if(!fm(id))return;_p2(id,li);const m=cur;if(m.F.length&&own.has(m.id))document.querySelector("#pl .side").insertAdjacentHTML("beforeend",`<h3 style="margin-top:22px">Materiais</h3><ul class="les">${matLi(m,true)}</ul>`);
 const k=+$("#pl").dataset.li,l=m.L[k],sc=document.querySelector("#pl .screen");
 const src=l&&l[2]&&(own.has(m.id)||k===0)?resolveVideoSource(l[2]):null;
 if(src&&sc){
  if(src.type==="video"){mountNativeVideo(sc,src.src,m.id,k)}
  else if(src.type==="storage"){sc.innerHTML='<p style="color:var(--steel);padding:20px;text-align:center">Carregando vídeo protegido…</p>';void dataAdapter.getCourseVideoUrl(m.id,src.path).then(r=>{if(r?.url)mountNativeVideo(sc,r.url,m.id,k);else sc.innerHTML='<p style="color:var(--steel);padding:20px;text-align:center">Vídeo em processamento de segurança. Tente novamente em instantes.</p>'}).catch(e=>{sc.innerHTML=`<p style="color:var(--steel);padding:20px;text-align:center">${esc(e?.message||"Não foi possível carregar o vídeo.")}</p>`})}
  else if(src.type==="iframe"){sc.innerHTML=`<iframe src="${esc(src.src)}" title="${esc(l[0])}" style="position:absolute;inset:0;width:100%;height:100%;border:0;background:#000" allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;const st=$("#p-stage");if(st&&own.has(m.id)&&!st.querySelector('[data-a="pl-complete"]'))st.insertAdjacentHTML("beforeend",`<div style="margin-top:12px"><button class="btn s sm" data-a="pl-complete" data-m="${m.id}" data-i="${k}">✓ Marcar aula como concluída</button></div>`)}
 }};
function setRole(r){role=r;const s=document.querySelector(".seg"),a=r==="admin";s.dataset.role=r;s.querySelectorAll("button").forEach(b=>b.setAttribute("aria-selected",b.dataset.r===r));
 $("#login").dataset.role=r;signup=false;$("#nf").hidden=true;$("#lt").textContent=a?"Área do administrador":"Entrar";$("#lbtn").textContent="Entrar";$("#lerr").textContent="";
 document.querySelector(".lg-new").style.display=a?"none":"";$("#lsw").textContent="Novo por aqui?";$("#lswb").textContent="Crie sua conta";
 document.querySelector(".lg-hint").textContent=a?"Acesso restrito a contas autorizadas.":"Entre ou crie sua conta para continuar."}
function setStudentInert(on){document.querySelectorAll("body>header,body>.hero,body>main,body>footer,body>#co,body>#acc").forEach(x=>{x.inert=on;if(on)x.setAttribute("aria-hidden","true");else x.removeAttribute("aria-hidden")})}
function openAdm(){document.body.classList.remove("auth","prev");document.body.classList.add("adm");setStudentInert(true);aTab="painel";admDraw();$("#adm").scrollTop=0}
let careAdminSub="desk";
const admIcon=k=>({
 painel:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 13h6V4H4zM14 20h6V4h-6zM4 20h6v-3H4z"/></svg>`,
 mentorias:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h6a3 3 0 0 1 2 1 3 3 0 0 1 2-1h6v14h-6a3 3 0 0 0-2 1 3 3 0 0 0-2-1H4z"/></svg>`,
 experts:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></svg>`,
 publicar:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>`,
 produtos:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12l9-9h8v8l-9 9z"/><circle cx="15.5" cy="8.5" r="1.2"/></svg>`,
 planos:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2 2 7l10 5 10-5-10-5z"/><path d="m2 12 10 5 10-5"/><path d="m2 17 10 5 10-5"/></svg>`,
 alunos:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
 "mentor-vivo":`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>`,
 care:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
 automacoes:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>`,
 dashboard:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/></svg>`,
 desk:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
 queue:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg>`,
 refunds:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`,
 team:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2 21c1-4 4-6 7-6s6 2 7 6M17 5a3.5 3.5 0 0 1 0 6M22 21c-.5-3-2-5-4-6"/></svg>`
}[k]||"");
const bars=(a,f)=>{const mx=Math.max(...a.map(x=>x[1]),1);return a.map(x=>`<div class="adm-zrow"><div class="adm-zrow-t"><span>${esc(x[0])}</span><span>${f(x[1])}</span></div><div class="zbar"><i style="width:${Math.max(4,x[1]/mx*100)}%"></i></div></div>`).join("")};
function aCard(m){const s=getS(m.id),dr=m.pub===false;return `<div class="a-card"><div class="cover" style="--c1:${m.c}66">${pt(m.id)}<button class="a-tag ${dr?"dr":"ok"}" data-a="tgl" data-m="${m.id}" title="${dr?"Publicar no catálogo":"Mover para rascunho"}">${dr?"Rascunho":"Publicada"}</button><b>${esc(m.t)}</b></div><div class="a-meta"><span>${m.L.length} aulas · ${m.F.length} materiais</span><strong>${brl(m.price)}</strong></div><div class="a-mt"><span>${s.s} vendas</span><span>${Math.round(s.w)} h assistidas</span></div><div class="a-act"><button class="btn p sm" data-a="ment-modal" data-m="${m.id}">Ver detalhes</button><button class="btn s sm" data-a="pubto" data-m="${m.id}">＋ Conteúdo</button></div></div>`}
function painel(){const mm=M.map(m=>({m,s:getS(m.id)})),rev=mm.reduce((a,x)=>a+x.s.r,0),vend=mm.reduce((a,x)=>a+x.s.s,0),hrs=mm.reduce((a,x)=>a+x.s.w,0);
 const top=k=>[...mm].sort((a,b)=>b.s[k]-a.s[k]).slice(0,5).map(x=>[x.m.t,x.s[k]]),stu=k=>bars([...ST].sort((a,b)=>b[k]-a[k]).slice(0,5).map(s=>[s.n,s[k]]),k==="sp"?R:v=>v.toFixed(1)+" h");
 return `<div class="a-pg"><div class="a-ttl"><div><h1>Olá, ${esc(adminName())}</h1></div><div class="btns"><button class="btn s" data-a="tab" data-t="criar-mentoria">Criar mentoria</button><button class="btn p" data-a="tab" data-t="publicar">Publicar conteúdo</button></div></div>
<div class="a-kpis">${[["Receita",R(rev),"Soma das vendas"],["Vendas",vend,"Mentorias vendidas"],["Alunos",ST.length,"Com ao menos 1 compra"],["Horas assistidas",Math.round(hrs)+" h","Em todas as mentorias"]].map(k=>`<div class="a-k"><small>${k[0]}</small><b>${k[1]}</b><em>${k[2]}</em></div>`).join("")}</div>
<div class="a-cols"><section class="a-pn"><h3>Mentorias mais compradas</h3>${bars(top("s"),v=>v+" vendas")}</section><section class="a-pn"><h3>Mentorias mais assistidas</h3>${bars(top("w"),v=>Math.round(v)+" h")}</section><section class="a-pn"><h3>Alunos que mais compram</h3>${stu("sp")}</section><section class="a-pn"><h3>Alunos que mais assistem</h3>${stu("h")}</section></div>
<section class="a-pn adm-act-pn"><h3>Atividade recente</h3>${LOG.slice(0,6).map(l=>`<div class="adm-act-row"><span class="adm-dot"></span><span class="adm-act-txt"><b>${esc(l.w)}</b> comprou <b>${esc(l.t)}</b></span><small>${esc(l.d)}</small><strong>${R(l.v)}</strong></div>`).join("")}</section>
<div class="a-sh"><h2>Suas mentorias</h2><button class="lk" data-a="tab" data-t="mentorias">Ver todas</button></div><div class="a-grid">${M.slice(0,4).map(aCard).join("")}</div></div>`}
function mentTab(){const c={all:M.length,pub:M.filter(m=>m.pub!==false).length,dr:M.filter(m=>m.pub===false).length},mq=mentSearch.trim().toLowerCase(),l=M.filter(m=>(aFil==="all"||(aFil==="pub"?m.pub!==false:m.pub===false))&&(!mq||`${m.t} ${m.cat||""} ${m.d||""}`.toLowerCase().includes(mq)));
 const subNav=`<div class="cat-chips" style="margin-bottom:20px"><button class="chip" data-a="mentsub" data-s="lista" aria-pressed="${mentSub==="lista"}">Catálogo de mentorias · ${c.all}</button><button class="chip" data-a="mentsub" data-s="criar" aria-pressed="${mentSub==="criar"}">Criar mentoria</button><button class="chip" data-a="mentsub" data-s="publicar" aria-pressed="${mentSub==="publicar"}">Publicar conteúdo</button></div>`;
 if(mentSub==="publicar")return pubTab(subNav);
 if(mentSub==="criar"){
  return `<div class="a-pg"><div class="a-ttl"><div><h1>Mentorias · Criar mentoria</h1></div></div>${subNav}
  <form class="a-sec" id="adm-ment-create-form"><div class="g2">
   <label class="fld">Título da mentoria<input id="nm-t" required placeholder="Ex.: Outbound B2B do zero"></label>
   <label class="fld">Categoria<input id="nm-cat" list="cats-m" value="Operação e processo"><datalist id="cats-m">${[...new Set(M.map(m=>m.cat))].map(x=>`<option>${esc(x)}`).join("")}</datalist></label>
   <label class="fld">Mentor responsável<input id="nm-n" required placeholder="Nome do mentor"></label>
   <label class="fld">Cargo do mentor<input id="nm-r" placeholder="Ex.: Head de Vendas"></label>
   <label class="fld">Preço (R$)<input id="nm-p" type="number" min="0" value="497" required></label>
   <label class="fld">Nível<select id="nm-lv"><option>Iniciante</option><option>Intermediário</option><option>Avançado</option></select></label>
   <label class="fld">Status inicial<select id="nm-pub"><option value="1">Publicada no catálogo</option><option value="0">Salvar como rascunho</option></select></label>
  </div><label class="fld">Descrição completa da mentoria<textarea id="nm-d" rows="4" required placeholder="Descreva objetivos, módulos e o que o aluno vai dominar…"></textarea></label><button class="btn p" type="submit">Criar mentoria e publicar conteúdo</button></form></div>`;
 }
 return `<div class="a-pg"><div class="a-ttl"><div><h1>Mentorias</h1></div></div>${subNav}<div class="care-admin-filters" style="margin-bottom:16px">${admSearchBar("adm-ment-q",mentSearch,"Buscar mentoria por título, categoria ou descrição…")}</div><div class="cat-chips" style="margin-bottom:18px">${[["all","Todas"],["pub","Publicadas"],["dr","Rascunhos"]].map(x=>`<button class="chip" data-a="fil" data-f="${x[0]}" aria-pressed="${aFil===x[0]}">${x[1]} · ${c[x[0]]}</button>`).join("")}</div><div class="a-pn adm-table-wrap" style="padding:0"><table class="care-table"><thead><tr><th>Mentoria</th><th>Conteúdo</th><th>Preço</th><th>Status</th><th>Ações</th></tr></thead><tbody>${l.map(m=>{const dr=m.pub===false;return `<tr><td><button class="lk" style="text-align:left;font-weight:700;color:#fff" data-a="ment-modal" data-m="${m.id}">${esc(m.t)}</button><small style="display:block;color:#8d8d8d">${esc(m.cat)} · ${esc(P[m.id]?.n||"Mentor")}</small></td><td>${m.L.length} aulas · ${m.F.length} materiais</td><td>${brl(m.price)}</td><td><button class="lk" data-a="tgl" data-m="${m.id}" title="Alternar status"><span class="tag ${dr?"":"g"}">${dr?"Rascunho":"Publicada"}</span></button></td><td><div class="btns"><button class="btn p sm" data-a="ment-modal" data-m="${m.id}">Ver detalhes</button><button class="btn s sm" data-a="pubto" data-m="${m.id}">＋ Conteúdo</button></div></td></tr>`}).join("")||`<tr><td colspan="5" class="care-muted">Nenhuma mentoria encontrada.</td></tr>`}</tbody></table></div></div>`}
function openMentModal(id){
 const m=fm(id);if(!m)return;
 ed=null;studentDetailIdx=-1;mentModalId=m.id;
 const mentor=P[m.id]||{n:"Mentor",r:""},lv=LV[m.id]||"Iniciante";
 $("#aov").innerHTML=`<div class="modal" style="max-width:820px;width:94vw;padding:26px;max-height:90vh;overflow-y:auto"><button class="x" data-a="xed" aria-label="Fechar">✕</button>
  <div class="a-ttl" style="margin-bottom:16px"><div><span class="tag">DETALHES DA MENTORIA</span><h2 style="margin:6px 0 2px">${esc(m.t)}</h2><p style="margin:0;color:var(--steel);font-size:13px">${esc(m.cat)} · ${m.L.length} aulas · ${m.F.length} materiais · ${brl(m.price)}</p></div><button type="button" class="btn s sm" data-a="pubto" data-m="${m.id}">＋ Publicar novo conteúdo</button></div>
  <form id="adm-ment-edit-form">
   <div class="g2">
    <label class="fld">Título da mentoria<input id="me-t" required value="${esc(m.t)}"></label>
    <label class="fld">Categoria<input id="me-cat" value="${esc(m.cat)}"></label>
    <label class="fld">Mentor<input id="me-n" required value="${esc(mentor.n||"")}"></label>
    <label class="fld">Cargo do mentor<input id="me-r" value="${esc(mentor.r||"")}"></label>
    <label class="fld">Preço (R$)<input id="me-p" type="number" min="0" value="${m.price}" required></label>
    <label class="fld">Nível<select id="me-lv">${["Iniciante","Intermediário","Avançado"].map(x=>`<option ${x===lv?"selected":""}>${x}</option>`).join("")}</select></label>
    <label class="fld">Status<select id="me-pub"><option value="1" ${m.pub!==false?"selected":""}>Publicada</option><option value="0" ${m.pub===false?"selected":""}>Rascunho</option></select></label>
   </div>
   <label class="fld">Descrição da mentoria<textarea id="me-d" rows="3">${esc(m.d||"")}</textarea></label>
   <div class="a-sec" style="margin:14px 0;padding:16px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h3 style="margin:0;font-size:15px">Aulas publicadas (${m.L.length})</h3><button type="button" class="btn s sm" data-a="mm-addl" data-m="${m.id}">＋ Nova aula</button></div>
    ${m.L.map((l,i)=>`<div class="a-r" style="margin-bottom:8px"><span class="n">${vantIcon("play",12)}</span><input data-mml="${i}" data-k="0" value="${esc(l[0])}" placeholder="Título da aula"><input data-mml="${i}" data-k="1" value="${esc(l[1])}" style="max-width:96px" placeholder="15 min"><button type="button" class="a-x" data-a="mm-rml" data-m="${m.id}" data-i="${i}" aria-label="Remover aula">✕</button></div>`).join("")||`<p style="color:var(--steel);margin:0;font-size:13px">Nenhuma aula publicada ainda.</p>`}
   </div>
   <div class="a-sec" style="margin:14px 0 18px;padding:16px">
    <h3 style="margin:0 0 10px;font-size:15px">Materiais e arquivos publicados (${m.F.length})</h3>
    ${m.F.map((f,i)=>`<div class="a-r" style="margin-bottom:8px">${ico(f.t)}<input data-mmf="${i}" data-k="n" value="${esc(f.n)}" placeholder="Nome do material">${f.t==="link"?`<input data-mmf="${i}" data-k="u" value="${esc(f.u||"")}" placeholder="https://…">`:`<small class="fn">${esc(f.fn||f.t.toUpperCase())}</small>`}<button type="button" class="a-x" data-a="mm-rmf" data-m="${m.id}" data-f="${f.id}" aria-label="Remover material">✕</button></div>`).join("")||`<p style="color:var(--steel);margin:0;font-size:13px">Nenhum material publicado ainda.</p>`}
   </div>
   <div class="btns" style="justify-content:space-between"><button type="button" class="btn s dng" data-a="mm-del" data-m="${m.id}">Excluir mentoria</button><div class="btns"><button type="button" class="btn s" data-a="xed">Cancelar</button><button type="submit" class="btn p">Salvar alterações</button></div></div>
  </form></div>`;
 $("#aov").classList.add("on");
}
function pubTab(subNav=""){const m=fm(pubM);if(!m)return `<div class="a-pg"><div class="a-ttl"><div><h1>Mentorias · Publicar conteúdo</h1></div></div>${subNav}<p style="color:var(--steel)">Crie uma mentoria na aba Criar mentoria primeiro.</p></div>`;
 const T=[["aula",vantIcon("play",15),"Aula","Vídeo e duração"],["arq",vantIcon("book",15),"PDF ou DOCX","Material de apoio"],["link",vantIcon("spark",15),"Link","Planilha, gravação…"]],
 ph={aula:"Ex.: Diagnóstico de maturidade comercial",arq:"Ex.: Playbook de outbound",link:"Ex.: Planilha de forecast"}[pubT],
 dz=(id,acc,f,txt)=>`<label class="a-dz${f?" has":""}"><input type="file" id="${id}" accept="${acc}">${admIcon("publicar")}<span>${f?`<b>${esc(f.fn)}</b>`:txt}</span>${f?`<small>${fs(f.sz)} · clique para trocar</small>`:""}</label>`;
 const fields=`<label class="fld">${pubT==="aula"?"Título da aula":"Nome do material"}<input id="pt_" value="${esc(pubTitle)}" placeholder="${ph}"></label>`+(pubT==="aula"?`<label class="fld">Duração (minutos)<input id="pd_" type="number" min="1" value="${esc(pubDur)}"></label>${dz("fv","video/*",pubVid,"<b>Arraste o vídeo aqui</b> ou clique para escolher (opcional)")}<label class="fld" style="margin-top:10px">Ou cole um link de streaming (YouTube, Vimeo, Panda, Bunny, Mux ou MP4/HLS)<input id="pvu_" value="${esc(pubVidUrl)}" placeholder="https://…"></label>`:pubT==="arq"?dz("fz",".pdf,.docx",pubFile,"<b>Arraste o PDF ou DOCX aqui</b> ou clique · até 8 MB"):`<label class="fld">URL<input id="pu_" value="${esc(pubUrl)}" placeholder="https://"></label>`);
 const ok=pubOk&&fm(pubOk.m)?`<div class="a-ok">✓ “${esc(pubOk.n)}” publicado em <b>${esc(fm(pubOk.m).t)}</b>.${fm(pubOk.m).pub===false?` Esta mentoria ainda é rascunho. <button class="lk" data-a="tgl" data-m="${pubOk.m}">Publicar mentoria</button>`:""}</div>`:"";
 return `<div class="a-pg"><div class="a-ttl"><div><h1>Mentorias · Publicar conteúdo</h1></div></div>${subNav}<div class="a-2c"><div class="a-sec">${ok}
<div class="a-step"><b>${vantIcon("book",13)}</b>Escolha a mentoria</div><div class="a-pick">${M.map(x=>`<button class="a-pk" data-a="pickm" data-m="${x.id}" aria-pressed="${x.id==pubM}"><span class="th2">${pt(x.id)}</span><span class="grow">${esc(x.t)}<small>${x.pub===false?"Rascunho · ":""}${x.L.length} aulas · ${x.F.length} materiais</small></span></button>`).join("")}</div>
<div class="a-sec" style="margin:12px 0 18px;padding:14px 16px;background:#101010!important"><span class="tag">MENTORIA SELECIONADA</span><div style="margin-top:6px"><b>${esc(m.t)}</b> <small style="color:#9a9a9a">· ${esc(m.cat)} · ${esc(P[m.id]?.n||"Mentor")} · ${brl(m.price)}</small></div><p style="margin:6px 0 0;font-size:13px;color:#cfcfcf;line-height:1.5">${esc(m.d||"Sem descrição cadastrada.")}</p></div>
<div class="a-step"><b>${vantIcon("spark",13)}</b>Tipo de conteúdo</div><div class="a-types">${T.map(t=>`<button class="a-ty" data-a="ptype" data-t="${t[0]}" aria-pressed="${pubT===t[0]}"><i>${t[1]}</i>${t[2]}<small>${t[3]}</small></button>`).join("")}</div>
<div class="a-step"><b>${vantIcon("check",13)}</b>Detalhes</div>${fields}<button class="btn p" data-a="publish">Publicar em “${esc(m.t)}”</button></div>
<aside><div class="a-sec"><span class="tag" style="margin-bottom:8px">PRÉVIA PARA O ALUNO</span><div class="adm-pv-hi"><div class="th2" style="width:96px;height:62px">${pt(m.id)}</div><div><b id="pvt">${esc(pubTitle||(pubT==="aula"?"Título da aula":"Nome do material"))}</b><small id="pvd">${pubT==="aula"?`${+pubDur||0} min`:pubT==="link"?"Link externo":"Download liberado"}</small></div></div><p style="font-size:13px;color:#8d8d8d;margin:10px 0 0;line-height:1.5">É assim que o conteúdo aparece na lista do player. Depois de publicar, ele fica disponível para quem tem acesso à mentoria.</p></div>
<div class="a-sec"><h3>Conteúdo de ${esc(m.t)}</h3>${m.L.map((l,i)=>`<div class="a-ln"><span class="rk">${vantIcon("play",12)}</span><div class="grow">${esc(l[0])}<small>${esc(l[1])}${l[2]?" · com vídeo":""}</small></div><button class="a-x" data-a="rmL" data-m="${m.id}" data-i="${i}" aria-label="Remover aula">✕</button></div>`).join("")}${m.F.map(f=>`<div class="a-ln">${ico(f.t)}<div class="grow">${esc(f.n)}</div><button class="a-x" data-a="rmF" data-m="${m.id}" data-f="${f.id}" aria-label="Remover material">✕</button></div>`).join("")}${m.L.length+m.F.length?"":`<p style="color:var(--steel);margin:0">Nada publicado ainda.</p>`}</div>
${pubLog.length?`<div class="a-sec"><h3>Publicado nesta sessão</h3>${pubLog.slice(0,5).map(l=>`<div class="a-ln"><span class="rk f">✓</span><div class="grow">${esc(l.n)}<small>${l.k} · ${esc(l.m)} · ${l.w}</small></div></div>`).join("")}</div>`:""}</aside></div></div>`}
function prodTab(){
 const subNav=`<div class="cat-chips" style="margin-bottom:20px"><button class="chip" data-a="prodsub" data-s="catalogo" aria-pressed="${prodSub==="catalogo"}">Lista de produtos (${M.length})</button><button class="chip" data-a="prodsub" data-s="criar" aria-pressed="${prodSub==="criar"}">Criar produto</button><button class="chip" data-a="prodsub" data-s="adicionais" aria-pressed="${prodSub==="adicionais"}">Criar adicionais</button><button class="chip" data-a="prodsub" data-s="lista-adicionais" aria-pressed="${prodSub==="lista-adicionais"}">Lista de adicionais (${bumpsList.length})</button><button class="chip" data-a="prodsub" data-s="lista-cupons" aria-pressed="${prodSub==="lista-cupons"}">Lista de cupons (${couponsList.length})</button><button class="chip" data-a="prodsub" data-s="cupons" aria-pressed="${prodSub==="cupons"}">Cupons de desconto</button></div>`;
 const mentOpts=M.map(m=>`<option value="${m.id}">${esc(m.t)}</option>`).join("");
 const prodOpts=M.map(m=>`<option value="${esc(m.t)}">${esc(m.t)}</option>`).join("");
 if(prodSub==="adicionais"){
  return `<div class="a-pg"><div class="a-ttl"><div><h1>Produtos e valores · Adicionais</h1></div></div>${subNav}
  <section class="a-sec" style="margin-bottom:20px"><h3>Criar adicional (Order Bump)</h3><form id="adm-bump-form"><div class="g2"><label class="fld">Nome do adicional<input id="nb-n" required placeholder="Ex.: Pacote de templates comerciais"></label><label class="fld">Preço (R$)<input id="nb-p" type="number" min="0" value="97" required></label><label class="fld">Vincular ao produto<select id="nb-prod"><option value="Todos os produtos">Todos os produtos</option>${prodOpts}</select></label><label class="fld">Descrição curta<input id="nb-d" required placeholder="Ex.: Playbooks, planilhas e scripts"></label></div><button class="btn p" type="submit">＋ Criar e vincular adicional</button></form></section></div>`;
 }
 if(prodSub==="lista-adicionais"){
  const bq=bumpSearch.trim().toLowerCase(),bList=bumpsList.map((b,i)=>({b,i})).filter(({b})=>!bq||`${b.n} ${b.d||""} ${b.productName||""}`.toLowerCase().includes(bq));
  return `<div class="a-pg"><div class="a-ttl"><div><h1>Produtos e valores · Lista de adicionais</h1></div></div>${subNav}
  <div style="margin-bottom:14px">${admSearchBar("adm-bump-q",bumpSearch,"Buscar adicional por nome, descrição ou produto vinculado…")}</div>
  <div class="a-pn adm-table-wrap" style="padding:0"><table class="care-table"><thead><tr><th>Adicional</th><th>Produto vinculado</th><th>Preço</th><th>Status</th><th>Ações</th></tr></thead><tbody>${bList.map(({b,i})=>`<tr><td><button class="lk" style="text-align:left;font-weight:700;color:#fff" data-a="bump-modal" data-i="${i}">${esc(b.n)}</button><small style="display:block;color:#8d8d8d">${esc(b.d||"")}</small></td><td><span class="tag">${esc(b.productName||"Todos os produtos")}</span></td><td>${brl(b.p)}</td><td><span class="tag ${b.active?"g":""}">${b.active?"Ativo":"Pausado"}</span></td><td><div class="btns"><button class="btn p sm" data-a="bump-modal" data-i="${i}">Ver detalhes</button><button class="sw" role="switch" aria-checked="${b.active}" data-a="bump-tgl" data-i="${i}" aria-label="Alternar adicional"></button></div></td></tr>`).join("")||`<tr><td colspan="5" class="care-muted">Nenhum adicional encontrado.</td></tr>`}</tbody></table></div></div>`;
 }
 if(prodSub==="lista-cupons"){
  const cq=couponSearch.trim().toLowerCase(),cList=couponsList.map((c,i)=>({c,i})).filter(({c})=>!cq||`${c.code} ${c.mentoriaName||""} ${c.productName||""}`.toLowerCase().includes(cq));
  return `<div class="a-pg"><div class="a-ttl"><div><h1>Produtos e valores · Lista de cupons</h1></div></div>${subNav}
  <div style="margin-bottom:14px">${admSearchBar("adm-cp-q",couponSearch,"Buscar cupom por código, mentoria ou produto…")}</div>
  <div class="a-pn adm-table-wrap" style="padding:0"><table class="care-table"><thead><tr><th>Cupom</th><th>Desconto</th><th>Vínculo</th><th>Status</th><th>Ações</th></tr></thead><tbody>${cList.map(({c,i})=>`<tr><td><button class="lk" style="text-align:left;font-weight:700;color:#fff" data-a="cp-modal" data-i="${i}">${esc(c.code)}</button></td><td><b>${c.pct}% off</b></td><td><small style="display:block;color:#e6e6e6">Mentoria: ${esc(c.mentoriaName||"Todas as mentorias")}</small><small style="display:block;color:#8d8d8d">Produto: ${esc(c.productName||"Todos os produtos")}</small></td><td><span class="tag ${c.active?"g":""}">${c.active?"Ativo":"Pausado"}</span></td><td><div class="btns"><button class="btn p sm" data-a="cp-modal" data-i="${i}">Ver detalhes</button><button class="sw" role="switch" aria-checked="${c.active}" data-a="cp-tgl" data-i="${i}" aria-label="Alternar cupom"></button></div></td></tr>`).join("")||`<tr><td colspan="5" class="care-muted">Nenhum cupom encontrado.</td></tr>`}</tbody></table></div></div>`;
 }
 if(prodSub==="cupons"){
  const cProdOpts=[prodOpts,...bumpsList.map(b=>`<option value="${esc(b.n)}">${esc(b.n)} (Adicional)</option>`)].join("");
  return `<div class="a-pg"><div class="a-ttl"><div><h1>Produtos e valores · Cupons de desconto</h1></div></div>${subNav}
  <section class="a-sec"><h3>Criar novo cupom</h3><form id="adm-coupon-form"><div class="g2"><label class="fld">Código do cupom<input id="nc-code" required placeholder="Ex.: VANT20"></label><label class="fld">Desconto (%)<input id="nc-pct" type="number" min="1" max="90" value="15" required></label><label class="fld">Vincular à mentoria<select id="nc-mentoria"><option value="all">Todas as mentorias</option>${mentOpts}</select></label><label class="fld">Vincular ao produto<select id="nc-produto"><option value="Todos os produtos">Todos os produtos</option>${cProdOpts}</select></label></div><button class="btn p" type="submit">＋ Criar e vincular cupom</button></form></section></div>`;
 }
 if(prodSub==="criar"){
  return `<div class="a-pg"><div class="a-ttl"><div><h1>Produtos e valores · Criar produto</h1></div></div>${subNav}
  <form class="a-sec" id="adm-prod-form"><div class="g2"><label class="fld">Mentoria vinculada (obrigatório)<select id="np-mentoria" required><option value="">Selecione uma mentoria existente…</option>${mentOpts}</select></label><label class="fld">Tipo de produto<select id="np-type"><option value="Mentoria">Mentoria</option><option value="Combo / Pacote">Combo / Pacote</option><option value="Material / Template">Material / Template</option><option value="Consultoria">Consultoria</option></select></label><label class="fld">Título do produto<input id="np-t" required placeholder="Ex.: Combo Outbound + CRM"></label><label class="fld">Categoria<input id="np-cat" value="Operação e processo"></label><label class="fld">Mentor / Responsável<input id="np-n" value="Equipe VANT"></label><label class="fld">Preço (R$)<input id="np-p" type="number" min="0" value="497" required></label><label class="fld">Status inicial<select id="np-pub"><option value="1">Publicado no catálogo</option><option value="0">Salvar como rascunho</option></select></label></div><label class="fld">Descrição comercial<textarea id="np-d" rows="3" required placeholder="Descreva o que o aluno recebe e o resultado esperado…"></textarea></label><button class="btn p" type="submit">Salvar produto</button></form></div>`;
 }
 const pq=prodSearch.trim().toLowerCase(),pList=M.filter(m=>!pq||`${m.t} ${m.cat||""} ${m.linkedMentoriaName||m.t}`.toLowerCase().includes(pq));
 return `<div class="a-pg"><div class="a-ttl"><div><h1>Produtos e valores</h1></div></div>${subNav}<div style="margin-bottom:14px">${admSearchBar("adm-prod-q",prodSearch,"Buscar produto por título, categoria ou mentoria vinculada…")}</div><div class="a-pn adm-table-wrap" style="padding:0"><table class="care-table"><thead><tr><th>Produto</th><th>Mentoria vinculada</th><th>Preço</th><th>Status</th><th>Ações</th></tr></thead><tbody>${pList.map(m=>`<tr><td><button class="lk" style="text-align:left;font-weight:700;color:#fff" data-a="prod-modal" data-m="${m.id}">${esc(m.t)}</button><small style="display:block;color:#8d8d8d">${esc(m.cat)}</small></td><td><span class="tag">${esc(m.linkedMentoriaName||m.t)}</span></td><td>${brl(m.price)}</td><td><span class="tag ${m.pub===false?"":"g"}">${m.pub===false?"Rascunho":"Publicado"}</span></td><td><div class="btns"><button class="btn p sm" data-a="prod-modal" data-m="${m.id}">Ver detalhes</button></div></td></tr>`).join("")||`<tr><td colspan="5" class="care-muted">Nenhum produto encontrado.</td></tr>`}</tbody></table></div></div>`;
}
function openCouponModal(idx){
 const c=couponsList[idx];if(!c)return;
 ed=null;studentDetailIdx=-1;mentModalId=0;planModalId="";miniPlanModalIdx=-1;prodModalId=0;couponModalIdx=idx;
 const mentOpts=M.map(m=>`<option value="${m.id}" ${String(c.mentoriaId)===String(m.id)?"selected":""}>${esc(m.t)}</option>`).join("");
 const prodChoices=["Todos os produtos",...M.map(m=>m.t),...bumpsList.map(b=>b.n)];
 const curProd=c.productName||"Todos os produtos";
 if(!prodChoices.includes(curProd))prodChoices.push(curProd);
 $("#aov").innerHTML=`<div class="modal" style="max-width:680px;width:94vw;padding:26px;max-height:90vh;overflow-y:auto"><button class="x" data-a="xed" aria-label="Fechar">✕</button>
  <div class="a-ttl" style="margin-bottom:16px"><div><span class="tag">DETALHES DO CUPOM</span><h2 style="margin:6px 0 2px">${esc(c.code)}</h2><p style="margin:0;color:var(--steel);font-size:13px">${c.pct}% off · ${c.active?"Ativo no checkout":"Pausado"}</p></div></div>
  <form id="adm-cp-edit-form"><div class="g2">
   <label class="fld">Código do cupom<input id="cpe-code" required value="${esc(c.code)}"></label>
   <label class="fld">Porcentagem de desconto (%)<input id="cpe-pct" type="number" min="1" max="90" required value="${c.pct}"></label>
   <label class="fld">Status do cupom<select id="cpe-active"><option value="1" ${c.active?"selected":""}>Ativo no checkout</option><option value="0" ${!c.active?"selected":""}>Pausado</option></select></label>
   <label class="fld">Mentoria vinculada<select id="cpe-mentoria"><option value="all" ${!c.mentoriaId||c.mentoriaId==="all"?"selected":""}>Todas as mentorias</option>${mentOpts}</select></label>
  </div>
  <label class="fld">Produto vinculado<select id="cpe-produto">${prodChoices.map(p=>`<option value="${esc(p)}" ${p===curProd?"selected":""}>${esc(p)}</option>`).join("")}</select></label>
  <div class="btns" style="justify-content:space-between;margin-top:8px"><button type="button" class="btn s dng" data-a="cp-del" data-i="${idx}">Excluir cupom</button><div class="btns"><button type="button" class="btn s" data-a="xed">Cancelar</button><button type="submit" class="btn p">Salvar alterações</button></div></div></form></div>`;
 $("#aov").classList.add("on");
}
function openBumpModal(idx){
 const b=bumpsList[idx];if(!b)return;
 ed=null;studentDetailIdx=-1;mentModalId=0;planModalId="";miniPlanModalIdx=-1;prodModalId=0;couponModalIdx=-1;bumpModalIdx=idx;
 const choices=["Todos os produtos",...M.map(m=>m.t)],cur=b.productName||"Todos os produtos";
 if(!choices.includes(cur))choices.push(cur);
 const linked=couponsList.filter(c=>c.productName===b.n).length;
 $("#aov").innerHTML=`<div class="modal" style="max-width:680px;width:94vw;padding:26px;max-height:90vh;overflow-y:auto"><button class="x" data-a="xed" aria-label="Fechar">✕</button>
  <div class="a-ttl" style="margin-bottom:16px"><div><span class="tag">DETALHES DO ADICIONAL</span><h2 style="margin:6px 0 2px">${esc(b.n)}</h2><p style="margin:0;color:var(--steel);font-size:13px">${brl(b.p)} · ${b.active?"Ativo no checkout":"Pausado"} · ${linked} cupom(ns) vinculado(s)</p></div></div>
  <form id="adm-bump-edit-form"><div class="g2">
   <label class="fld">Nome do adicional<input id="be-n" required value="${esc(b.n)}"></label>
   <label class="fld">Preço (R$)<input id="be-p" type="number" min="0" required value="${b.p}"></label>
   <label class="fld">Status<select id="be-active"><option value="1" ${b.active?"selected":""}>Ativo no checkout</option><option value="0" ${!b.active?"selected":""}>Pausado</option></select></label>
   <label class="fld">Produto vinculado<select id="be-prod">${choices.map(p=>`<option value="${esc(p)}" ${p===cur?"selected":""}>${esc(p)}</option>`).join("")}</select></label>
  </div>
  <label class="fld">Descrição<textarea id="be-d" rows="3">${esc(b.d||"")}</textarea></label>
  <div class="btns" style="justify-content:space-between;margin-top:8px"><button type="button" class="btn s dng" data-a="bump-del" data-i="${idx}">Excluir adicional</button><div class="btns"><button type="button" class="btn s" data-a="xed">Cancelar</button><button type="submit" class="btn p">Salvar alterações</button></div></div></form></div>`;
 $("#aov").classList.add("on");
}
function openProdModal(id){
 const m=fm(id);if(!m)return;
 ed=null;studentDetailIdx=-1;mentModalId=0;planModalId="";miniPlanModalIdx=-1;prodModalId=m.id;
 const linkedId=m.linkedMentoriaId||m.id,linkedName=m.linkedMentoriaName||fm(linkedId)?.t||m.t;
 $("#aov").innerHTML=`<div class="modal" style="max-width:720px;width:94vw;padding:26px;max-height:90vh;overflow-y:auto"><button class="x" data-a="xed" aria-label="Fechar">✕</button>
  <div class="a-ttl" style="margin-bottom:16px"><div><span class="tag">DETALHES DO PRODUTO</span><h2 style="margin:6px 0 2px">${esc(m.t)}</h2><p style="margin:0;color:var(--steel);font-size:13px">${brl(m.price)} · ${m.pub===false?"Rascunho":"Publicado"}</p></div></div>
  <div class="a-sec" style="margin-bottom:16px;padding:12px 16px;background:#101010!important"><span class="tag">MENTORIA VINCULADA</span><div style="margin-top:6px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><b>${esc(linkedName)}</b><small style="color:#9a9a9a">${esc(m.cat)}</small></div></div>
  <form id="adm-prod-edit-form"><div class="g2">
   <label class="fld">Título do produto<input id="pe-t" required value="${esc(m.t)}"></label>
   <label class="fld">Preço (R$)<input id="pe-p" type="number" min="0" step="1" required value="${m.price}"></label>
   <label class="fld">Mentoria vinculada<select id="pe-mentoria">${M.map(x=>`<option value="${x.id}" ${x.id===linkedId?"selected":""}>${esc(x.t)}</option>`).join("")}</select></label>
   <label class="fld">Status<select id="pe-pub"><option value="1" ${m.pub!==false?"selected":""}>Publicado</option><option value="0" ${m.pub===false?"selected":""}>Rascunho</option></select></label>
  </div>
  <label class="fld">Categoria<input id="pe-cat" value="${esc(m.cat)}"></label>
  <label class="fld">Descrição comercial<textarea id="pe-d" rows="3">${esc(m.d||"")}</textarea></label>
  <div class="btns" style="justify-content:flex-end"><button type="button" class="btn s" data-a="xed">Cancelar</button><button type="submit" class="btn p">Salvar alterações</button></div></form></div>`;
 $("#aov").classList.add("on");
}
function plansTab(){
 const subTabs=`<div class="cat-chips" style="margin-bottom:20px"><button class="chip" data-a="plansub" data-s="academy" aria-pressed="${planSubTab==="academy"}">Planos VANT Academy (${SUBSCRIPTION_PLANS.length})</button><button class="chip" data-a="plansub" data-s="mini" aria-pressed="${planSubTab==="mini"}">Planos Mini Experts (${typeof MINI_EXPERT_PLANS!=="undefined"?MINI_EXPERT_PLANS.length:0})</button><button class="chip" data-a="plansub" data-s="criar" aria-pressed="${planSubTab==="criar"}">Criar plano</button></div>`;
 if(planSubTab==="criar"){
  return `<div class="a-pg"><div class="a-ttl"><div><h1>Planos e assinaturas · Criar plano</h1></div></div>${subTabs}
  <form class="a-sec" id="adm-plan-create-form"><div class="g2">
   <label class="fld">Nome do plano<input id="pl-name" required placeholder="Ex.: Executive"></label>
   <label class="fld">Preço mensal (R$)<input id="pl-price" type="number" min="1" required value="299"></label>
   <label class="fld">Encontros ao vivo / mês<input id="pl-live" type="number" min="0" max="20" value="1"></label>
   <label class="fld">Destaque<select id="pl-badge"><option value="none">Padrão</option><option value="featured">Recomendado</option><option value="premium">Premium</option></select></label>
  </div><label class="fld">Descrição do plano<input id="pl-desc" required placeholder="Para quem é este plano?"></label>
  <label class="fld">Benefícios (um por linha)<textarea id="pl-feat" rows="4" placeholder="Biblioteca completa&#10;Mentor IA&#10;Certificados"></textarea></label>
  <button class="btn p" type="submit">Salvar plano</button></form></div>`;
 }
 const pq=planSearch.trim().toLowerCase();
 if(planSubTab==="mini"){
  const mPlans=(typeof MINI_EXPERT_PLANS!=="undefined"?MINI_EXPERT_PLANS:[]).map((p,i)=>({p,i})).filter(({p})=>!pq||`${p.name} ${p.limit||""} ${p.description||""}`.toLowerCase().includes(pq));
  return `<div class="a-pg"><div class="a-ttl"><div><h1>Planos e assinaturas</h1></div></div>${subTabs}<div style="margin-bottom:16px">${admSearchBar("adm-plan-q",planSearch,"Buscar plano Mini Expert por nome, limite ou descrição…")}</div>
  <div class="a-pn adm-table-wrap" style="padding:0"><table class="care-table"><thead><tr><th>Plano</th><th>Franquia</th><th>Valor mensal</th><th>Destaque</th><th>Ações</th></tr></thead><tbody>${mPlans.map(({p,i})=>`<tr><td><button class="lk" style="text-align:left;font-weight:700;color:#fff" data-a="mplan-modal" data-i="${i}">${esc(p.name)}</button><small style="display:block;color:#8d8d8d">${esc(p.description||"")}</small></td><td>${esc(p.limit||"")}</td><td>${brl(p.price)}/mês</td><td><span class="tag">${p.featured?"Recomendado":"Padrão"}</span></td><td><div class="btns"><button class="btn p sm" data-a="mplan-modal" data-i="${i}">Ver detalhes</button></div></td></tr>`).join("")||`<tr><td colspan="5" class="care-muted">Nenhum plano encontrado.</td></tr>`}</tbody></table></div></div>`;
 }
 const aPlans=SUBSCRIPTION_PLANS.filter(p=>!pq||`${p.name} ${p.description||""} ${(p.features||[]).join(" ")}`.toLowerCase().includes(pq));
 return `<div class="a-pg"><div class="a-ttl"><div><h1>Planos e assinaturas</h1></div></div>${subTabs}<div style="margin-bottom:16px">${admSearchBar("adm-plan-q",planSearch,"Buscar plano por nome, descrição ou benefício…")}</div>
 <div class="a-pn adm-table-wrap" style="padding:0"><table class="care-table"><thead><tr><th>Plano</th><th>Inclui</th><th>Valor mensal</th><th>Destaque</th><th>Ações</th></tr></thead><tbody>${aPlans.map(plan=>`<tr><td><button class="lk" style="text-align:left;font-weight:700;color:#fff" data-a="plan-modal" data-plan="${esc(plan.id)}">${esc(plan.name)}</button><small style="display:block;color:#8d8d8d">${esc(plan.description||"")}</small></td><td>${plan.courseIds.length} mentorias · ${plan.liveCredits} ao vivo/mês</td><td>${brl(plan.price)}/mês</td><td><span class="tag">${plan.premium?"Premium":plan.featured?"Recomendado":"Padrão"}</span></td><td><div class="btns"><button class="btn p sm" data-a="plan-modal" data-plan="${esc(plan.id)}">Ver detalhes</button></div></td></tr>`).join("")||`<tr><td colspan="5" class="care-muted">Nenhum plano encontrado.</td></tr>`}</tbody></table></div></div>`;
}
function openPlanModal(planId){
 const plan=planById(planId);if(!plan)return;
 ed=null;studentDetailIdx=-1;mentModalId=0;miniPlanModalIdx=-1;planModalId=plan.id;
 $("#aov").innerHTML=`<div class="modal" style="max-width:800px;width:94vw;padding:26px;max-height:90vh;overflow-y:auto"><button class="x" data-a="xed" aria-label="Fechar">✕</button>
  <div class="a-ttl" style="margin-bottom:16px"><div><span class="tag">DETALHES DO PLANO</span><h2 style="margin:6px 0 2px">${esc(plan.name)}</h2><p style="margin:0;color:var(--steel);font-size:13px">${brl(plan.price)} / mês · ${plan.liveCredits} encontro(s) ao vivo · ${plan.courseIds.length} mentorias incluídas</p></div></div>
  <form id="adm-plan-edit-form"><div class="g2">
   <label class="fld">Nome do plano<input id="ple-name" required value="${esc(plan.name)}"></label>
   <label class="fld">Preço mensal (R$)<input id="ple-price" type="number" min="1" required value="${plan.price}"></label>
   <label class="fld">Encontros ao vivo / mês<input id="ple-live" type="number" min="0" max="20" value="${plan.liveCredits||0}"></label>
   <label class="fld">Destaque<select id="ple-badge"><option value="none" ${!plan.featured&&!plan.premium?"selected":""}>Padrão</option><option value="featured" ${plan.featured?"selected":""}>Recomendado</option><option value="premium" ${plan.premium?"selected":""}>Premium</option></select></label>
  </div>
  <label class="fld">Descritivo do plano<input id="ple-desc" required value="${esc(plan.description||"")}"></label>
  <label class="fld">Benefícios (um por linha)<textarea id="ple-feat" rows="4">${esc((plan.features||[]).join("\n"))}</textarea></label>
  <div class="a-sec" style="margin:12px 0 18px;padding:14px 16px"><h3 style="margin:0 0 10px;font-size:14.5px">Mentorias incluídas (${plan.courseIds.length})</h3><div class="admin-course-list">${M.map(course=>{const selected=plan.courseIds.includes(course.id);return `<button type="button" data-a="planCourse" data-plan="${plan.id}" data-m="${course.id}" aria-pressed="${selected}"><span class="th2">${pt(course.id)}</span><span><b>${esc(course.t)}</b><small>${esc(course.cat)} · ${course.L.length} aulas</small></span><i>${selected?"✓":"＋"}</i></button>`}).join("")}</div></div>
  <div class="btns" style="justify-content:flex-end"><button type="button" class="btn s" data-a="xed">Cancelar</button><button type="submit" class="btn p">Salvar alterações</button></div></form></div>`;
 $("#aov").classList.add("on");
}
function openMiniPlanModal(idx){
 const p=typeof MINI_EXPERT_PLANS!=="undefined"?MINI_EXPERT_PLANS[idx]:null;if(!p)return;
 ed=null;studentDetailIdx=-1;mentModalId=0;planModalId="";miniPlanModalIdx=idx;
 $("#aov").innerHTML=`<div class="modal" style="max-width:680px;width:94vw;padding:26px;max-height:90vh;overflow-y:auto"><button class="x" data-a="xed" aria-label="Fechar">✕</button>
  <div class="a-ttl" style="margin-bottom:16px"><div><span class="tag">DETALHES DO PLANO · MINI EXPERTS</span><h2 style="margin:6px 0 2px">${esc(p.name)}</h2></div></div>
  <form id="adm-mplan-edit-form"><div class="g2">
   <label class="fld">Nome do plano<input id="mpe-name" required value="${esc(p.name)}"></label>
   <label class="fld">Preço mensal (R$)<input id="mpe-price" type="number" min="1" required value="${p.price}"></label>
   <label class="fld">Franquia / Limite<input id="mpe-limit" required value="${esc(p.limit||"")}"></label>
   <label class="fld">Destaque<select id="mpe-feat"><option value="0" ${!p.featured?"selected":""}>Padrão</option><option value="1" ${p.featured?"selected":""}>Recomendado</option></select></label>
  </div>
  <label class="fld">Descritivo do plano<textarea id="mpe-desc" rows="3" required>${esc(p.description||"")}</textarea></label>
  <div class="btns" style="justify-content:flex-end"><button type="button" class="btn s" data-a="xed">Cancelar</button><button type="submit" class="btn p">Salvar alterações</button></div></form></div>`;
 $("#aov").classList.add("on");
}
function studentsTab(){
 const subNav=`<div class="cat-chips" style="margin-bottom:20px"><button class="chip" data-a="stusub" data-s="lista" aria-pressed="${stuSub==="lista"}">Lista de alunos (${ST.length})</button><button class="chip" data-a="stusub" data-s="cadastrar" aria-pressed="${stuSub==="cadastrar"}">Cadastrar aluno</button></div>`;
 if(stuSub==="cadastrar"){
  return `<div class="a-pg"><div class="a-ttl"><div><h1>Alunos · Cadastrar aluno</h1></div></div>${subNav}
  <form class="a-sec" id="adm-student-form"><div class="g2"><label class="fld">Nome completo<input id="st-n" required placeholder="Nome completo"></label><label class="fld">E-mail<input id="st-e" type="email" required placeholder="aluno@empresa.com.br"></label><label class="fld">Telefone / WhatsApp<input id="st-ph" placeholder="(11) 99999-9999"></label><label class="fld">Empresa<input id="st-co" placeholder="Nome da empresa"></label><label class="fld">Cargo<input id="st-role" placeholder="Ex.: Head Comercial"></label><label class="fld">Mentoria inicial<select id="st-m"><option value="0">Nenhuma (somente cadastro)</option>${M.map(m=>`<option value="${m.id}">${esc(m.t)}</option>`).join("")}</select></label><label class="fld">Plano de assinatura<select id="st-p"><option value="none">Sem assinatura</option>${SUBSCRIPTION_PLANS.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join("")}</select></label></div><button class="btn p" type="submit">Salvar aluno</button></form></div>`;
 }
 const q=studentSearch.trim().toLowerCase(),list=ST.map((s,idx)=>({s,idx})).filter(({s})=>!q||`${s.n} ${s.email||""} ${s.co||""}`.toLowerCase().includes(q));
 return `<div class="a-pg"><div class="a-ttl"><div><h1>Alunos e matrículas</h1></div></div>${subNav}<div class="care-admin-filters" style="margin-bottom:16px">${admSearchBar("adm-stu-q",studentSearch,"Buscar aluno por nome, e-mail ou empresa…")}</div><div class="a-pn adm-table-wrap" style="padding:0"><table class="care-table"><thead><tr><th>Aluno</th><th>Plano</th><th>Investido</th><th>Horas</th><th>Ações</th></tr></thead><tbody>${list.map(({s,idx})=>`<tr><td><button class="lk" style="text-align:left;font-weight:700;color:#fff" data-a="stu-view" data-i="${idx}">${esc(s.n)}</button><small style="display:block;color:#8d8d8d">${esc(s.email||"aluno@vant.academy")}${s.co?` · ${esc(s.co)}`:""}</small></td><td><span class="tag">${esc(s.plan||"Avulso")}</span></td><td>${R(s.sp||0)}</td><td>${Number(s.h||0).toFixed(1)} h</td><td><div class="btns"><button class="btn p sm" data-a="stu-view" data-i="${idx}">Ver detalhes</button><button class="btn s sm" data-a="stu-grant" data-i="${idx}">＋ Mentoria</button><button class="btn s sm" data-a="stu-revoke" data-i="${idx}">Revogar</button></div></td></tr>`).join("")||`<tr><td colspan="5" class="care-muted">Nenhum aluno encontrado.</td></tr>`}</tbody></table></div></div>`;
}
function openStudentModal(idx){
 const st=ST[idx];if(!st)return;
 studentDetailIdx=idx;ed=null;
 const courses=st.courses&&st.courses.length?st.courses:[M[0]?.t||"Motor de Receita"];
 const planOpts=["Avulso","Cortesia",...SUBSCRIPTION_PLANS.map(p=>p.name),"Revogado"];
 const curPlan=st.plan||"Avulso";
 if(!planOpts.includes(curPlan))planOpts.unshift(curPlan);
 $("#aov").innerHTML=`<div class="modal" style="max-width:760px;width:94vw;padding:26px;max-height:90vh;overflow-y:auto"><button class="x" data-a="xed" aria-label="Fechar">✕</button>
  <div class="a-ttl" style="margin-bottom:16px"><div><span class="tag">DETALHES DO ALUNO</span><h2 style="margin:6px 0 2px">${esc(st.n)}</h2><p style="margin:0;color:var(--steel);font-size:13.5px">${esc(st.email||"aluno@vant.academy")} · Cadastro: ${esc(st.createdAt||"Base ativa")}</p></div></div>
  <div class="a-kpis" style="margin-bottom:18px"><div class="a-k"><small>Plano atual</small><b style="font-size:18px">${esc(curPlan)}</b></div><div class="a-k"><small>Investido</small><b style="font-size:18px">${R(st.sp||0)}</b></div><div class="a-k"><small>Horas</small><b style="font-size:18px">${Number(st.h||0).toFixed(1)} h</b></div><div class="a-k"><small>Mentorias</small><b style="font-size:18px">${courses.length}</b></div></div>
  <form id="adm-stu-edit-form"><div class="g2">
   <label class="fld">Nome completo<input id="ste-n" required value="${esc(st.n)}"></label>
   <label class="fld">E-mail<input id="ste-e" type="email" required value="${esc(st.email||"aluno@vant.academy")}"></label>
   <label class="fld">Telefone / WhatsApp<input id="ste-ph" value="${esc(st.phone||"")}" placeholder="(11) 99999-9999"></label>
   <label class="fld">Empresa<input id="ste-co" value="${esc(st.co||"")}" placeholder="Nome da empresa"></label>
   <label class="fld">Cargo<input id="ste-role" value="${esc(st.role||"")}" placeholder="Ex.: Head Comercial"></label>
   <label class="fld">Alterar plano do aluno<select id="ste-plan">${planOpts.map(p=>`<option value="${esc(p)}" ${p===curPlan?"selected":""}>${esc(p)}</option>`).join("")}</select></label>
  </div>
  <label class="fld">Liberar mentoria adicional (opcional)<select id="ste-addm"><option value="0">Manter mentorias atuais</option>${M.map(m=>`<option value="${m.id}">${esc(m.t)}</option>`).join("")}</select></label>
  <div class="a-sec" style="margin:12px 0 18px;padding:14px 16px"><h3 style="margin:0 0 8px;font-size:14px">Mentorias liberadas (${courses.length})</h3>${courses.map(c=>`<div class="adm-act-row" style="padding:8px 0"><span class="adm-dot"></span><div class="adm-act-txt"><b>${esc(c)}</b></div></div>`).join("")}</div>
  <div class="btns" style="justify-content:flex-end"><button type="button" class="btn s" data-a="xed">Cancelar</button><button type="submit" class="btn p">Salvar alterações</button></div></form></div>`;
 $("#aov").classList.add("on");
}
let liveReplyFiles=[];
function liveStudentName(course,idx=0){const t=course?.t||"",found=ST.find(s=>(s.courses||[]).includes(t));return found?.n||ST[idx%ST.length]?.n||"Ana Paula Ribeiro"}
const liveRemote={requests:[],messages:[],loaded:false,loading:false};
const reqSource=()=>MARKET_LIVE?liveRemote.requests:mentorRequests;
async function loadLiveRemote(){if(!MARKET_LIVE||liveRemote.loading)return;liveRemote.loading=true;try{const[r,m]=await Promise.all([dataAdapter.listMentorRequestsAdmin(),dataAdapter.listMentorMessagesAdmin()]);liveRemote.requests=r;liveRemote.messages=m;liveRemote.loaded=true}catch(e){liveRemote.loaded=true;toast(e?.message||"Não foi possível carregar os dados do mentor ao vivo.")}liveRemote.loading=false;admDraw()}
function ensureLiveRemote(){if(MARKET_LIVE&&!liveRemote.loaded&&!liveRemote.loading)void loadLiveRemote()}
function liveConvs(){
 if(!MARKET_LIVE)return M.map((m,i)=>({key:String(m.id),m,student:liveStudentName(m,i),uid:"",th:mentorThreads[String(m.id)]||[]}));
 const map=new Map(),add=(uid,courseId,name)=>{const key=`${uid}:${courseId}`;if(!map.has(key))map.set(key,{key,uid,m:fm(+courseId)||{id:+courseId,t:`Mentoria ${courseId}`},student:name||`Aluno ${String(uid).slice(0,6)}`,th:[]});const c=map.get(key);if(name&&!c.student.trim())c.student=name;return c};
 liveRemote.requests.forEach(r=>add(r.uid,r.courseId,r.studentName));
 liveRemote.messages.forEach(x=>add(x.uid,x.courseId,x.studentName).th.push({role:x.role,text:x.text,at:x.createdAt,studentName:x.studentName}));
 return[...map.values()];
}
async function setReqStatus(id,status){
 const r=reqSource().find(x=>x.id===id);if(!r)return;
 try{if(MARKET_LIVE)await dataAdapter.updateMentorRequestAdmin({uid:r.uid,requestId:r.id,status});r.status=status;saveState();admDraw();toast(`Agendamento marcado como ${REQ_ST[status]||status}.`)}catch(e){toast(e?.message||"Não foi possível atualizar o agendamento.")}
}
const REQ_ST={requested:"Solicitado",confirmed:"Confirmado",completed:"Concluído",cancelled:"Cancelado"};
function liveSubNav(){const n=reqSource().filter(r=>r.status==="requested").length;return `<div class="cat-chips" style="margin-bottom:16px"><button class="chip" data-a="livesub" data-s="chat" aria-pressed="${liveSub==="chat"}">Chat com alunos</button><button class="chip" data-a="livesub" data-s="agendamentos" aria-pressed="${liveSub==="agendamentos"}">Agendamentos (${reqSource().length}${n?` · ${n} novo(s)`:""})</button></div>`}
function reqStudent(r,ri){const rc=fm(r.courseId);return r.studentName||liveStudentName(rc,ri)}
function agendamentosTab(){
 ensureLiveRemote();
 const q=reqSearch.trim().toLowerCase();
 const list=reqSource().map((r,i)=>({r,i})).filter(({r,i})=>(reqFilter==="all"||r.status===reqFilter)&&(!q||`${reqStudent(r,i)} ${fm(r.courseId)?.t||""} ${r.topic||""} ${r.date||""}`.toLowerCase().includes(q))).reverse();
 const flt=[["all","Todos"],["requested","Novos"],["confirmed","Confirmados"],["completed","Concluídos"],["cancelled","Cancelados"]].map(([k,l])=>`<button class="chip" data-a="reqfilter" data-s="${k}" aria-pressed="${reqFilter===k}">${l}</button>`).join("");
 return `<div class="a-pg"><div class="a-ttl"><div><h1>Mentor ao vivo · Agendamentos</h1></div></div>${liveSubNav()}
 <div style="margin-bottom:14px">${admSearchBar("adm-req-q",reqSearch,"Buscar por aluno, mentoria ou dúvida…")}</div>
 <div class="cat-chips" style="margin-bottom:14px">${flt}</div>
 <div class="a-pn adm-table-wrap" style="padding:0"><table class="care-table"><thead><tr><th>Aluno</th><th>Mentoria</th><th>Data</th><th>Dúvida</th><th>Status</th><th>Ações</th></tr></thead><tbody>${list.map(({r,i})=>{const rc=fm(r.courseId);return `<tr><td><button class="lk" style="text-align:left;font-weight:700;color:#fff" data-a="req-modal" data-id="${esc(r.id)}">${esc(reqStudent(r,i))}</button></td><td><span class="tag">${esc(rc?.t||"Mentoria")}</span></td><td>${esc(r.date||"—")}<small style="display:block;color:#8d8d8d">${esc(r.period||"")}</small></td><td style="max-width:280px"><small style="color:#cfcfcf">${esc((r.topic||"").slice(0,90))}${(r.topic||"").length>90?"…":""}</small></td><td><span class="tag ${r.status==="confirmed"||r.status==="completed"?"g":""}">${esc(REQ_ST[r.status]||r.status)}</span></td><td><div class="btns"><button class="btn p sm" data-a="req-modal" data-id="${esc(r.id)}">Ver detalhes</button></div></td></tr>`}).join("")||`<tr><td colspan="6" class="care-muted">Nenhum agendamento encontrado.</td></tr>`}</tbody></table></div></div>`;
}
function openReqModal(id){
 const ri=reqSource().findIndex(x=>x.id===id),r=reqSource()[ri];if(!r)return;
 ed=null;studentDetailIdx=-1;mentModalId=0;planModalId="";miniPlanModalIdx=-1;prodModalId=0;couponModalIdx=-1;bumpModalIdx=-1;reqModalId=id;
 const rc=fm(r.courseId);
 $("#aov").innerHTML=`<div class="modal" style="max-width:680px;width:94vw;padding:26px;max-height:90vh;overflow-y:auto"><button class="x" data-a="xed" aria-label="Fechar">✕</button>
  <div class="a-ttl" style="margin-bottom:16px"><div><span class="tag">DETALHES DO AGENDAMENTO</span><h2 style="margin:6px 0 2px">${esc(reqStudent(r,ri))}</h2><p style="margin:0;color:var(--steel);font-size:13px">${esc(rc?.t||"Mentoria")} · ${esc(REQ_ST[r.status]||r.status)}</p></div></div>
  <div class="g2"><div class="care-kv"><span>Data</span><b>${esc(r.date||"—")}</b></div><div class="care-kv"><span>Período</span><b>${esc(r.period||"—")}</b></div><div class="care-kv"><span>Mentoria</span><b>${esc(rc?.t||"—")}</b></div><div class="care-kv"><span>Solicitado em</span><b>${esc(r.createdAt?new Date(r.createdAt).toLocaleString("pt-BR"):"—")}</b></div></div>
  <div class="a-sec" style="margin:14px 0"><h3 style="margin:0 0 6px">Dúvida do aluno</h3><p style="margin:0;color:#e6e6e6;line-height:1.6;white-space:pre-wrap">${esc(r.topic||"Sem descrição.")}</p></div>
  <form id="adm-req-edit-form"><label class="fld">Status do agendamento<select id="re-st">${Object.entries(REQ_ST).map(([k,l])=>`<option value="${k}" ${r.status===k?"selected":""}>${l}</option>`).join("")}</select></label>
  <div class="btns" style="justify-content:flex-end;margin-top:8px"><button type="button" class="btn s" data-a="xed">Fechar</button><button type="submit" class="btn p">Salvar status</button></div></form></div>`;
 $("#aov").classList.add("on");
}
function liveMentorTab(){
 if(liveSub==="agendamentos")return agendamentosTab();
 ensureLiveRemote();const convs=liveConvs(),sel=convs.find(c=>c.key===liveSelKey)||(!MARKET_LIVE&&convs.find(c=>c.m.id===liveReplyCourseId))||convs[0]||null,course=sel?.m||M[0],curStudent=sel?.student||"Aluno";
 const thread=sel?sel.th:[],lq=liveSearch.trim().toLowerCase();
 const cList=convs.filter(({m,student})=>!lq||`${student} ${m.t}`.toLowerCase().includes(lq));
 const clipSvg=`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>`;
 const sendSvg=`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>`;
 const inboxHtml=`<aside class="zchat-inbox" aria-label="Solicitações e conversas"><div class="zchat-inbox-head"><b>Conversas (${cList.length})</b></div><div style="padding:8px 8px 4px">${admSearchBar("adm-live-q",liveSearch,"Buscar aluno ou mentoria…",true)}</div><div class="zchat-inbox-list">${cList.map(({m,student,th,key,uid})=>{const last=th[th.length-1],reqs=reqSource().filter(r=>r.courseId===m.id&&(!uid||r.uid===uid)&&r.status==="requested").length;return `<button class="zchat-inbox-item ${key===sel?.key?"on":""}" data-a="livepick" data-k="${esc(key)}"><span class="zchat-inbox-av">${esc(student[0]||"A")}</span><div class="zchat-inbox-body"><div class="zchat-inbox-top"><b>${esc(student)}</b>${reqs?`<small style="color:#ff7a00;font-weight:700">${reqs} ped.</small>`:`<small>${th.length} msg</small>`}</div><span>${esc(m.t)}</span><small>${esc(last?.text||"Nenhuma mensagem ainda")}</small></div></button>`}).join("")||`<p class="care-muted" style="padding:12px">Nenhuma conversa encontrada.</p>`}</div></aside>`;
 const attBar=liveReplyFiles.length?`<div class="chat-att-bar">${liveReplyFiles.map((f,i)=>`<span class="chat-att-chip">${clipSvg}<span>${esc(f.name)} (${Math.max(1,Math.round(f.size/1024))} KB)</span><button type="button" data-a="live-att-rm" data-i="${i}" aria-label="Remover anexo">✕</button></span>`).join("")}</div>`:"";
 return `<div class="a-pg adm-chat-full"><div class="a-ttl"><div><h1>Mentor ao vivo</h1></div></div>${liveSubNav()}<div class="care-desk care-desk-3col">${inboxHtml}
 <section class="zchat-main care-desk-zchat">
  <div class="zchat-top"><div class="zchat-top-l"><div class="zchat-ai-av">${vantIcon("mentor-live",16)}</div><div class="zchat-title">${esc(curStudent)} <span>· ${esc(course?.t||"Mentoria")}</span></div></div><div class="zchat-online"><span class="dot"></span>Canal ativo</div></div>
  <div class="zchat-feed care-desk-log"><div class="zchat-col">${thread.length?thread.map(m=>m.role==="mentor"?`<div class="zchat-user-bubble"><small style="display:block;font-size:11.5px;color:#9a9a9a;margin-bottom:4px">Mentor VANT</small>${m.files?.length?`<div class="chat-msg-atts" style="margin:0 0 6px">${m.files.map(f=>`<span class="chat-msg-att">${clipSvg}<b>${esc(f.name)}</b></span>`).join("")}</div>`:""}${esc(m.text)}</div>`:`<div class="zchat-ai-row"><div class="zchat-ai-av">${userAvatarHtml(15)}</div><div class="zchat-ai-body"><div class="care-desk-meta"><b>${m.role==="system"?"VANT":esc(m.studentName||curStudent)}</b></div><p>${esc(m.text)}</p></div></div>`).join(""):`<div class="zchat-welcome"><div class="zchat-ai-av" style="width:48px;height:48px">${vantIcon("mentor-live",22)}</div><h2>Nenhuma mensagem ainda</h2><p>As dúvidas enviadas por ${esc(curStudent)} em ${esc(course?.t||"Mentoria")} aparecerão aqui.</p></div>`}</div></div>
  <form class="zchat-foot" id="adm-live-reply" style="padding:10px 20px 14px"><div class="zchat-col" style="gap:8px">${attBar}<div class="zchat-box"><input id="adm-live-file" type="file" multiple hidden><textarea id="adm-live-txt" rows="2" placeholder="Responder a ${esc(curStudent)} nesta mentoria…"></textarea><div class="zchat-box-row"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><button type="button" class="chat-att-btn" data-a="live-attach">${clipSvg} Anexar arquivo</button><span class="zchat-note" style="margin:0">${esc(curStudent)} · ${esc(course?.t||"Mentoria")}</span></div><button class="zchat-send" type="submit" aria-label="Responder">${sendSvg}</button></div></div></div></form>
 </section>
 <aside class="care-desk-side"><section class="a-sec"><h3>Solicitações de agendamento (${reqSource().length})</h3>${reqSource().length?reqSource().map((r,ri)=>{const rc=fm(r.courseId),rs=r.studentName||liveStudentName(rc,ri);return `<div class="adm-act-row"><span class="adm-dot"></span><div class="adm-act-txt"><b>${esc(rs)}</b> · ${esc(rc?.t||"Mentoria")}<small style="display:block;color:#8d8d8d">${esc(r.date)} (${esc(r.period)}) · ${esc(r.topic)} · ${esc(r.status)}</small></div><div class="btns">${r.status==="requested"?`<button class="btn p sm" data-a="mreq" data-id="${esc(r.id)}" data-st="confirmed">Confirmar</button>`:""}${r.status!=="completed"?`<button class="btn s sm" data-a="mreq" data-id="${esc(r.id)}" data-st="completed">Concluir</button>`:""}</div></div>`}).join(""):`<p class="care-muted" style="margin:0">Nenhuma solicitação de encontro pendente.</p>`}</section></aside></div></div>`;
}
const adminName=()=>user.name||ADMU.name,apmHTML=()=>`<div class="ph"><span class="avatar">${userAvatarHtml(18)}</span><div><b>${esc(adminName())}</b><small>${esc(user.email)}</small><span class="plan">Administrador</span></div></div><div class="ps"><div><b>${M.length}</b><small>mentorias</small></div><div><b>${nL()}</b><small>aulas</small></div><div><b>${nF()}</b><small>materiais</small></div></div><hr>${[["painel","Painel","Visão geral"],["mentorias","Mentorias",M.length+" no catálogo"],["experts","Mini Experts",adminMiniExperts.length+" especialistas"],["produtos","Produtos e valores",""],["planos","Planos e bibliotecas",""],["alunos","Alunos",ST.length+" cadastrados"],["mentor-vivo","Mentor ao vivo",mentorRequests.length+" pedidos"],["automacoes","Fluxos e automações",autoRules.length+" fluxos"]].map(x=>`<button class="pi" role="menuitem" data-a="tab" data-t="${x[0]}">${x[1]}<small>${x[2]}</small></button>`).join("")}<hr><button class="pi" role="menuitem" data-a="prev">Ver como aluno<small>Catálogo</small></button><hr><button class="pi out" role="menuitem" data-a="alogout">Sair da conta</button>`;
function admDraw(){const T=[["painel","Painel"],["mentorias","Mentorias"],["experts","Mini Experts"],["produtos","Produtos e valores"],["planos","Planos"],["alunos","Alunos"],["mentor-vivo","Mentor ao vivo"],["care","Atendimento"],["automacoes","Fluxos e automações"]];if(!fm(pubM)&&M.length)pubM=M[0].id;
const b=aTab==="painel"?painel():aTab==="mentorias"?mentTab():aTab==="experts"?expertsAdminTab():aTab==="produtos"?prodTab():aTab==="planos"?plansTab():aTab==="alunos"?studentsTab():aTab==="mentor-vivo"?liveMentorTab():aTab==="care"?`<div class="a-pg" id="care-admin-slot"></div>`:automationTab();
const curLabel=(T.find(t=>t[0]===aTab)||["","Painel"])[1];
 $("#adm").innerHTML=`<div class="adm-zip-shell"><div class="adm-mob-bar"><button class="btn s sm" data-a="admenu" aria-label="Abrir menu">☰ Menu</button><img src="/images/vant-logo-full.png" alt="VANT"><span>${esc(curLabel)}</span></div>${admMenuOpen?`<div class="adm-mob-backdrop" data-a="admenu"></div>`:""}<aside class="adm-side ${admMenuOpen?"open":""}" aria-label="Menu administrativo"><div class="adm-side-brand"><img src="/images/vant-logo-full.png" alt="VANT"></div><nav class="adm-side-nav" aria-label="Admin">${T.map(t=>`<button class="adm-side-btn" data-a="tab" data-t="${t[0]}" aria-current="${aTab===t[0]}">${admIcon(t[0])||admIcon("team")}<span>${t[1]}</span></button>`).join("")}</nav><div class="adm-side-foot"><div class="adm-side-user-row"><div class="adm-side-user"><span class="avatar">${userAvatarHtml(15)}</span><div><b>${esc(adminName())}</b><small>Administrador</small></div></div><button class="adm-side-exit" data-a="alogout" title="Sair e voltar para o login" aria-label="Sair e voltar para o login"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg><span>Sair</span></button></div><button class="adm-side-link" data-a="prev">Ver como aluno</button></div></aside><div class="adm-main">${b}</div></div>`;if(aTab==="care"&&window.VantCare?.openAdminTab)void window.VantCare.openAdminTab(careAdminSub)}
function openEd(id){const m=id&&fm(id);ed=m?{id:m.id,step:1,t:m.t,cat:m.cat,price:m.price,d:m.d,n:P[m.id].n,r:P[m.id].r,lv:LV[m.id]||"Iniciante",pub:m.pub!==false,L:m.L.map(l=>[l[0],parseInt(l[1])||10,l[2],l[3]]),F:m.F.map(f=>({...f}))}:{id:0,step:1,t:"",cat:"Operação e processo",price:497,d:"",n:"",r:"",lv:"Iniciante",pub:false,L:[["",15]],F:[]};drawEd();$("#aov").classList.add("on")}
function closeEd(){ed=null;studentDetailIdx=-1;mentModalId=0;planModalId="";miniPlanModalIdx=-1;prodModalId=0;couponModalIdx=-1;bumpModalIdx=-1;reqModalId="";$("#aov").classList.remove("on")}
const updPv=()=>{if(!ed)return;const a=$("#epv-t"),b=$("#epv-p"),c=$("#epv-m");if(a)a.textContent=ed.t||"Título da mentoria";if(b)b.textContent=R(+ed.price||0);if(c)c.textContent=(ed.n||"Mentor")+(ed.r?" · "+ed.r:"")};
function drawEd(){const e=ed,st=e.step,nid=e.id||Math.max(0,...M.map(x=>x.id))+1,I=(k,l,x="")=>`<label class="fld">${l}<input data-e="${k}" value="${esc(e[k])}" ${x}></label>`;
 P[0]=Object.assign(mkP(nid),{n:e.n||"Mentor",r:e.r});
 const nl=e.L.filter(l=>String(l[0]).trim()).length;let b="";
 if(st===1)b=`<div class="g2">${I("t","Título da mentoria",'placeholder="Ex.: Outbound B2B do zero"')}${I("cat","Categoria",'list="cats"')}<datalist id="cats">${[...new Set(M.map(m=>m.cat))].map(c=>`<option>${esc(c)}`).join("")}</datalist>${I("n","Mentor")}${I("r","Cargo do mentor")}${I("price","Preço (R$)",'type="number" min="0"')}<label class="fld">Nível<select data-e="lv">${["Iniciante","Intermediário","Avançado"].map(x=>`<option ${x===e.lv?"selected":""}>${x}</option>`).join("")}</select></label></div><label class="fld">Descrição<textarea data-e="d" rows="3" placeholder="O que o aluno vai conseguir fazer ao final?">${esc(e.d)}</textarea></label>`;
 else if(st===2)b=`<h3>Aulas</h3>${e.L.map((l,i)=>`<div class="a-r"><span class="n">${vantIcon("play",12)}</span><input data-el="${i}" data-k="0" value="${esc(l[0])}" placeholder="Título da aula" aria-label="Título da aula ${i+1}"><input data-el="${i}" data-k="1" type="number" min="1" value="${l[1]}" aria-label="Minutos"><small>min</small><input data-el="${i}" data-k="2" value="${esc(l[2]||"")}" placeholder="URL vídeo/streaming (opcional)" style="max-width:210px" aria-label="URL do vídeo ${i+1}"><button class="a-vb ${l[2]?"on":""}" data-a="av" data-i="${i}" title="Enviar arquivo de vídeo">${l[2]?"✓ vídeo":"🎬 vídeo"}</button><button data-a="rl" data-i="${i}" aria-label="Remover aula">✕</button></div>`).join("")}<button class="btn s" data-a="al">＋ Adicionar aula</button>`;
 else if(st===3)b=`<h3>Materiais para download</h3>${e.F.map((f,i)=>`<div class="a-r">${ico(f.t)}<input data-ef="${i}" data-k="n" value="${esc(f.n)}" placeholder="Nome do material" aria-label="Nome do material">${f.t==="link"?`<input data-ef="${i}" data-k="u" value="${esc(f.u||"")}" placeholder="https://…" aria-label="URL">`:`<small class="fn">${esc(f.fn||"arquivo do curso")}</small>`}<button data-a="rf" data-i="${i}" aria-label="Remover material">✕</button></div>`).join("")}<div class="btns"><button class="btn s" data-a="af">＋ Enviar PDF / DOCX</button><button class="btn s" data-a="alk">＋ Link</button></div>`;
 else{const ck=[[!!e.t.trim(),"Título definido"],[!!e.n.trim(),"Mentor informado"],[e.price!==""&&+e.price>=0,"Preço: "+R(+e.price||0)],[nl>0,nl+" aula(s) com título"],[e.F.length>0,e.F.length+" material(is) de apoio (opcional)"]];
  b=`<h3>Revisão</h3><div class="a-sec" style="padding:8px 18px">${ck.map(c=>`<div class="a-ln"><span class="rk ${c[0]?"f":""}">${c[0]?"✓":"–"}</span><div class="grow">${c[1]}</div></div>`).join("")}</div><p style="color:var(--steel);margin:0">Rascunhos ficam só no painel. Ao publicar, a mentoria aparece no catálogo dos alunos.</p>`}
 const live=e.id&&e.pub;
 $("#aov").innerHTML=`<div class="modal a-ed"><button class="x" data-a="xed" aria-label="Fechar">✕</button><div class="a-edh"><h2>${e.id?"Editar mentoria":"Nova mentoria"}</h2><div class="a-steps">${["Básico","Aulas","Materiais","Revisão"].map((n,i)=>`<button data-a="stp" data-s="${i+1}" aria-current="${st===i+1}" class="${st>i+1?"done":""}"><b>${st>i+1?"✓":i+1}</b>${n}</button>`).join("")}</div></div>
<div class="a-edb">${b}</div><aside class="a-pvw"><div class="cover" style="--c1:${mkC(nid)}66">${pt(0)}<b id="epv-t">${esc(e.t||"Título da mentoria")}</b></div><div class="a-pvi"><b id="epv-p">${R(+e.price||0)}</b><span id="epv-m">${esc(e.n||"Mentor")}${e.r?" · "+e.r:""}</span><br>${e.lv} · ${nl} aulas</div></aside>
<div class="a-edf">${e.id?`<button class="btn s dng" data-a="del">${e.arm?"Confirmar exclusão":"Excluir"}</button>`:""}<p class="err" id="eerr" role="alert"></p>${st>1?`<button class="btn s" data-a="pv">Voltar</button>`:""}${st<4?`<button class="btn s" data-a="savd">${live?"Mover para rascunho":"Salvar rascunho"}</button><button class="btn p" data-a="nx">Continuar</button>`:`<button class="btn s" data-a="savd">${live?"Mover para rascunho":"Salvar rascunho"}</button><button class="btn p" data-a="sav">${live?"Salvar alterações":"Publicar mentoria"}</button>`}</div></div>`}
function saveEd(pb){const e=ed,er=()=>$("#eerr");
 if(!e.t.trim()){e.step=1;drawEd();er().textContent="Dê um título à mentoria.";return}
 if(!e.n.trim()){e.step=1;drawEd();er().textContent="Informe o nome do mentor.";return}
 if(e.price===""||!(+e.price>=0)){e.step=1;drawEd();er().textContent="Informe um preço válido.";return}
 const L=e.L.filter(l=>String(l[0]).trim());if(pb&&!L.length){e.step=2;drawEd();er().textContent="Adicione ao menos uma aula com título para publicar.";return}
 if(e.F.some(f=>!f.n.trim()||(f.t==="link"&&!/^https?:\/\//i.test(f.u||"")))){e.step=3;drawEd();er().textContent="Todo material precisa de nome e, se for link, de uma URL http(s).";return}
 let m=fm(e.id);if(!m){const id=Math.max(0,...M.map(x=>x.id))+1;m={id,c:mkC(id),F:[]};M.push(m);P[id]=Object.assign(mkP(id),{n:"",r:""})}
 Object.assign(m,{t:e.t.trim(),cat:e.cat.trim()||"Geral",price:+e.price,d:e.d.trim(),L:L.map(l=>[String(l[0]).trim(),(+l[1]>0?+l[1]:10)+" min",l[2],l[3]]),F:e.F,pub:pb});
 Object.assign(P[m.id],{n:e.n.trim(),r:e.r.trim()||"Mentor"});LV[m.id]=e.lv;getS(m.id);
 if(done[m.id]){done[m.id]=new Set([...done[m.id]].filter(i=>i<m.L.length));prog[m.id]=m.L.length?Math.round(done[m.id].size/m.L.length*100):0}
 closeEd();admDraw();toast(pb?"Mentoria publicada no catálogo":"Rascunho salvo")}
document.addEventListener("click",e=>{const am=$("#apm"),t=e.target.closest("[data-a]"),d=t?t.dataset:{};
 if(am&&d.a!=="apm"&&!(e.target.closest("#apm")&&!t)){am.hidden=true;const pb=document.querySelector("[data-a=apm]");if(pb)pb.setAttribute("aria-expanded","false")}
 if(!t){if(e.target.id==="aov")closeEd();return}
 switch(d.a){
 case"role":setRole(d.r);break;
 case"dl":dl(d.m,d.f);break;
 case"apm":am.hidden=!am.hidden;t.setAttribute("aria-expanded",String(!am.hidden));break;
 case"tab":if(d.t==="publicar"){aTab="mentorias";mentSub="publicar"}else if(d.t==="criar-mentoria"){aTab="mentorias";mentSub="criar"}else{aTab=d.t;if(d.t==="mentorias")mentSub="lista"}pubOk=null;admMenuOpen=false;closeEd();admDraw();$("#adm").scrollTop=0;break;
 case"mentsub":mentSub=d.s||"lista";pubOk=null;closeEd();admDraw();$("#adm").scrollTop=0;break;
 case"ment-modal":openMentModal(+d.m);break;
 case"mm-addl":{const m=fm(d.m);if(m){m.L.push(["Nova aula","15 min"]);openMentModal(m.id)}}break;
 case"mm-rml":{const m=fm(d.m);if(m){m.L.splice(+d.i,1);openMentModal(m.id);admDraw();toast("Aula removida")}}break;
 case"mm-rmf":{const m=fm(d.m),i=m?m.F.findIndex(x=>x.id==d.f):-1;if(m&&i>-1){m.F.splice(i,1);openMentModal(m.id);admDraw();toast("Material removido")}}break;
 case"mm-del":{if(M.length<=1)return toast("O catálogo precisa ter ao menos uma mentoria.");const id=+d.m,idx=M.findIndex(x=>x.id===id);if(idx>-1){M.splice(idx,1);own.delete(id);delete prog[id];delete done[id];closeEd();saveState();admDraw();toast("Mentoria excluída")}}break;
 case"caretab":aTab="care";careAdminSub=d.ct||"desk";pubOk=null;admMenuOpen=false;admDraw();$("#adm").scrollTop=0;break;
 case"admenu":admMenuOpen=!admMenuOpen;admDraw();break;
 case"livepick":liveSelKey=d.k;if(!MARKET_LIVE)liveReplyCourseId=+d.k;admDraw();break;
 case"live-attach":{const fi=$("#adm-live-file");if(fi){fi.value="";fi.click()}}break;
 case"live-att-rm":{liveReplyFiles.splice(+d.i,1);admDraw()}break;
 case"fil":aFil=d.f;admDraw();break;
 case"prod-new":prodFormOpen=!prodFormOpen;admDraw();break;
 case"prod-cancel":prodFormOpen=false;admDraw();break;
 case"prodsub":prodSub=d.s||"catalogo";closeEd();admDraw();$("#adm").scrollTop=0;break;
 case"prod-modal":openProdModal(+d.m);break;
 case"cp-modal":openCouponModal(+d.i);break;
 case"cp-tgl":{const c=couponsList[+d.i];if(c){c.active=!c.active;if(c.active){COUPON.code=c.code;COUPON.pct=c.pct}saveState();admDraw();toast(c.active?"Cupom ativado":"Cupom pausado")}}break;
 case"cp-del":{if(couponsList.length<=1)return toast("Mantenha ao menos um cupom cadastrado.");couponsList.splice(+d.i,1);COUPON.code=couponsList[0].code;COUPON.pct=couponsList[0].pct;if(couponModalIdx>=0)closeEd();saveState();admDraw();toast("Cupom removido")}break;
 case"bump-modal":openBumpModal(+d.i);break;
 case"bump-tgl":{const b=bumpsList[+d.i];if(b){b.active=!b.active;if(b.active){BUMP.n=b.n;BUMP.d=b.d;BUMP.p=b.p}saveState();admDraw();toast(b.active?"Adicional ativado":"Adicional pausado")}}break;
 case"bump-del":{if(bumpsList.length<=1)return toast("Mantenha ao menos um adicional cadastrado.");bumpsList.splice(+d.i,1);BUMP.n=bumpsList[0].n;BUMP.d=bumpsList[0].d;BUMP.p=bumpsList[0].p;if(bumpModalIdx>=0)closeEd();saveState();admDraw();toast("Adicional removido")}break;
 case"plansub":planSubTab=d.s||"academy";planEdId="";closeEd();admDraw();$("#adm").scrollTop=0;break;
 case"plan-modal":openPlanModal(d.plan);break;
 case"mplan-modal":openMiniPlanModal(+d.i);break;
 case"plan-new":planSubTab="criar";admDraw();break;
 case"plan-edit":openPlanModal(d.plan);break;
 case"plan-cancel":closeEd();break;
 case"flow-new":autoFormOpen=!autoFormOpen;admDraw();break;
 case"flow-cancel":autoFormOpen=false;admDraw();break;
 case"flow-del":{const idx=autoRules.findIndex(x=>x.id===d.id);if(idx>-1){autoRules.splice(idx,1);saveState();admDraw();toast("Fluxo removido")}}break;
 case"stusub":stuSub=d.s||"lista";closeEd();admDraw();$("#adm").scrollTop=0;break;
 case"stu-view":openStudentModal(+d.i);break;
 case"stu-back":closeEd();break;
 case"stu-grant":{const st=ST[+d.i];if(st){const c=M[0];st.sp=(st.sp||0)+(c?.price||497);st.plan=st.plan==="Revogado"||!st.plan?"Cortesia":st.plan;st.courses=Array.isArray(st.courses)?st.courses:[];if(c&&!st.courses.includes(c.t))st.courses.push(c.t);if(c)own.add(c.id);saveState();admDraw();toast(`Mentoria liberada para ${st.n}`)}}break;
 case"stu-revoke":{const st=ST[+d.i];if(st){st.plan="Revogado";saveState();admDraw();toast(`Acesso revogado para ${st.n}`)}}break;
 case"livesub":liveSub=d.s;admDraw();break;
 case"reqfilter":reqFilter=d.s;admDraw();break;
 case"req-modal":openReqModal(d.id);break;
 case"mreq":void setReqStatus(d.id,d.st);break;
 case"auto":{const r=autoRules.find(x=>x.id===d.id);if(r){r.enabled=!r.enabled;saveState();admDraw();toast(r.enabled?"Fluxo ativado":"Fluxo pausado")}}break;
 case"planCourse":{const plan=planById(d.plan),courseId=Number(d.m);if(!plan||!fm(courseId))break;if(plan.courseIds.includes(courseId)){if(plan.courseIds.length===1)return toast("O plano precisa manter ao menos um curso.");plan.courseIds=plan.courseIds.filter(id=>id!==courseId)}else plan.courseIds.push(courseId);plan.courseIds.sort((a,b)=>a-b);saveState();admDraw();if(planModalId===plan.id)openPlanModal(plan.id);toast(`${fm(courseId).t} ${plan.courseIds.includes(courseId)?"adicionado ao":"removido do"} plano ${plan.name}`)}break;
 case"new":openEd(0);break;case"edit":openEd(d.m);break;
 case"pubto":pubM=+d.m;pubOk=null;closeEd();aTab="mentorias";mentSub="publicar";admDraw();$("#adm").scrollTop=0;break;
 case"pickm":pubM=+d.m;pubOk=null;admDraw();break;
 case"ptype":pubT=d.t;pubOk=null;admDraw();break;
 case"tgl":{const m=fm(d.m);if(!m)break;if(m.pub===false){if(!m.L.length){toast("Adicione ao menos uma aula antes de publicar.");break}m.pub=true;toast("“"+m.t+"” publicada no catálogo")}else{m.pub=false;toast("Movida para rascunho")}admDraw();break}
 case"rmL":{const m=fm(d.m);m.L.splice(+d.i,1);if(done[m.id]){done[m.id]=new Set([...done[m.id]].filter(i=>i<m.L.length));prog[m.id]=m.L.length?Math.round(done[m.id].size/m.L.length*100):0}admDraw();toast("Aula removida");break}
 case"rmF":{const m=fm(d.m),i=m.F.findIndex(x=>x.id==d.f);if(i>-1)m.F.splice(i,1);admDraw();toast("Material removido");break}
 case"publish":{const m=fm(pubM),n=pubTitle.trim();if(!n)return toast("Dê um título ao conteúdo.");let k;
  if(pubT==="aula"){const x=parseInt(pubDur);if(!(x>0))return toast("Informe a duração em minutos.");const vUrl=(pubVidUrl||"").trim()||(pubVid?pubVid.u:undefined),vFn=pubVid?pubVid.fn:(pubVidUrl?"Streaming externo":undefined);m.L.push([n,x+" min",vUrl,vFn]);k="Aula"}
  else if(pubT==="link"){if(!/^https?:\/\//i.test(pubUrl.trim()))return toast("Cole um link começando com http:// ou https://");m.F.push({id:++fid,t:"link",n,u:pubUrl.trim()});k="Link"}
  else{if(!pubFile)return toast("Selecione o arquivo.");m.F.push({id:++fid,t:pubFile.t,n,fn:pubFile.fn,d:pubFile.d,sz:pubFile.sz});k=FT[pubFile.t]}
  pubLog.unshift({n,k,m:m.t,w:new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})});pubOk={n,m:m.id};pubTitle="";pubFile=null;pubVid=null;pubVidUrl="";pubUrl="";saveState();admDraw();break}
 case"xed":closeEd();break;
 case"stp":ed.step=+d.s;drawEd();break;
 case"pv":ed.step=Math.max(1,ed.step-1);drawEd();break;
 case"nx":if(ed.step===1){if(!ed.t.trim())return $("#eerr").textContent="Dê um título à mentoria.";if(!ed.n.trim())return $("#eerr").textContent="Informe o nome do mentor.";if(ed.price===""||!(+ed.price>=0))return $("#eerr").textContent="Informe um preço válido."}ed.step++;drawEd();break;
 case"al":ed.L.push(["",15]);drawEd();break;case"rl":ed.L.splice(+d.i,1);drawEd();break;
 case"pl-complete":completePlayerLesson(+d.m,+d.i);break;
 case"av":pickVideo(v=>{ed.L[+d.i][2]=v.u;ed.L[+d.i][3]=v.fn;drawEd();toast("Vídeo anexado: "+v.fn)},ed?.id||0,+d.i===0?"public":"protected");break;
 case"rf":ed.F.splice(+d.i,1);drawEd();break;
 case"alk":ed.F.push({id:++fid,t:"link",n:"",u:""});drawEd();break;
 case"af":pickFile(f=>{ed.F.push({id:++fid,t:f.t,n:f.fn.replace(/\.[^.]+$/,""),fn:f.fn,d:f.d,sz:f.sz});drawEd()});break;
 case"savd":saveEd(false);break;case"sav":saveEd(true);break;
 case"del":if(M.length<=1)return $("#eerr").textContent="O catálogo precisa ter ao menos uma mentoria.";
  if(!ed.arm){ed.arm=1;drawEd();break}
  {const id=ed.id;M.splice(M.findIndex(x=>x.id===id),1);own.delete(id);delete prog[id];delete done[id];closeEd();admDraw();toast("Mentoria excluída")}break;
 case"prev":document.body.classList.remove("adm");document.body.classList.add("prev");setStudentInert(false);view="home";document.querySelectorAll("nav button").forEach(b=>b.setAttribute("aria-current",b.dataset.v==="home"));render();scrollTo(0,0);break;
 case"back":document.body.classList.remove("prev");document.body.classList.add("adm");setStudentInert(true);$("#ov").classList.remove("on");admDraw();break;
 case"alogout":document.body.classList.remove("adm","prev");setStudentInert(false);logout();setRole("aluno");break}});
document.addEventListener("submit",e=>{
 if(e.target.id==="adm-prod-form"){e.preventDefault();const baseId=+$("#np-mentoria").value,base=fm(baseId);if(!base)return toast("Selecione uma mentoria já existente para vincular ao produto.");const id=Math.max(0,...M.map(x=>x.id))+1,type=$("#np-type").value,t=$("#np-t").value.trim(),cat=$("#np-cat").value.trim()||type,n=$("#np-n").value.trim()||"Equipe VANT",price=Math.max(0,+$("#np-p").value||0),pub=$("#np-pub").value==="1",d=$("#np-d").value.trim();if(!t)return;M.push({id,t,cat,c:mkC(id),price,d,pub,linkedMentoriaId:base.id,linkedMentoriaName:base.t,L:[["Introdução · "+t,"15 min"]],F:[]});P[id]=Object.assign(mkP(id),{n,r:type});LV[id]="Iniciante";getS(id);prodSub="catalogo";saveState();admDraw();toast(`Produto “${t}” criado e vinculado à mentoria ${base.t}.`)}
 else if(e.target.id==="adm-prod-edit-form"){e.preventDefault();const m=fm(prodModalId);if(!m)return;const t=$("#pe-t").value.trim();if(!t)return;const baseId=+$("#pe-mentoria")?.value||m.id,base=fm(baseId);m.t=t;m.price=Math.max(0,+$("#pe-p").value||0);m.cat=$("#pe-cat")?.value.trim()||m.cat;m.pub=$("#pe-pub")?.value==="1";m.d=$("#pe-d")?.value.trim()||"";if(base){m.linkedMentoriaId=base.id;m.linkedMentoriaName=base.t}closeEd();saveState();admDraw();toast(`Produto “${m.t}” atualizado.`)}
 else if(e.target.id==="adm-bump-form"){e.preventDefault();const n=$("#nb-n").value.trim(),p=Math.max(0,+$("#nb-p").value||0),productName=$("#nb-prod")?.value||"Todos os produtos",d=$("#nb-d").value.trim();if(!n)return;bumpsList.unshift({n,d,p,productName,active:true});BUMP.n=n;BUMP.d=d;BUMP.p=p;prodSub="lista-adicionais";saveState();admDraw();toast(`Adicional “${n}” criado e vinculado.`)}
 else if(e.target.id==="adm-bump-edit-form"){e.preventDefault();const b=bumpsList[bumpModalIdx];if(!b)return;const n=$("#be-n").value.trim();if(!n)return;const old=b.n;b.n=n;b.p=Math.max(0,+$("#be-p").value||0);b.active=$("#be-active").value==="1";b.productName=$("#be-prod").value;b.d=$("#be-d").value.trim();couponsList.forEach(c=>{if(c.productName===old)c.productName=n});if(b.active){BUMP.n=b.n;BUMP.d=b.d;BUMP.p=b.p}closeEd();saveState();admDraw();toast(`Adicional “${b.n}” atualizado.`)}
 else if(e.target.id==="adm-req-edit-form"){e.preventDefault();const id=reqModalId;closeEd();void setReqStatus(id,$("#re-st").value)}
 else if(e.target.id==="adm-coupon-form"){e.preventDefault();const code=$("#nc-code").value.trim().toUpperCase(),pct=Math.min(90,Math.max(1,+$("#nc-pct").value||10)),mVal=$("#nc-mentoria")?.value||"all",mObj=mVal==="all"?null:fm(+mVal),productName=$("#nc-produto")?.value||"Todos os produtos";if(!code)return;couponsList.unshift({code,pct,active:true,uses:0,limit:100,mentoriaId:mVal,mentoriaName:mObj?mObj.t:"Todas as mentorias",productName});COUPON.code=code;COUPON.pct=pct;prodSub="lista-cupons";saveState();admDraw();toast(`Cupom ${code} criado e vinculado.`)}
 else if(e.target.id==="adm-cp-edit-form"){e.preventDefault();const c=couponsList[couponModalIdx];if(!c)return;const code=$("#cpe-code").value.trim().toUpperCase(),pct=Math.min(90,Math.max(1,+$("#cpe-pct").value||10)),active=$("#cpe-active").value==="1",mVal=$("#cpe-mentoria")?.value||"all",mObj=mVal==="all"?null:fm(+mVal),productName=$("#cpe-produto")?.value||"Todos os produtos";if(!code)return;c.code=code;c.pct=pct;c.active=active;c.mentoriaId=mVal;c.mentoriaName=mObj?mObj.t:"Todas as mentorias";c.productName=productName;if(c.active){COUPON.code=c.code;COUPON.pct=c.pct}closeEd();saveState();admDraw();toast(`Cupom ${c.code} atualizado.`)}
 else if(e.target.id==="adm-plan-create-form"){e.preventDefault();const name=$("#pl-name").value.trim(),price=Math.max(1,+$("#pl-price").value||199),liveCredits=Math.max(0,Math.min(20,+$("#pl-live").value||0)),badge=$("#pl-badge").value,description=$("#pl-desc").value.trim(),features=$("#pl-feat").value.split("\n").map(x=>x.trim()).filter(Boolean);if(!name)return;const id=name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||("plan-"+Date.now().toString(36));configureSubscriptionPlans([{id,name,price,liveCredits,description,features,featured:badge==="featured",premium:badge==="premium",courseIds:M.map(m=>m.id)}]);planSubTab="academy";saveState();admDraw();toast(`Plano ${name} criado.`)}
 else if(e.target.id==="adm-plan-edit-form"){e.preventDefault();const plan=planById(planModalId);if(!plan)return;const name=$("#ple-name").value.trim(),price=Math.max(1,+$("#ple-price").value||199),liveCredits=Math.max(0,Math.min(20,+$("#ple-live").value||0)),badge=$("#ple-badge").value,description=$("#ple-desc").value.trim(),features=$("#ple-feat").value.split("\n").map(x=>x.trim()).filter(Boolean);if(!name)return;configureSubscriptionPlans([{id:plan.id,name,price,liveCredits,description,features,featured:badge==="featured",premium:badge==="premium",courseIds:plan.courseIds}]);closeEd();saveState();admDraw();toast(`Plano ${name} atualizado.`)}
 else if(e.target.id==="adm-mplan-edit-form"){e.preventDefault();const p=typeof MINI_EXPERT_PLANS!=="undefined"?MINI_EXPERT_PLANS[miniPlanModalIdx]:null;if(!p)return;const name=$("#mpe-name").value.trim();if(!name)return;p.name=name;p.price=Math.max(1,+$("#mpe-price").value||1);p.limit=$("#mpe-limit").value.trim()||p.limit;p.description=$("#mpe-desc").value.trim();p.featured=$("#mpe-feat").value==="1";closeEd();saveState();admDraw();toast(`Plano ${p.name} atualizado.`)}
 else if(e.target.id==="adm-flow-form"){e.preventDefault();const n=$("#fl-n").value.trim(),trigger=$("#fl-tr").value,channel=$("#fl-ch").value,delay=$("#fl-dl").value,template=$("#fl-tp").value.trim();if(!n)return;autoRules.unshift({id:"flow_"+Date.now().toString(36),n,d:template,trigger,channel,delay,template,enabled:true});autoFormOpen=false;saveState();admDraw();toast(`Fluxo “${n}” criado e ativado.`)}
 else if(e.target.id==="adm-student-form"){e.preventDefault();const n=$("#st-n").value.trim(),email=$("#st-e").value.trim(),phone=$("#st-ph")?.value.trim()||"",co=$("#st-co")?.value.trim()||"",role=$("#st-role")?.value.trim()||"",mid=+$("#st-m").value,pid=$("#st-p").value;if(!n||!email)return;const pl=pid!=="none"?planById(pid)?.name:"Avulso",course=mid?fm(mid):null;ST.unshift({n,email,phone,co,role,plan:pl||"Avulso",sp:course?.price||0,h:0,courses:course?[course.t]:[],createdAt:new Date().toLocaleDateString("pt-BR")});if(course)own.add(mid);stuSub="lista";saveState();admDraw();openStudentModal(0);toast(`Aluno ${n} cadastrado com sucesso.`)}
 else if(e.target.id==="adm-stu-edit-form"){e.preventDefault();const st=ST[studentDetailIdx];if(!st)return;const n=$("#ste-n").value.trim(),email=$("#ste-e").value.trim();if(!n||!email)return;st.n=n;st.email=email;st.phone=$("#ste-ph")?.value.trim()||"";st.co=$("#ste-co")?.value.trim()||"";st.role=$("#ste-role")?.value.trim()||"";st.plan=$("#ste-plan")?.value||st.plan||"Avulso";const addId=+$("#ste-addm")?.value||0,c=addId?fm(addId):null;if(c){st.courses=Array.isArray(st.courses)?st.courses:[];if(!st.courses.includes(c.t))st.courses.push(c.t);own.add(c.id)}closeEd();saveState();admDraw();toast(`Dados de ${st.n} atualizados.`)}
 else if(e.target.id==="adm-ment-create-form"){e.preventDefault();const t=$("#nm-t").value.trim(),cat=$("#nm-cat").value.trim()||"Geral",n=$("#nm-n").value.trim()||"Mentor",r=$("#nm-r").value.trim()||"Mentor",price=Math.max(0,+$("#nm-p").value||0),lv=$("#nm-lv").value||"Iniciante",pub=$("#nm-pub").value==="1",d=$("#nm-d").value.trim();if(!t)return;const id=Math.max(0,...M.map(x=>x.id))+1;M.push({id,t,cat,c:mkC(id),price,d,pub,L:[],F:[]});P[id]=Object.assign(mkP(id),{n,r});LV[id]=lv;getS(id);pubM=id;mentSub="publicar";saveState();admDraw();toast(`Mentoria “${t}” criada! Selecione abaixo para publicar conteúdos.`)}
 else if(e.target.id==="adm-ment-edit-form"){e.preventDefault();const m=fm(mentModalId);if(!m)return;const t=$("#me-t").value.trim(),n=$("#me-n").value.trim();if(!t||!n)return;m.t=t;m.cat=$("#me-cat").value.trim()||m.cat;m.price=Math.max(0,+$("#me-p").value||0);m.d=$("#me-d").value.trim();m.pub=$("#me-pub").value==="1";P[m.id]=Object.assign(P[m.id]||mkP(m.id),{n,r:$("#me-r").value.trim()||"Mentor"});LV[m.id]=$("#me-lv").value||"Iniciante";closeEd();saveState();admDraw();toast(`Mentoria “${m.t}” atualizada.`)}
 else if(e.target.id==="adm-live-reply"){e.preventDefault();const input=$("#adm-live-txt"),rawText=input?.value.trim()||"",files=[...liveReplyFiles];if(!rawText&&!files.length)return;const text=rawText||(files.length?`Arquivo(s) enviado(s): ${files.map(f=>f.name).join(", ")}`:"");
  const metaFiles=files.map(f=>({name:f.name,size:f.size,type:f.type||""}));
  const lk=String(liveReplyCourseId);mentorThreads[lk]=mentorThreads[lk]||[];mentorThreads[lk].push({role:"mentor",text,files:metaFiles,at:new Date().toISOString()});saveState();
  if(MARKET_LIVE){const cv=liveConvs().find(c=>c.key===liveSelKey)||liveConvs()[0];if(!cv?.uid)return toast("Selecione uma conversa de aluno.");liveReplyFiles=[];(async()=>{const uploaded=[];for(const f of files){if(f.file)uploaded.push(await dataAdapter.uploadMentorAttachment(cv.m.id,f.file))}const r=await dataAdapter.replyMentorMessageAdmin({uid:cv.uid,courseId:cv.m.id,text,attachments:uploaded});liveRemote.messages.push({...r,studentName:cv.student});admDraw();toast("Resposta enviada ao aluno.")})().catch(err=>toast(err?.message||"Não foi possível enviar a resposta."));return}
  liveReplyFiles=[];admDraw();toast("Resposta enviada ao aluno.")}

});
document.addEventListener("input",e=>{const i=e.target,d=i.dataset;
 const srchMap={"adm-stu-q":v=>studentSearch=v,"adm-ment-q":v=>mentSearch=v,"adm-prod-q":v=>prodSearch=v,"adm-cp-q":v=>couponSearch=v,"adm-bump-q":v=>bumpSearch=v,"adm-req-q":v=>reqSearch=v,"adm-flow-q":v=>flowSearch=v,"adm-live-q":v=>liveSearch=v,"adm-plan-q":v=>planSearch=v,"adm-exp-q":v=>{if(typeof adminExpertSearch!=="undefined")adminExpertSearch=v}};
 if(srchMap[i.id]){srchMap[i.id](i.value);admDraw();const el=$("#"+i.id);if(el){el.focus();el.setSelectionRange(el.value.length,el.value.length)}return}
 if(mentModalId&&(d.mml!==undefined||d.mmf!==undefined)){const m=fm(mentModalId);if(m){if(d.mml!==undefined&&m.L[+d.mml])m.L[+d.mml][+d.k]=i.value;else if(d.mmf!==undefined&&m.F[+d.mmf])m.F[+d.mmf][d.k]=i.value}return}
 if(d.a==="mplan-price"&&typeof MINI_EXPERT_PLANS!=="undefined"&&MINI_EXPERT_PLANS[+d.i]){MINI_EXPERT_PLANS[+d.i].price=Math.max(1,+i.value||1);return}
 if(d.a==="mplan-limit"&&typeof MINI_EXPERT_PLANS!=="undefined"&&MINI_EXPERT_PLANS[+d.i]){MINI_EXPERT_PLANS[+d.i].limit=i.value;return}
 if(d.a==="mplan-desc"&&typeof MINI_EXPERT_PLANS!=="undefined"&&MINI_EXPERT_PLANS[+d.i]){MINI_EXPERT_PLANS[+d.i].description=i.value;return}
 if(d.a==="price"){const m=fm(d.m);if(m)m.price=Math.max(0,+i.value||0);return}
 if(i.id==="pt_"){pubTitle=i.value;const x=$("#pvt");if(x)x.textContent=i.value||(pubT==="aula"?"Título da aula":"Nome do material");return}
 if(i.id==="pd_"){pubDur=i.value;const x=$("#pvd");if(x)x.textContent=(+i.value||0)+" min";return}
 if(i.id==="pu_"){pubUrl=i.value;return}
 if(i.id==="pvu_"){pubVidUrl=i.value;return}
 if(i.id==="bn")BUMP.n=i.value;else if(i.id==="bp")BUMP.p=Math.max(0,+i.value||0);else if(i.id==="bd")BUMP.d=i.value;
 else if(i.id==="cd2")COUPON.code=i.value.trim().toUpperCase()||"CUPOM";else if(i.id==="cp2")COUPON.pct=Math.min(100,Math.max(0,+i.value||0));
 if(!ed)return;
 if(d.e)ed[d.e]=i.value;else if(d.el!==undefined)ed.L[d.el][d.k]=i.value;else if(d.ef!==undefined)ed.F[d.ef][d.k]=i.value;
 updPv()});
document.addEventListener("change",e=>{const i=e.target;
 if(i.id==="adm-live-course"){liveReplyCourseId=+i.value;admDraw();return}
 if(i.id==="adm-live-file"){const picked=[...(i.files||[])].map(f=>({name:f.name,size:f.size,type:f.type||"application/octet-stream",file:f}));if(picked.length){liveReplyFiles.push(...picked);admDraw();toast(`${picked.length} arquivo(s) anexado(s).`)}return}
 if(i.id==="fv"){const f=i.files[0];if(f){if(MARKET_LIVE){const scope=fm(pubM)?.L?.length===0?"public":"protected";toast("Enviando vídeo para o Storage…");void dataAdapter.uploadCourseVideo(pubM,f,scope).then(up=>{pubVid={fn:up.fn,u:up.url,sz:up.sz};admDraw();toast("Vídeo enviado com sucesso.")}).catch(err=>toast(err?.message||"Falha ao enviar vídeo."));return}pubVid={fn:f.name,u:URL.createObjectURL(f),sz:f.size};admDraw()}return}
 if(i.id==="fz"){const f=i.files[0];if(!f)return;if(f.size>8e6){toast("Arquivo acima de 8 MB.");i.value="";return}const r=new FileReader();r.onload=()=>{pubFile={fn:f.name,d:r.result,sz:f.size,t:/\.pdf$/i.test(f.name)?"pdf":"doc"};if(!pubTitle)pubTitle=f.name.replace(/\.[^.]+$/,"");admDraw()};r.readAsDataURL(f);return}
 if(i.dataset.a==="price"||i.dataset.a?.startsWith("mplan-")||/^(bn|bp|bd|cd2|cp2)$/.test(i.id))toast("Valores atualizados")});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){if(ed||studentDetailIdx>=0||mentModalId||planModalId||miniPlanModalIdx>=0||prodModalId||couponModalIdx>=0||bumpModalIdx>=0||reqModalId)closeEd();const am=$("#apm");if(am)am.hidden=true}if(e.key==="Enter"&&e.target.id==="mentor-q"){e.preventDefault();sendMentor()}});
let persistTimer=null;document.addEventListener("click",e=>{if(e.target.closest("#adm,#aov")){clearTimeout(persistTimer);persistTimer=setTimeout(saveState,0)}});document.addEventListener("change",e=>{if(e.target.closest("#adm,#aov"))saveState()});addEventListener("beforeunload",saveState);
async function bootstrap(){await Promise.all([loadSharedState(),loadPublicCatalog(),loadPlanCatalog(),loadMiniExperts()]);let identity=null;try{identity=await dataAdapter.restoreSession()}catch(error){await dataAdapter.signOut();$("#lerr").textContent=error?.message||"Sua sessão expirou. Entre novamente."}if(identity){if(identity.role==="admin"){Object.assign(user,{name:identity.name,email:identity.email});await loadAdminMiniExperts();openAdm()}else await doLogin(identity)}else render()}
bootstrap();
if (location.hash === "#cadastro") $("#lswb").click();
