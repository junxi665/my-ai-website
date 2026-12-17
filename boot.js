(()=>{"use strict";
const loading=document.getElementById("loading");
function fail(message){if(loading){loading.classList.remove("hidden");loading.innerHTML='<div class="load-title">霧疫 <span>啟動失敗</span></div><p style="max-width:560px;text-align:center;line-height:1.8;color:#d3ddd3;padding:18px">'+message+'</p><button onclick="location.reload()">重新載入</button><small>請確認網路可連線至遊戲引擎與 3D 資源伺服器。</small>'}}
function loadScript(url){return new Promise((resolve,reject)=>{const s=document.createElement("script");s.src=url;s.async=true;s.onload=()=>resolve(url);s.onerror=()=>{s.remove();reject(new Error("無法載入 "+url))};document.head.appendChild(s)})}
async function loadAny(urls,label){let last;for(const u of urls){try{await loadScript(u);return}catch(e){last=e}}throw new Error(label+" 載入失敗："+(last?last.message:"未知錯誤"))}
window.addEventListener("error",e=>{if(e.message&&/BABYLON|Engine|WebGL|SceneLoader/i.test(e.message))fail("3D 引擎發生錯誤："+e.message)});
window.addEventListener("unhandledrejection",e=>{console.error(e.reason)});
(async()=>{try{
 await loadAny(["https://cdn.babylonjs.com/babylon.js","https://cdn.jsdelivr.net/npm/babylonjs@7.54.3/babylon.js","https://unpkg.com/babylonjs@7.54.3/babylon.js"],"Babylon.js 3D 引擎");
 await loadAny(["https://cdn.babylonjs.com/loaders/babylonjs.loaders.min.js","https://cdn.jsdelivr.net/npm/babylonjs-loaders@7.54.3/babylonjs.loaders.min.js","https://unpkg.com/babylonjs-loaders@7.54.3/babylonjs.loaders.min.js"],"3D 模型載入器");
 await loadScript("./game.js");
 }catch(e){console.error(e);fail(e.message+"。請稍後重新整理。")}})();
})();