/* eslint-disable no-undef, @typescript-eslint/no-unused-vars, no-empty */
/* ===== Admin: Mentor ao Vivo (Chat + Agendamentos) ===== */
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
