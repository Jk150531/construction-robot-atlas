/* ============================================================
 * 建筑机器人程序化模型工厂（ES module，显式导出 buildModel/PAL）
 * 依据 15 类真机实拍参考图，按零件拆分用 Three.js 基础几何体搭建。
 * 底盘五型：offroad 四轮越野 / rideon 座驾双盘 / cart 小型轮式 /
 *          track 双履带 / station 全站仪三脚架
 * 作业件：机械臂、门架立柱、刮板横梁、抹光盘、研磨盘、集尘桶、
 *         摄像云台、剪式臂、吸附吸盘、清洗滚刷、取砖斜面仓
 * ============================================================
 */
const PAL = {
  orange:0xe8622b, pink:0xd82b7a, blue:0x2a9bd6, cyan:0x46c2c9,
  yellow:0xf2b626, silver:0xc7ccd1, body:0x3a4248, dark:0x1c2126,
  tire:0x22262a, rim:0x8a9299, red:0xc21f2e, white:0xeef1f3, hose:0x14171a,
  blade:0x5a6268, chrome:0xc7ccd1, green:0x6aa84f
};

function mat(T, color, rough=.6, metal=.2){
  return new T.MeshStandardMaterial({color, roughness:rough, metalness:metal});
}
function B(T, w,h,d, material, x=0,y=0,z=0){
  const m=new T.Mesh(new T.BoxGeometry(w,h,d), material);
  m.position.set(x,y,z); return m;
}
function C(T, rt,rb,h, material, x=0,y=0,z=0, seg=16){
  const m=new T.Mesh(new T.CylinderGeometry(rt,rb,h,seg), material);
  m.position.set(x,y,z); return m;
}
function S(T, r, material, x=0,y=0,z=0){
  const m=new T.Mesh(new T.SphereGeometry(r,16,12), material);
  m.position.set(x,y,z); return m;
}

function offroadWheel(T, side, z, mTire, mRim){
  const g=new T.Group();
  const R=0.32, W=0.2;
  const cyl=C(T,R,R,W,mTire,0,0,0,24); cyl.rotation.z=Math.PI/2; g.add(cyl);
  const rim=C(T,0.15,0.15,W+0.02,mRim,0,0,0,18); rim.rotation.z=Math.PI/2; g.add(rim);
  for(let i=0;i<12;i++){
    const a=i/12*Math.PI*2;
    const lug=B(T,W+0.03,0.05,0.08,mTire,0,Math.cos(a)*R,Math.sin(a)*R);
    lug.rotation.x=a; g.add(lug);
  }
  g.position.set(side*0.6, R, z);
  return g;
}

function trackAssembly(T, side, mTrack, mFrame){
  const g=new T.Group();
  const W=0.26, L=0.9, H=0.34;
  g.add(B(T,W,H,L,mTrack,0,0,0));
  for(const zz of [-L/2+0.09, L/2-0.09]){
    const w=C(T,0.13,0.13,W+0.02,mFrame,0,0,zz,16); w.rotation.z=Math.PI/2; g.add(w);
  }
  g.position.set(side*0.55, H/2, 0);
  return g;
}

function arm6Axis(T, baseColor, endKind, mEnd){
  const g=new T.Group();
  const mArm=mat(T,baseColor,.5,.25);
  g.add(C(T,0.16,0.18,0.12,mArm,0,0.06,0,18));
  g.add(S(T,0.13,mArm,0,0.16,0));
  const upper=B(T,0.12,0.5,0.12,mArm,0,0.42,0); upper.rotation.z=-0.35; g.add(upper);
  g.add(S(T,0.11,mArm,0.15,0.6,0));
  const fore=B(T,0.1,0.42,0.1,mArm,0.34,0.72,0); fore.rotation.z=0.55; g.add(fore);
  g.add(S(T,0.08,mArm,0.5,0.88,0));
  if(endKind==='pad'){
    const pad=C(T,0.16,0.16,0.05,mEnd,0.58,0.9,0,18); pad.rotation.z=Math.PI/2; g.add(pad);
  }else if(endKind==='spray'){
    g.add(B(T,0.16,0.08,0.08,mEnd,0.58,0.88,0));
    const nozzle=C(T,0.03,0.05,0.1,mEnd,0.68,0.88,0,10); nozzle.rotation.z=Math.PI/2; g.add(nozzle);
  }else if(endKind==='gripper'){
    g.add(B(T,0.05,0.16,0.05,mEnd,0.58,0.9,0.06));
    g.add(B(T,0.05,0.16,0.05,mEnd,0.58,0.9,-0.06));
  }else{
    g.add(C(T,0.08,0.08,0.08,mEnd,0.58,0.88,0,14));
  }
  return g;
}

function gantry(T, mFrame, mHyd, panel){
  const g=new T.Group();
  for(const xx of [-0.3,0.3]) g.add(B(T,0.08,1.3,0.08,mFrame,xx,0.65,0));
  g.add(B(T,0.7,0.08,0.08,mFrame,0,1.25,0));
  g.add(C(T,0.04,0.04,0.9,mHyd,0,0.6,0,12));
  if(panel) g.add(B(T,1.1,0.55,0.06,mat(T,0xe9ecef,.7,.05),0,0.85,0.18));
  return g;
}

function hose(T, pts, mHose, r=0.018){
  const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
  const geo=new T.TubeGeometry(curve,16,r,8,false);
  return new T.Mesh(geo,mHose);
}

const MODEL_CFG = {
  level:       { base:'offroad', color:PAL.orange },
  screed:      { base:'cart',     color:PAL.pink },
  trowel:      { base:'rideon',  color:PAL.orange },
  panelMove:   { base:'cart',     color:PAL.blue },
  panelInstall:{ base:'cart',     color:PAL.blue },
  grind:       { base:'cart',     color:PAL.pink },
  coat:        { base:'cart',     color:PAL.pink },
  putty:       { base:'cart',     color:PAL.orange },
  paint:       { base:'cart',     color:PAL.orange },
  tile:        { base:'cart',     color:PAL.cyan },
  pipeDetect:  { base:'track',    color:PAL.silver },
  pipeRepair:  { base:'track',    color:PAL.silver },
  facade:      { base:'track',    color:PAL.blue },
  measure:     { base:'station',  color:PAL.yellow },
  layOut:      { base:'station',  color:PAL.yellow }
};

function buildModel(T, id){
  const root=new T.Group();
  const mBody=mat(T,PAL.body,.7,.35);
  const mDark=mat(T,PAL.dark,.6,.4);
  const mTire=mat(T,PAL.tire,.95,.02);
  const mRim=mat(T,PAL.rim,.4,.7);
  const mHose=mat(T,PAL.hose,.8,.1);
  const cfg = MODEL_CFG[id];
  const main = mat(T, cfg.color, .55, .2);

  switch(cfg.base){
    case 'offroad':
      root.add(B(T,1.15,0.5,1.0,mBody,0,0.55,0));
      root.add(B(T,1.18,0.16,1.02,main,0,0.88,0));
      root.add(B(T,1.0,0.42,0.08,mDark,0,0.55,-0.5));
      root.add(offroadWheel(T,1,0.28,mTire,mRim));
      root.add(offroadWheel(T,-1,0.28,mTire,mRim));
      root.add(offroadWheel(T,1,-0.3,mTire,mRim));
      root.add(offroadWheel(T,-1,-0.3,mTire,mRim));
      break;
    case 'rideon':
      root.add(B(T,1.1,0.4,0.9,main,0,0.5,0));
      for(const xx of [-0.32,0.32]){
        root.add(C(T,0.34,0.34,0.06,mat(T,PAL.blade,.5,.6),xx,0.12,0.15,24));
        root.add(C(T,0.36,0.36,0.05,mDark,xx,0.14,0.15,24));
      }
      root.add(B(T,0.4,0.12,0.4,mDark,0,0.85,0.05));
      root.add(B(T,0.4,0.45,0.1,mDark,0,1.1,-0.12));
      for(const xx of [-0.42,0.42]){
        const stick=C(T,0.02,0.02,0.5,mDark,xx,0.7,0.2,8); stick.rotation.z=0.15; root.add(stick);
        root.add(S(T,0.05,mDark,xx+0.03,0.95,0.2));
      }
      break;
    case 'cart':
      root.add(B(T,0.9,0.55,0.7,main,0,0.5,0));
      root.add(B(T,0.86,0.12,0.66,mDark,0,0.84,0));
      for(const sx of [-1,1]) for(const zz of [-0.26,0.26]){
        const w=C(T,0.12,0.12,0.08,mTire,sx*0.42,0.12,zz,14); w.rotation.z=Math.PI/2; root.add(w);
      }
      break;
    case 'track':
      root.add(trackAssembly(T,1,mat(T,PAL.tire,.9,.05),mDark));
      root.add(trackAssembly(T,-1,mat(T,PAL.tire,.9,.05),mDark));
      root.add(B(T,0.7,0.28,0.7,mat(T,PAL.silver,.5,.5),0,0.34,0));
      break;
    case 'station':
      const mYellow=mat(T,PAL.yellow,.5,.2);
      for(let i=0;i<3;i++){
        const a=i/3*Math.PI*2+0.3;
        const leg=B(T,0.07,1.1,0.07,mYellow,Math.cos(a)*0.28,0.5,Math.sin(a)*0.28);
        leg.rotation.z=Math.cos(a)*0.28; leg.rotation.x=-Math.sin(a)*0.28; root.add(leg);
      }
      root.add(C(T,0.14,0.16,0.1,mDark,0,1.12,0,16));
      root.add(B(T,0.34,0.36,0.3,main,0,1.34,0));
      const lens=C(T,0.07,0.07,0.12,mDark,0,1.34,0.18,14); lens.rotation.x=Math.PI/2; root.add(lens);
      break;
  }

  const mEnd=mat(T,PAL.dark,.5,.4);
  switch(id){
    case 'level':
      for(const xx of [-0.22,0.22]){
        root.add(C(T,0.03,0.03,1.15,mat(T,PAL.chrome,.25,.85),xx,1.3,-0.42,12));
        root.add(B(T,0.16,0.26,0.12,mat(T,PAL.red,.45,.2),xx,1.9,-0.42));
      }
      const arm=B(T,0.12,0.12,0.7,mDark,0,0.42,-0.85); arm.rotation.x=-0.18; root.add(arm);
      root.add(B(T,1.35,0.16,0.28,mat(T,PAL.blade,.5,.6),0,0.22,-1.2));
      root.add(B(T,1.38,0.06,0.06,mDark,0,0.16,-1.34));
      root.add(hose(T,[[-0.22,1.6,-0.42],[-0.3,0.8,-0.6],[-0.15,0.5,-0.9]],mHose));
      root.add(hose(T,[[0.22,1.6,-0.42],[0.3,0.8,-0.6],[0.15,0.5,-0.9]],mHose));
      break;
    case 'screed':
      const a1=B(T,0.1,0.1,0.85,mDark,0,0.7,-0.55); a1.rotation.x=0.5; root.add(a1);
      const roller=C(T,0.07,0.07,1.2,mat(T,PAL.blade,.5,.6),0,0.25,-1.05,16); roller.rotation.z=Math.PI/2; root.add(roller);
      break;
    case 'panelMove': root.add(gantry(T,mDark,mat(T,PAL.red,.4,.3),false)); break;
    case 'panelInstall': root.add(gantry(T,mDark,mat(T,PAL.red,.4,.3),true)); break;
    case 'grind':
      root.add(C(T,0.3,0.3,0.06,mEnd,0,0.12,-0.5,24));
      root.add(C(T,0.26,0.26,0.4,main,0,1.15,0,18));
      root.add(hose(T,[[0.2,1.1,0],[0.45,0.9,-0.2],[0.2,0.3,-0.5]],mHose,0.03));
      break;
    case 'coat':
      const a2=B(T,0.1,0.1,0.8,mDark,0,0.65,-0.5); a2.rotation.x=0.45; root.add(a2);
      root.add(B(T,0.9,0.12,0.16,mat(T,PAL.blade,.5,.6),0,0.22,-1.0));
      break;
    case 'putty':
      root.add(B(T,0.5,1.0,0.5,main,0.18,1.0,0));
      const armP=arm6Axis(T,PAL.orange,'pad',mEnd); armP.position.set(-0.15,0.55,0); root.add(armP);
      break;
    case 'paint':
      root.add(B(T,0.5,1.2,0.5,main,0.18,1.1,0));
      const armPa=arm6Axis(T,PAL.orange,'spray',mEnd); armPa.position.set(-0.15,0.6,0); root.add(armPa);
      break;
    case 'tile':
      const hopper=B(T,0.6,0.5,0.5,main,0,0.5,0); hopper.rotation.x=-0.35; root.add(hopper);
      const armT=arm6Axis(T,PAL.dark,'pad',mat(T,PAL.cyan,.5,.2)); armT.position.set(0,0.7,0); root.add(armT);
      break;
    case 'pipeDetect':
      root.add(C(T,0.03,0.03,0.5,mat(T,PAL.chrome,.25,.85),0,0.6,0,10));
      root.add(B(T,0.2,0.14,0.14,mEnd,0,0.9,0));
      const lensD=C(T,0.05,0.05,0.06,mDark,0,0.9,0.1,12); lensD.rotation.x=Math.PI/2; root.add(lensD);
      root.add(S(T,0.05,mat(T,0xfff2b0,.4,.1),0.12,0.86,0));
      root.add(S(T,0.05,mat(T,0xfff2b0,.4,.1),-0.12,0.86,0));
      break;
    case 'pipeRepair':
      const sc1=B(T,0.05,0.6,0.05,mDark,-0.1,0.6,0); sc1.rotation.z=0.5; root.add(sc1);
      const sc2=B(T,0.05,0.6,0.05,mDark,0.1,0.6,0); sc2.rotation.z=-0.5; root.add(sc2);
      root.add(B(T,0.4,0.12,0.2,mEnd,0,0.95,0));
      root.add(hose(T,[[0.2,0.5,0.3],[0.4,0.3,0.5],[0.3,0.1,0.7]],mat(T,PAL.green,.7,.1),0.025));
      break;
    case 'facade':
      root.add(B(T,0.7,0.2,0.9,main,0,0.3,0));
      for(const sx of [-0.3,0.3]) for(const zz of [-0.35,0.35]){
        root.add(C(T,0.1,0.12,0.06,mDark,sx,0.12,zz,16));
        const wf=C(T,0.07,0.07,0.06,mDark,sx,0.2,zz); wf.rotation.z=Math.PI/2; root.add(wf);
      }
      root.add(B(T,0.5,0.1,0.12,mEnd,0,0.12,-0.45));
      root.add(B(T,0.5,0.1,0.12,mEnd,0,0.12,0.45));
      break;
  }
  return root;
}

export { buildModel, PAL };
