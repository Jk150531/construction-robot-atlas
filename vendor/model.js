/* 3D 弹窗：three 与模型工厂全部本地加载；环境反射 + 软阴影 + 触屏旋转缩放 */
import * as THREE from "./three/three.module.js";
import { OrbitControls } from "./controls/OrbitControls.js";
import { buildModel, PAL } from "./robot-models.js";
import { GLTFLoader } from "./loaders/GLTFLoader.js";
import { MeshoptDecoder } from "./libs/meshopt_decoder.module.js";
import { ROBOTS } from "./app.js";

/* 真机级 GLB（多视角实拍图生 3D 重建产物，落在 vendor/models/real/）。
   facade / panelMove 已下线：当初只有单张参考图，几何细节是模型臆补的，不是真机形态，改走实拍大图。 */
const REAL_IDS=["level","screed","grind","coat","measure","layOut","trowel","panelInstall","putty"];
/* 用 import.meta.url 拼绝对地址：FileLoader 是相对页面解析的，写相对路径在子目录部署时会 404 */
const REAL_MODELS={};
REAL_IDS.forEach(id=>{ REAL_MODELS[id]=new URL("./models/real/"+id+".glb",import.meta.url).href; });

const overlay=document.getElementById("modelOverlay");
const stage=document.getElementById("mStage");
const canvas=document.getElementById("mCanvas");
const statusEl=document.getElementById("mStatus");
const mName=document.getElementById("mName");
const mEn=document.getElementById("mEn");
const mMeta=document.getElementById("mMeta");
const autoBtn=document.getElementById("mAuto");
const resetBtn=document.getElementById("mReset");
const closeBtn=document.getElementById("mClose");

let renderer=null, scene=null, camera=null, controls=null, modelRoot=null;
let keyLight=null, floor=null, shadowBlob=null, pmrem=null;
let loopTimer=0, ready=false, currentId=null;

/* ---------- 程序化棚拍环境（给金属/清漆材质提供反射，不依赖外网 HDRI） ---------- */
function studioEnv(){
  const s=new THREE.Scene();
  s.add(new THREE.Mesh(
    new THREE.SphereGeometry(14,32,20),
    new THREE.MeshBasicMaterial({color:0x1a222c,side:THREE.BackSide})
  ));
  const softbox=(w,h,color,pos,rotX,rotY)=>{
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color}));
    m.position.set(pos[0],pos[1],pos[2]);
    if(rotX) m.rotation.x=rotX;
    if(rotY) m.rotation.y=rotY;
    s.add(m);
  };
  softbox(9,9,0xffffff,[0,7.5,0],Math.PI/2,0);          /* 顶部主光 */
  softbox(6,7,0xbcd6ff,[-6,2.5,3],0,Math.PI/2);         /* 左侧冷光 */
  softbox(6,7,0xffd9b0,[6,2.2,-2],0,-Math.PI/2);        /* 右侧暖光 */
  softbox(8,4,0x8fb6d8,[0,1.6,-7],0,0);                 /* 背景补光 */
  const tex=pmrem.fromScene(s,0.05).texture;
  s.traverse(o=>{ if(o.isMesh){ o.geometry.dispose(); o.material.dispose(); } });
  return tex;
}

/* ---------- 地面与接触阴影贴图 ---------- */
function floorTex(){
  const c=document.createElement("canvas"); c.width=c.height=512;
  const ctx=c.getContext("2d");
  const g=ctx.createRadialGradient(256,256,20,256,256,256);
  g.addColorStop(0,"#333d48");
  g.addColorStop(0.55,"#1b232c");
  g.addColorStop(1,"#0a0c10");
  ctx.fillStyle=g; ctx.fillRect(0,0,512,512);
  const t=new THREE.CanvasTexture(c);
  if(THREE.SRGBColorSpace) t.colorSpace=THREE.SRGBColorSpace;
  t.anisotropy=4;
  return t;
}
function blobTex(){
  const c=document.createElement("canvas"); c.width=c.height=256;
  const ctx=c.getContext("2d");
  const g=ctx.createRadialGradient(128,128,4,128,128,126);
  g.addColorStop(0,"rgba(0,0,0,0.72)");
  g.addColorStop(0.45,"rgba(0,0,0,0.34)");
  g.addColorStop(1,"rgba(0,0,0,0)");
  ctx.fillStyle=g; ctx.fillRect(0,0,256,256);
  return new THREE.CanvasTexture(c);
}

function ensureEngine(){
  if(ready) return;
  statusEl.textContent="3D 引擎加载中…";
  try{
    renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.08;
    if("outputColorSpace" in renderer) renderer.outputColorSpace=THREE.SRGBColorSpace;

    pmrem=new THREE.PMREMGenerator(renderer);

    scene=new THREE.Scene();
    scene.background=new THREE.Color(0x080a0d);
    scene.environment=studioEnv();
    scene.fog=new THREE.Fog(0x080a0d,14,30);

    camera=new THREE.PerspectiveCamera(42,1,0.01,60);
    camera.position.set(2.6,1.8,3.2);

    scene.add(new THREE.HemisphereLight(0xdfeaf5,0x2b333c,0.85));

    keyLight=new THREE.DirectionalLight(0xfff6ea,2.4);
    keyLight.castShadow=true;
    keyLight.shadow.mapSize.set(2048,2048);
    keyLight.shadow.camera.near=0.1;
    keyLight.shadow.camera.far=30;
    keyLight.shadow.bias=-0.0006;
    keyLight.shadow.normalBias=0.02;
    scene.add(keyLight); scene.add(keyLight.target);

    const fill=new THREE.DirectionalLight(0x9fc4e8,0.7); fill.position.set(-4,2.6,-3); scene.add(fill);
    const rim=new THREE.DirectionalLight(0x7fc8ff,1.0); rim.position.set(-2.4,3.2,-4.5); scene.add(rim);

    floor=new THREE.Mesh(
      new THREE.CircleGeometry(6,64),
      new THREE.MeshStandardMaterial({map:floorTex(),roughness:0.92,metalness:0.06,envMapIntensity:0.4})
    );
    floor.rotation.x=-Math.PI/2;
    floor.receiveShadow=true;
    scene.add(floor);

    shadowBlob=new THREE.Mesh(
      new THREE.PlaneGeometry(1,1),
      new THREE.MeshBasicMaterial({map:blobTex(),transparent:true,depthWrite:false,opacity:0.85})
    );
    shadowBlob.rotation.x=-Math.PI/2;
    scene.add(shadowBlob);

    controls=new OrbitControls(camera,canvas);
    controls.enableDamping=true; controls.dampingFactor=0.075;
    controls.rotateSpeed=0.85; controls.zoomSpeed=0.9; controls.panSpeed=0.6;
    controls.minDistance=1; controls.maxDistance=10;
    controls.maxPolarAngle=Math.PI*0.52;
    controls.target.set(0,0.5,0);

    resize();
    new ResizeObserver(resize).observe(stage);
    loopTimer=setInterval(loop,16);
    ready=true;
  }catch(e){
    statusEl.textContent="模型加载失败："+(e&&e.message||e);
    throw e;
  }
}

function resize(){
  if(!renderer) return;
  const w=stage.clientWidth||1, h=stage.clientHeight||1;
  renderer.setSize(w,h,false);
  camera.aspect=w/h; camera.updateProjectionMatrix();
}

function loop(){
  if(controls) controls.update();
  if(renderer) renderer.render(scene,camera);
}

function disposeModel(){
  if(!modelRoot) return;
  scene.remove(modelRoot);
  modelRoot.traverse(o=>{
    if(o.isMesh){
      o.geometry.dispose();
      const m=o.material;
      Array.isArray(m)?m.forEach(x=>x&&x.dispose()):(m&&m.dispose());
    }
  });
  modelRoot=null;
}

function fitCamera(root){
  const box=new THREE.Box3().setFromObject(root);
  const sphere=box.getBoundingSphere(new THREE.Sphere());
  const radius=Math.max(sphere.radius,0.01);
  const vFov=THREE.MathUtils.degToRad(camera.fov);
  const hFov=2*Math.atan(Math.tan(vFov/2)*Math.max(camera.aspect,0.2));
  const dist=radius/Math.sin(Math.min(vFov,hFov)/2)*1.12;
  controls.minDistance=radius*1.15; controls.maxDistance=radius*9;
  controls.target.copy(sphere.center);
  /* 前右 3/4 视角：方向向量归一化，保证相机到模型中心的距离等于 dist */
  const dir=new THREE.Vector3(0.62,0.34,-0.70).normalize();
  camera.position.copy(sphere.center).addScaledVector(dir,dist);
  camera.near=Math.max(dist/500,0.001); camera.far=Math.max(dist*20,20);
  camera.updateProjectionMatrix();
  controls.update();

  /* 地面与阴影跟随模型尺寸 */
  floor.position.y=box.min.y-0.004;
  floor.scale.setScalar(Math.max(radius*2.6,1.2));
  shadowBlob.position.set(sphere.center.x,box.min.y+0.001,sphere.center.z);
  shadowBlob.scale.setScalar(Math.max(radius*2.4,0.9));
  shadowBlob.material.opacity=0.95;

  const sc=keyLight.shadow.camera;
  sc.left=-radius*1.9; sc.right=radius*1.9; sc.top=radius*1.9; sc.bottom=-radius*1.9;
  sc.updateProjectionMatrix();
  keyLight.position.set(sphere.center.x+radius*2.2,sphere.center.y+radius*3.4,sphere.center.z+radius*2.6);
  keyLight.target.position.copy(sphere.center);
  keyLight.target.updateMatrixWorld();
}

/* 统一归一化：居中 → 等比缩到 1.7 单位 → 底面落到地面，真机模型与程序化模型共用同一套取景 */
function normalizeRoot(root){
  const box=new THREE.Box3().setFromObject(root);
  const size=box.getSize(new THREE.Vector3());
  const center=box.getCenter(new THREE.Vector3());
  const maxDim=Math.max(size.x,size.y,size.z)||1;
  root.position.set(-center.x,-center.y,-center.z);
  root.scale.setScalar(1.7/maxDim);
  root.updateMatrixWorld(true);
  const b2=new THREE.Box3().setFromObject(root);
  root.position.y-=b2.min.y;
  root.updateMatrixWorld(true);
}

function loadProcedural(id){
  let root;
  try{
    root=buildModel(THREE,id);
  }catch(e){
    statusEl.textContent="构建异常："+(e&&e.message||e)+" @"+(e&&e.stack?String(e.stack).split("\n")[1]:"");
    return;
  }
  normalizeRoot(root);
  modelRoot=root;
  scene.add(modelRoot);
  fitCamera(modelRoot);
  statusEl.textContent="就绪 · 程序化结构模型，部件与配色对照真机实拍图";
}

let gltfLoader=null, loadSeq=0;

function loadReal(id,token){
  if(!gltfLoader){ gltfLoader=new GLTFLoader(); gltfLoader.setMeshoptDecoder(MeshoptDecoder); }
  statusEl.textContent="真机模型载入中…";
  gltfLoader.load(REAL_MODELS[id],g=>{
    if(token!==loadSeq) return;              /* 用户已经切到别的机型，丢掉这次结果 */
    const root=g.scene;
    root.traverse(o=>{
      if(!o.isMesh) return;
      o.castShadow=true; o.receiveShadow=true;
      const ms=Array.isArray(o.material)?o.material:[o.material];
      ms.forEach(m=>{
        if(!m) return;
        m.envMapIntensity=1.0;
        if(m.map && THREE.SRGBColorSpace && "colorSpace" in m.map) m.map.colorSpace=THREE.SRGBColorSpace;
        m.needsUpdate=true;
      });
    });
    normalizeRoot(root);
    modelRoot=root;
    scene.add(modelRoot);
    fitCamera(modelRoot);
    let tris=0;
    root.traverse(o=>{ if(o.isMesh&&o.geometry){ const p=o.geometry.attributes.position; if(p) tris+=p.count/3; } });
    statusEl.textContent="就绪 · 真机级 3D 扫描模型（约 "+Math.round(tris/1000)+"k 三角面），可旋转查看";
  },ev=>{
    if(token!==loadSeq) return;
    if(ev && ev.total) statusEl.textContent="真机模型载入中… "+Math.round(ev.loaded/ev.total*100)+"%";
  },err=>{
    if(token!==loadSeq) return;
    const msg=(err&&(err.message||err.type))||String(err);
    loadProcedural(id);
    statusEl.textContent="真机模型载入失败（"+msg+"），已回退结构模型";
  });
}

/* 没有真机 GLB 的机型：不拿拼装几何糊弄，直接上实拍大图，点图放大 */
function removePhoto(){
  const old=stage.querySelector(".photo-view");
  if(old) old.remove();
  if(canvas) canvas.style.display="";
  if(typeof autoBtn!=="undefined" && autoBtn) autoBtn.style.display="";
  if(typeof resetBtn!=="undefined" && resetBtn) resetBtn.style.display="";
  if(hintEl) hintEl.textContent = coarseHint ? "单指旋转 · 双指缩放/平移" : "拖动旋转 · 滚轮缩放 · 右键平移";
}
function photoView(id){
  const r=ROBOTS.find(x=>x.id===id);
  removePhoto();
  const box=document.createElement("div");
  box.className="photo-view";
  box.setAttribute("style","position:absolute;inset:0;z-index:3;display:flex;align-items:center;justify-content:center;background:#0b0e13;overflow:hidden");
  const im=document.createElement("img");
  im.alt=(r?r.name:"")+"实拍图";
  im.setAttribute("style","max-width:100%;max-height:100%;object-fit:contain;transition:transform .25s ease;transform-origin:center center");
  const base=r?r.photo:"";
  const sm=base.replace("assets/img/","assets/img/sm/").replace(/\.jpg$/,".webp");
  im.src=sm;
  im.addEventListener("error",()=>{ if(im.src.indexOf("/sm/")!==-1){ im.src=base; } });
  let zoom=false;
  im.addEventListener("click",()=>{ zoom=!zoom; im.style.transform=zoom?"scale(2.1)":""; });
  box.appendChild(im);
  stage.appendChild(box);
  if(canvas) canvas.style.display="none";
  if(autoBtn) autoBtn.style.display="none";
  if(resetBtn) resetBtn.style.display="none";
  if(hintEl) hintEl.textContent="点图放大 · 再点还原";
  statusEl.textContent="就绪 · 实拍大图（该机型 3D 扫描待生成，点图可放大）";
}

function loadModel(id){
  disposeModel();
  const token=++loadSeq;
  if(REAL_MODELS[id]){ removePhoto(); loadReal(id,token); }
  else photoView(id);
}

function openModel(id){
  currentId=id;
  const r=ROBOTS.find(x=>x.id===id);
  if(r){
    mName.textContent=r.name; mEn.textContent=r.en;
    mMeta.replaceChildren();
    const row1=document.createElement("div"); row1.className="row";
    const b1=document.createElement("b"); b1.textContent="结构组成";
    const s1=document.createElement("span"); s1.textContent=r.parts;
    row1.append(b1,s1);
    const row2=document.createElement("div"); row2.className="row";
    const b2=document.createElement("b"); b2.textContent="作业要点";
    const s2=document.createElement("span"); s2.textContent=r.ops;
    row2.append(b2,s2);
    mMeta.append(row1,row2);
  }
  overlay.classList.add("open");
  document.body.style.overflow="hidden";
  Promise.resolve().then(()=>{
    ensureEngine();
    /* 关闭弹窗时会清掉渲染定时器，再次打开要重启，否则画布一直停在最后一帧 */
    if(ready && !loopTimer) loopTimer=setInterval(loop,16);
    return new Promise(res=>setTimeout(res,120));
  }).then(()=>{
    resize();
    loadModel(id);
  }).catch(err=>{
    statusEl.textContent="模型加载失败："+(err&&err.message||err);
  });
}

function closeModel(){
  overlay.classList.remove("open");
  document.body.style.overflow="";
  if(loopTimer){ clearInterval(loopTimer); loopTimer=0; }
}

/* 没有真机扫描模型的机型，按钮文案改成“实拍大图”，不误导成 3D */
document.querySelectorAll(".view3d").forEach(b=>{
  if(b.dataset && b.dataset.id && !REAL_MODELS[b.dataset.id]){
    const ic=b.firstElementChild, tx=b.lastElementChild;
    if(tx && tx!==ic) tx.textContent="查看实拍大图";
    if(ic) ic.textContent="🖼";
  }
});

/* 事件委托：卡片由 app.js 动态渲染，且手机上偶发 click 被吞，click + pointerup 双通道兜底 */
function openByTarget(t){
  const btn=t&&t.closest?t.closest(".view3d"):null;
  if(!btn) return false;
  if(btn.dataset.id) openModel(btn.dataset.id);
  return true;
}
document.addEventListener("click",e=>{ if(openByTarget(e.target)) { if(e.cancelable) e.preventDefault(); } },true);
document.addEventListener("pointerup",e=>{
  if(e.pointerType==="mouse") return;
  const t=e.target;
  setTimeout(()=>{ if(!overlay.classList.contains("open")) openByTarget(t); },260);
},true);
/* 触摸设备把提示语换成手势版，避免手机上写“右键拖动” */
const hintEl=document.querySelector(".model-hint");
const coarse=(navigator.maxTouchPoints||0)>0
  ||(window.matchMedia&&matchMedia("(pointer:coarse)").matches)
  ||/iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent||"");
const coarseHint=!!coarse;
if(hintEl&&coarse) hintEl.textContent="单指旋转 · 双指缩放/平移";
closeBtn.addEventListener("click",closeModel);
autoBtn.addEventListener("click",()=>{
  if(!controls) return;
  controls.autoRotate=!controls.autoRotate;
  controls.autoRotateSpeed=1.3;
  autoBtn.textContent=controls.autoRotate?"⏸ 停止环绕":"🔄 自动环绕";
});
resetBtn.addEventListener("click",()=>{ if(modelRoot) fitCamera(modelRoot); });
overlay.addEventListener("click",e=>{ if(e.target===overlay) closeModel(); });
addEventListener("keydown",e=>{ if(e.key==="Escape" && overlay.classList.contains("open")) closeModel(); });

/* 深链：?model=grind 或 #model=grind 直接打开对应机型（便于分享单个模型） */
function autoOpenFromUrl(){
  const q=new URLSearchParams(location.search).get("model");
  const h=(location.hash||"").replace(/^#/,"");
  const id=q||(h.indexOf("model=")===0?h.slice(6):"");
  if(id && ROBOTS.some(x=>x.id===id)) openModel(id);
}
if(document.readyState==="complete") setTimeout(autoOpenFromUrl,60);
else addEventListener("load",()=>setTimeout(autoOpenFromUrl,60));


