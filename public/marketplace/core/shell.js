/* eslint-disable no-undef */
const hdr=document.querySelector("header");
addEventListener("scroll",()=>hdr.classList.toggle("sol",scrollY>30),{passive:true});
const sb=document.querySelector(".srch"),qi=$("#q");
document.addEventListener("click",e=>{if(e.target.closest("[data-act=srch]")){sb.classList.toggle("on");if(sb.classList.contains("on"))qi.focus();else if(qi.value){qi.value="";render()}}});
qi.addEventListener("input",()=>{const q=qi.value.trim().toLowerCase();if(!q){render();sb.classList.add("on");return}
 document.body.dataset.v="search";$("#hero").style.display="none";
 const r=PUB().filter(m=>(m.t+" "+m.cat+" "+m.d+" "+P[m.id].n).toLowerCase().includes(q));
 $("#main").innerHTML=r.length?`<div class="row"><h2>Resultados para “${esc(qi.value.trim())}”</h2></div><div class="grid">${r.map(card).join("")}</div>`:`<div class="empty" style="margin-top:90px">Nenhuma mentoria encontrada. Tente outro tema ou o nome do mentor.</div>`});
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.classList&&e.target.classList.contains("card"))detail(e.target.dataset.id)});
render();
