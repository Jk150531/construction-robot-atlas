/* ============================================================
 * 建筑机器人程序化模型工厂 v2（ES module，导出 buildModel/PAL）
 * 依据 15 类真机实拍参考图用基础几何体＋圆角钣金搭建：
 *  - 圆角箱体（ExtrudeGeometry 倒角）代替硬边 Box
 *  - 面板分缝、铆钉、警示条纹贴图、发光传感器/灯组
 *  - 底盘五型：offroad 四轮越野 / rideon 座驾双盘 / cart 小型轮式 /
 *              track 双履带 / station 全站仪三脚架
 * ============================================================
 */
const PAL = {
  orange:0xe8622b, pink:0xd82b7a, blue:0x2a9bd6, cyan:0x46c2c9,
  yellow:0xf2b626, silver:0xc7ccd1, body:0x4d5862, dark:0x232a31,
  tire:0x1e2226, rim:0x8a9299, red:0xc21f2e, white:0xeef1f3, hose:0x14171a,
  blade:0x5a6268, chrome:0xc7ccd1, green:0x6aa84f, glass:0x25323b,
  amber:0xffb020, led:0x7fe3ff
};

/* ---------- 材质 ---------- */
function panelMat(T, color, rough=.42, metal=.18){
  return new T.MeshPhysicalMaterial({
    color, roughness:rough, metalness:metal,
    clearcoat:0.34, clearcoatRoughness:0.42, envMapIntensity:1.0
  });
}
function rawMat(T, color, rough=.6, metal=.25){
  return new T.MeshStandardMaterial({color, roughness:rough, metalness:metal, envMapIntensity:1.0});
}
function emitMat(T, color, intensity=1.2){
  return new T.MeshStandardMaterial({color, emissive:color, emissiveIntensity:intensity, roughness:.4, metalness:0});
}

/* ---------- 圆角箱体：footprint w×d，高 h，置于原点居中 ---------- */
function rboxGeo(T, w, h, d, r=0.03){
  r = Math.max(0.004, Math.min(r, w/2*0.85, d/2*0.85, h/2*0.85));
  const x = w/2 - r, z = d/2 - r;
  const s = new T.Shape();
  s.moveTo(-x, -d/2);
  s.lineTo(x, -d/2);
  s.absarc(x, -z, r, -Math.PI/2, 0, false);
  s.lineTo(w/2, z);
  s.absarc(x, z, r, 0, Math.PI/2, false);
  s.lineTo(-x, d/2);
  s.absarc(-x, z, r, Math.PI/2, Math.PI, false);
  s.lineTo(-w/2, -z);
  s.absarc(-x, -z, r, Math.PI, Math.PI*1.5, false);
  const geo = new T.ExtrudeGeometry(s, {
    depth: Math.max(h - r*0.7, 0.01), bevelEnabled: true,
    bevelSize: r*0.35, bevelThickness: r*0.35, bevelSegments: 2, curveSegments: 6
  });
  geo.rotateX(-Math.PI/2);
  geo.translate(0, -h/2 + r*0.35, 0);
  geo.computeVertexNormals();
  return geo;
}
function R(T, w, h, d, material, x=0, y=0, z=0, r=0.03){
  const m = new T.Mesh(rboxGeo(T, w, h, d, r), material);
  m.position.set(x, y, z);
  return m;
}

/* ---------- 基础几何 ---------- */
function B(T, w, h, d, material, x=0, y=0, z=0){
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); return m;
}
function C(T, rt, rb, h, material, x=0, y=0, z=0, seg=20){
  const m = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg), material);
  m.position.set(x, y, z); return m;
}
function S(T, r, material, x=0, y=0, z=0, seg=18){
  const m = new T.Mesh(new T.SphereGeometry(r, seg, Math.max(8, seg-4)), material);
  m.position.set(x, y, z); return m;
}
function Tor(T, r, tube, material, x=0, y=0, z=0){
  const m = new T.Mesh(new T.TorusGeometry(r, tube, 10, 24), material);
  m.position.set(x, y, z); return m;
}
/* 任意两点之间的杆件（管/腿/支臂），自动定向 */
function strut(T, a, b, thick, material, depth=null){
  const A = new T.Vector3(a[0], a[1], a[2]);
  const Bv = new T.Vector3(b[0], b[1], b[2]);
  const d = new T.Vector3().subVectors(Bv, A);
  const len = d.length();
  const m = new T.Mesh(new T.BoxGeometry(thick, len, depth || thick), material);
  m.position.copy(A).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize());
  return m;
}

/* ---------- 警示条纹贴图（程序化，不依赖外部图片） ---------- */
let STRIPE_TEX = null;
function stripeMat(T, repeatX=2){
  if(!STRIPE_TEX){
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#14181c'; ctx.fillRect(0, 0, 64, 64);
    ctx.strokeStyle = '#f2b626'; ctx.lineWidth = 15;
    for(let i = -64; i < 128; i += 30){
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 64, 64); ctx.stroke();
    }
    STRIPE_TEX = new T.CanvasTexture(c);
    STRIPE_TEX.wrapS = STRIPE_TEX.wrapT = T.RepeatWrapping;
    if(T.SRGBColorSpace) STRIPE_TEX.colorSpace = T.SRGBColorSpace;
    STRIPE_TEX.anisotropy = 4;
  }
  const tex = STRIPE_TEX.clone();
  tex.needsUpdate = true;
  tex.repeat.set(repeatX, 1);
  return new T.MeshStandardMaterial({map:tex, roughness:.62, metalness:.15});
}

/* ---------- 零件 ---------- */
function boltRing(T, count, radius, material, y, parent){
  for(let i=0;i<count;i++){
    const a = i/count*Math.PI*2;
    const b = C(T, 0.014, 0.014, 0.02, material, Math.cos(a)*radius, y, Math.sin(a)*radius, 8);
    parent.add(b);
  }
}

function superWheel(T, side, z, R0, W0, mTire, mRim, mHub){
  const g = new T.Group();
  const tire = C(T, R0, R0, W0, mTire, 0, 0, 0, 28); tire.rotation.z = Math.PI/2; g.add(tire);
  const shoulder = C(T, R0*0.86, R0*0.9, W0*1.04, mTire, 0, 0, 0, 28);
  shoulder.rotation.z = Math.PI/2; g.add(shoulder);
  const rim = C(T, R0*0.58, R0*0.58, W0*1.06, mRim, 0, 0, 0, 24); rim.rotation.z = Math.PI/2; g.add(rim);
  const hub = C(T, R0*0.2, R0*0.2, W0*1.14, mHub, 0, 0, 0, 16); hub.rotation.z = Math.PI/2; g.add(hub);
  for(let i=0;i<6;i++){
    const a = i/6*Math.PI*2;
    const spoke = B(T, W0*0.9, R0*0.12, R0*0.5, mRim, 0, Math.cos(a)*R0*0.34, Math.sin(a)*R0*0.34);
    spoke.rotation.x = a; g.add(spoke);
  }
  boltRing(T, 6, R0*0.2, mHub, 0, g);
  for(let i=0;i<16;i++){
    const a = i/16*Math.PI*2;
    const lug = B(T, W0*1.08, R0*0.09, R0*0.16, mTire, 0, Math.cos(a)*R0*0.95, Math.sin(a)*R0*0.95);
    lug.rotation.x = a; g.add(lug);
  }
  g.position.set(side*(W0*0.5 + 0.5), R0, z);
  return g;
}

function trackAssembly(T, side, mTrack, mFrame, mLight){
  const g = new T.Group();
  const W = 0.26, L = 1.04, H = 0.34, R0 = H/2, t = 0.036;
  /* 体育场形履带环：外形挤出 + 内孔，得到真正的环形履带 */
  const stadium = (rr) => {
    const s = new T.Shape();
    const half = Math.max(L/2 - rr, 0.001);
    s.moveTo(-half, -rr);
    s.lineTo(half, -rr);
    s.absarc(half, 0, rr, -Math.PI/2, Math.PI/2, false);
    s.lineTo(-half, rr);
    s.absarc(-half, 0, rr, Math.PI/2, Math.PI*1.5, false);
    return s;
  };
  const outer = stadium(R0);
  outer.holes.push(stadium(R0 - t));
  const beltGeo = new T.ExtrudeGeometry(outer, {depth:W, bevelEnabled:false, curveSegments:22});
  beltGeo.rotateY(Math.PI/2);
  beltGeo.translate(-W/2, 0, 0);
  beltGeo.computeVertexNormals();
  g.add(new T.Mesh(beltGeo, mTrack));
  /* 触地/上沿履齿 */
  for(const yy of [-R0 - 0.008, R0 + 0.008]){
    for(let i=0;i<7;i++){
      const zz = -(L/2 - R0) + (i/6)*(L - 2*R0);
      g.add(B(T, W*1.02, 0.022, 0.06, mTrack, 0, yy, zz));
    }
  }
  /* 负重轮 + 驱动轮 */
  for(const zz of [-0.3, 0, 0.3]){
    const w = C(T, R0 - t - 0.02, R0 - t - 0.02, W + 0.02, mFrame, 0, 0, zz, 20);
    w.rotation.z = Math.PI/2; g.add(w);
    const hub = C(T, 0.035, 0.035, W + 0.06, mFrame, 0, 0, zz, 12);
    hub.rotation.z = Math.PI/2; g.add(hub);
  }
  for(const zz of [-L/2 + R0, L/2 - R0]){
    const sp = C(T, R0 - t - 0.01, R0 - t - 0.01, W + 0.01, mFrame, 0, 0, zz, 18);
    sp.rotation.z = Math.PI/2; g.add(sp);
  }
  /* 侧向张紧臂与灯 */
  g.add(B(T, 0.02, 0.05, L*0.6, mFrame, W/2 + 0.012, 0.02, 0));
  const led = C(T, 0.02, 0.02, 0.03, mLight, W*0.6, 0.06, -L/2 + 0.18, 8);
  led.rotation.z = Math.PI/2; g.add(led);
  g.position.set(side*0.56, R0 + 0.02, 0);
  return g;
}

function joint(T, mFrame, x, y, z, r=0.05){
  const j = C(T, r, r, r*1.9, mFrame, x, y, z, 16); j.rotation.z = Math.PI/2; return j;
}

function arm6Axis(T, baseColor, endKind, mEnd, mDark, opt){
  opt = opt || {};
  const padR = opt.padR || 0.17;
  const g = new T.Group();
  const mArm = panelMat(T, baseColor, .38, .35);
  /* 底座转台 */
  g.add(R(T, 0.34, 0.1, 0.34, mDark, 0, 0.05, 0, 0.04));
  g.add(C(T, 0.13, 0.15, 0.14, mArm, 0, 0.16, 0, 20));
  g.add(joint(T, mDark, 0, 0.16, 0, 0.09));
  /* 大臂 */
  const upper = R(T, 0.13, 0.52, 0.13, mArm, 0, 0.44, 0, 0.03);
  upper.rotation.z = -0.34; g.add(upper);
  g.add(joint(T, mDark, 0.17, 0.63, 0, 0.075));
  /* 小臂 */
  const fore = R(T, 0.11, 0.44, 0.11, mArm, 0.35, 0.75, 0, 0.03);
  fore.rotation.z = 0.56; g.add(fore);
  g.add(joint(T, mDark, 0.51, 0.9, 0, 0.062));
  /* 腕部 */
  const wrist = C(T, 0.05, 0.05, 0.12, mDark, 0.58, 0.93, 0, 14); wrist.rotation.z = Math.PI/2; g.add(wrist);

  if(endKind === 'pad'){
    const faceDown = opt.padFace === 'down';
    const pad = C(T, padR, padR, 0.05, mEnd, 0.63, 0.93, 0, 22);
    const padRim = Tor(T, padR, 0.012, mDark, 0.65, 0.93, 0);
    if(faceDown){
      /* 盘面朝下：吸附/压贴作业用，圆柱轴本来就是 +y，不额外旋转，机位看到的是盘侧面 + 下缘 */
      pad.position.set(0.63, 0.9, 0);
      padRim.rotation.x = Math.PI/2; padRim.position.set(0.63, 0.88, 0);
    }else{
      pad.rotation.z = Math.PI/2;
      padRim.rotation.y = Math.PI/2;
    }
    g.add(pad); g.add(padRim);
  }else if(endKind === 'tilehead'){
    /* 铺贴吸压头：腕下吊一块带四条吸盘的压板（矩形压板比圆盘更像铺贴头，机位能看清板框与吸盘） */
    g.add(B(T, 0.1, 0.08, 0.1, mDark, 0.63, 0.97, 0));
    g.add(B(T, 0.3, 0.03, 0.3, mEnd, 0.63, 0.9, 0));
    g.add(B(T, 0.32, 0.02, 0.02, mDark, 0.63, 0.92, 0.15));
    g.add(B(T, 0.32, 0.02, 0.02, mDark, 0.63, 0.92, -0.15));
    for(const dx of [-0.1, 0.1]) for(const dz of [-0.1, 0.1]){
      g.add(C(T, 0.035, 0.045, 0.05, rawMat(T, PAL.dark, .8, .05), 0.63 + dx, 0.865, dz, 12));
    }
  }else if(endKind === 'spray'){
    g.add(B(T, 0.17, 0.09, 0.09, mEnd, 0.63, 0.92, 0));
    const nozzle = C(T, 0.028, 0.045, 0.1, mDark, 0.73, 0.92, 0, 12); nozzle.rotation.z = Math.PI/2; g.add(nozzle);
    const tip = C(T, 0.02, 0.02, 0.02, emitMat(T, PAL.led, 0.9), 0.79, 0.92, 0, 8); tip.rotation.z = Math.PI/2; g.add(tip);
  }else if(endKind === 'gripper'){
    g.add(B(T, 0.06, 0.16, 0.05, mEnd, 0.63, 0.96, 0.06));
    g.add(B(T, 0.06, 0.16, 0.05, mEnd, 0.63, 0.96, -0.06));
    g.add(B(T, 0.1, 0.05, 0.18, mEnd, 0.63, 0.87, 0));
  }else{
    g.add(C(T, 0.075, 0.075, 0.09, mEnd, 0.63, 0.93, 0, 14));
  }
  return g;
}

function gantry(T, mFrame, mHyd, panelMatIn, withPanel){
  const g = new T.Group();
  for(const xx of [-0.32, 0.32]){
    g.add(R(T, 0.09, 1.34, 0.09, mFrame, xx, 0.67, 0, 0.02));
    g.add(B(T, 0.11, 0.06, 0.11, mFrame, xx, 0.035, 0));
    g.add(B(T, 0.11, 0.06, 0.11, mFrame, xx, 1.32, 0));
  }
  g.add(R(T, 0.76, 0.09, 0.1, mFrame, 0, 1.3, 0, 0.02));
  g.add(C(T, 0.042, 0.042, 0.92, mHyd, 0, 0.62, 0, 14));
  g.add(C(T, 0.028, 0.028, 0.5, matChrome(T), 0, 1.14, 0, 12));
  /* 夹持臂 */
  const upperArm = B(T, 0.5, 0.07, 0.07, mFrame, 0, 1.12, 0.2);
  g.add(upperArm);
  for(const xx of [-0.18, 0.18]){
    g.add(B(T, 0.05, 0.16, 0.05, mFrame, xx, 1.03, 0.24));
    g.add(B(T, 0.1, 0.03, 0.1, mFrame, xx, 0.95, 0.24));
  }
  if(withPanel){
    const pn = R(T, 1.05, 0.56, 0.07, panelMatIn, 0, 0.72, 0.2, 0.02);
    g.add(pn);
    g.add(B(T, 1.02, 0.03, 0.02, mFrame, 0, 0.72, 0.24));
  }
  return g;
}

function matChrome(T){ return rawMat(T, PAL.chrome, .22, .9); }

function hose(T, pts, mHose, r=0.018){
  const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2])));
  const geo = new T.TubeGeometry(curve, 28, r, 8, false);
  return new T.Mesh(geo, mHose);
}

function dishLight(T, x, y, z, color, r=0.045){
  const g = new T.Group();
  g.add(C(T, r, r*0.92, 0.03, emitMat(T, color, 1.4), 0, 0, 0, 14));
  const ring = Tor(T, r*1.04, 0.008, rawMat(T, PAL.dark, .5, .5), 0, 0, 0);
  ring.rotation.x = Math.PI/2; g.add(ring);
  g.position.set(x, y, z);
  return g;
}

function sensorMast(T, height){
  const g = new T.Group();
  g.add(C(T, 0.026, 0.03, height, matChrome(T), 0, height/2, 0, 12));
  g.add(S(T, 0.05, rawMat(T, PAL.dark, .45, .4), 0, height, 0, 14));
  g.add(dishLight(T, 0.04, height + 0.03, 0.03, PAL.led, 0.018));
  return g;
}

/* ---------- 机型配置 ---------- */
const MODEL_CFG = {
  level:        { base:'offroad', color:PAL.orange },
  screed:       { base:'cart',    color:PAL.pink   },
  trowel:       { base:'rideon',  color:PAL.orange },
  panelMove:    { base:'cart',    color:PAL.blue   },
  panelInstall: { base:'cart',    color:PAL.blue   },
  grind:        { base:'cart',    color:PAL.pink   },
  coat:         { base:'cart',    color:PAL.pink   },
  putty:        { base:'cart',    color:PAL.orange },
  paint:        { base:'cart',    color:PAL.orange },
  tile:         { base:'cart',    color:PAL.cyan   },
  pipeDetect:   { base:'track',   color:PAL.silver },
  pipeRepair:   { base:'track',   color:PAL.silver },
  facade:       { base:'track',   color:PAL.blue   },
  measure:      { base:'station', color:PAL.yellow },
  layOut:       { base:'station', color:PAL.yellow }
};

function buildModel(T, id){
  const root = new T.Group();
  const cfg = MODEL_CFG[id] || MODEL_CFG.level;
  const mBody   = panelMat(T, PAL.body, .55, .3);
  const mDark   = rawMat(T, PAL.dark, .55, .38);
  const mTire   = rawMat(T, PAL.tire, .95, .02);
  const mRim    = rawMat(T, PAL.rim, .32, .78);
  const mHub    = rawMat(T, PAL.chrome, .22, .9);
  const mHose   = rawMat(T, PAL.hose, .82, .08);
  const mMain   = panelMat(T, new T.Color(cfg.color).lerp(new T.Color(0x9aa3ab), 0.16).getHex(), .46, .2);
  const mAccent = panelMat(T, 0xf0f3f6, .45, .1);
  const mGlass  = new T.MeshPhysicalMaterial({
    color:PAL.glass, roughness:.12, metalness:.1, transparent:true, opacity:.62,
    clearcoat:1, clearcoatRoughness:.08
  });
  const mEnd    = rawMat(T, PAL.dark, .5, .4);
  const mHazard = stripeMat(T, 2);

  /* 通用尾部/侧向标识 */
  function hazardStrip(parent, w, x, y, z, rotY=0){
    const s = new T.Mesh(new T.BoxGeometry(w, 0.05, 0.012), mHazard);
    s.position.set(x, y, z); s.rotation.y = rotY; parent.add(s);
  }
  function cornerLights(parent, w, h, d, y){
    for(const sx of [-1, 1]){
      parent.add(dishLight(T, sx*(w/2 - 0.07), y, d/2 + 0.005, PAL.amber, 0.032));
    }
  }

  /* ---------- 底盘 ---------- */
  switch(cfg.base){
    case 'offroad': {
      /* 车架 + 车体 */
      root.add(R(T, 1.1, 0.16, 1.5, mDark, 0, 0.28, 0, 0.04));
      root.add(R(T, 1.16, 0.5, 1.0, mBody, 0, 0.6, 0.05, 0.05));
      root.add(R(T, 1.18, 0.12, 1.02, mMain, 0, 0.89, 0.05, 0.05));
      /* 平机盖：深色盖板压在顶面上、四周留缝，不再是开口槽 */
      root.add(R(T, 1.0, 0.05, 0.8, mDark, 0, 0.965, 0.06, 0.03));
      for(let i=0;i<3;i++) root.add(B(T, 0.9, 0.018, 0.03, mAccent, 0, 0.994, -0.18 + i*0.18));
      /* 前格栅 */
      for(let i=0;i<5;i++) root.add(B(T, 0.9, 0.035, 0.02, mDark, 0, 0.6 + i*0.06, -0.46));
      hazardStrip(root, 1.0, 0, 0.52, -0.485);
      /* 挡泥板 */
      for(const sx of [-1,1]) for(const zz of [0.42, -0.42]){
        root.add(R(T, 0.2, 0.06, 0.62, mDark, sx*0.6, 0.58, zz, 0.03));
      }
      /* 车轮 */
      root.add(superWheel(T, 1, 0.42, 0.34, 0.22, mTire, mRim, mHub));
      root.add(superWheel(T, -1, 0.42, 0.34, 0.22, mTire, mRim, mHub));
      root.add(superWheel(T, 1, -0.42, 0.34, 0.22, mTire, mRim, mHub));
      root.add(superWheel(T, -1, -0.42, 0.34, 0.22, mTire, mRim, mHub));
      /* 驾驶位 */
      root.add(R(T, 0.34, 0.1, 0.3, mDark, 0, 1.0, -0.2, 0.03));
      root.add(R(T, 0.34, 0.34, 0.08, mDark, 0, 1.16, -0.32, 0.03));
      /* 排气 */
      root.add(C(T, 0.035, 0.04, 0.34, mHub, 0.44, 1.14, 0.3, 12));
      /* 灯 */
      cornerLights(root, 1.16, 0.5, 1.0, 0.9);
      break;
    }
    case 'rideon': {
      root.add(R(T, 0.86, 0.34, 0.68, mMain, 0, 0.48, -0.04, 0.06));
      root.add(R(T, 0.8, 0.1, 0.62, mDark, 0, 0.68, -0.04, 0.04));
      /* 双抹光盘：左右并列（真机就是两盘并排），盘心推到车身两侧之外，3/4 视角两盘都完整露出 */
      for(const sx of [-1, 1]){
        const px = sx*0.52, pz = -0.3;
        root.add(C(T, 0.32, 0.32, 0.06, rawMat(T, 0x7d868d, .4, .55), px, 0.1, pz, 32));
        root.add(C(T, 0.11, 0.11, 0.22, mHub, px, 0.24, pz, 16));      /* 盘心驱动马达（原来只有一根细轴，看着盘是飘的） */
        const ring = Tor(T, 0.32, 0.02, mMain, px, 0.145, pz); ring.rotation.x = Math.PI/2; root.add(ring);
        for(let i=0;i<4;i++){
          const bl = B(T, 0.58, 0.016, 0.08, mDark, px, 0.115, pz);
          bl.rotation.y = i/4*Math.PI; root.add(bl);
        }
        /* 支臂：车身侧壁铰座 → 盘心马达，整条连通 */
        root.add(joint(T, mDark, sx*0.4, 0.44, -0.18, 0.075));
        root.add(strut(T, [sx*0.4, 0.44, -0.18], [px, 0.3, pz], 0.06, mDark));
      }
      /* 座椅：坐垫 + 靠背 + 头枕 + 扶手 */
      root.add(R(T, 0.4, 0.08, 0.36, mDark, 0, 0.74, 0.02, 0.04));
      root.add(R(T, 0.38, 0.1, 0.34, rawMat(T, 0x2c3238, .88, .05), 0, 0.83, 0.03, 0.05));
      root.add(R(T, 0.38, 0.34, 0.1, rawMat(T, 0x2c3238, .88, .05), 0, 1.05, -0.19, 0.05));
      root.add(R(T, 0.26, 0.12, 0.07, rawMat(T, 0x2c3238, .88, .05), 0, 1.27, -0.21, 0.03));
      for(const sx of [-0.22, 0.22]) root.add(B(T, 0.035, 0.035, 0.28, mHub, sx, 0.95, 0.02));
      /* 护栏 */
      for(const sx of [-0.44, 0.44]) for(const zz of [-0.28, 0.28]){
        root.add(C(T, 0.016, 0.016, 0.5, mHub, sx, 0.95, zz, 10));
      }
      root.add(B(T, 0.9, 0.03, 0.03, mHub, 0, 1.19, -0.28));
      root.add(B(T, 0.9, 0.03, 0.03, mHub, 0, 1.19, 0.28));
      for(const sx of [-0.44, 0.44]) root.add(B(T, 0.03, 0.03, 0.58, mHub, sx, 1.19, 0));
      /* 操纵杆 */
      for(const xx of [-0.36, 0.36]){
        const stick = C(T, 0.022, 0.022, 0.46, mDark, xx, 0.68, 0.16, 10);
        stick.rotation.z = 0.16; root.add(stick);
        root.add(S(T, 0.05, mDark, xx + 0.04, 0.9, 0.16));
      }
      /* 支腿小轮：四只塞在车体底下四角（真机就是藏在机罩下的小脚轮），只露一小截轮缘接地 */
      for(const sx of [-1, 1]) for(const zz of [-0.26, 0.26]){
        const w = C(T, 0.1, 0.1, 0.07, mTire, sx*0.34, 0.1, zz, 16); w.rotation.z = Math.PI/2; root.add(w);
        root.add(strut(T, [sx*0.34, 0.28, zz], [sx*0.34, 0.14, zz], 0.04, mDark));
      }
      hazardStrip(root, 0.78, 0, 0.32, 0.295);
      cornerLights(root, 0.86, 0.34, 0.68, 0.62);
      break;
    }
    case 'cart': {
      root.add(R(T, 0.92, 0.5, 0.72, mBody, 0, 0.46, 0, 0.06));
      root.add(R(T, 0.94, 0.12, 0.74, mMain, 0, 0.76, 0, 0.05));
      root.add(R(T, 0.78, 0.06, 0.6, mDark, 0, 0.21, 0, 0.03));
      /* 侧向散热格栅 */
      for(const sx of [-1, 1]){
        for(let i=0;i<4;i++){
          root.add(B(T, 0.02, 0.03, 0.5, mDark, sx*0.465, 0.4 + i*0.07, 0));
        }
      }
      hazardStrip(root, 0.8, 0, 0.27, 0.365);
      hazardStrip(root, 0.8, 0, 0.27, -0.365);
      /* 万向轮：轮心 y=轮半径 0.115，轮底正好落在作业面上 */
      for(const sx of [-1, 1]) for(const zz of [-0.26, 0.26]){
        const w = C(T, 0.115, 0.115, 0.075, mTire, sx*0.42, 0.115, zz, 18); w.rotation.z = Math.PI/2; root.add(w);
        root.add(C(T, 0.05, 0.05, 0.09, mRim, sx*0.42, 0.115, zz, 12));
      }
      /* 前部防撞杠 + 急停 */
      root.add(B(T, 0.8, 0.05, 0.05, mDark, 0, 0.3, 0.37));
      root.add(C(T, 0.045, 0.045, 0.03, emitMat(T, PAL.red, .9), 0.3, 0.83, 0.3, 14));
      cornerLights(root, 0.92, 0.5, 0.72, 0.8);
      break;
    }
    case 'track': {
      root.add(trackAssembly(T, 1, rawMat(T, PAL.tire, .9, .06), mDark, emitMat(T, PAL.led, 1.2)));
      root.add(trackAssembly(T, -1, rawMat(T, PAL.tire, .9, .06), mDark, emitMat(T, PAL.led, 1.2)));
      root.add(R(T, 0.74, 0.26, 0.74, rawMat(T, PAL.silver, .4, .6), 0, 0.32, 0, 0.04));
      root.add(R(T, 0.66, 0.14, 0.66, mMain, 0, 0.5, 0, 0.05));
      root.add(B(T, 0.5, 0.02, 0.5, mDark, 0, 0.575, 0));
      hazardStrip(root, 0.6, 0, 0.44, 0.375);
      break;
    }
    case 'station': {
      /* 三脚架：腿从云台真正接到地面，两点定向 */
      const hubY = 1.02, footR = 0.52, legR = 0.1;
      for(let i=0;i<3;i++){
        const a = i/3*Math.PI*2 + 0.5;
        const top = [Math.cos(a)*legR, hubY, Math.sin(a)*legR];
        const mid = [Math.cos(a)*(footR*0.6), hubY*0.5, Math.sin(a)*(footR*0.6)];
        const bot = [Math.cos(a)*footR, 0.03, Math.sin(a)*footR];
        root.add(strut(T, top, mid, 0.05, mMain));
        root.add(strut(T, mid, bot, 0.038, rawMat(T, PAL.silver, .35, .6)));
        const kN = S(T, 0.035, mDark, mid[0], mid[1], mid[2], 12); root.add(kN);
        const foot = C(T, 0.045, 0.055, 0.05, mDark, bot[0], bot[1], bot[2], 12); root.add(foot);
      }
      /* 云台 + 基座 */
      root.add(C(T, 0.15, 0.185, 0.07, mDark, 0, hubY, 0, 20));
      root.add(C(T, 0.1, 0.1, 0.05, mHub, 0, hubY + 0.05, 0, 18));
      /* 仪器头 */
      root.add(R(T, 0.34, 0.36, 0.3, mMain, 0, hubY + 0.28, 0, 0.05));
      /* 顶盖：深色窄盖 + 浅色饰边，不再是一块压顶白板 */
      root.add(R(T, 0.3, 0.05, 0.26, mDark, 0, hubY + 0.485, 0, 0.02));
      root.add(B(T, 0.32, 0.018, 0.28, mAccent, 0, hubY + 0.512, 0));
      /* 镜筒：改朝机位一侧（-z），镜头正面可见 */
      const tube = C(T, 0.072, 0.072, 0.16, mDark, 0, hubY + 0.26, -0.22, 18); tube.rotation.x = Math.PI/2; root.add(tube);
      const lens = C(T, 0.062, 0.062, 0.02, emitMat(T, PAL.led, .55), 0, hubY + 0.26, -0.305, 18); lens.rotation.x = Math.PI/2; root.add(lens);
      root.add(Tor(T, 0.078, 0.01, mHub, 0, hubY + 0.26, -0.3));
      /* 提手：两根立柱落在机身两侧、横杆在顶上，不再从顶盖里长出来 */
      for(const sx of [-0.19, 0.19]) root.add(C(T, 0.018, 0.018, 0.2, mHub, sx, hubY + 0.6, 0.02, 10));
      root.add(B(T, 0.42, 0.024, 0.03, mHub, 0, hubY + 0.7, 0.02));
      /* 屏幕 + 按键（朝机位面） */
      root.add(B(T, 0.15, 0.075, 0.012, emitMat(T, 0x2a7fa8, .35), 0, hubY + 0.43, -0.153));
      for(let i=0;i<3;i++) root.add(B(T, 0.03, 0.02, 0.012, mDark, -0.06 + i*0.06, hubY + 0.12, -0.153));
      break;
    }
  }

  /* ---------- 机型专属作业件 ---------- */
  switch(id){
    case 'level': {
      /* 激光信号柱：先做机盖上的立柱座，柱身从座子里长出来（原来柱底埋在机盖里、看着像飘着两根杆） */
      for(const xx of [-0.24, 0.24]){
        root.add(B(T, 0.1, 0.06, 0.1, mDark, xx, 1.0, -0.34));
        const sock = Tor(T, 0.052, 0.01, mAccent, xx, 1.03, -0.34); sock.rotation.x = Math.PI/2; root.add(sock);
        root.add(C(T, 0.028, 0.028, 1.0, matChrome(T), xx, 1.52, -0.34, 12));
        root.add(C(T, 0.05, 0.05, 0.06, mDark, xx, 1.08, -0.34, 12));
        const cap = R(T, 0.13, 0.22, 0.1, rawMat(T, PAL.red, .4, .2), xx, 2.06, -0.34, 0.02); root.add(cap);
        root.add(dishLight(T, xx, 2.06, -0.285, PAL.led, 0.028));
      }
      /* 伸臂 + 刮板：刮板贴着作业面，伸臂从车体前缘下探到刮板中部铰座 */
      root.add(strut(T, [0, 0.56, -0.5], [0, 0.3, -1.06], 0.12, mDark));
      root.add(B(T, 0.32, 0.18, 0.14, mDark, 0, 0.22, -1.1));
      root.add(R(T, 1.4, 0.14, 0.26, rawMat(T, PAL.blade, .45, .62), 0, 0.08, -1.16, 0.03));
      root.add(B(T, 1.42, 0.04, 0.04, mDark, 0, 0.03, -1.28));
      root.add(B(T, 0.94, 0.02, 0.02, mHazard, 0, 0.14, -1.05));
      for(const sx of [-0.52, 0.52]) root.add(B(T, 0.06, 0.22, 0.18, mDark, sx, 0.26, -1.12));
      /* 振捣软管：从柱基侧向绕到刮板，不再从车顶斜穿过去 */
      for(const xx of [-0.2, 0.2]){
        const sd = xx < 0 ? -1 : 1;
        root.add(hose(T, [[xx, 0.96, -0.32], [sd*0.62, 0.78, -0.16], [sd*0.6, 0.42, -0.72], [sd*0.4, 0.3, -1.02]], mHose, 0.016));
      }
      break;
    }
    case 'screed': {
      /* 刮尺总成：两根摆臂从车体前下沿压到贴地刮尺两端，刮尺直接压在作业面上，
         振捣辊架在刮尺后上方、两端支耳落到刮尺上，整组从车身到地面连成一条 */
      const bladeY = 0.075, bladeZ = -0.78;   /* 原来 y=0.1，板底离地 3cm，贴地刮尺其实没贴地 */
      /* 贴地刮尺本体 + 上沿压条 + 前缘刀口 */
      root.add(R(T, 1.32, 0.14, 0.26, rawMat(T, 0x7d868d, .5, .6), 0, bladeY, bladeZ, 0.02));
      root.add(B(T, 1.28, 0.02, 0.2, rawMat(T, 0x9aa4ac, .45, .5), 0, bladeY + 0.075, bladeZ));
      root.add(B(T, 1.34, 0.03, 0.28, mDark, 0, bladeY + 0.085, bladeZ));
      root.add(B(T, 0.94, 0.02, 0.02, mHazard, 0, bladeY + 0.108, bladeZ - 0.13));
      root.add(B(T, 1.3, 0.05, 0.03, mDark, 0, bladeY - 0.048, bladeZ - 0.14));   /* 刀口压在板前下缘，底 0.002，别探到地面以下 */
      /* 摆臂：车体前脸铰座块（跨进壳体）-> 横向铰销 -> 斜摆臂 -> 刮尺端部夹座，整条压到刮尺上 */
      for(const sx of [-1, 1]){
        root.add(B(T, 0.15, 0.17, 0.14, mDark, sx*0.28, 0.46, -0.36));
        const pin = C(T, 0.05, 0.05, 0.075, mHub, sx*0.28, 0.46, -0.44, 14);
        pin.rotation.z = Math.PI/2; root.add(pin);
        root.add(strut(T, [sx*0.28, 0.46, -0.44], [sx*0.56, bladeY + 0.1, bladeZ + 0.05], 0.06, mDark));
        root.add(B(T, 0.11, 0.1, 0.15, mDark, sx*0.56, bladeY + 0.075, bladeZ + 0.05));  /* 端部夹座：骑在刮尺上沿 */
      }
      /* 振捣辊：水平轴，架在刮尺后上方，两端支耳落到刮尺上 */
      const rollY = bladeY + 0.17, rollZ = bladeZ + 0.24;
      const roller = C(T, 0.07, 0.07, 0.62, rawMat(T, PAL.blade, .42, .68), 0, rollY, rollZ, 22);
      roller.rotation.z = Math.PI/2; root.add(roller);
      const axle = C(T, 0.028, 0.028, 0.68, mHub, 0, rollY, rollZ, 12);
      axle.rotation.z = Math.PI/2; root.add(axle);
      for(const sx of [-0.31, 0.31]){
        root.add(B(T, 0.05, 0.16, 0.1, mDark, sx, rollY - 0.07, rollZ));
        root.add(strut(T, [sx, rollY - 0.12, rollZ], [sx*1.1, bladeY + 0.09, bladeZ + 0.05], 0.04, mDark));
      }
      break;
    }
    case 'panelMove': {
      root.add(gantry(T, mDark, rawMat(T, PAL.red, .4, .3), mAccent, false));
      /* 条板托架：托板 + 侧挡边 + 与立柱的连接梁，架上放一块待运条板 */
      root.add(B(T, 0.66, 0.06, 0.14, mDark, 0, 0.86, -0.26));
      for(const sx of [-1, 1]){
        root.add(B(T, 0.06, 0.62, 0.06, mDark, sx*0.28, 1.18, -0.28));
        root.add(B(T, 0.06, 0.05, 0.18, mDark, sx*0.28, 0.89, -0.22));
      }
      root.add(R(T, 0.54, 0.82, 0.05, rawMat(T, 0xdfe4e8, .85, .04), 0, 1.26, -0.36, 0.012));
      root.add(B(T, 0.56, 0.02, 0.02, mHazard, 0, 0.9, -0.33));
      /* 夹持臂：两根侧挡边各伸出一段前臂 + 压块咬住条板两侧（原来夹持臂在车身另一侧，条板等于没人扶） */
      for(const sx of [-1, 1]){
        root.add(strut(T, [sx*0.28, 1.2, -0.26], [sx*0.28, 1.2, -0.37], 0.05, mDark));
        root.add(B(T, 0.07, 0.12, 0.05, mDark, sx*0.28, 1.2, -0.39));
      }
      break;
    }
    case 'panelInstall': {
      root.add(gantry(T, mDark, rawMat(T, PAL.red, .4, .3), mAccent, false));
      /* 待装墙板：立在车前一侧地面，底边落地，门架前伸臂夹住板上沿 */
      root.add(R(T, 0.76, 0.92, 0.05, rawMat(T, 0xdfe4e8, .8, .04), 0, 0.47, -0.6, 0.012));
      for(const sx of [-0.2, 0.2]){
        root.add(strut(T, [sx, 1.28, -0.06], [sx, 0.97, -0.56], 0.045, mDark));
        root.add(B(T, 0.07, 0.14, 0.05, mDark, sx, 0.9, -0.6));
        root.add(B(T, 0.09, 0.05, 0.12, mDark, sx, 0.82, 0.56));
      }
      root.add(B(T, 0.76, 0.025, 0.02, mHazard, 0, 0.06, -0.625));
      break;
    }
    case 'grind': {
      /* 前置双研磨盘：斜臂 -> 臂端法兰 -> 单根电机柱 -> 盘体；盘缘贴四段吸尘罩壁 */
      for(const xx of [-0.32, 0.32]){
        root.add(strut(T, [xx, 0.36, -0.28], [xx, 0.33, -0.62], 0.08, mDark));
        root.add(B(T, 0.13, 0.1, 0.13, mDark, xx, 0.32, -0.66));                     /* 臂端法兰，原来这里只有一个 0.05 的圆钉 */
        root.add(C(T, 0.075, 0.075, 0.22, mHub, xx, 0.21, -0.7, 16));                /* 单根电机柱（原来两根错位的短柱，看着像盘上插了两颗钉子） */
        root.add(C(T, 0.24, 0.24, 0.07, rawMat(T, 0x7d868d, .4, .55), xx, 0.095, -0.7, 28));
        const ring = Tor(T, 0.235, 0.013, mMain, xx, 0.14, -0.7); ring.rotation.x = Math.PI/2; root.add(ring);
        for(let i=0;i<3;i++){
          const a = i/3*Math.PI*2;
          root.add(B(T, 0.11, 0.02, 0.06, mDark, xx + Math.cos(a)*0.15, 0.06, -0.7 + Math.sin(a)*0.15));
        }
      }
      /* 每个盘一圈吸尘罩：四段罩壁贴着盘缘（有开口，盘面看得见）+ 顶部罩沿环 + 三根吊杆吊到电机柱上，
         原来是一整只悬在盘上方的黑圈，既没接到盘、也没接到臂，看着像飘着的铁环 */
      for(const xx of [-0.32, 0.32]){
        for(let i=0;i<4;i++){
          const a = i/4*Math.PI*2;
          const w = B(T, 0.17, 0.09, 0.02, mDark, xx + Math.cos(a)*0.255, 0.12, -0.7 + Math.sin(a)*0.255);
          w.rotation.y = -a; root.add(w);
        }
        const lip = Tor(T, 0.255, 0.018, mDark, xx, 0.165, -0.7); lip.rotation.x = Math.PI/2; root.add(lip);
        for(let i=0;i<3;i++){
          const a = i/3*Math.PI*2 + 0.6;
          root.add(strut(T, [xx + Math.cos(a)*0.255, 0.17, -0.7 + Math.sin(a)*0.255], [xx + Math.cos(a)*0.075, 0.3, -0.7 + Math.sin(a)*0.075], 0.025, mDark));
        }
      }
      root.add(C(T, 0.24, 0.24, 0.42, mAccent, 0, 1.16, 0.05, 24));
      root.add(C(T, 0.25, 0.25, 0.04, mDark, 0, 1.38, 0.05, 24));
      root.add(C(T, 0.25, 0.25, 0.04, mDark, 0, 0.94, 0.05, 24));
      for(const sx of [-1, 1]) root.add(B(T, 0.05, 0.1, 0.02, mHub, sx*0.2, 1.2, 0.05));
      root.add(hose(T, [[0.22, 1.1, 0.05], [0.44, 0.86, -0.26], [0.3, 0.34, -0.6]], mHose, 0.032));
      root.add(hose(T, [[-0.2, 0.98, 0.02], [-0.42, 0.7, -0.2], [-0.26, 0.3, -0.62]], mHose, 0.028));
      break;
    }
    case 'coat': {
      /* 涂敷辊架：双摆臂 + 横梁 + 水平辊轴 + 供料软管 */
      const beamY = 0.54, beamZ = -0.72;
      root.add(R(T, 1.06, 0.12, 0.14, mDark, 0, beamY, beamZ, 0.02));
      for(const sx of [-1, 1]){
        root.add(B(T, 0.09, 0.1, 0.16, mDark, sx*0.3, 0.8, -0.38));
        root.add(joint(T, mDark, sx*0.3, 0.8, -0.38, 0.05));
        root.add(strut(T, [sx*0.3, 0.8, -0.4], [sx*0.5, beamY + 0.02, beamZ + 0.03], 0.06, mDark));
      }
      const roll = C(T, 0.1, 0.1, 1.0, rawMat(T, 0x2f6d86, .55, .3), 0, 0.28, beamZ - 0.04, 20);
      roll.rotation.z = Math.PI/2; root.add(roll);
      const rollAxle = C(T, 0.036, 0.036, 1.08, mHub, 0, 0.28, beamZ - 0.04, 12);
      rollAxle.rotation.z = Math.PI/2; root.add(rollAxle);
      for(const sx of [-0.46, 0.46]){
        root.add(B(T, 0.06, 0.22, 0.12, mDark, sx, 0.38, beamZ - 0.04));
        root.add(strut(T, [sx, beamY - 0.06, beamZ], [sx, 0.44, beamZ - 0.04], 0.045, mDark));
      }
      /* 涂料箱：坐在车顶后侧，深色箱盖 + 警示贴 + 侧向出料口，送料软管沿机身左侧绕下去 */
      root.add(R(T, 0.42, 0.22, 0.34, mAccent, -0.02, 0.93, 0.16, 0.03));
      root.add(B(T, 0.44, 0.03, 0.36, mDark, -0.02, 1.05, 0.16));
      root.add(C(T, 0.05, 0.05, 0.08, mDark, -0.14, 1.1, 0.16, 12));
      root.add(B(T, 0.3, 0.02, 0.02, mHazard, -0.02, 0.99, -0.02));
      root.add(hose(T, [[-0.24, 1.0, 0.1], [-0.42, 0.82, -0.2], [-0.24, 0.6, -0.6]], mHose, 0.022));
      break;
    }
    case 'putty': {
      root.add(R(T, 0.46, 0.96, 0.46, mMain, 0.2, 1.06, 0, 0.05));
      root.add(R(T, 0.4, 0.06, 0.4, mAccent, 0.2, 1.55, 0, 0.03));
      /* 料桶：挂在机身前面偏左（机位一侧），桶身后缘压在机身前面板上，桶座从面板伸出 */
      root.add(C(T, 0.13, 0.13, 0.3, mAccent, -0.26, 0.62, -0.44, 18));
      root.add(C(T, 0.135, 0.135, 0.03, mDark, -0.26, 0.76, -0.44, 18));
      root.add(B(T, 0.34, 0.06, 0.18, mDark, -0.2, 0.44, -0.4));
      root.add(hose(T, [[-0.26, 0.76, -0.4], [-0.14, 0.9, -0.16], [0.02, 0.88, -0.22]], mHose, 0.02));
      /* 打磨机械臂：车顶左前起臂，斜向前右，端部打磨盘朝作业面 */
      const armP = arm6Axis(T, PAL.orange, 'pad', mEnd, mDark, {padR:0.12});
      armP.position.set(-0.32, 0.8, -0.16);
      armP.rotation.y = 0.7;
      armP.scale.set(0.85, 0.78, 0.85);
      root.add(armP);
      break;
    }
    case 'paint': {
      root.add(R(T, 0.48, 1.18, 0.48, mMain, 0.2, 1.18, 0, 0.05));
      root.add(R(T, 0.42, 0.06, 0.42, mAccent, 0.2, 1.79, 0, 0.03));
      root.add(B(T, 0.18, 0.02, 0.02, mHazard, 0.2, 1.5, 0.245));
      /* 涂料桶：挂在机身前面偏左，桶座从前面板伸出，两道立筋压住桶身 */
      root.add(C(T, 0.13, 0.13, 0.32, mAccent, -0.26, 0.63, -0.46, 18));
      root.add(C(T, 0.135, 0.135, 0.03, mDark, -0.26, 0.78, -0.46, 18));
      root.add(B(T, 0.34, 0.06, 0.18, mDark, -0.2, 0.44, -0.42));
      for(const sx of [-1, 1]) root.add(B(T, 0.03, 0.16, 0.03, mDark, -0.26 + sx*0.12, 0.5, -0.46));
      /* 喷涂机械臂：车顶左前起臂，斜向前右，喷枪朝外 */
      const armPa = arm6Axis(T, PAL.orange, 'spray', mEnd, mDark);
      armPa.position.set(-0.32, 0.8, -0.16);
      armPa.rotation.y = 0.7;
      armPa.scale.set(0.85, 0.78, 0.85);
      root.add(armPa);
      root.add(hose(T, [[0.46, 0.78, 0.14], [0.16, 1.0, -0.16], [-0.04, 0.94, -0.26]], mHose, 0.02));
      break;
    }
    case 'tile': {
      const hopper = R(T, 0.62, 0.44, 0.52, mMain, 0, 0.56, 0.06, 0.04);
      hopper.rotation.x = -0.3; root.add(hopper);
      root.add(R(T, 0.6, 0.04, 0.5, mDark, 0, 0.76, 0.02, 0.02));
      /* 前置抹浆板：车头短颈把浆料斗顶出车外（露在车体前面看得见），两根立柱再撑到贴地刮板 */
      root.add(B(T, 0.36, 0.22, 0.28, mDark, 0, 0.5, -0.44));
      root.add(R(T, 0.5, 0.24, 0.36, mMain, 0, 0.52, -0.52, 0.03));
      root.add(R(T, 0.52, 0.04, 0.38, mDark, 0, 0.66, -0.52, 0.02));
      root.add(B(T, 0.16, 0.06, 0.14, mDark, 0, 0.4, -0.68));
      root.add(B(T, 0.52, 0.06, 0.08, mDark, 0, 0.16, -0.72));
      for(const sx of [-0.2, 0.2]){
        root.add(S(T, 0.04, mDark, sx, 0.42, -0.6, 12));
        root.add(strut(T, [sx, 0.4, -0.6], [sx, 0.1, -0.7], 0.055, mDark));   /* 原来只压到 y=0.17，离板面还差 8cm，刮板像悬在半空 */
        root.add(B(T, 0.07, 0.07, 0.1, mDark, sx, 0.4, -0.6));
      }
      root.add(B(T, 0.46, 0.05, 0.07, mDark, 0, 0.115, -0.7));               /* 两根立柱底部的横梁，明确压在刮板上 */
      root.add(R(T, 0.62, 0.06, 0.24, rawMat(T, 0x7d868d, .5, .55), 0, 0.035, -0.7, 0.02));
      root.add(B(T, 0.5, 0.02, 0.02, mHazard, 0, 0.7, -0.33));
      const armT = arm6Axis(T, PAL.dark, 'tilehead', rawMat(T, PAL.cyan, .45, .25), mDark);
      armT.position.set(0.02, 0.8, 0.1);
      armT.rotation.y = 0.5;
      root.add(armT);
      break;
    }
    case 'pipeDetect': {
      root.add(C(T, 0.028, 0.028, 0.46, matChrome(T), 0, 0.72, 0.02, 10));
      const head = R(T, 0.22, 0.15, 0.16, mEnd, 0, 1.02, 0.02, 0.02); root.add(head);
      const lensD = C(T, 0.05, 0.05, 0.07, mDark, 0, 1.02, 0.11, 14); lensD.rotation.x = Math.PI/2; root.add(lensD);
      root.add(dishLight(T, 0.14, 0.99, 0.06, 0xfff2b0, 0.03));
      root.add(dishLight(T, -0.14, 0.99, 0.06, 0xfff2b0, 0.03));
      root.add(C(T, 0.06, 0.06, 0.1, mDark, 0, 0.52, 0, 14));
      /* 线缆盘：甩到车体右侧外面，加悬臂支架，正面一眼能看到盘 */
      const reel = C(T, 0.16, 0.16, 0.2, mDark, 0.5, 0.5, 0.16, 20); reel.rotation.z = Math.PI/2; root.add(reel);
      const flange = Tor(T, 0.16, 0.016, mAccent, 0.6, 0.5, 0.16); flange.rotation.y = Math.PI/2; root.add(flange);
      root.add(B(T, 0.2, 0.05, 0.05, mDark, 0.42, 0.5, 0.16));
      root.add(strut(T, [0.34, 0.42, 0.16], [0.5, 0.5, 0.16], 0.03, mHub));
      root.add(hose(T, [[0.56, 0.4, 0.24], [0.5, 0.24, 0.42], [-0.08, 0.2, 0.46]], mHose, 0.014));
      break;
    }
    case 'pipeRepair': {
      /* 剪叉升降：上下平台 + 两对交叉臂 + 端部铰销 + 中铰轴 + 液压缸 + 线缆 */
      const y0 = 0.6, y1 = 1.06, armX = 0.22;
      root.add(R(T, 0.58, 0.06, 0.52, mDark, 0, y0, 0, 0.02));
      for(const zc of [-0.12, 0.12]){
        root.add(strut(T, [-armX, y0 + 0.02, zc], [armX, y1 - 0.02, zc], 0.05, mDark));
        root.add(strut(T, [armX, y0 + 0.02, zc], [-armX, y1 - 0.02, zc], 0.05, mDark));
        for(const px of [-armX, armX]) for(const py of [y0 + 0.02, y1 - 0.02]){
          const pin = C(T, 0.028, 0.028, 0.075, mHub, px, py, zc, 10);
          pin.rotation.x = Math.PI/2; root.add(pin);
        }
      }
      const mid = C(T, 0.034, 0.034, 0.32, mHub, 0, (y0 + y1)/2, 0, 12);
      mid.rotation.x = Math.PI/2; root.add(mid);
      root.add(R(T, 0.6, 0.07, 0.54, mDark, 0, y1 + 0.03, 0, 0.02));
      /* 液压缸 */
      root.add(strut(T, [0, y0 + 0.05, 0.2], [0.02, y1 - 0.03, 0.06], 0.055, rawMat(T, PAL.red, .4, .3)));
      /* 维修作业头：平台上的转台 + 立柱 + 横臂 + 朝机位的夹具头（双夹爪 + 摄像头 + 补光灯），
         天线单独立在平台后角（原来天线从作业盒里穿出来，看着像盒子被剖开） */
      root.add(C(T, 0.1, 0.11, 0.07, mDark, 0, y1 + 0.075, 0, 18));
      root.add(B(T, 0.09, 0.26, 0.1, mDark, 0, y1 + 0.2, 0));
      root.add(B(T, 0.1, 0.1, 0.22, mDark, 0, y1 + 0.31, -0.1));
      root.add(R(T, 0.15, 0.14, 0.18, mMain, 0, y1 + 0.31, -0.24, 0.02));
      root.add(B(T, 0.05, 0.12, 0.05, mDark, -0.06, y1 + 0.22, -0.3));
      root.add(B(T, 0.05, 0.12, 0.05, mDark, 0.06, y1 + 0.22, -0.3));
      const camR = C(T, 0.04, 0.04, 0.05, mDark, 0, y1 + 0.36, -0.33, 14); camR.rotation.x = Math.PI/2; root.add(camR);
      root.add(C(T, 0.03, 0.03, 0.012, emitMat(T, PAL.led, 1.0), 0, y1 + 0.36, -0.36, 12));
      root.add(dishLight(T, 0.13, y1 + 0.3, -0.28, PAL.amber, 0.02));
      root.add(C(T, 0.02, 0.02, 0.22, matChrome(T), 0.21, y1 + 0.14, 0.2, 10));
      root.add(hose(T, [[0.26, y1 - 0.02, -0.14], [0.38, 0.86, -0.28], [0.26, 0.62, -0.3]], rawMat(T, PAL.green, .7, .1), 0.02));
      break;
    }
    case 'facade': {
      /* 吸附式机身 + 四角吸盘转轮 */
      root.add(R(T, 0.76, 0.2, 0.96, mMain, 0, 0.32, 0, 0.04));
      root.add(R(T, 0.6, 0.06, 0.8, mAccent, 0, 0.44, 0, 0.03));
      /* 吸盘：四只直接吸在前脸中部、盘面朝外（避开前缘滚刷，正面一眼能认出是吸盘组） */
      for(const sx of [-0.32, -0.11, 0.11, 0.32]){
        const cup = C(T, 0.085, 0.085, 0.05, rawMat(T, 0x3d444a, .8, .06), sx, 0.33, -0.5, 18);
        cup.rotation.x = Math.PI/2; root.add(cup);
        const rim = Tor(T, 0.095, 0.012, mAccent, sx, 0.33, -0.523); root.add(rim);
        const hub = C(T, 0.032, 0.032, 0.05, mHub, sx, 0.33, -0.53, 10);
        hub.rotation.x = Math.PI/2; root.add(hub);
      }
      /* 主清洗滚刷（前缘，完全露出） */
      {
        const zz = -0.74;
        const brush = C(T, 0.12, 0.12, 0.56, rawMat(T, 0x5f7a86, .9, .05), 0, 0.15, zz, 20);
        brush.rotation.z = Math.PI/2; root.add(brush);
        const hub = C(T, 0.035, 0.035, 0.66, mHub, 0, 0.15, zz, 12); hub.rotation.z = Math.PI/2; root.add(hub);
        for(let i=0;i<8;i++){
          const a = i/8*Math.PI*2;
          const tuft = B(T, 0.56, 0.03, 0.03, rawMat(T, 0x8fa6b3, .95, .02), 0, 0.15 + Math.cos(a)*0.11, zz + Math.sin(a)*0.11);
          tuft.rotation.x = a; root.add(tuft);
        }
        for(const sx of [-1, 1]){
          root.add(strut(T, [sx*0.3, 0.3, -0.42], [sx*0.3, 0.18, zz + 0.1], 0.04, mDark));
          root.add(B(T, 0.05, 0.1, 0.08, mDark, sx*0.3, 0.16, zz + 0.06));
        }
      }
      /* 后缘刮水胶条（不再用第二根滚刷，避免被履带完全挡死） */
      root.add(B(T, 0.94, 0.05, 0.03, rawMat(T, 0x24282c, .95, .02), 0, 0.09, 0.6));
      root.add(B(T, 0.9, 0.08, 0.02, mDark, 0, 0.16, 0.585));
      root.add(C(T, 0.03, 0.03, 0.16, matChrome(T), 0, 0.56, -0.3, 10));
      root.add(dishLight(T, 0, 0.64, -0.3, PAL.amber, 0.028));
      break;
    }
    case 'measure': {
      /* 测距传感仓 + 短天线 + 指示灯 */
      root.add(R(T, 0.14, 0.1, 0.1, mDark, -0.13, 1.22, -0.2, 0.02));
      root.add(C(T, 0.04, 0.04, 0.02, emitMat(T, PAL.led, .8), -0.13, 1.22, -0.26, 12));
      root.add(B(T, 0.12, 0.02, 0.02, mHazard, 0, 1.38, -0.157));
      const mastM = sensorMast(T, 0.2); mastM.position.set(0.14, 1.46, -0.04); root.add(mastM);
      root.add(C(T, 0.028, 0.028, 0.05, emitMat(T, PAL.amber, 1.2), 0.14, 1.7, -0.04, 10));
      break;
    }
    case 'layOut': {
      /* 放样：顶部激光发射头（朝下打点）+ 天线 + 墙面小灯带 */
      const mastL = sensorMast(T, 0.16); mastL.position.set(-0.15, 1.46, 0.06); root.add(mastL);
      root.add(C(T, 0.062, 0.072, 0.12, mDark, 0.16, 1.6, -0.05, 16));
      root.add(C(T, 0.052, 0.052, 0.02, emitMat(T, PAL.amber, 1.1), 0.16, 1.53, -0.05, 14));
      root.add(Tor(T, 0.07, 0.008, mHub, 0.16, 1.6, -0.05));
      root.add(B(T, 0.06, 0.05, 0.06, mDark, 0.16, 1.5, -0.05));
      for(let i=0;i<4;i++) root.add(B(T, 0.05, 0.014, 0.012, mAccent, -0.075 + i*0.05, 1.24, -0.153));
      root.add(B(T, 0.14, 0.02, 0.02, mHazard, 0, 1.1, -0.157));
      break;
    }
  }

  /* ---------- 统一收尾：居中、阴影、材质补偿 ---------- */
  root.traverse(o => {
    if(o.isMesh){
      o.castShadow = true;
      o.receiveShadow = true;
      if(o.material && o.material.isMeshStandardMaterial){
        o.material.envMapIntensity = 1.05;
      }
    }
  });
  return root;
}

export { buildModel, PAL };



