/* eslint-disable no-undef */
const M=[
{id:1,t:"Motor de Receita",cat:"Operação e processo",c:"#FF7A00",price:1497,top:1,d:"Capacite a liderança a conectar aquisição, processo, execução e dados em um sistema comercial que a equipe consiga operar.",L:[["Diagnóstico de maturidade comercial","14 min"],["Desenhando o funil de ponta a ponta","32 min"],["Rotinas e cadência do time","28 min"],["Indicadores que governam a operação","35 min"],["Plano de 90 dias","22 min"]]},
{id:2,t:"Funil comercial previsível",cat:"Operação e processo",c:"#FFB000",price:897,d:"Alinhe etapas, critérios de avanço e previsão de vendas para que gestores e vendedores acompanhem oportunidades com o mesmo método.",L:[["Etapas e critérios de saída","25 min"],["Previsão de vendas em planilha e CRM","30 min"],["Revisão semanal de funil comercial","18 min"],["Gestão de gargalos","24 min"]]},
{id:3,t:"Pré-vendas de alto desempenho",cat:"Operação e processo",c:"#FF5A00",price:697,d:"Prepare SDRs para prospectar, qualificar e agendar conversas com uma rotina clara e abordagem consistente.",L:[["Perfil de cliente ideal","20 min"],["Cadência multicanal","27 min"],["Qualificação em 5 perguntas","22 min"],["Rotina diária do SDR","16 min"]]},
{id:4,t:"Prospecção ativa B2B do zero",cat:"Aquisição e dados",c:"#FF7A00",price:1197,d:"Capacite a equipe a estruturar outbound B2B — do ICP às listas, mensagens e automações que geram demanda ativa.",L:[["Montando listas qualificadas","29 min"],["Mensagens que recebem resposta","26 min"],["Automação sem perder personalização","31 min"],["Métricas de outbound","19 min"]]},
{id:5,t:"Dados para vendas",cat:"Aquisição e dados",c:"#FFB000",price:997,top:1,d:"Prepare líderes para transformar indicadores em prioridades claras e orientar as ações da equipe comercial.",L:[["Quais métricas importam","21 min"],["Construindo o painel comercial","34 min"],["Indicador de Receita na prática","26 min"],["Do dado à decisão","18 min"]]},
{id:6,t:"Tráfego para aquisição B2B",cat:"Aquisição e dados",c:"#FF5A00",price:1097,d:"Conecte a mídia paga ao funil comercial e capacite a equipe a avaliar investimento por oportunidades e vendas.",L:[["Canais e orçamento","23 min"],["Oferta e página","28 min"],["Atribuição até a venda","30 min"],["Otimização semanal","20 min"]]},
{id:7,t:"CRM na prática",cat:"Operação e processo",c:"#FF7A00",price:597,d:"Configure o CRM e prepare a equipe para adotar uma rotina de dados consistente em que a liderança possa confiar.",L:[["Estrutura e campos essenciais","24 min"],["Automações úteis","27 min"],["Adoção pelo time","17 min"]]},
{id:8,t:"Liderança comercial",cat:"Operação e processo",c:"#FFB000",price:1297,d:"Capacite lideranças a contratar, integrar e desenvolver vendedores e conduzir a operação com acompanhamento e indicadores.",L:[["Contratar e integrar vendedores","30 min"],["1:1 que muda resultado","22 min"],["Metas e comissionamento","28 min"],["Cultura de execução","19 min"]]}
];
const own=new Set(), prog={}, done={};
let view="home",cur=null,pay="Pix",timer=null,playerSide="lessons",playerAiMsgs=[];
const $=s=>document.querySelector(s);
const brl=n=>"R$ "+n.toLocaleString("pt-BR");
const dur=m=>{const mins=m.L.reduce((a,l)=>a+parseInt(l[1]),0);return Math.floor(mins/60)+"h"+String(mins%60).padStart(2,"0")};
const fmtTime=sec=>{const s=Math.max(0,Math.floor(Number(sec)||0));return `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`};
function getLessonTime(id,li){try{return Number(prog[`_t_${id}_${li}`])||0}catch{return 0}}
function setLessonTime(id,li,sec){prog[`_t_${id}_${li}`]=Math.max(0,Math.floor(Number(sec)||0));prog._last={id:Number(id),li:Number(li),sec:prog[`_t_${id}_${li}`]}}
function card(m){const o=own.has(m.id);
 return `<button class="card" data-id="${m.id}" aria-label="${m.t}"><div class="cover" style="--c1:${m.c}55"><span class="badge ${o?"own":""}">${o?"Na biblioteca":m.cat}</span><b>${m.t}</b></div>${o&&prog[m.id]?`<div class="prog"><i style="width:${prog[m.id]}%"></i></div>`:""}<div class="info"><span>${m.L.length} aulas · ${dur(m)}</span><strong>${o?"Assistir":brl(m.price)}</strong></div></button>`}
const row=(t,a)=>a.length?`<div class="row"><div style="display:flex;justify-content:space-between;align-items:center;padding:0 4vw 12px"><h2 style="margin:0">${t}</h2>${t!=="Continue assistindo"?`<button class="lk" type="button" data-cat="${t}">Ver categoria</button>`:""}</div><div class="track">${a.map(card).join("")}</div></div>`:"";
function render(){
 const f=M[0],o=own.has(f.id);
 $("#hero").style.display=view==="home"?"flex":"none";
 $("#hero").innerHTML=`<svg class="sym" viewBox="0 0 198 100" aria-hidden="true"><use href="#sym"/></svg><span class="tag">Mais vendida</span><h1>${f.t}</h1><p>${f.d}</p><div class="meta">${f.L.length} aulas · ${dur(f)} · Certificado incluso</div><div class="btns"><button class="btn p" data-play="${f.id}">▶ ${o?"Continuar":"Assistir prévia grátis"}</button><button class="btn s" data-id="${f.id}">Ver detalhes</button></div>`;
 if(view==="lib"){const a=M.filter(m=>own.has(m.id));
  $("#main").innerHTML=`<div class="row" style="margin-top:34px"><h2>Minha biblioteca</h2></div>`+(a.length?`<div class="track" style="flex-wrap:wrap">${a.map(card).join("")}</div>`:`<div class="empty">Você ainda não tem mentorias. Escolha uma no catálogo e comece hoje.</div>`)}
 else{const a=M.filter(m=>own.has(m.id));
  $("#main").innerHTML=row("Continue assistindo",a)+row("Mais assistidas",M.filter(m=>m.top||m.id<4))+[...new Set(M.map(m=>m.cat))].map(c=>row(c,M.filter(m=>m.cat===c))).join("")}
}
function detail(id){cur=M.find(m=>m.id==id);const m=cur,o=own.has(id);
 $("#ov").innerHTML=`<div class="modal"><div class="m-top"><button class="x" data-close aria-label="Fechar">✕</button><div class="cover" style="--c1:${m.c}66"><b>${m.t}</b></div></div><div class="m-body"><div><h3>Sobre a mentoria</h3><p>${m.d}</p><h3>Conteúdo · ${m.L.length} aulas</h3><ul class="les">${m.L.map((l,i)=>`<li><div>${i+1}. ${l[0]}</div><span>${i===0&&!o?"Prévia grátis":l[1]}</span></li>`).join("")}</ul></div><aside class="buy">${o?`<strong>Você já tem acesso</strong><ul><li>Acesso vitalício</li><li>Certificado ao concluir</li></ul><button class="btn p" data-play="${id}">▶ Assistir agora</button>`:`<div class="price">${brl(m.price)} <small>pagamento único</small></div><ul><li>Acesso vitalício</li><li>Materiais e templates</li><li>Certificado ao concluir</li></ul><button class="btn p" data-checkout>Comprar mentoria</button><button class="btn s" data-play="${id}">Assistir prévia grátis</button>`}</aside></div></div>`;
 $("#ov").classList.add("on")}
function checkout(){const m=cur;
 $("#ov .buy").innerHTML=`<strong>Finalizar compra</strong><div class="price" style="margin-top:6px">${brl(m.price)}</div><div class="pay" role="group" aria-label="Forma de pagamento">${["Pix","Cartão"].map(p=>`<button data-pay="${p}" aria-pressed="${p===pay}">${p}</button>`).join("")}</div><button class="btn p" data-confirm>Confirmar compra</button><button class="btn s" data-back>Voltar</button>`}
function toast(t){const e=$("#toast");e.textContent=t;e.classList.add("on");setTimeout(()=>e.classList.remove("on"),2600)}
function renderFimPrevia(m){
 const next=m.L.slice(1);
 return `<div class="preview-end">
  <span class="tag">FIM DA PRÉVIA</span>
  <h2>Você assistiu à aula 1 · ${m.L[0][1]}</h2>
  <p>Gostou? Continue de onde parou e desbloqueie a mentoria completa com o Mentor IA tirando dúvidas em cada aula.</p>
  <ul><li>${m.L.length} aulas · ${dur(m)}</li><li>Mentor IA por aula</li><li>Materiais e templates</li><li>Certificado ao concluir</li><li>Acesso vitalício</li></ul>
  <div class="btns"><button class="btn p" data-player-buy="${m.id}">Comprar mentoria · ${brl(m.price)}</button><button class="btn s" data-play="${m.id}">Rever a prévia</button><button class="btn s" data-plans-from-player>Ver planos de assinatura</button></div>
  ${next.length?`<div class="preview-next"><span class="tag m">A SEGUIR NA MENTORIA</span>${next.map(x=>`<div><b>${vantIcon("lock",13)}</b><span>${x[0]} · ${x[1]}</span></div>`).join("")}</div>`:""}
 </div>`;
}
function playerSideHtml(m,li,o){
 if(playerSide==="ai"){
  const saved=getLessonTime(m.id,li);
  const msgs=playerAiMsgs.length?playerAiMsgs:[{role:"assistant",text:`Estou vendo a aula ${li+1} (“${m.L[li][0]}”) de ${m.t}. Pergunte qualquer coisa sobre este conteúdo.`}];
  return `<div class="p-panel"><div class="p-panel-head"><div><b style="display:block">Mentor IA</b><small style="color:var(--steel)">${m.t} · Aula ${li+1}${saved?` · pausado em ${fmtTime(saved)}`:""}</small></div><button class="btn s sm" data-p-side="lessons">Aulas</button></div>
  <div class="p-ai-log" id="p-ai-log">${msgs.map(x=>`<div class="p-ai-msg ${x.role==="user"?"me":""}"><b>${x.role==="user"?"Você":"Mentor IA"}</b>${String(x.text||"").replace(/[<>]/g,"")}</div>`).join("")}</div>
  <form class="support-compose" id="p-ai-form" style="padding:0;border:0;margin:0"><textarea id="p-ai-input" rows="2" maxlength="600" placeholder="Pergunte sobre esta aula…" aria-label="Pergunta para o Mentor IA"></textarea><button type="submit" aria-label="Enviar">↑</button></form></div>`;
 }
 if(playerSide==="co"){
  return `<div class="p-panel"><div class="p-panel-head"><div><b style="display:block">Finalizar compra</b><small style="color:var(--steel)">${m.t}</small></div><button class="btn s sm" data-p-side="lessons">Aulas</button></div>
  <div class="p-co-box"><div class="pn" style="padding:14px"><span class="tag m">RESUMO</span><b style="font-size:24px">${brl(m.price)}</b><small style="color:var(--steel)">${m.L.length} aulas · ${dur(m)} · Acesso vitalício</small></div>
  <div id="playerPaymentBrick_container"></div>
  <button class="btn p" data-player-full-co="${m.id}">Abrir checkout completo</button>
  <button class="btn s sm" data-plans-from-player>Ver planos de assinatura</button></div></div>`;
 }
 return `<h3>Aulas</h3>${m.L.map((x,i)=>{const lock=!o&&i>0,d=done[m.id]&&done[m.id].has(i);return `<button class="ls ${d?"done":""}" data-ls="${i}" aria-current="${i===li}"><span class="n">${lock?vantIcon("lock",13):d?vantIcon("check",14):vantIcon("play",12)}</span><span>${x[0]}<small>${lock?"Disponível após a compra":d?"Concluída":x[1]}</small></span></button>`}).join("")}${!o?`<div class="pn" style="margin-top:14px;padding:14px"><small style="color:#d0d0d0">Gostando da prévia? Desbloqueie todas as ${m.L.length} aulas, o Mentor IA por aula e os materiais.</small><button class="btn p sm" data-p-side="co">Comprar mentoria</button></div>`:""}`;
}
function player(id,li){
 id=Number(id);cur=M.find(m=>m.id===id);if(!cur)return;const m=cur,o=own.has(id);
 li=li??(o?Math.min((done[id]||new Set()).size,m.L.length-1):0);
 const l=m.L[li],saved=getLessonTime(id,li);clearTimeout(timer);
 const pl=$("#pl");
 pl.className="player on"+(playerSide==="ai"?" side-ai":playerSide==="co"?" side-co":"");
 pl.innerHTML=`<div class="p-bar"><button class="p-back" data-exit aria-label="Voltar" title="Voltar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg></button><div class="p-title"><b>${m.t}</b><small>Aula ${li+1} de ${m.L.length}</small></div><div class="p-actions"><button class="btn p sm" data-p-side="ai" aria-pressed="${playerSide==="ai"}">Mentor IA</button>${!o?`<button class="btn s sm" data-p-side="co" aria-pressed="${playerSide==="co"}">Comprar</button>`:""}</div></div><div class="stage" id="p-stage"><div class="screen"><svg viewBox="0 0 198 100"><use href="#sym"/></svg><button class="play" data-toggle aria-label="Reproduzir">▶</button></div><div class="seek"><i id="seek"></i></div><h2>${li+1}. ${l[0]}</h2><p>${!o&&li===0?"PRÉVIA GRÁTIS · ":""}${l[1]} · ${m.t}${saved?` · Retomar em ${fmtTime(saved)}`:""}</p></div><div class="side">${playerSideHtml(m,li,o)}</div>`;
 pl.dataset.id=id;pl.dataset.li=li;$("#ov").classList.remove("on");
}
document.addEventListener("click",e=>{const t=e.target.closest("button,.card");if(!t)return;const d=t.dataset;
 if(d.v){clearTimeout(timer);playerSide="lessons";$("#pl").classList.remove("on");document.body.dataset.page="home";view=d.v;document.querySelectorAll("nav button[data-v]").forEach(b=>b.setAttribute("aria-current",b.dataset.v===d.v));render();scrollTo(0,0)}
 else if(d.close!==undefined)$("#ov").classList.remove("on");
 else if(d.play){playerSide="lessons";player(d.play)}
 else if(d.id)detail(d.id);
 else if(d.checkout!==undefined)checkout();
 else if(d.pay){pay=d.pay;checkout()}
 else if(d.back!==undefined)detail(cur.id);
 else if(d.confirm!==undefined){own.add(cur.id);prog[cur.id]=0;done[cur.id]=new Set();render();detail(cur.id);toast("Compra confirmada. Mentoria liberada na sua biblioteca.")}
 else if(d.exit!==undefined){clearTimeout(timer);playerSide="lessons";$("#pl").classList.remove("on");render()}
 else if(d.pSide){const id=+$("#pl").dataset.id,li=+$("#pl").dataset.li;playerSide=playerSide===d.pSide?"lessons":d.pSide;player(id,li)}
 else if(d.playerBuy){playerSide="co";player(+d.playerBuy,0)}
 else if(d.playerFullCo){clearTimeout(timer);$("#pl").classList.remove("on");if(typeof openCo==="function")openCo(+d.playerFullCo)}
 else if(d.plansFromPlayer!==undefined){clearTimeout(timer);$("#pl").classList.remove("on");view="plans";document.querySelectorAll("nav button[data-v]").forEach(b=>b.setAttribute("aria-current",b.dataset.v==="plans"));render();scrollTo(0,0)}
 else if(d.ls!==undefined){const id=+$("#pl").dataset.id,i=+d.ls;if(!own.has(id)&&i>0){toast("Compre a mentoria para liberar esta aula.");playerSide="co";player(id,0)}else player(id,i)}
 else if(d.toggle!==undefined){const id=+$("#pl").dataset.id,i=+$("#pl").dataset.li,s=$("#seek");s.style.width="100%";t.textContent="⏸";setLessonTime(id,i,151);if(typeof saveState==="function")saveState();
  timer=setTimeout(()=>{if(!own.has(id)){const st=$("#p-stage");if(st)st.innerHTML=renderFimPrevia(cur);return}
   (done[id]=done[id]||new Set()).add(i);setLessonTime(id,i,0);getS(id).w+=(parseInt(cur.L[i][1])||0)/60;prog[id]=Math.round(done[id].size/cur.L.length*100);if(prog[id]===100)queueAutomation("conclusao",cur.t);saveState();toast(prog[id]===100?"Mentoria concluída. Certificado liberado.":"Aula concluída");player(id,Math.min(i+1,cur.L.length-1))},6000)}
});
document.addEventListener("submit",e=>{
 if(e.target.id!=="p-ai-form")return;
 e.preventDefault();
 const inp=$("#p-ai-input"),q=inp?.value.trim();if(!q)return;
 const id=+$("#pl").dataset.id,li=+$("#pl").dataset.li,m=M.find(x=>x.id===id);
 playerAiMsgs.push({role:"user",text:q});
 const ans=typeof intelligence!=="undefined"?intelligence.answer(q,{courseId:id,lessonIndex:li}):`Na aula ${li+1} (${m?.L[li]?.[0]||""}), o foco é aplicar o método diretamente na sua operação comercial.`;
 playerAiMsgs.push({role:"assistant",text:ans});
 playerAiMsgs=playerAiMsgs.slice(-16);
 player(id,li);
 requestAnimationFrame(()=>{const log=$("#p-ai-log");if(log)log.scrollTop=log.scrollHeight});
});
$("#ov").addEventListener("click",e=>{if(e.target.id==="ov")e.target.classList.remove("on")});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){$("#ov").classList.remove("on")}});
render();
