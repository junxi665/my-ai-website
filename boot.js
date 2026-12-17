(()=>{"use strict";
const loading=document.getElementById("loading");
const status=loading?.querySelector("small");
function showFailure(message){
 if(!loading)return;
 loading.classList.remove("hidden");
 loading.innerHTML='<div class="load-title">霧疫 <span>啟動失敗</span></div><p style="max-width:620px;text-align:center;line-height:1.8;color:#d3ddd3;padding:18px">'+String(message).replace(/[<>]/g,"")+'</p><button id="retryBoot">重新載入</button><small style="max-width:620px;text-align:center;line-height:1.7">請使用 Chrome 開啟，並確認網路可連線。若仍失敗，請截圖此錯誤訊息。</small>';
 document.getElementById("retryBoot")?.addEventListener("click",()=>location.reload());
}
function setStatus(message){if(status)status.textContent=message}
function loadScript(url,timeoutMs=14000){
 return new Promise((resolve,reject)=>{
  const s=document.createElement("script");let settled=false;
  const finish=(err)=>{if(settled)return;settled=true;clearTimeout(timer);if(err){s.remove();reject(err)}else resolve(url)};
  const timer=setTimeout(()=>finish(new Error("連線逾時："+url)),timeoutMs);
  s.src=url;s.async=true;s.crossOrigin="anonymous";
  s.onload=()=>finish();s.onerror=()=>finish(new Error("網路拒絕載入："+url));
  document.head.appendChild(s);
 });
}
async function loadAny(urls,label){
 let errors=[];
 for(let i=0;i<urls.length;i++){
  setStatus(label+"（備援 "+(i+1)+"/"+urls.length+"）");
  try{await loadScript(urls[i]);return urls[i]}catch(e){errors.push(e.message)}
 }
 throw new Error(label+"無法載入。\n"+errors.join("\n"));
}
window.addEventListener("error",e=>{
 if(e.message&&/BABYLON|Engine|WebGL|SceneLoader|game\.js/i.test(e.message))showFailure("遊戲執行錯誤："+e.message);
});
window.addEventListener("unhandledrejection",e=>{
 console.error(e.reason);
 const message=e.reason?.message||String(e.reason||"未知錯誤");
 if(!document.getElementById("loading")?.classList.contains("hidden"))showFailure("啟動程序錯誤："+message);
});
(async()=>{
 try{
  await loadAny([
   "https://cdn.babylonjs.com/babylon.js",
   "https://cdn.jsdelivr.net/npm/babylonjs@7.54.3/babylon.js",
   "https://cdnjs.cloudflare.com/ajax/libs/babylonjs/7.54.3/babylon.js",
   "https://unpkg.com/babylonjs@7.54.3/babylon.js"
  ],"Babylon.js 3D 引擎");
  // GLB models are optional; never block game startup on a third-party loader CDN.
  loadAny([
   "https://cdn.babylonjs.com/loaders/babylonjs.loaders.min.js",
   "https://cdn.jsdelivr.net/npm/@babylonjs/loaders@7.54.3/babylonjs.loaders.min.js",
   "https://unpkg.com/@babylonjs/loaders@7.54.3/babylonjs.loaders.min.js"
  ],"外部 3D 模型載入器").catch(err=>console.warn("Optional model loader unavailable; using procedural fallback models.",err));
setStatus("正在建立 3D 世界…");
  await loadScript("./game.js?v=20261218-mobilefix1",30000);
 }catch(e){console.error(e);showFailure(e.message+"。")}
})();
})();