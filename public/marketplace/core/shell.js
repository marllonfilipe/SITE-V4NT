/* eslint-disable no-undef */
const hdr=document.querySelector("header");
addEventListener("scroll",()=>hdr.classList.toggle("sol",scrollY>30),{passive:true});
const sb=document.querySelector(".srch"),qi=$("#q"),sd=$("#srch-drop");
let catState={name:"Todas",filter:"all",sort:"top"};

function syncNavState(targetView){
 document.querySelectorAll("nav button[data-v]").forEach(b=>b.setAttribute("aria-current",b.dataset.v===targetView));
}
function hideSuggestions(){if(sd)sd.hidden=true}
function renderSuggestions(raw){
 if(!sd)return;
 const q=raw.trim().toLowerCase();
 if(!q){hideSuggestions();return}
 const pb=PUB();
 const courses=pb.filter(m=>(m.t+" "+m.cat+" "+m.d).toLowerCase().includes(q)).slice(0,4);
 const mentors=[...new Set(pb.filter(m=>P[m.id]&&P[m.id].n.toLowerCase().includes(q)).map(m=>m.id))].slice(0,3);
 const themes=[];
 pb.forEach(m=>m.L.forEach((l,i)=>{if(l[0].toLowerCase().includes(q)&&themes.length<4)themes.push({m,l,i})}));
 if(!courses.length&&!mentors.length&&!themes.length){
  sd.innerHTML=`<div class="srch-grp">Sem sugestões</div><div class="srch-foot">Pressione Enter para buscar “${esc(raw.trim())}”</div>`;
  sd.hidden=false;return;
 }
 sd.innerHTML=
  (courses.length?`<div class="srch-grp">Mentorias</div>`+courses.map(m=>`<button class="srch-it" type="button" data-id="${m.id}"><span>${esc(m.t)}</span><small>${own.has(m.id)?"Na biblioteca":esc(m.cat)}</small></button>`).join(""):"")+
  (mentors.length?`<div class="srch-grp">Mentores</div>`+mentors.map(id=>`<button class="srch-it" type="button" data-id="${id}"><span>${esc(P[id].n)}</span><small>${esc(fm(id)?.t||"")}</small></button>`).join(""):"")+
  (themes.length?`<div class="srch-grp">Temas e aulas</div>`+themes.map(x=>`<button class="srch-it" type="button" data-play="${x.m.id}"><span>${esc(x.l[0])}</span><small>Aula ${x.i+1} · ${esc(x.m.t)}</small></button>`).join(""):"")+
  `<div class="srch-foot">Pressione Enter para ver todos os resultados</div>`;
 sd.hidden=false;
}
function renderSearchResults(raw){
 const q=raw.trim().toLowerCase(),pb=PUB();
 document.body.dataset.v="search";$("#hero").style.display="none";
 const r=pb.filter(m=>(m.t+" "+m.cat+" "+m.d+" "+(P[m.id]?.n||"")).toLowerCase().includes(q));
 $("#main").innerHTML=r.length
  ?`<section class="cat-page"><div class="cat-crumb"><button type="button" data-v="home">Início</button><span>/</span><span>Busca</span></div><div class="cat-head"><div><h1>Resultados para “${esc(raw.trim())}”</h1><p>${r.length} mentoria(s) encontrada(s)</p></div></div><div class="cat-grid">${r.map(card).join("")}</div></section>`
  :`<section class="cat-page"><div class="state-card"><span class="tag m">BUSCA VAZIA</span><h2>Nenhum resultado para “${esc(raw.trim())}”</h2><p>Tente outro termo ou comece por uma destas mentorias.</p><div class="btns" style="justify-content:center">${pb.slice(0,3).map(m=>`<button class="btn s sm" data-id="${m.id}">${esc(m.t)}</button>`).join("")}</div><button class="btn p sm" data-cat="Todas">Ver todo o catálogo</button></div></section>`;
}
function renderCategory(name){
 if(name)catState.name=name;
 const pb=PUB(),cats=["Todas",...new Set(pb.map(m=>m.cat))];
 let list=pb.filter(m=>catState.name==="Todas"||m.cat===catState.name);
 if(catState.filter==="own")list=list.filter(m=>own.has(m.id));
 else if(["Iniciante","Intermediário","Avançado"].includes(catState.filter))list=list.filter(m=>(LV[m.id]||"Iniciante")===catState.filter);
 if(catState.sort==="top")list=[...list].sort((a,b)=>getS(b.id).s-getS(a.id).s);
 else if(catState.sort==="price-asc")list=[...list].sort((a,b)=>a.price-b.price);
 else if(catState.sort==="price-desc")list=[...list].sort((a,b)=>b.price-a.price);
 document.body.dataset.page="home";document.body.dataset.v="category";$("#hero").style.display="none";
 $("#main").innerHTML=`<section class="cat-page">
  <div class="cat-crumb"><button type="button" data-v="home">Início</button><span>/</span><span>Categorias</span><span>/</span><span>${esc(catState.name)}</span></div>
  <div class="cat-head"><div><h1>${esc(catState.name==="Todas"?"Catálogo completo":catState.name)}</h1><p>${list.length} mentoria(s)</p></div>
  <select class="cat-sort" id="cat-sort" aria-label="Ordenar mentorias"><option value="top" ${catState.sort==="top"?"selected":""}>Ordenar: Mais vendidas</option><option value="price-asc" ${catState.sort==="price-asc"?"selected":""}>Menor preço</option><option value="price-desc" ${catState.sort==="price-desc"?"selected":""}>Maior preço</option></select></div>
  <div class="cat-bar"><div class="cat-chips">${cats.map(c=>`<button class="chip" type="button" data-cat="${esc(c)}" aria-pressed="${catState.name===c}">${esc(c)}</button>`).join("")}</div></div>
  <div class="cat-bar"><div class="cat-chips">${[["all","Todas"],["own","Na minha biblioteca"],["Iniciante","Iniciante"],["Intermediário","Intermediário"],["Avançado","Avançado"]].map(([k,l])=>`<button class="chip" type="button" data-cat-filter="${k}" aria-pressed="${catState.filter===k}">${l}</button>`).join("")}</div></div>
  ${list.length?`<div class="cat-grid">${list.map(card).join("")}</div>`:`<div class="state-card"><h2>Nenhuma mentoria com esse filtro</h2><p>Ajuste o nível ou a categoria para ver mais opções.</p><button class="btn s sm" data-cat-filter="all">Limpar filtros</button></div>`}
 </section>`;
 scrollTo(0,0);
}
window.VantCategory={open:renderCategory};

document.addEventListener("click",e=>{
 if(e.target.closest("[data-act=srch]")){
  sb.classList.toggle("on");
  if(sb.classList.contains("on")){qi.focus();if(qi.value)renderSuggestions(qi.value)}
  else{hideSuggestions();if(qi.value){qi.value="";render()}}
  return;
 }
 const catBtn=e.target.closest("[data-cat]");if(catBtn){hideSuggestions();catState.filter="all";renderCategory(catBtn.dataset.cat);return}
 const filBtn=e.target.closest("[data-cat-filter]");if(filBtn){catState.filter=filBtn.dataset.catFilter;renderCategory();return}
 if(e.target.closest(".srch-it"))hideSuggestions();
 if(!e.target.closest(".srch"))hideSuggestions();
 const navBtn=e.target.closest("nav button[data-v]");if(navBtn)syncNavState(navBtn.dataset.v);
});
document.addEventListener("change",e=>{if(e.target.id==="cat-sort"){catState.sort=e.target.value;renderCategory()}});
qi.addEventListener("input",()=>{
 const q=qi.value.trim();
 if(!q){hideSuggestions();if(document.body.dataset.v==="search")render();sb.classList.add("on");return}
 renderSuggestions(q);
 renderSearchResults(q);
});
qi.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();hideSuggestions();if(qi.value.trim())renderSearchResults(qi.value)}if(e.key==="Escape")hideSuggestions()});
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.classList&&e.target.classList.contains("card"))detail(e.target.dataset.id)});
const MARKET_TITLES={home:"Início",lib:"Minha biblioteca",experts:"Mini Experts",plans:"Assinaturas",mentor:"Mentor IA",support:"Mentor ao vivo",care:"VANT Care",search:"Busca",category:"Catálogo"};
function syncMarketplaceTitle(){
 const b=document.body;
 if(!b)return;
 if(b.classList.contains("auth")){document.title="VANT Academy | Login";return}
 if(b.classList.contains("adm")){document.title="VANT Academy | Admin";return}
 if($("#pl")?.classList.contains("on")){document.title="VANT Academy | Player";return}
 if(b.dataset.page==="co"){document.title="VANT Academy | Checkout";return}
 if(b.dataset.page==="acc"){document.title="VANT Academy | Minha conta";return}
 const key=b.dataset.v||(typeof view==="string"?view:"home");
 document.title=`VANT Academy | ${MARKET_TITLES[key]||"Início"}`;
}
if(typeof MutationObserver!=="undefined"){
 const titleObs=new MutationObserver(syncMarketplaceTitle);
 titleObs.observe(document.body,{attributes:true,attributeFilter:["class","data-page","data-v"]});
 const plEl=$("#pl");
 if(plEl)titleObs.observe(plEl,{attributes:true,attributeFilter:["class"]});
}
render();
syncMarketplaceTitle();
