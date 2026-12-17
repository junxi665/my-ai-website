(() => {
"use strict";
const canvas=document.getElementById("renderCanvas");let engine;
try{if(!window.BABYLON||!BABYLON.Engine)throw new Error("Babylon.js 引擎尚未載入");engine=new BABYLON.Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true,antialias:true,adaptToDeviceRatio:true});engine.setHardwareScalingLevel(Math.max(1,Math.min(1.5,(window.devicePixelRatio||1)/1.25)));}
catch(e){const panel=document.getElementById("loading");if(panel){panel.classList.remove("hidden");panel.innerHTML='<div class="load-title">霧疫 <span>無法啟動 3D</span></div><p style="max-width:560px;text-align:center;line-height:1.8;padding:18px">'+String(e.message).replace(/[<>]/g,"")+'</p><button onclick="location.reload()">重新載入</button>';}console.error(e);return;}
let scene,camera,player,playerAnimations=[],weaponAnimations=[],weaponRoot=null,weaponFlash=null,weaponReloading=false,creatures=[],loot=[],obstacles=[],keys={},running=false,dead=false,hidden=false,frontierSun=null,frontierShadow=null,rainSystem=null,lightningLight=null,weatherMode=0,weatherTransition=75,lightningTimer=0,safehouseAnchor=null,safehouseFallbackMeshes=[],safehouseMeshes=[],researchFallbackMeshes=[],researchAnchor=null,researchMeshes=[],researchDoorAnimations=[],researchDoorOpen=false,landmarkVisibilityClock=0,safehouseLoadStarted=false,researchLoadStarted=false;
const state={hp:100,stamina:100,inf:0,bandage:0,battery:0,parts:0,ammo:12,magazine:12,food:0,water:0,wood:0,medkits:0,hunger:100,thirst:100,score:0,day:450,near:null,attack:0,ending:null};
const el=id=>document.getElementById(id);
const ATMOS_COLORS={nightFog:new BABYLON.Color3(.075,.105,.13),stormFog:new BABYLON.Color3(.22,.29,.3),dayFog:new BABYLON.Color3(.38,.46,.42),nightSky:new BABYLON.Color4(.025,.04,.055,1),stormSky:new BABYLON.Color4(.19,.25,.27,1),daySky:new BABYLON.Color4(.38,.46,.43,1),nightAmbient:new BABYLON.Color3(.1,.13,.17),dayAmbient:new BABYLON.Color3(.3,.3,.3)};
const STORY_LOGS=[
 "研究日誌 01｜感染不是從外部傳入。第一批病例在地下樣本庫接觸到冷凍組織後出現。受試者仍保有記憶，卻會對聲音產生極端攻擊反應。",
 "撤離記錄 02｜北部林線的撤離車隊沒有抵達檢查站。無線電裡反覆出現同一個人的求救聲，但定位訊號顯示發話者早已死亡。",
 "封鎖協議 03｜研究站主管下令切斷主電源，將樣本庫永久封存。最後一段監控顯示，守衛在門外聽見了自己的聲音。"
];
function mat(name,color,rough=.9,metal=0){const m=new BABYLON.StandardMaterial(name,scene);m.diffuseColor=BABYLON.Color3.FromHexString(color);m.specularColor=new BABYLON.Color3(.12,.12,.12);m.roughness=rough;m.metallic=metal;return m}
function box(name,pos,scale,material){const m=BABYLON.MeshBuilder.CreateBox(name,{width:scale[0],height:scale[1],depth:scale[2]},scene);m.position.set(...pos);m.material=material;return m}
function makeSurfaceTexture(name,base,tones,repeatU=1,repeatV=1,cracks=false){
 const tex=new BABYLON.DynamicTexture(name,{width:512,height:512},scene,false),ctx=tex.getContext();
 ctx.fillStyle=base;ctx.fillRect(0,0,512,512);
 for(let i=0;i<7800;i++){const tone=tones[Math.floor(Math.random()*tones.length)];ctx.globalAlpha=.12+Math.random()*.22;ctx.fillStyle=tone;const w=1+Math.random()*4,h=1+Math.random()*4;ctx.fillRect(Math.random()*512,Math.random()*512,w,h)}
 for(let i=0;i<150;i++){const tone=tones[Math.floor(Math.random()*tones.length)];ctx.globalAlpha=.12;ctx.fillStyle=tone;ctx.beginPath();ctx.ellipse(Math.random()*512,Math.random()*512,5+Math.random()*24,3+Math.random()*14,Math.random()*Math.PI,0,Math.PI*2);ctx.fill()}
 if(cracks){ctx.globalAlpha=.16;ctx.strokeStyle=tones[0];ctx.lineWidth=1;for(let i=0;i<45;i++){let x=Math.random()*512,y=Math.random()*512;ctx.beginPath();ctx.moveTo(x,y);for(let j=0;j<3;j++){x+=(Math.random()-.5)*34;y+=(Math.random()-.5)*24;ctx.lineTo(x,y)}ctx.stroke()}}
 ctx.globalAlpha=1;tex.update(false);tex.wrapU=BABYLON.Texture.WRAP_ADDRESSMODE;tex.wrapV=BABYLON.Texture.WRAP_ADDRESSMODE;tex.uScale=repeatU;tex.vScale=repeatV;return tex;
}
function makeTree(x,z,s=1){const root=new BABYLON.TransformNode("forest tree",scene);root.position.set(x,0,z);root.scaling.set(s,s,s);treeRoots.push({root,scale:s});const trunk=BABYLON.MeshBuilder.CreateCylinder("tree trunk",{height:5*s,diameterTop:.18*s,diameterBottom:.48*s},scene);trunk.parent=root;trunk.position.set(0,2.5*s,0);trunk.material=wood;obstacles.push({x,z,r:.48*s});for(let i=0;i<3;i++){const c=BABYLON.MeshBuilder.CreateCylinder("canopy",{height:3.4*s,diameterTop:0,diameterBottom:3.1*s},scene);c.parent=root;c.position.set(0,(4.1+i*1.1)*s,0);c.material=foliage;}}
let groundMat,wood,foliage,stone,rust,cloth,intelMaterial;const treeRoots=[];
function createPlayer(){const root=new BABYLON.TransformNode("survivor",scene);const body=BABYLON.MeshBuilder.CreateCapsule("body",{height:1.65,radius:.34},scene);body.parent=root;body.position.y=1;body.material=cloth;const head=BABYLON.MeshBuilder.CreateSphere("head",{diameter:.48,segments:16},scene);head.parent=root;head.position.y=2.02;head.material=wood;const pack=box("backpack",[0,0,0],[.58,.7,.3],rust);pack.parent=root;pack.position.set(0,1.15,.34);const legMat=stone;for(let x of [-.17,.17]){const leg=BABYLON.MeshBuilder.CreateCylinder("leg",{height:.75,diameter:.2},scene);leg.parent=root;leg.position.set(x,.42,0);leg.material=legMat}root.position.set(0,0,-7);return root}
function makeMonster(x,z,type=0){const root=new BABYLON.TransformNode("stalker",scene);root.position.set(x,0,z);const skin=mat("wet infected hide "+Math.random(),type?"#333b35":"#4b5147",.42);const dark=mat("wound "+Math.random(),"#171c19",.8);const bone=mat("exposed bone "+Math.random(),"#888b78",.7);
const torso=BABYLON.MeshBuilder.CreateCapsule("elongated torso",{height:2.25,radius:.52},scene);torso.parent=root;torso.position.y=1.48;torso.scaling.set(.8,1.05,.72);torso.material=skin;
const head=BABYLON.MeshBuilder.CreateSphere("deformed skull",{diameter:.78,segments:20},scene);head.parent=root;head.position.set(0,2.75,.18);head.scaling.set(.8,1.15,.75);head.material=skin;
const jaw=BABYLON.MeshBuilder.CreateBox("split jaw",{width:.48,height:.16,depth:.3},scene);jaw.parent=root;jaw.position.set(0,2.42,.45);jaw.material=dark;
for(let side of [-1,1]){const eye=BABYLON.MeshBuilder.CreateSphere("pale eye",{diameter:.12},scene);eye.parent=root;eye.position.set(side*.2,2.79,.49);eye.material=bone;
const arm=BABYLON.MeshBuilder.CreateCapsule("long arm",{height:1.55,radius:.16},scene);arm.parent=root;arm.position.set(side*.57,1.55,.12);arm.rotation.z=side*-.22;arm.material=skin;
const claw=BABYLON.MeshBuilder.CreateCylinder("claw",{height:.55,diameterTop:.025,diameterBottom:.12},scene);claw.parent=root;claw.position.set(side*.67,.67,.2);claw.rotation.z=side*-.3;claw.material=bone;
const leg=BABYLON.MeshBuilder.CreateCapsule("crooked leg",{height:1.05,radius:.2},scene);leg.parent=root;leg.position.set(side*.23,.47,-.03);leg.material=skin;}
const spikes=BABYLON.MeshBuilder.CreateCylinder("spinal growth",{height:1.3,diameterTop:.03,diameterBottom:.34,tessellation:7},scene);spikes.parent=root;spikes.position.set(0,1.6,-.45);spikes.rotation.x=-.3;spikes.material=dark;
const glow=BABYLON.PointLight?new BABYLON.PointLight("eye glint",new BABYLON.Vector3(0,2.8,.8),scene):null;if(glow){glow.parent=root;glow.intensity=.18;glow.range=3;glow.diffuse=new BABYLON.Color3(.65,.15,.1)}
creatures.push({root,type,speed:type===2?1.25:(type===1?.72:1.55),hp:type===2?22:(type===1?9:4),phase:Math.random()*5,attack:0,home:new BABYLON.Vector3(x,0,z),alert:0,boss:type===2,stagger:0});return root}
function createLoot(x,z,type){const root=new BABYLON.TransformNode("supply",scene);root.position.set(x,.35,z);const crate=box("abandoned supply case",[0,0,0],[.72,.55,.55],rust);crate.parent=root;const band=box("crate strap",[0,0,0],[.74,.09,.57],type==="intel"?intelMaterial:stone);band.parent=root;band.position.y=.08;if(type==="intel"){const core=BABYLON.MeshBuilder.CreatePolyhedron("encrypted research core",{type:1,size:.27},scene);core.parent=root;core.position.set(0,.5,0);core.material=intelMaterial}loot.push({root,type,taken:false,logIndex:type==="intel"?loot.filter(l=>l.type==="intel").length:-1})}

function createWreck(x,z){
 const body=box("abandoned van body",[x,1.05,z],[4.8,1.8,2.2],rust);body.rotation.y=.22;
 const cabin=box("van cabin",[x+.55,2.05,z],[2.45,1.15,2.12],stone);cabin.rotation.y=.22;
 for(const side of [-1,1])for(const axle of [-1.45,1.55]){
  const wheel=BABYLON.MeshBuilder.CreateCylinder("van wheel",{height:.28,diameter:1.05,tessellation:16},scene);wheel.rotation.z=Math.PI/2;wheel.position.set(x+axle,.52,z+side*1.08);wheel.material=groundMat;
 }
 const glass=box("broken windshield",[x+.9,2.15,z],[.08,.7,1.75],cloth);glass.rotation.z=-.18;glass.rotation.y=.22;
}
function createFenceLine(x1,z1,x2,z2){
 const count= Math.ceil(Math.hypot(x2-x1,z2-z1)/3),dx=(x2-x1)/count,dz=(z2-z1)/count;
 for(let i=0;i<=count;i++){
  const x=x1+dx*i,z=z1+dz*i;
  const post=box("security fence post",[x,1.25,z],[.16,2.5,.16],rust);
  if(i<count){const rail=box("security fence rail",[x+dx/2,1.65,z+dz/2],[Math.hypot(dx,dz),.1,.1],stone);rail.rotation.y=Math.atan2(-dz,dx);const low=box("security fence rail lower",[x+dx/2,.75,z+dz/2],[Math.hypot(dx,dz),.08,.08],stone);low.rotation.y=Math.atan2(-dz,dx)}
 }
}
function createFloodlight(x,z){
 const pole=BABYLON.MeshBuilder.CreateCylinder("floodlight pole",{height:7,diameter:.16},scene);pole.position.set(x,3.5,z);pole.material=stone;
 const head=box("floodlight housing",[x,7,z],[.8,.3,.55],rust);
 const lamp=new BABYLON.SpotLight("cold floodlight",new BABYLON.Vector3(x,6.8,z),new BABYLON.Vector3(.2,-1,.1),Math.PI/2.6,8,scene);lamp.intensity=.45;lamp.range=26;lamp.diffuse=new BABYLON.Color3(.7,.82,.75);
}

function buildWorldDetail(){
 const concrete=mat("aged concrete detail","#4a514b",.96),metal=mat("oxidized steel","#38413d",.72,.35),glass=mat("dirty glass","#263b3a",.2,.12),puddle=mat("oil-water puddles","#263c3b",.18,.25);
 puddle.alpha=.72;
 // Broken road barriers, reflective posts and drainage channels.
 for(let i=0;i<18;i++){
  const x=-78+i*9;if(Math.abs(x+8)<7)continue;
  const barrier=box("fractured highway barrier",[x,.48,5.1],[3.8,.9,.42],concrete);
  barrier.rotation.y=(i%2?-.025:.025);
  const stripe=box("faded barrier reflector",[x,.62,4.87],[.42,.24,.035],markingMaterial);
  stripe.rotation.y=barrier.rotation.y;
 }
 // Roadside industrial wreckage and abandoned field equipment.
 for(const [x,z,rot] of [[-18,-12,.4],[32,-16,-.8],[-55,8,.2],[62,30,-.4],[7,58,.9]]){
  const drum=BABYLON.MeshBuilder.CreateCylinder("rusted fuel drum",{height:1.05,diameter:.66,tessellation:16},scene);
  drum.position.set(x,.54,z);drum.rotation.z=(rot*.08);drum.material=rust;
  for(let y of [.18,.88]){const ring=BABYLON.MeshBuilder.CreateTorus("drum seam",{diameter:.67,thickness:.035},scene);ring.parent=drum;ring.position.y=y;ring.material=metal}
  const cap=BABYLON.MeshBuilder.CreateCylinder("drum cap",{height:.035,diameter:.16},scene);cap.parent=drum;cap.position.set(.16,.53,0);cap.material=metal;
  obstacles.push({x,z,r:.48});
 }
 // Fallen trunks, roots and broken branches create readable silhouettes.
 for(let i=0;i<22;i++){
  const x=(Math.random()-.5)*145,z=(Math.random()-.5)*145;
  if(Math.abs(x)<15&&Math.abs(z)<18)continue;
  const length=2.4+Math.random()*3.8;
  const log=BABYLON.MeshBuilder.CreateCylinder("fallen pine trunk",{height:length,diameter:.35+Math.random()*.2,tessellation:9},scene);
  log.position.set(x,.28,z);log.rotation.z=Math.PI/2+(Math.random()-.5)*.25;log.rotation.y=Math.random()*Math.PI;log.material=wood;
  if(i%3===0){const branch=BABYLON.MeshBuilder.CreateCylinder("broken branch",{height:1.5,diameter:.12,tessellation:7},scene);branch.parent=log;branch.position.set(.2,.35,.1);branch.rotation.z=.85;branch.material=wood}
 }
 // Shallow reflective puddles and patches of dead grass.
 for(let i=0;i<34;i++){
  const x=(Math.random()-.5)*155,z=(Math.random()-.5)*155;
  if(Math.abs(x)<7&&Math.abs(z)<10)continue;
  const disk=BABYLON.MeshBuilder.CreateDisc("rainwater puddle",{radius:.55+Math.random()*1.4,tessellation:18},scene);
  disk.rotation.x=Math.PI/2;disk.position.set(x,.075,z);disk.scaling.y=.45+Math.random()*.45;disk.material=puddle;
  if(i%2===0){
   for(let j=0;j<3;j++){
    const tuft=BABYLON.MeshBuilder.CreateCylinder("dead grass tuft",{height:.35+Math.random()*.4,diameterTop:.015,diameterBottom:.07,tessellation:5},scene);
    tuft.position.set(x+(Math.random()-.5)*1.4,.2,z+(Math.random()-.5)*1.4);tuft.rotation.z=(Math.random()-.5)*.5;tuft.material=foliage;
   }
  }
 }
 // Utility poles, hanging cables and warning placards along the perimeter.
 for(const [x,z] of [[-62,-18],[-34,-18],[-6,-18],[22,-18],[50,-18]]){
  const pole=BABYLON.MeshBuilder.CreateCylinder("utility pole",{height:8,diameter:.2},scene);pole.position.set(x,4,z);pole.material=wood;
  const arm=box("utility crossarm",[x,7.5,z],[2.2,.14,.16],wood);
  for(const dx of [-.8,.8]){const ins=BABYLON.MeshBuilder.CreateCylinder("ceramic insulator",{height:.35,diameter:.18},scene);ins.position.set(x+dx,7.75,z);ins.material=glass}
  const sign=box("quarantine warning sign",[x,2.8,z+.14],[1.1,.72,.08],rust);sign.rotation.y=.04;
  box("warning sign panel",[x,2.8,z+.09],[.82,.42,.035],cloth);
 }
 // Ruined checkpoint floodlight housings and a collapsed watch post.
 const checkpoint=box("checkpoint concrete plinth",[-25,.3,29],[7,.6,1.5],concrete);
 const gatePost=box("collapsed checkpoint post",[-29,1.3,29],[.28,2.6,.28],metal);gatePost.rotation.z=.16;
 const fallen=box("fallen checkpoint beam",[-27.5,2.2,29],[4.8,.18,.18],metal);fallen.rotation.z=.38;
 for(const [x,z] of [[-30,30],[-22,30],[-30,34],[-22,34]]){
  const lamp=BABYLON.MeshBuilder.CreateSphere("checkpoint signal lamp",{diameter:.18},scene);lamp.position.set(x,2.5,z);lamp.material=glass;
 }
}
let markingMaterial;

function buildSetDressing(){
 const asphalt=mat("wet asphalt","#202825",.96),mark=mat("faded road paint","#8a8e80");asphalt.diffuseTexture=makeSurfaceTexture("asphalt microtexture","#252b29",["#49504c","#151a18","#65706a"],24,1,true);asphalt.diffuseColor=new BABYLON.Color3(1,1,1);
 const road=box("abandoned highway",[0,.035,0],[180,.07,7.5],asphalt);
 for(let x=-82;x<85;x+=12)box("broken road centre line",[x,.08,0],[5,.025,.12],mark);
 createWreck(48,-8);
 createFenceLine(-39,31,-9,31);createFenceLine(-39,31,-39,54);createFenceLine(-9,31,-9,54);
 createFloodlight(-40,28);createFloodlight(-8,28);
 const tower=box("watchtower platform",[16,5,-28],[6,.45,6],wood);box("watchtower cabin",[16,7.2,-28],[3.6,4,3.6],rust);
 for(const x of [13.5,18.5])for(const z of [-30.5,-25.5])box("watchtower support",[x,2.5,z],[.2,5,.2],stone);
 const gen=box("backup generator",[34,.8,20],[2.4,1.6,1.6],rust);gen.rotation.y=.35;
 const tank=BABYLON.MeshBuilder.CreateCylinder("water tank",{height:2.5,diameter:1.8},scene);tank.position.set(25,1.3,30);tank.material=stone;
 for(let i=0;i<18;i++){const x=(Math.random()-.5)*130,z=(Math.random()-.5)*130;if(Math.abs(x)<12&&Math.abs(z)<15)continue;const rock=BABYLON.MeshBuilder.CreateIcoSphere("mossy boulder",{radius:.6+Math.random()*1.5,subdivisions:1},scene);rock.position.set(x,.25,z);rock.scaling.y=.45+Math.random()*.5;rock.material=stone}
}

function buildWorld(){scene=new BABYLON.Scene(engine);scene.clearColor=new BABYLON.Color4(.38,.46,.43,1);scene.fogMode=BABYLON.Scene.FOGMODE_EXP2;scene.fogDensity=.012;scene.fogColor=new BABYLON.Color3(.38,.46,.42);scene.collisionsEnabled=true;
camera=new BABYLON.FollowCamera("follow",new BABYLON.Vector3(0,5,-12),scene);camera.radius=8;camera.heightOffset=3.2;camera.rotationOffset=180;camera.cameraAcceleration=.045;camera.maxCameraSpeed=12;camera.lowerRadiusLimit=5;camera.upperRadiusLimit=11;camera.attachControl(canvas,true);
const hemi=new BABYLON.HemisphericLight("overcast",new BABYLON.Vector3(0,1,0),scene);hemi.intensity=.58;const sun=new BABYLON.DirectionalLight("weak sun",new BABYLON.Vector3(-.4,-1,.3),scene);sun.position.set(-30,55,-20);sun.intensity=.75;
frontierSun=sun;
try{
 const rainTexture=new BABYLON.DynamicTexture("rain-streak",{width:8,height:16},scene,false);
 const rctx=rainTexture.getContext();rctx.clearRect(0,0,8,16);rctx.strokeStyle="rgba(210,225,230,.8)";rctx.lineWidth=1.5;rctx.beginPath();rctx.moveTo(5,1);rctx.lineTo(2,14);rctx.stroke();rainTexture.update();
 rainSystem=new BABYLON.ParticleSystem("frontier rainfall",520,scene);rainSystem.particleTexture=rainTexture;rainSystem.emitter=camera;
 rainSystem.minEmitBox=new BABYLON.Vector3(-22,4,-22);rainSystem.maxEmitBox=new BABYLON.Vector3(22,18,22);
 rainSystem.color1=new BABYLON.Color4(.62,.72,.78,.35);rainSystem.color2=new BABYLON.Color4(.8,.86,.9,.5);rainSystem.colorDead=new BABYLON.Color4(.6,.7,.75,0);
 rainSystem.minSize=.025;rainSystem.maxSize=.07;rainSystem.minLifeTime=.55;rainSystem.maxLifeTime=1.15;rainSystem.emitRate=0;rainSystem.gravity=new BABYLON.Vector3(0,-17,0);
 rainSystem.direction1=new BABYLON.Vector3(-1,-1,0);rainSystem.direction2=new BABYLON.Vector3(1,-1,.3);rainSystem.minEmitPower=5;rainSystem.maxEmitPower=10;rainSystem.updateSpeed=.012;rainSystem.start();
 lightningLight=new BABYLON.PointLight("distant storm flash",new BABYLON.Vector3(0,26,0),scene);lightningLight.diffuse=new BABYLON.Color3(.72,.82,1);lightningLight.intensity=0;lightningLight.range=120;
}catch(weatherError){console.warn("Weather effects unavailable",weatherError)}

groundMat=mat("mud","#343c35");groundMat.diffuseTexture=makeSurfaceTexture("mud and gravel texture","#343b34",["#56604f","#202822","#747362","#414940"],12,12,true);groundMat.diffuseColor=new BABYLON.Color3(1,1,1);wood=mat("weathered wood","#555449");foliage=mat("wet pine","#26372e");stone=mat("concrete","#64675f");rust=mat("rusted metal","#665247",.75,.25);cloth=mat("survivor canvas","#333d39");markingMaterial=mat("reflective hazard paint","#b6a57a",.65);intelMaterial=mat("encrypted archive glow","#4c9da2",.3,.25);intelMaterial.emissiveColor=new BABYLON.Color3(.05,.48,.58);
const ground=BABYLON.MeshBuilder.CreateGround("terrain",{width:180,height:180,subdivisions:50},scene);ground.material=groundMat;ground.checkCollisions=true;
for(let i=0;i<120;i++){let x=(Math.random()-.5)*150,z=(Math.random()-.5)*150;if(Math.abs(x)<9&&Math.abs(z)<12)continue;makeTree(x,z,.7+Math.random()*.8)}
// ruined roadside structures
for(let i=0;i<12;i++){let x=-35+i*7,z=17+Math.sin(i)*4;let b=box("ruined concrete building",[x,2.1,z],[5+Math.random()*3,4+Math.random()*3,5],stone);b.rotation.y=Math.random()*.3;const hole=box("dark broken window",[x,2.6,z-2.53],[1.1,1.3,.05],darkMat());}
function darkMat(){return mat("window darkness","#101714")}
for(let i=0;i<9;i++){let x=(Math.random()-.5)*60,z=10+Math.random()*60;box("road debris",[x,.3,z],[1.8,.4,.9],rust).rotation.y=Math.random()*2}
 buildSetDressing();
 buildWorldDetail();
// safehouse and research station
const cabin=box("safehouse",[28,2,24],[9,4,8],wood);const cabinRoof=box("safehouse roof",[28,4.35,24],[10,.5,9],rust);const cabinDoor=box("door",[28,1,19.94],[1.4,2.2,.12],darkMat());safehouseFallbackMeshes=[cabin,cabinRoof,cabinDoor];const safeLamp=new BABYLON.PointLight("safehouse porch lamp",new BABYLON.Vector3(28,2.4,19),scene);safeLamp.diffuse=new BABYLON.Color3(.9,.68,.34);safeLamp.intensity=.55;safeLamp.range=9;
const lab=box("research station fallback",[-24,2,42],[13,4.2,10],stone);const labRoof=box("lab roof fallback",[-24,4.3,42],[14,.5,11],rust);researchFallbackMeshes=[lab,labRoof];const terminal=box("research terminal",[-24,1.05,35.0],[.9,1.5,.42],rust);const terminalScreen=box("terminal display",[-24,1.35,34.77],[.58,.62,.04],intelMaterial);const terminalLight=new BABYLON.PointLight("research terminal beacon",new BABYLON.Vector3(-24,2.2,35.0),scene);terminalLight.diffuse=new BABYLON.Color3(.18,.72,.9);terminalLight.intensity=.55;terminalLight.range=8;
player=createPlayer();camera.lockedTarget=player;
makeMonster(13,10,0);makeMonster(-17,27,1);makeMonster(38,4,0);makeMonster(-36,-8,1);makeMonster(-48,58,2);makeMonster(64,-48,0);makeMonster(-62,50,0);makeMonster(58,58,1);makeMonster(-58,-52,0);makeMonster(2,72,1);
createLoot(5,-2,"bandage");createLoot(-8,12,"battery");createLoot(22,17,"parts");createLoot(-29,35,"battery");createLoot(34,28,"bandage");createLoot(0,42,"parts");createLoot(-12,-18,"food");createLoot(17,-24,"water");createLoot(43,12,"food");createLoot(-42,18,"water");createLoot(31,42,"wood");createLoot(-8,-38,"wood");createLoot(54,42,"filter");createLoot(16,-34,"battery");createLoot(20,-35,"parts");createLoot(-56,-24,"filter");createLoot(8,62,"flare");createLoot(-48,4,"medkit");createLoot(-34,8,"intel");createLoot(30,35,"intel");createLoot(-18,54,"intel");addAmmoCrates();
const traderSign=box("research outpost trader sign",[-18,1.1,34],[1.1,2.2,.12],rust);const traderBeacon=new BABYLON.PointLight("outpost trader beacon",new BABYLON.Vector3(-18,2.5,34),scene);traderBeacon.diffuse=new BABYLON.Color3(.3,.85,.6);traderBeacon.intensity=.45;traderBeacon.range=10;
 const relay=box("emergency radio relay",[16,1.2,-28],[.7,2.4,.7],rust);const relayLamp=new BABYLON.PointLight("radio relay beacon",new BABYLON.Vector3(16,2.8,-28),scene);relayLamp.diffuse=new BABYLON.Color3(.2,.7,.95);relayLamp.intensity=.35;relayLamp.range=8;
 try{if(!/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)){frontierShadow=new BABYLON.ShadowGenerator(1024,sun);frontierShadow.useBlurExponentialShadowMap=true;frontierShadow.blurKernel=16;frontierShadow.addShadowCaster(player.getChildMeshes()[0]);}}catch(shadowError){frontierShadow=null;console.warn("Shadow map unavailable; continuing without real-time shadows.",shadowError);}
 try{postPipeline=new BABYLON.DefaultRenderingPipeline("frontier-cinematic",true,scene,[camera]);postPipeline.fxaaEnabled=true;postPipeline.bloomEnabled=true;postPipeline.bloomThreshold=.82;postPipeline.bloomWeight=.16;postPipeline.bloomKernel=48;postPipeline.imageProcessingEnabled=true;postPipeline.imageProcessing.contrast=1.12;postPipeline.imageProcessing.exposure=1.05;postPipeline.chromaticAberrationEnabled=true;postPipeline.chromaticAberration.aberrationAmount=2;postPipeline.grainEnabled=true;postPipeline.grain.intensity=8;postPipeline.grain.animated=true;}catch(e){console.warn("Optional post processing unavailable",e)}
 flashlight=new BABYLON.SpotLight("survivor flashlight",new BABYLON.Vector3(0,1.8,0),new BABYLON.Vector3(0,-.08,1),Math.PI/5,10,scene);flashlight.parent=player;flashlight.position.set(0,1.75,.2);flashlight.intensity=0;flashlight.range=34;flashlight.diffuse=new BABYLON.Color3(.78,.88,1);weaponFlash=new BABYLON.PointLight("weapon muzzle flash",new BABYLON.Vector3(.34,1.22,1.05),scene);weaponFlash.parent=player;weaponFlash.intensity=0;weaponFlash.range=7;weaponFlash.diffuse=new BABYLON.Color3(1,.58,.22);
}

function renderJournal(){const host=el("journalEntries");if(!host)return;host.innerHTML=state.journal.length?state.journal.map((entry,i)=>"<article><b>檔案 "+String(i+1).padStart(2,"0")+"</b><p>"+entry+"</p></article>").join(""):"<p>尚未回收研究檔案。探索隔離區內發出微弱藍光的補給箱。</p>"}
function weaponAnimation(name){return weaponAnimations.find(a=>a.name.toLowerCase().includes(name))}
function animateWeaponReload(){
 const magOut=weaponAnimation("magazine-open"),magIn=weaponAnimation("magazine-close"),boltBack=weaponAnimation("bolt-open"),boltForward=weaponAnimation("bolt-close");
 const play=g=>{if(g){g.stop();g.start(false)}};
 play(magOut);setTimeout(()=>{play(magIn);play(boltBack)},260);setTimeout(()=>play(boltForward),520);
}
function animateWeaponShot(){
 const back=weaponAnimation("bolt-open"),forward=weaponAnimation("bolt-close");
 if(back){back.stop();back.start(false);setTimeout(()=>{if(forward){forward.stop();forward.start(false)}},75)}
}
function reloadWeapon(){
 if(!running||dead||weaponReloading)return;
 if(state.magazine>=12){notify("彈匣已滿");return}
 if(state.ammo<=0){notify("沒有備用彈藥");return}
 const amount=Math.min(12-state.magazine,state.ammo);state.magazine+=amount;state.ammo-=amount;weaponReloading=true;setTimeout(()=>weaponReloading=false,650);animateWeaponReload();
 sound("craft");notify("裝填完成："+amount+" 發");renderHud();saveGame(true);
}

let noticeTimer;function notify(t){sound("alert");el("notice").textContent=t;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el("notice").textContent="",2300)}



function endGame(){dead=true;el("gameover").classList.remove("hidden")}
const input={x:0,y:0};function setupControls(){const stick=el("stick"),nub=el("nub");let active=false,cx=0,cy=0;function set(e){const p=e.touches?e.touches[0]:e;const dx=p.clientX-cx,dy=p.clientY-cy,r=36,len=Math.hypot(dx,dy),k=Math.min(1,r/(len||1));input.x=dx*k/r;input.y=-dy*k/r;nub.style.transform="translate("+dx*k+"px,"+dy*k+"px)"}stick.addEventListener("pointerdown",e=>{active=true;stick.setPointerCapture(e.pointerId);const r=stick.getBoundingClientRect();cx=r.left+r.width/2;cy=r.top+r.height/2;set(e)});stick.addEventListener("pointermove",e=>{if(active)set(e)});const stop=()=>{active=false;input.x=input.y=0;nub.style.transform=""};stick.addEventListener("pointerup",stop);stick.addEventListener("pointercancel",stop);
el("runBtn").onpointerdown=()=>keys.run=true;el("runBtn").onpointerup=()=>keys.run=false;el("runBtn").onpointerleave=()=>keys.run=false;el("runBtn").onpointercancel=()=>keys.run=false;el("hitBtn").onclick=attack;el("reloadBtn").onclick=reloadWeapon;el("useBtn").onclick=interact;el("hideBtn").onclick=hide;el("shootBtn").onclick=fireWeapon;el("mapBtn").onclick=()=>{buildTacticalMap();el("mapPanel").classList.remove("hidden");drawTacticalMap()};el("fullBtn").onclick=()=>{const root=el("game");if(!document.fullscreenElement){if(root.requestFullscreen)root.requestFullscreen().catch(()=>{});}else if(document.exitFullscreen)document.exitFullscreen().catch(()=>{});};
 el("dodgeBtn").onpointerdown=dodge;el("lightBtn").onclick=toggleFlashlight;el("retry").onclick=()=>{try{localStorage.removeItem("lostFrontierSave")}catch(e){}location.reload()};el("victoryRetry").onclick=()=>{try{localStorage.removeItem("lostFrontierSave")}catch(e){}location.reload()};
canvas.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse")canvas.setPointerCapture(e.pointerId)});window.addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="ShiftLeft")keys.run=true;if(e.code==="KeyE")interact();if(e.code==="Space")attack();if(e.code==="KeyF")fireWeapon();if(e.code==="KeyR")reloadWeapon();if(e.code==="KeyH")hide();if(e.code==="KeyQ")dodge();if(e.code==="KeyG")toggleFlashlight()});window.addEventListener("keyup",e=>{keys[e.code]=false;if(e.code==="ShiftLeft")keys.run=false});}

// ===== FULL SURVIVAL SYSTEM LAYER =====
Object.assign(state,{hunger:100,thirst:100,ammo:12,medkits:0,wood:0,food:0,water:0,dayCount:17,quest:0,score:0});
let lastSave=0, lastSurvivalTick=0, lastAttackAt=0, mapOpen=false;

function useFilter(){if(state.filters<1){notify("沒有備用濾毒芯");return}state.filters--;state.inf=Math.max(0,state.inf-35);notify("濾毒芯更換完成：感染 -35");renderHud();saveGame(true)}
function throwFlare(){if(!running||state.flares<1){notify("沒有信號彈");return}state.flares--;const flare=BABYLON.MeshBuilder.CreateSphere("burning signal flare",{diameter:.22},scene);flare.position.copyFrom(player.position);flare.position.y=1.3;const fm=mat("flare glow "+Date.now(),"#ff6b32",.3);flare.material=fm;const light=new BABYLON.PointLight("flare light",flare.position,scene);light.diffuse=new BABYLON.Color3(1,.18,.04);light.intensity=3.2;light.range=20;const lurePoint=flare.position.clone();creatures.forEach(c=>{if(c.hp<=0)return;if(BABYLON.Vector3.Distance(c.root.position,lurePoint)<32){c.lurePos=lurePoint.clone();c.luredUntil=performance.now()+12000;c.alert=1}});setTimeout(()=>{flare.dispose();light.dispose();fm.dispose()},12000);notify("信號彈已點燃：附近感染體被吸引");renderHud();saveGame(true)}
function buyPerk(key,label){if(state.skillPoints<1){notify("沒有技能點：擊殺感染體與完成探索可獲得經驗");return}if(state[key]>=5){notify("此技能已達最高等級");return}state.skillPoints--;state[key]++;if(key==="perkVitality")state.hp=Math.min(100,state.hp+8);if(key==="perkStamina")state.stamina=100;notify(label+"提升至 "+state[key]+" 級");renderHud();saveGame(true)}
function awardXP(amount,reason){state.xp+=amount;let need=100+(state.level-1)*65;while(state.xp>=need){state.xp-=need;state.level++;state.skillPoints++;state.hp=Math.min(100,state.hp+10);state.stamina=100;notify("倖存者升級！等級 "+state.level+"，獲得技能點 +1");need=100+(state.level-1)*65}if(reason)console.info("XP",amount,reason);renderHud();saveGame(true)}

function saveGame(force=false){
 const now=Date.now();if(!force&&now-lastSave<12000)return;lastSave=now;
 try{localStorage.setItem("lostFrontierSave",JSON.stringify({hp:state.hp,stamina:state.stamina,inf:state.inf,bandage:state.bandage,battery:state.battery,parts:state.parts,hunger:state.hunger,thirst:state.thirst,ammo:state.ammo,magazine:state.magazine,medkits:state.medkits,wood:state.wood,food:state.food,water:state.water,day:state.day,dayCount:state.dayCount,player:player?{x:player.position.x,z:player.position.z}:null,quest:state.quest,level:state.level,xp:state.xp,skillPoints:state.skillPoints,perkDamage:state.perkDamage,perkVitality:state.perkVitality,perkStamina:state.perkStamina,perkStealth:state.perkStealth,kills:state.kills,filters:state.filters,flares:state.flares,radioDone:state.radioDone,campTrades:state.campTrades||0,intel:state.intel||0,journal:state.journal||[],ending:state.ending||null,creatures:creatures.map(c=>({hp:c.hp,enraged:!!c.enraged})),loot:loot.map(l=>l.taken)}));}catch(e){console.warn("Save unavailable",e)}
}
function loadGame(){
 try{const s=JSON.parse(localStorage.getItem("lostFrontierSave")||"null");if(!s)return;for(const k of ["hp","stamina","inf","bandage","battery","parts","hunger","thirst","ammo","magazine","medkits","wood","food","water","day","dayCount","quest","level","xp","skillPoints","perkDamage","perkVitality","perkStamina","perkStealth","kills","filters","flares","radioDone","campTrades","intel","ending"])if(Number.isFinite(s[k]))state[k]=s[k];if(s.player&&player)player.position.set(BABYLON.Scalar.Clamp(s.player.x,-78,78),0,BABYLON.Scalar.Clamp(s.player.z,-78,78));if(Array.isArray(s.journal))state.journal=s.journal.filter(x=>typeof x==="string").slice(0,STORY_LOGS.length);if(s.ending==="upload"||s.ending==="destroy")state.ending=s.ending;if(Array.isArray(s.creatures))s.creatures.forEach((saved,i)=>{const c=creatures[i];if(!c||!saved)return;if(Number.isFinite(saved.hp)){c.hp=Math.max(0,Math.min(c.boss?22:c.type===1?9:4,saved.hp));if(c.hp<=0&&c.root&&!c.root.isDisposed())c.root.dispose()}if(saved.enraged&&!c.enraged){c.enraged=true;c.speed*=1.42}});if(Array.isArray(s.loot))s.loot.forEach((taken,i)=>{if(taken&&loot[i]){loot[i].taken=true;loot[i].root.getChildMeshes().forEach(m=>m.dispose());loot[i].root.dispose()}});}catch(e){console.warn("Save data invalid",e)}
}

function updateLandmarkVisibility(){
 if(!player)return;
 const safeDistance=BABYLON.Vector3.DistanceSquared(player.position,new BABYLON.Vector3(28,0,24));if(!safehouseLoadStarted&&safeDistance<35*35){safehouseLoadStarted=true;loadSafehouseScene()}
 const safeShow=!!safehouseAnchor&&safeDistance<30*30;for(const mesh of safehouseMeshes)mesh.isVisible=safeShow;
 const labDistance=BABYLON.Vector3.DistanceSquared(player.position,new BABYLON.Vector3(-24,0,42));if(!researchLoadStarted&&labDistance<48*48){researchLoadStarted=true;loadResearchOutpost()}
 const labShow=!!researchAnchor&&labDistance<38*38;for(const mesh of researchMeshes)mesh.isVisible=labShow;
 if(researchAnchor&&!researchDoorOpen&&BABYLON.Vector3.DistanceSquared(player.position,new BABYLON.Vector3(-24,0,35))<13*13){const door=researchDoorAnimations.find(a=>/open/i.test(a.name));if(door)door.start(false);researchDoorOpen=true}
}


function attack(){
 if(!running||dead)return;const now=performance.now();if(now-lastAttackAt<650)return;if(state.stamina<7){notify("體力不足，無法攻擊");return}lastAttackAt=now;state.stamina=Math.max(0,state.stamina-Math.max(3,7-state.perkStamina*.8));
 let target=null,dist=2.8;for(const c of creatures){if(c.hp<=0)continue;const d=BABYLON.Vector3.Distance(c.root.position,player.position);if(d<dist){dist=d;target=c}}
 if(target){sound("hit");target.hp-=1+state.perkDamage*.35;target.stagger=Math.max(target.stagger||0,.22);target.root.scaling.set(.9,.94,.9);setTimeout(()=>{if(target.root&&!target.root.isDisposed())target.root.scaling.set(1,1,1)},120);if(target.hp<=0){target.root.getChildMeshes().forEach(m=>m.dispose());target.root.dispose();state.parts+=target.boss?3:1;if(target.boss){state.battery++;state.medkits++}state.score+=100;state.kills++;awardXP(target.boss?260:45,"melee kill");notify("感染體已被擊倒：+100 分")}else notify("攻擊命中！感染體仍有威脅")}else notify("距離太遠，攻擊落空");renderHud();
}

function dodge(){const cost=Math.max(10,18-state.perkStamina*1.6);if(!running||dead||dodgeCooldown>0||state.stamina<cost)return;const forward=new BABYLON.Vector3(Math.sin(player.rotation.y),0,Math.cos(player.rotation.y));player.position.addInPlace(forward.scale(-2.8));state.stamina-=cost;invulnerableUntil=performance.now()+520;dodgeCooldown=1.15;sound("dodge");notify("快速翻滾：短暫無敵")}
function toggleFlashlight(){if(!running)return;flashlightOn=!flashlightOn;if(flashlight)flashlight.intensity=flashlightOn?2.1:0;el("lightBtn").textContent=flashlightOn?"關閉手電筒":"手電筒";sound("pickup");}


// ===== QUEST, FIREARM, WORLD EVENTS & ACCESSIBILITY PASS =====
Object.assign(state,{quest:0,shots:0,dayCount:17,level:1,xp:0,skillPoints:0,perkDamage:0,perkVitality:0,perkStamina:0,perkStealth:0,kills:0,noise:0,filters:0,flares:0,radioDone:0,campTrades:0,intel:0,journal:[]});
let flashUntil=0,invulnerableUntil=0,dodgeCooldown=0,flashlight=null,flashlightOn=false,postPipeline=null;

function updateAtmosphere(dt,h){
 weatherTransition-=dt;
 if(weatherTransition<=0){weatherMode=Math.random()<.42?0:(Math.random()<.72?1:2);weatherTransition=95+Math.random()*100;notify(weatherMode===0?"雨勢逐漸停歇。":weatherMode===1?"冷雨開始落下，視線受到影響。":"雷暴逼近：請尋找遮蔽物。")}
 const night=h<6||h>19;
 const dayFactor=night?.16:(h<8?.42:(h>17?.34:.78));
 if(frontierSun){frontierSun.intensity=dayFactor*(weatherMode===2?.42:weatherMode===1?.68:1);frontierSun.position.set(-30,55,-20);const angle=(h/24)*Math.PI*2;frontierSun.direction.set(-Math.cos(angle)*.32,-Math.max(.16,Math.sin(angle)),Math.sin(angle)*.22)}
 if(rainSystem){rainSystem.emitRate=weatherMode===0?0:qualityMode==="performance"?120:qualityMode==="quality"?520:300;rainSystem.updateSpeed=weatherMode===2?.018:.012}
 if(scene){scene.fogDensity=(night?.022:.012)+(weatherMode===2?.008:weatherMode===1?.003:0);scene.fogColor=night?ATMOS_COLORS.nightFog:(weatherMode===2?ATMOS_COLORS.stormFog:ATMOS_COLORS.dayFog);scene.clearColor=night?ATMOS_COLORS.nightSky:(weatherMode===2?ATMOS_COLORS.stormSky:ATMOS_COLORS.daySky);scene.ambientColor=night?ATMOS_COLORS.nightAmbient:ATMOS_COLORS.dayAmbient}
 lightningTimer-=dt;
 if(weatherMode===2&&lightningLight&&lightningTimer<=0){lightningTimer=7+Math.random()*13;if(Math.random()<.35){lightningLight.position.set(player.position.x+(Math.random()-.5)*75,24,player.position.z+(Math.random()-.5)*75);lightningLight.intensity=5+Math.random()*5;setTimeout(()=>{if(lightningLight)lightningLight.intensity=0},95)}}
}

function questCheck(){
 const foodWater=state.food>=2&&state.water>=2;
 if(state.quest===0&&foodWater){state.quest=1;awardXP(80,"supply objective");notify("補給已足夠。前往東側安全屋。");saveGame(true)}
 if(state.quest===1&&BABYLON.Vector3.Distance(player.position,new BABYLON.Vector3(28,0,24))<8){
  state.quest=2;awardXP(120,"safehouse reached");state.hp=Math.min(100,state.hp+20);state.stamina=100;notify("安全屋已抵達。生命與體力恢復。新目標：調查西側研究站。");saveGame(true)
 }
}
function applyEnding(choice,persist=true){
 const full=state.intel>=3,heading=el("victoryTitle"),body=el("endingText"),choices=el("endingChoices");
 if(choice==="upload"){
  if(heading)heading.textContent="結局：真相傳送";
  if(body)body.textContent=full?"完整研究檔案已送達全球緊急網路。各地倖存者終於知道感染源頭與撤離背叛，隔離區外的救援訊號開始回應。":"你將殘存資料送上緊急網路。世界收到警告，但缺失的檔案讓真相仍有空白。";
 }else{
  if(heading)heading.textContent="結局：永久封存";
  if(body)body.textContent=full?"你使用完整檔案定位所有樣本，摧毀地下庫並切斷感染鏈。真相被封存，倖存者獲得新的開始。":"你摧毀了現存樣本與研究站。感染暫時受控，但缺失檔案留下無法解答的疑問。";
 }
 if(choices)choices.classList.add("hidden");state.ending=choice;if(persist)saveGame(true);
}
function finishCampaign(){
 if(state.quest!==2)return;
 const bossAlive=creatures.some(c=>c.boss&&c.hp>0);
 if(BABYLON.Vector3.Distance(player.position,new BABYLON.Vector3(-24,0,42))>10){notify("距離研究站終端太遠。");return}
 if(state.battery<2||state.parts<3){notify("終端啟動失敗：需要電池×2與零件×3。");return}
 if(bossAlive){notify("重型感染體仍在活動。先清除研究站守衛。");return}
 state.quest=3;state.ending=null;awardXP(250,"campaign complete");saveGame(true);
 const v=el("victory");if(v){const p=el("endingText");if(p)p.textContent=state.intel>=3?"三份研究檔案已完整回收。你掌握了感染源頭與撤離背叛的真相。現在決定資料的去向。":"研究站資料已回收，但部分檔案仍然缺失。你必須決定如何處理現有樣本與資料。";const choices=el("endingChoices");if(choices)choices.classList.remove("hidden");v.classList.remove("hidden")}running=false;
}
function fireWeapon(){
 if(!running||dead||state.quest===3)return;
 const now=performance.now();if(now-lastAttackAt<430)return;
 if(weaponReloading){notify("裝填中…");return}if(state.magazine<=0){notify("彈匣已空：按 R 或點擊裝填");return}
 lastAttackAt=now;state.magazine--;state.shots++;
 let target=null,best=34;
 const origin=player.position.add(new BABYLON.Vector3(0,1.5,0));
 const forward=new BABYLON.Vector3(Math.sin(camera.rotation.y),0,Math.cos(camera.rotation.y));
 for(const c of creatures){if(c.hp<=0)continue;const delta=c.root.position.add(new BABYLON.Vector3(0,1.4,0)).subtract(origin);const d=delta.length();if(d>best)continue;delta.normalize();const dot=BABYLON.Vector3.Dot(forward,delta);if(dot>.91){best=d;target=c}}
 const tracerEnd=target?target.root.position.add(new BABYLON.Vector3(0,1.4,0)):origin.add(forward.scale(34));const tracer=BABYLON.MeshBuilder.CreateLines("rifle tracer",{points:[origin,tracerEnd]},scene);tracer.color=new BABYLON.Color3(1,.68,.32);tracer.isPickable=false;setTimeout(()=>tracer.dispose(),75);sound("shot");animateWeaponShot();if(weaponFlash){weaponFlash.intensity=3.2;setTimeout(()=>{if(weaponFlash)weaponFlash.intensity=0},55)}
 if(target){target.hp-=2+state.perkDamage*.55;target.stagger=Math.max(target.stagger||0,.16);target.root.scaling.set(.92,.95,.92);setTimeout(()=>{if(target.root&&!target.root.isDisposed())target.root.scaling.set(1,1,1)},110);if(target.hp<=0){target.root.getChildMeshes().forEach(m=>m.dispose());target.root.dispose();state.parts+=target.boss?3:1;if(target.boss){state.battery++;state.medkits++}state.score+=150;state.kills++;awardXP(target.boss?300:55,"ranged kill");notify("遠距離命中：感染體倒下 +150")}else notify("命中目標！")}
 else notify("槍聲在霧中迴盪，未命中目標。");
 renderHud();saveGame(true);
}
function renderHud(){
 for(const [id,v] of [["hp",state.hp],["stamina",state.stamina],["infection",state.inf],["hunger",state.hunger],["thirst",state.thirst]]){const n=el(id);if(n)n.style.width=Math.max(0,Math.min(100,v))+"%"}
 const items=el("items");if(items)items.textContent="繃帶 "+state.bandage+" · 電池 "+state.battery+" · 零件 "+state.parts+" · 彈匣 "+state.magazine+"/12 · 備彈 "+state.ammo+" · 檔案 "+(state.intel||0)+"/3";const journalBtn=el("journalBtn");if(journalBtn)journalBtn.textContent="研究日誌（"+(state.intel||0)+"/3）";
 for(const [id,v] of [["foodCount",state.food],["waterCount",state.water],["medCount",state.medkits],["ammoCount",state.ammo],["woodCount",state.wood],["partCount",state.parts],["filterCount",state.filters],["flareCount",state.flares]]){const n=el(id);if(n)n.textContent=v}
 const boss=creatures.find(c=>c.boss&&c.hp>0);const bossHud=el("bossHud");if(bossHud){const visible=!!boss&&BABYLON.Vector3.Distance(boss.root.position,player.position)<38;bossHud.classList.toggle("hidden",!visible);const bar=el("bossHp");if(bar)bar.style.width=visible?Math.max(0,boss.hp/22*100)+"%":"0%";bossHud.classList.toggle("enraged",!!boss&&boss.enraged)}
 const use=el("useBtn");if(use){use.textContent=state.near?.kind==="radio"?"修復中繼站":state.near?.kind==="terminal"?"啟動終端":state.near?.kind==="purifier"?"淨化飲水":state.near?.kind==="safehouse"?"安全屋休整":state.near?.kind==="trader"?"交易":state.near?.kind==="monster"?"近距離攻擊":state.near?.kind==="loot"?(state.near.obj.type==="intel"?"回收檔案":"拾取物資"):"互動";use.disabled=!state.near;use.style.opacity=state.near?"1":".62"}
 const hp=el("hp");if(hp)hp.style.background=state.hp<30?"#c75f57":"";
 const infection=el("infection");if(infection)infection.style.background=state.inf>75?"#c75f57":"";
}
function update(dt){
 if(!running||dead)return;
 const forward=new BABYLON.Vector3(Math.sin(camera.rotation.y),0,Math.cos(camera.rotation.y));
 const right=new BABYLON.Vector3(forward.z,0,-forward.x);
 const keyX=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);const keyY=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);let move=forward.scale(input.y+keyY).add(right.scale(input.x+keyX));if(move.length()>1)move.normalize();
 const sprint=keys.run&&state.stamina>1&&move.length()>.1,speed=sprint?6.1:3.15;
 const staminaDrain=21*(1-state.perkStamina*.12),staminaRegen=10+state.perkStamina*2.5;if(sprint)state.stamina=Math.max(0,state.stamina-staminaDrain*dt);else state.stamina=Math.min(100,state.stamina+staminaRegen*dt);
 const next=player.position.add(move.scale(speed*dt));
 const blocked=[[28,24,5.2,4.8]];if(!researchDoorOpen)blocked.push([-24,42,7.8,6.8]);
 let canMove=true;for(const b of blocked){if(Math.abs(next.x-b[0])<b[2]&&Math.abs(next.z-b[1])<b[3])canMove=false}
 if(canMove){player.position.x=BABYLON.Scalar.Clamp(next.x,-78,78);player.position.z=BABYLON.Scalar.Clamp(next.z,-78,78)}
 if(move.length()>.05){player.rotation.y=Math.atan2(move.x,move.z);player.position.y=Math.abs(Math.sin(performance.now()*.012))*.025;playAnim(playerAnimations,sprint?"Run":"Walk")}else playAnim(playerAnimations,"Idle")
 camera.target=player.position.add(new BABYLON.Vector3(0,1.2,0));
  landmarkVisibilityClock+=dt;if(landmarkVisibilityClock>.55){landmarkVisibilityClock=0;updateLandmarkVisibility()}
 state.near=null;let nearest=999;
 for(const c of creatures){if(c.hp<=0)continue;if(c.boss&&c.hp<=11&&!c.enraged){c.enraged=true;c.speed*=1.42;c.attack=0;notify("重型感染體進入狂暴狀態！");sound("alert")}const d=BABYLON.Vector3.Distance(c.root.position,player.position);c.phase+=dt*5;c.root.position.y=Math.sin(c.phase)*.035;const stunned=c.stagger>0;if(stunned)c.stagger=Math.max(0,c.stagger-dt);
  const lured=!!c.lurePos&&c.luredUntil>performance.now()&&BABYLON.Vector3.DistanceSquared(c.root.position,c.lurePos)<32*32;
  if(lured&&!stunned){const lureDir=c.lurePos.subtract(c.root.position);lureDir.y=0;if(lureDir.length()>1.4){lureDir.normalize();c.root.position.addInPlace(lureDir.scale(c.speed*1.25*dt));c.root.rotation.y=Math.atan2(lureDir.x,lureDir.z);if(c.visualAnimations){const walk=c.visualAnimations.find(a=>/walk|arm-swing/i.test(a.name));if(walk&&!walk.isPlaying){c.visualAnimations.forEach(a=>a.stop());walk.start(true)}}}else c.luredUntil=0}
  else if(!stunned&&d<(hidden?8:Math.max(10,30-state.perkStealth*3))){c.alert=Math.min(1,c.alert+dt*1.8);const dir=player.position.subtract(c.root.position);dir.y=0;dir.normalize();c.root.rotation.y=Math.atan2(dir.x,dir.z);if(d>1.8){c.root.position.addInPlace(dir.scale(c.speed*dt*(d>14?.72:1)));if(c.visualAnimations){const w=c.visualAnimations.find(a=>/walk|arm-swing/i.test(a.name));if(w&&!w.isPlaying){c.visualAnimations.forEach(a=>a.stop());w.start(true)}}}else{c.attack=(c.attack||0)-dt;if(c.attack<=0){c.attack=1.35;if(c.visualAnimations){const a=c.visualAnimations.find(g=>/attack|bite/i.test(g.name));if(a){c.visualAnimations.forEach(g=>g.stop());a.start(false,1,a.from,a.to)}}if(performance.now()>invulnerableUntil){state.hp=Math.max(0,state.hp-((c.boss?(c.enraged?24:17):c.type===1?15:9)-state.perkVitality*1.2));state.inf=Math.min(100,state.inf+(c.boss?5:c.type===1?4:2.5));notify("感染體撲向你！")}else{notify("你閃避了感染體攻擊！")}if(state.hp<=0)endGame()}}}
  if(!lured&&d>=(hidden?8:30)){const patrol=c.home.add(new BABYLON.Vector3(Math.sin(c.phase*.16)*4,0,Math.cos(c.phase*.13)*4));const pd=patrol.subtract(c.root.position);pd.y=0;if(pd.length()>.4){pd.normalize();c.root.position.addInPlace(pd.scale(c.speed*.24*dt));c.root.rotation.y=Math.atan2(pd.x,pd.z);if(c.visualAnimations){const idle=c.visualAnimations.find(a=>/idle/i.test(a.name));if(idle&&!idle.isPlaying){c.visualAnimations.forEach(a=>a.stop());idle.start(true)}}}}if(d<3.1&&d<nearest){nearest=d;state.near={kind:"monster",obj:c}}
 }
 for(const l of loot){if(l.taken)continue;const d=BABYLON.Vector3.Distance(l.root.position,player.position);if(d<2.8&&d<nearest){nearest=d;state.near={kind:"loot",obj:l}}}
  if(!state.radioDone){const rd=BABYLON.Vector3.Distance(player.position,new BABYLON.Vector3(16,0,-28));if(rd<3.2&&rd<nearest){nearest=rd;state.near={kind:"radio"}}}
  const traderDistance=BABYLON.Vector3.Distance(player.position,new BABYLON.Vector3(-18,0,34));if(traderDistance<3.4&&traderDistance<nearest){nearest=traderDistance;state.near={kind:"trader"}}
  const safeDistance=BABYLON.Vector3.Distance(player.position,new BABYLON.Vector3(28,0,19));if(safeDistance<5.4&&safeDistance<nearest){nearest=safeDistance;state.near={kind:"safehouse"}}
  const purifierDistance=BABYLON.Vector3.Distance(player.position,new BABYLON.Vector3(31.2,0,22.4));if(purifierDistance<3.4&&purifierDistance<nearest){nearest=purifierDistance;state.near={kind:"purifier"}}
  const terminalDistance=BABYLON.Vector3.Distance(player.position,new BABYLON.Vector3(-24,0,35));if(state.quest===2&&terminalDistance<3.8&&terminalDistance<nearest){nearest=terminalDistance;state.near={kind:"terminal"}}
 state.day=(state.day+dt*1.15)%1440;const h=Math.floor(state.day/60),m=Math.floor(state.day%60);
 el("clock").textContent=String(h).padStart(2,"0")+":"+String(m).padStart(2,"0");
 const night=h<6||h>19;
 dodgeCooldown=Math.max(0,dodgeCooldown-dt);updateAtmosphere(dt,h);if(postPipeline&&postPipeline.chromaticAberration){postPipeline.chromaticAberration.aberrationAmount=state.inf>70?Math.min(18,2+(state.inf-70)*.45):2;}
  const tick=performance.now();if(tick-lastSurvivalTick>1000){lastSurvivalTick=tick;state.hunger=Math.max(0,state.hunger-.12);state.thirst=Math.max(0,state.thirst-.2);if(state.hunger<=0)state.hp=Math.max(0,state.hp-.6);if(state.thirst<=0)state.hp=Math.max(0,state.hp-1);if(state.inf>75)state.hp=Math.max(0,state.hp-.15);if(state.hp<=0)endGame();saveGame()}
 const obj=el("objective");
 if(obj)obj.textContent=state.quest===0?"任務 1/3：收集至少 2 份食物與 2 瓶飲水。":state.quest===1?"任務 2/3：前往東側座標安全屋（地圖右側）。":state.quest===2?"任務 3/3：到西側研究站，並備妥電池×2、零件×3。":"隔離區調查完成。";
 questCheck();objectiveLabel();drawTacticalMap();renderHud();
}
function interact(){
 if(!state.near){notify("附近沒有可拾取的物資");return}
 if(state.near.kind==="loot"){const l=state.near.obj;l.taken=true;l.root.getChildMeshes().forEach(m=>m.dispose());l.root.dispose();
  const pool={bandage:()=>state.bandage++,battery:()=>state.battery++,parts:()=>state.parts++,food:()=>state.food++,water:()=>state.water++,wood:()=>state.wood++,ammo:()=>state.ammo+=8,filter:()=>state.filters++,flare:()=>state.flares++,medkit:()=>state.medkits++,intel:()=>{}};(pool[l.type]||pool.parts)();if(l.type==="intel"){const entry=STORY_LOGS[l.logIndex];if(entry&&!state.journal.includes(entry)){state.journal.push(entry);state.intel=state.journal.length;awardXP(70,"research archive");notify("已回收研究檔案："+state.intel+"/3")}else notify("這份研究檔案已讀取。")}
  if(l.type!=="intel")notify("已收集："+({bandage:"繃帶",battery:"電池",parts:"機械零件",food:"口糧",water:"飲用水",wood:"木材",ammo:"彈藥",filter:"濾毒芯",flare:"信號彈",medkit:"急救包"}[l.type]||"物資"));state.near=null;renderHud();saveGame(true)}
 else if(state.near.kind==="monster")attack();
 else if(state.near.kind==="purifier"){if(state.parts<1){notify("淨水器需要機械零件×1");return}state.parts--;state.water+=2;state.inf=Math.max(0,state.inf-4);awardXP(25,"water purification");notify("淨水完成：飲用水 +2，感染 -4");renderHud();saveGame(true);state.near=null;}
 else if(state.near.kind==="safehouse"){state.hp=Math.min(100,state.hp+30);state.stamina=100;state.inf=Math.max(0,state.inf-15);state.hunger=Math.min(100,state.hunger+12);state.thirst=Math.min(100,state.thirst+16);notify("安全屋休整完成：生命、體力與感染狀態已恢復。");renderHud();saveGame(true);state.near=null;}
 else if(state.near.kind==="terminal"){finishCampaign();state.near=null;}
 else if(state.near.kind==="trader"){if(state.parts<2){notify("研究站交易點：需要機械零件×2，可換急救包×1與彈藥×6。");return}state.parts-=2;state.medkits++;state.ammo+=6;state.campTrades=(state.campTrades||0)+1;awardXP(35,"scavenger trade");notify("交易完成：急救包×1、彈藥×6。");renderHud();saveGame(true);state.near=null;}
 else if(state.near.kind==="radio"){if(state.radioDone){notify("中繼站訊號已恢復");return}if(state.battery<1||state.parts<1){notify("緊急中繼站需要電池×1與零件×1");return}state.battery--;state.parts--;state.radioDone=1;awardXP(160,"radio relay restored");notify("中繼站恢復！已解鎖額外經驗與穩定訊號。");saveGame(true);state.near=null;renderHud();}
}
function hide(){if(!running)return;hidden=!hidden;if(player)player.scaling.y=hidden?.82:1;notify(hidden?"你壓低身體躲入陰影。":"你離開了藏身位置。")}
function injectSurvivalUI(){
 const hud=el("hud"),panel=document.createElement("div");panel.id="survivalPanel";panel.className="panel hidden";
 panel.innerHTML='<button id="closeSurvival">關閉</button><h3>生存背包</h3><div class="survival-grid"><div><b>食物</b><span id="foodCount">0</span></div><div><b>飲水</b><span id="waterCount">0</span></div><div><b>藥品</b><span id="medCount">0</span></div><div><b>彈藥</b><span id="ammoCount">12</span></div><div><b>木材</b><span id="woodCount">0</span></div><div><b>零件</b><span id="partCount">0</span></div></div><div class="craft-row"><button id="eatBtn">食用口糧</button><button id="drinkBtn">飲用淨水</button><button id="healBtn">使用急救包</button><button id="bandageBtn">使用繃帶</button><button id="craftAmmoBtn">製作彈藥（零件×2、木材×1）</button><button id="craftBtn">製作急救包（零件×3）</button><button id="filterBtn">更換濾毒芯</button><button id="flareBtn">投擲信號彈</button><button id="skillsBtn">角色技能</button></div><div id="skillPanel" class="skill-panel hidden"><h4>倖存者技能樹</h4><p id="skillSummary">等級 1 · 技能點 0</p><div class="craft-row"><button id="perkDamage">精準打擊</button><button id="perkVitality">強韌體魄</button><button id="perkStamina">耐力訓練</button><button id="perkStealth">潛行專精</button></div></div><div class="craft-row"><button id="journalBtn">研究日誌（0/3）</button></div><div id="journalPanel" class="journal-panel hidden"><button id="closeJournal">關閉</button><h4>隔離區研究檔案</h4><div id="journalEntries"></div></div><p id="craftHint">探索物資箱，維持生命、飢餓與口渴指標。</p>';
 hud.appendChild(panel);el("inventory").insertAdjacentHTML("beforeend",'<button id="bagBtn" class="bag-button">背包</button>');
 document.querySelector(".stats").insertAdjacentHTML("beforeend",'<div><label>飢餓</label><div class="meter hunger"><i id="hunger"></i></div></div><div><label>口渴</label><div class="meter thirst"><i id="thirst"></i></div></div>');
 el("bagBtn").onclick=()=>panel.classList.remove("hidden");el("closeSurvival").onclick=()=>panel.classList.add("hidden");el("journalBtn").onclick=()=>{renderJournal();el("journalPanel").classList.remove("hidden")};el("closeJournal").onclick=()=>el("journalPanel").classList.add("hidden");
 el("eatBtn").onclick=()=>consume("food","hunger",38,"你吃下了口糧。");el("drinkBtn").onclick=()=>consume("water","thirst",42,"你喝下了乾淨的水。");
 el("bandageBtn").onclick=()=>{if(state.bandage<1){notify("沒有繃帶");return}state.bandage--;state.hp=Math.min(100,state.hp+22);state.inf=Math.max(0,state.inf-8);notify("繃帶包紮完成：生命 +22，感染 -8");renderHud();saveGame(true)};el("craftAmmoBtn").onclick=()=>{if(state.parts<2||state.wood<1){notify("材料不足：需要零件×2、木材×1");return}state.parts-=2;state.wood--;state.ammo+=8;notify("彈藥製作完成：+8");renderHud();saveGame(true)};el("healBtn").onclick=()=>{if(state.medkits<1){notify("沒有急救包");return}state.medkits--;state.hp=Math.min(100,state.hp+45);notify("生命恢復 45 點");renderHud();saveGame(true)};el("bandageBtn").onclick=()=>{if(state.bandage<1){notify("沒有繃帶");return}state.bandage--;state.hp=Math.min(100,state.hp+22);state.inf=Math.max(0,state.inf-8);notify("繃帶包紮完成：生命 +22，感染 -8");renderHud();saveGame(true)};el("craftAmmoBtn").onclick=()=>{if(state.parts<2||state.wood<1){notify("材料不足：需要零件×2、木材×1");return}state.parts-=2;state.wood--;state.ammo+=8;notify("彈藥製作完成：+8");renderHud();saveGame(true)};
 el("filterBtn").onclick=useFilter;el("flareBtn").onclick=throwFlare;el("skillsBtn").onclick=()=>el("skillPanel").classList.toggle("hidden");el("perkDamage").onclick=()=>buyPerk("perkDamage","精準打擊");el("perkVitality").onclick=()=>buyPerk("perkVitality","強韌體魄");el("perkStamina").onclick=()=>buyPerk("perkStamina","耐力訓練");el("perkStealth").onclick=()=>buyPerk("perkStealth","潛行專精");el("craftBtn").onclick=()=>{if(state.parts<3){notify("零件不足，需要 3 個零件");return}state.parts-=3;state.medkits++;notify("製作完成：急救包 ×1");renderHud();saveGame(true)};
}
function consume(item,meter,amount,message){if(state[item]<1){notify(item==="food"?"沒有食物":"沒有飲水");return}state[item]--;state[meter]=Math.min(100,state[meter]+amount);notify(message);renderHud();saveGame(true)}



// ===== MAP, QUEST LOG, AMMO CACHE AND WORLD FEEDBACK =====
function buildTacticalMap(){
 const panel=el("mapPanel");
 panel.innerHTML='<button id="closeMap">關閉</button><h3>隔離區戰術地圖</h3><p id="mapCoords">座標：0 / 0</p><canvas id="tacticalMap" width="560" height="420"></canvas><div class="map-legend"><span>● 你的位置</span><span>▲ 感染體</span><span>■ 補給箱</span><span>◆ 目標地點</span><span>● 研究檔案</span><span>● 研究站交易點</span></div><p>安全屋：東側林線。研究站：西南側舊實驗區。探索時注意霧區視線。</p>';
 el("closeMap").onclick=()=>panel.classList.add("hidden");
}
function drawTacticalMap(){
 const c=el("tacticalMap");if(!c||!player||el("mapPanel")?.classList.contains("hidden"))return;const ctx=c.getContext("2d"),w=c.width,h=c.height;
 ctx.clearRect(0,0,w,h);ctx.fillStyle="#101b17";ctx.fillRect(0,0,w,h);
 ctx.strokeStyle="#34483c";ctx.lineWidth=1;
 for(let x=0;x<=w;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}
 for(let y=0;y<=h;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}
 const px=x=>(x+90)/180*w,py=z=>(90-z)/180*h;
 ctx.fillStyle="#6d7568";ctx.fillRect(px(28)-18,py(24)-14,36,28);
 ctx.fillStyle="#77827b";ctx.fillRect(px(-24)-25,py(42)-17,50,34);
 ctx.fillStyle="#d2bc83";ctx.fillRect(px(28)-3,py(24)-3,6,6);
 ctx.fillStyle="#c7d5c8";ctx.fillRect(px(-24)-3,py(42)-3,6,6);
 for(const l of loot)if(!l.taken){ctx.fillStyle=l.type==="intel"?"#69dce2":"#a5ad79";ctx.fillRect(px(l.root.position.x)-3,py(l.root.position.z)-3,6,6)}
 for(const m of creatures)if(m.hp>0){ctx.fillStyle="#d26b62";ctx.beginPath();ctx.moveTo(px(m.root.position.x),py(m.root.position.z)-5);ctx.lineTo(px(m.root.position.x)-4,py(m.root.position.z)+4);ctx.lineTo(px(m.root.position.x)+4,py(m.root.position.z)+4);ctx.fill()}
 ctx.fillStyle="#6bd49a";ctx.fillRect(px(-18)-5,py(34)-5,10,10);ctx.fillStyle=state.radioDone?"#5ec8e8":"#e6c66f";ctx.fillRect(px(16)-4,py(-28)-4,8,8);ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(px(player.position.x),py(player.position.z),6,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle="#fff";ctx.beginPath();ctx.arc(px(player.position.x),py(player.position.z),12,0,Math.PI*2);ctx.stroke();
 const coords=el("mapCoords");if(coords)coords.textContent="座標："+Math.round(player.position.x)+" / "+Math.round(player.position.z);
}
function addAmmoCrates(){
 createLoot(-44,-34,"ammo");createLoot(49,-17,"ammo");createLoot(5,55,"ammo");
}
function objectiveLabel(){
 const obj=el("objective");if(!obj)return;
 const dSafe=BABYLON.Vector3.Distance(player.position,new BABYLON.Vector3(28,0,24));
 const dLab=BABYLON.Vector3.Distance(player.position,new BABYLON.Vector3(-24,0,42));
 const side="附加目標：研究檔案 "+(state.intel||0)+"/3 · 中繼站 "+(state.radioDone?"已修復":"未修復")+" · 營地交易 "+(state.campTrades||0)+" 次";
 obj.style.whiteSpace="pre-line";
 if(state.quest===0)obj.textContent="主線 1/3：搜尋口糧與飲水。口糧 "+state.food+"/2 · 飲水 "+state.water+"/2。\n"+side;
 else if(state.quest===1)obj.textContent="主線 2/3：前往東側安全屋。距離 "+Math.round(dSafe)+" m。\n"+side;
 else if(state.quest===2){const bossAlive=creatures.some(c=>c.boss&&c.hp>0);const missing="電池 "+Math.max(0,2-state.battery)+" · 零件 "+Math.max(0,3-state.parts);obj.textContent=bossAlive?"主線 3/3：擊敗研究站守衛。\n"+missing+"\n"+side:state.battery<2||state.parts<3?"主線 3/3：前往研究站並補齊材料。距離 "+Math.round(dLab)+" m。\n尚缺 "+missing+"\n"+side:dLab<10?"主線 3/3：靠近終端，按「啟動終端」完成回收。\n"+side:"主線 3/3：前往西側研究站終端。距離 "+Math.round(dLab)+" m。\n"+side;}
 else obj.textContent="主線完成：研究站資料已回收。\n"+side;
}


// ===== AUDIO FEEDBACK, PAUSE AND ACCESSIBILITY =====
let audioCtx=null,sfxEnabled=true,paused=false,qualityMode="balanced";
function applyQuality(mode){qualityMode=mode;const scale=mode==="performance"?1.65:mode==="quality"?.9:1.25;engine.setHardwareScalingLevel(scale);if(postPipeline){postPipeline.bloomEnabled=mode!=="performance";postPipeline.grainEnabled=mode==="quality";postPipeline.chromaticAberrationEnabled=mode!=="performance";postPipeline.fxaaEnabled=true}if(rainSystem)rainSystem.emitRate=weatherMode===0?0:mode==="performance"?120:mode==="quality"?520:300;const label=el("qualityBtn");if(label)label.textContent="畫質："+({performance:"效能",balanced:"平衡",quality:"高"}[mode]||"平衡");try{localStorage.setItem("lostFrontierQuality",mode)}catch(e){}}
function sound(kind){
 if(!sfxEnabled)return;
 try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==="suspended")audioCtx.resume();
 const osc=audioCtx.createOscillator(),gain=audioCtx.createGain(),now=audioCtx.currentTime;
 const presets={pickup:[660,.09,"sine"],hit:[115,.16,"sawtooth"],shot:[78,.13,"square"],hurt:[62,.22,"triangle"],craft:[520,.2,"sine"],alert:[260,.28,"triangle"],dodge:[190,.12,"triangle"]};
 const p=presets[kind]||presets.alert;osc.type=p[2];osc.frequency.setValueAtTime(p[0],now);osc.frequency.exponentialRampToValueAtTime(Math.max(35,p[0]*.55),now+p[1]);
 gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.09,now+.012);gain.gain.exponentialRampToValueAtTime(.0001,now+p[1]);
 osc.connect(gain);gain.connect(audioCtx.destination);osc.start(now);osc.stop(now+p[1]+.02);
 }catch(e){}
}
function addPauseMenu(){
 const menu=document.createElement("div");menu.id="pauseMenu";menu.className="overlay hidden";
 menu.innerHTML='<h2>暫停</h2><p>隔離區狀態已暫停。調整畫質與音效設定，或儲存目前進度。</p><div class="pause-actions"><button id="resumeBtn">繼續遊戲</button><button id="saveBtn">立即儲存</button><button id="soundBtn">音效：開啟</button><button id="qualityBtn">畫質：平衡</button><button id="quitBtn">返回標題</button></div>';
 el("game").appendChild(menu);
 el("resumeBtn").onclick=()=>{paused=false;running=true;menu.classList.add("hidden")};
 el("saveBtn").onclick=()=>{saveGame(true);notify("進度已儲存")};
 el("soundBtn").onclick=()=>{sfxEnabled=!sfxEnabled;el("soundBtn").textContent="音效："+(sfxEnabled?"開啟":"關閉")};el("qualityBtn").onclick=()=>applyQuality(qualityMode==="balanced"?"performance":qualityMode==="performance"?"quality":"balanced");
 el("quitBtn").onclick=()=>{saveGame(true);paused=true;running=false;menu.classList.add("hidden");el("hud").classList.add("hidden");el("menu").classList.remove("hidden")};
 const btn=document.createElement("button");btn.id="pauseBtn";btn.textContent="暫停";btn.style.cssText="position:absolute;top:58px;right:18px;pointer-events:auto;padding:6px 10px;font-size:10px";
 el("hud").appendChild(btn);btn.onclick=()=>{if(!running)return;saveGame(true);paused=true;running=false;menu.classList.remove("hidden")};
 window.addEventListener("keydown",e=>{if(e.code==="Escape"&&running)btn.click()});
}


function playAnim(groups,pattern){
 if(!groups)return;const chosen=groups.find(a=>new RegExp(pattern,"i").test(a.name));
 if(chosen&&!chosen.isPlaying){groups.forEach(a=>a.stop());chosen.start(true)}
}
async function upgradeZombieModels(){
 const attachModel=(container,creature,label,scale=1)=>{
  creature.root.getChildMeshes().forEach(m=>m.dispose());
  const instance=container.instantiateModelsToScene(name=>label+"-"+name+"-"+Math.random().toString(36).slice(2),true);
  const root=instance.rootNodes[0];
  if(root){root.parent=creature.root;root.position.set(0,0,0);root.scaling.set(scale,scale,scale);creature.visualRoot=root}
  creature.visualAnimations=instance.animationGroups||[];creature.root.getChildMeshes().forEach(m=>{m.isPickable=false;m.receiveShadows=false});if(frontierShadow&&creature.boss)creature.root.getChildMeshes().forEach(m=>frontierShadow.addShadowCaster(m));
  playAnim(creature.visualAnimations,"idle");
 };
 try{
  const survivor=await BABYLON.SceneLoader.LoadAssetContainerAsync("https://vinish-models.pages.dev/casual-people/","man-with-backpack.glb",scene);
  const p=survivor.instantiateModelsToScene(name=>"survivor-"+name,true);
  player.getChildMeshes().forEach(m=>m.dispose());
  const playerRoot=p.rootNodes[0];if(playerRoot){playerRoot.parent=player;playerRoot.position.set(0,0,0);playerRoot.scaling.set(1,1,1)}
  playerAnimations=p.animationGroups||[];player.getChildMeshes().forEach(m=>m.isPickable=false);if(frontierShadow)player.getChildMeshes().forEach(m=>frontierShadow.addShadowCaster(m));playAnim(playerAnimations,"Idle");
 }catch(err){console.warn("Survivor model unavailable; fallback retained",err)}
 const jobs=[
  {type:0,url:"https://vinish-models.pages.dev/zombies/zombie-walker.glb",name:"infected-walker",scale:1},
  {type:1,url:"https://cdn.3dassets.dev/assets/32706/v1/model.glb",name:"infected-bloated",scale:1.04},
  {type:2,url:"https://vinish-models.pages.dev/zombies/zombie-brute.glb",name:"infected-brute",scale:1.08}
 ];
 for(const job of jobs){
  try{
   const slash=job.url.lastIndexOf("/");const container=await BABYLON.SceneLoader.LoadAssetContainerAsync(job.url.slice(0,slash+1),job.url.slice(slash+1),scene);
   for(const creature of creatures.filter(x=>x.type===job.type&&x.hp>0))attachModel(container,creature,job.name,job.scale);
  }catch(err){console.warn(job.name+" model unavailable; fallback retained",err)}
 }
 notify("倖存者與三種感染體模型載入完成。");
}
async function upgradeForestModels(){
 try{
  const container=await BABYLON.SceneLoader.LoadAssetContainerAsync("https://cdn.3dassets.dev/assets/32683/v1/","model.glb",scene);
  for(let i=0;i<treeRoots.length;i++){
   const item=treeRoots[i];item.root.getChildMeshes().forEach(m=>m.dispose());
   const instance=container.instantiateModelsToScene(name=>"conifer-"+i+"-"+name,true);
   const root=instance.rootNodes[0];if(root){root.parent=item.root;root.position.set(0,0,0);root.scaling.set(.62,.62,.62);root.isPickable=false;root.freezeWorldMatrix();root.getChildMeshes().forEach(m=>{m.isPickable=false;m.freezeWorldMatrix()})}
  }
 }catch(e){console.warn("Forest conifer model unavailable; procedural trees retained",e)}
}
async function loadWreckedTruck(){
 try{
  const container=await BABYLON.SceneLoader.LoadAssetContainerAsync("https://cdn.3dassets.dev/assets/32680/v1/","model.glb",scene);
  const instance=container.instantiateModelsToScene(name=>"derelict-logging-truck-"+name,true);
  const anchor=new BABYLON.TransformNode("derelict logging truck anchor",scene);anchor.position.set(-8,0,5);anchor.rotation.y=Math.PI/2+.12;anchor.scaling.set(.8,.8,.8);
  for(const root of instance.rootNodes)root.parent=anchor;
  for(const mesh of scene.meshes){if(mesh.isDescendantOf(anchor)){mesh.isPickable=false;mesh.receiveShadows=false}}
  const open=(instance.animationGroups||[]).find(a=>/open/i.test(a.name));if(open)open.start(false);
 }catch(e){console.warn("Logging truck asset unavailable; procedural wreck fallback omitted",e)}
}
async function loadWeaponModel(){
 try{
  const container=await BABYLON.SceneLoader.LoadAssetContainerAsync("https://cdn.3dassets.dev/assets/32652/v1/","model.glb",scene);
  const instance=container.instantiateModelsToScene(name=>"survivor-scrap-rifle-"+name,true);
  weaponRoot=new BABYLON.TransformNode("survivor rifle attachment",scene);weaponRoot.parent=player;weaponRoot.position.set(.34,1.18,.22);weaponRoot.rotation.set(-.08,.05,0);
  const root=instance.rootNodes[0];if(root){root.parent=weaponRoot;root.position.set(0,0,0);root.scaling.set(1,1,1)}
  weaponAnimations=instance.animationGroups||[];
 }catch(e){console.warn("Rifle model unavailable; hitscan weapon remains active",e)}
}
async function loadResearchOutpost(){
 try{
  const container=await BABYLON.SceneLoader.LoadAssetContainerAsync("https://cdn.3dassets.dev/assets/32712/v1/","model.glb",scene);
  const instance=container.instantiateModelsToScene(name=>"fortified-research-outpost-"+name,true);
  researchAnchor=new BABYLON.TransformNode("fortified research outpost anchor",scene);researchAnchor.position.set(-24,0,42);researchAnchor.scaling.set(.56,.56,.56);
  for(const root of instance.rootNodes)root.parent=researchAnchor;
  researchDoorAnimations=instance.animationGroups||[];
  for(const mesh of researchFallbackMeshes)if(mesh&&!mesh.isDisposed())mesh.dispose();
  for(const mesh of scene.meshes){if(mesh.isDescendantOf(researchAnchor)){mesh.isPickable=false;mesh.checkCollisions=false;mesh.receiveShadows=false;researchMeshes.push(mesh);mesh.freezeWorldMatrix()}}
 }catch(e){console.warn("Fortified research outpost asset unavailable; modular fallback building retained",e)}
}
async function loadSafehouseScene(){
 try{
  const container=await BABYLON.SceneLoader.LoadAssetContainerAsync("https://cdn.3dassets.dev/assets/32711/v1/","model.glb",scene);
  const instance=container.instantiateModelsToScene(name=>"safehouse-extraction-pad-"+name,true);
  safehouseAnchor=new BABYLON.TransformNode("safehouse extraction pad anchor",scene);safehouseAnchor.position.set(28,0,24);safehouseAnchor.scaling.set(.54,.54,.54);
  for(const root of instance.rootNodes)root.parent=safehouseAnchor;
  try{const purifierContainer=await BABYLON.SceneLoader.LoadAssetContainerAsync("https://cdn.3dassets.dev/assets/32626/v1/","model.glb",scene);const purifierInstance=purifierContainer.instantiateModelsToScene(name=>"safehouse-water-purifier-"+name,true);const purifierRoot=purifierInstance.rootNodes[0];if(purifierRoot){purifierRoot.parent=safehouseAnchor;purifierRoot.position.set(6,0,-3);purifierRoot.scaling.set(.82,.82,.82)}}catch(purifierError){console.warn("Water purifier asset unavailable",purifierError)}
  for(const mesh of safehouseFallbackMeshes)if(mesh&&!mesh.isDisposed())mesh.dispose();
  for(const mesh of scene.meshes){if(mesh.isDescendantOf(safehouseAnchor)){mesh.isPickable=false;mesh.checkCollisions=false;mesh.receiveShadows=false;safehouseMeshes.push(mesh);mesh.freezeWorldMatrix()}}
 }catch(e){console.warn("Safehouse environment asset unavailable; fallback cabin retained",e)}
}
async function init(){
 let stage="建立 3D 場景";
 try{
  window.__LF_STAGE=stage;buildWorld();
  stage="初始化觸控與鍵盤控制";window.__LF_STAGE=stage;setupControls();
  stage="建立生存介面";window.__LF_STAGE=stage;injectSurvivalUI();
  stage="讀取本機存檔";window.__LF_STAGE=stage;loadGame();
  window.addEventListener("pagehide",()=>saveGame(true));
  document.addEventListener("visibilitychange",()=>{if(document.hidden)saveGame(true)});
  stage="建立暫停選單";window.__LF_STAGE=stage;addPauseMenu();
  el("uploadEnding").onclick=()=>applyEnding("upload",true);el("destroyEnding").onclick=()=>applyEnding("destroy",true);
  stage="套用畫質設定";window.__LF_STAGE=stage;
  applyQuality((()=>{try{return localStorage.getItem("lostFrontierQuality")||"balanced"}catch(e){return "balanced"}})());
  // Remote models are enhancements only; procedural meshes keep the game playable.
  upgradeZombieModels().catch(e=>console.warn("Optional character models unavailable",e));
  upgradeForestModels().catch(e=>console.warn("Optional forest models unavailable",e));
  loadWreckedTruck().catch(e=>console.warn("Optional truck model unavailable",e));
  loadWeaponModel().catch(e=>console.warn("Optional weapon model unavailable",e));
  stage="啟動遊戲畫面";window.__LF_STAGE=stage;
  engine.runRenderLoop(()=>{const dt=Math.min(engine.getDeltaTime()/1000,.05);update(dt);scene.render()});
  window.addEventListener("resize",()=>engine.resize());
  el("loading").classList.add("hidden");
  el("start").onclick=()=>{if(state.quest===3){el("hud").classList.remove("hidden");el("victory").classList.remove("hidden");el("menu").classList.add("hidden");if(state.ending)applyEnding(state.ending,false);else el("endingChoices").classList.remove("hidden");return}running=true;paused=false;if(screen.orientation&&screen.orientation.lock)screen.orientation.lock("landscape").catch(()=>{});el("menu").classList.add("hidden");el("hud").classList.remove("hidden");notify("訊號不穩定。不要在霧中停留太久。")};
 }catch(e){
  console.error("Game startup failed at",stage,e);
  const panel=el("loading");
  if(panel){panel.classList.remove("hidden");panel.innerHTML='<div class="load-title">霧疫 <span>啟動錯誤</span></div><p style="max-width:620px;text-align:center;line-height:1.8;padding:18px">失敗階段：'+stage+'<br>'+String(e&&e.stack||e).replace(/[<>]/g,"")+'</p><button onclick="location.reload()">重新載入</button>';}
 }
}
init();
})();