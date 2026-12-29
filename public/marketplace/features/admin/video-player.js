/* eslint-disable no-undef, @typescript-eslint/no-unused-vars, no-empty */
/* ===== Player de Vídeo, Upload Protegido e Streaming Externo ===== */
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

const _p2=player;player=function(id,li){if(!fm(id))return;_p2(id,li);const m=cur;if(m.F.length&&own.has(m.id))document.querySelector("#pl .side").insertAdjacentHTML("beforeend",`<h3 style="margin-top:22px">Materiais</h3><ul class="les">${matLi(m,true)}</ul>`);
 const k=+$("#pl").dataset.li,l=m.L[k],sc=document.querySelector("#pl .screen");
 const src=l&&l[2]&&(own.has(m.id)||k===0)?resolveVideoSource(l[2]):null;
 if(src&&sc){
  if(src.type==="video"){mountNativeVideo(sc,src.src,m.id,k)}
  else if(src.type==="storage"){sc.innerHTML='<p style="color:var(--steel);padding:20px;text-align:center">Carregando vídeo protegido…</p>';void dataAdapter.getCourseVideoUrl(m.id,src.path).then(r=>{if(r?.url)mountNativeVideo(sc,r.url,m.id,k);else sc.innerHTML='<p style="color:var(--steel);padding:20px;text-align:center">Vídeo em processamento de segurança. Tente novamente em instantes.</p>'}).catch(e=>{sc.innerHTML=`<p style="color:var(--steel);padding:20px;text-align:center">${esc(e?.message||"Não foi possível carregar o vídeo.")}</p>`})}
  else if(src.type==="iframe"){sc.innerHTML=`<iframe src="${esc(src.src)}" title="${esc(l[0])}" style="position:absolute;inset:0;width:100%;height:100%;border:0;background:#000" allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;const st=$("#p-stage");if(st&&own.has(m.id)&&!st.querySelector('[data-a="pl-complete"]'))st.insertAdjacentHTML("beforeend",`<div style="margin-top:12px"><button class="btn s sm" data-a="pl-complete" data-m="${m.id}" data-i="${k}">✓ Marcar aula como concluída</button></div>`)}
 }};
