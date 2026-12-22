/* 3D 弹窗：three 与模型工厂本地加载，触屏可旋转缩放；按站点路径还原 vendor 目录 */
const HERE = location.pathname.replace(/\/[^/]*$/, "/") + "vendor/";
let THREE=null, OrbitControls=null, buildModel=null, PAL=null, ROBOTS=null;

async function boot(){
  const modThree = await import(HERE + "three/three.module.js");
  const modOrbit = await import(HERE + "controls/OrbitControls.js");
  const modModels = await import(HERE + "robot-models.js");
  const modData = await import(HERE + "app.js");
  THREE = modThree; OrbitControls = modOrbit.OrbitControls;
  buildModel = modModels.buildModel; PAL = modModels.PAL;
  ROBOTS = modData.ROBOTS;
}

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

let renderer=null, scene=null, camera=null, controls=null, modelRoot=null, loopTimer=0;
let ready=false, currentId=null;

async function ensureEngine(){
  if(ready) return;
  statusEl.textContent="3D 引擎加载中…";
  try{
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  scene=new THREE.Scene();
  scene.background=new THREE.Color(0x0a0c10);
  camera=new THREE.PerspectiveCamera(45,1,0.01,100);
  camera.position.set(2.6,1.8,3.2);

  const hemi=new THREE.HemisphereLight(0xdfeaf5,0x2a3038,1.1);
  scene.add(hemi);
  const key=new THREE.DirectionalLight(0xffffff,1.6); key.position.set(3,5,4); scene.add(key);
  const fill=new THREE.DirectionalLight(0x9fc4e8,0.5); fill.position.set(-4,2,-3); scene.add(fill);

  controls=new OrbitControls(camera,canvas);
  controls.enableDamping=true; controls.dampingFactor=0.08;
  controls.minDistance=1; controls.maxDistance=10;
  controls.target.set(0,0.5,0);

  resize();
  new ResizeObserver(resize).observe(stage);
  loopTimer=setInterval(loop,16);
  ready=true;
  }catch(e){ statusEl.textContent="模型加载失败："+(e&&e.message||e); throw e; }
}

function resize(){
  if(!renderer) return;
  const w=stage.clientWidth||1, h=stage.clientHeight||1;
  renderer.setSize(w,h,false);
  camera.aspect=w/h; camera.updateProjectionMatrix();
}

function loop(){
  controls && controls.update();
  renderer && renderer.render(scene,camera);
}

function disposeModel(){
  if(!modelRoot) return;
  scene.remove(modelRoot);
  modelRoot.traverse(o=>{
    if(o.isMesh){ o.geometry.dispose(); const m=o.material; Array.isArray(m)?m.forEach(x=>x.dispose()):(m&&m.dispose()); }
  });
  modelRoot=null;
}

function fitCamera(root){
  const box=new THREE.Box3().setFromObject(root);
  const sphere=box.getBoundingSphere(new THREE.Sphere());
  const radius=Math.max(sphere.radius,0.01);
  const dist=radius/Math.sin(THREE.MathUtils.degToRad(camera.fov)*0.5);
  controls.minDistance=radius*1.1; controls.maxDistance=radius*8;
  controls.target.copy(sphere.center);
  camera.position.set(sphere.center.x+dist*1.15,sphere.center.y+dist*0.6,sphere.center.z+dist*1.15);
  camera.near=Math.max(dist/1000,0.001); camera.far=Math.max(dist*10,10);
  camera.updateProjectionMatrix();
  controls.update();
}

function loadModel(id){
  disposeModel();
  let root;
  try{
    root=buildModel(THREE,id);
  }catch(e){
    statusEl.textContent="构建异常："+(e&&e.message||e)+" @"+(e&&e.stack?String(e.stack).split("\n")[1]:"");
    return;
  }
  const box=new THREE.Box3().setFromObject(root);
  const size=box.getSize(new THREE.Vector3());
  const center=box.getCenter(new THREE.Vector3());
  const maxDim=Math.max(size.x,size.y,size.z)||1;
  root.position.sub(center); root.scale.setScalar(1.6/maxDim);
  modelRoot=root; scene.add(modelRoot); fitCamera(root);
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
  ensureEngine().then(async()=>{
    await new Promise(r=>setTimeout(r,120));
    resize();
    loadModel(id);
    statusEl.textContent="就绪 · 程序化结构模型，部件与配色对照真机实拍图";
  }).catch(err=>{
    statusEl.textContent="模型加载失败："+(err&&err.message||err);
  });
}

function closeModel(){
  overlay.classList.remove("open");
  document.body.style.overflow="";
  if(loopTimer){ clearInterval(loopTimer); loopTimer=0; }
}

boot().then(()=>{
  document.querySelectorAll(".view3d").forEach(btn=>{
    btn.addEventListener("click",()=>openModel(btn.dataset.id));
  });
  closeBtn.addEventListener("click",closeModel);
  autoBtn.addEventListener("click",()=>{
    if(!controls) return;
    controls.autoRotate=!controls.autoRotate;
    controls.autoRotateSpeed=1.4;
    autoBtn.textContent=controls.autoRotate?"⏸ 停止环绕":"🔄 自动环绕";
  });
  resetBtn.addEventListener("click",()=>{ if(modelRoot) fitCamera(modelRoot); });
  overlay.addEventListener("click",e=>{ if(e.target===overlay) closeModel(); });
  addEventListener("keydown",e=>{ if(e.key==="Escape" && overlay.classList.contains("open")) closeModel(); });
}).catch(err=>{
  statusEl.textContent="3D 模块加载失败："+(err&&err.message||err);
});


