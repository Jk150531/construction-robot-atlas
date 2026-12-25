

const ROBOTS = [
  { id:"level", group:"楼地面混凝土类", anchor:"floor", name:"混凝土整平机器人", en:"CONCRETE LEVELING",
    photo:"assets/img/level.jpg",
    desc:"混凝土浇筑阶段振捣、刮平、收面并控制标高，激光找平系统控制板面平整度，四轮大胎越野底盘。",
    parts:"四轮越野底盘 · 激光信号柱 · 振捣/刮板机构 · 发动机舱 · 控制系统 · 供电系统",
    ops:"作业前点检设备与场地；机器人负责大面积整平，人工补边角、模板边与钢筋密集区；完成后覆盖成品保护。",
    tags:["振捣","刮平","激光找平"] },
  { id:"screed", group:"楼地面混凝土类", anchor:"floor", name:"混凝土抹平机器人", en:"SCREED FINISHING",
    photo:"assets/img/screed.jpg",
    desc:"混凝土初凝阶段提浆、二次精平收面，粉色轮式机身，前端摆臂带抹平横梁辊。",
    parts:"行走底盘 · 机身柜 · 摆臂支架 · 抹平横梁/辊 · 控制系统",
    ops:"控制行走速度与下压量；观察表面泛浆，避免同一部位重复研磨。",
    tags:["提浆","二次精平"] },
  { id:"trowel", group:"楼地面混凝土类", anchor:"floor", name:"混凝土抹光机器人", en:"POWER TROWEL",
    photo:"assets/img/trowel.jpg",
    desc:"混凝土终凝阶段二次提浆、压实及收光，座驾式双盘抹光机，带座椅、操纵杆与护栏。",
    parts:"双抹光盘 · 发动机舱 · 驾驶座椅 · 操纵杆组 · 防护护栏 · 轮组",
    ops:"把握终凝时机；多台分区作业时错开时间间隔；检查表面无龟裂、起砂、脱皮。",
    tags:["压实","收光"] },
  { id:"panelMove", group:"部品部件安装类", anchor:"panel", name:"墙板搬运机器人", en:"PANEL HANDLING",
    photo:"assets/img/panelMove.jpg",
    desc:"ALC 条板、陶粒混凝土板等墙板短距离运输与放置，蓝色轮式底盘配竖向门架。",
    parts:"轮式底盘 · 竖向门架 · 液压顶升 · 条板托架 · 控制系统",
    ops:"搬运路径无障碍；固定机构夹紧后再转运；就位后解除固定再撤离。",
    tags:["转运","夹紧固定"] },
  { id:"panelInstall", group:"部品部件安装类", anchor:"panel", name:"墙板安装机器人", en:"PANEL INSTALLATION",
    photo:"assets/img/panelInstall.jpg",
    desc:"材料夹取、转运及立板定位，视觉识别、距离与重力感知，门架举升托住墙板就位。",
    parts:"轮式底盘 · 门架立柱 · 升降油缸 · 夹抱机构 · 待安装墙板 · 控制系统",
    ops:"核对板型与编号；定位调整垂直与平整度；角码固定牢固后再松夹具。",
    tags:["立板","定位安装"] },
  { id:"grind", group:"装饰装修类", anchor:"decor", name:"地坪研磨机器人", en:"FLOOR GRINDER",
    photo:"assets/img/grind.jpg",
    desc:"对混凝土地坪打磨找平，粉色整机带顶部除尘集尘桶、吸尘软管、前研磨盘与侧轮。",
    parts:"行走底盘 · 前置研磨盘组 · 电机舱 · 顶部集尘桶 · 吸尘软管 · 侧轮/万向轮",
    ops:"分粗磨、细磨遍次；吸尘收集粉尘；检查基面平整度与无明显划痕。",
    tags:["研磨","基面处理"] },
  { id:"coat", group:"装饰装修类", anchor:"decor", name:"地坪涂敷机器人", en:"COATING APPLICATOR",
    photo:"assets/img/coat.jpg",
    desc:"基面上自动涂敷地坪漆，粉色机身配前伸摆臂与涂敷辊/刮板，控制涂层厚度与均匀度。",
    parts:"轮式底盘 · 机身涂料箱 · 摆臂支架 · 涂敷辊架 · 路径规划系统",
    ops:"基面干燥清洁；按路径往返涂敷；避免漏涂、堆积与交界接槎。",
    tags:["地坪漆","涂布"] },
  { id:"putty", group:"装饰装修类", anchor:"decor", name:"腻子喷涂机器人", en:"PUTTY SPRAYER",
    photo:"assets/img/putty.jpg",
    desc:"室内墙面、顶面腻子喷涂，橙色立式机身配六轴机械臂与打磨/喷涂末端，AI 规划路径。",
    parts:"轮式底盘 · 立式升降柜 · 六轴机械臂 · 末端打磨盘/喷枪 · 视觉路径系统",
    ops:"遮挡已完成的门窗与成品；控制喷枪距离与走枪速度；检查无流挂、漏喷。",
    tags:["腻子","喷涂"] },
  { id:"paint", group:"装饰装修类", anchor:"decor", name:"乳胶漆喷涂机器人", en:"PAINT SPRAYER",
    photo:"assets/img/paint.jpg",
    desc:"墙面顶面乳胶漆喷涂作业，橙色高柜机身配机械臂与喷涂末端，涂层均匀、色泽一致。",
    parts:"轮式底盘 · 高柜机身 · 机械臂 · 喷涂枪组 · 涂料系统 · 控制系统",
    ops:"保护地面与不需喷涂部位；漆膜干燥前避免触碰；复检色泽均匀度。",
    tags:["乳胶漆","面漆"] },
  { id:"tile", group:"装饰装修类", anchor:"decor", name:"地砖铺贴机器人", en:"TILE LAYING",
    photo:"assets/img/tile.jpg",
    desc:"地砖/石材摊铺、铺贴与找平压实，青色底盘配取砖斜面仓与机械臂取砖压盘。",
    parts:"底盘 · 取砖斜面仓 · 机械臂 · 铺贴压盘 · 砂浆/胶料供给 · 定位系统",
    ops:"预排砖、核对规格；控制砂浆饱满度；敲击压实并核对缝宽与平整度。",
    tags:["铺贴","找平压实"] },
  { id:"pipeDetect", group:"运维修复类", anchor:"repair", name:"管道检测机器人", en:"PIPE INSPECTION",
    photo:"assets/img/pipeDetect.jpg",
    desc:"地下排水管道内窥检测，银色双履带爬行底盘，前置升降摄像云台与照明。",
    parts:"双履带底盘 · 升降云台 · 旋转摄像镜头 · 照明灯组 · 线缆收放 · 上位机",
    ops:"作业前检查线缆与密封；爬行观察裂缝、渗漏、堵塞；记录缺陷位置与影像。",
    tags:["内窥","缺陷采集"] },
  { id:"pipeRepair", group:"运维修复类", anchor:"repair", name:"管网维修机器人", en:"PIPE REPAIR",
    photo:"assets/img/pipeRepair.jpg",
    desc:"进入管网完成局部修复、注浆或部件更换，履带底盘配剪式升降臂与修复作业头。",
    parts:"双履带底盘 · 剪式升降臂 · 修复作业头 · 传感检测 · 连接线缆 · 控制系统",
    ops:"确认修复方案与点位；作业后复测管道通畅性与密封性。",
    tags:["修复","特种作业"] },
  { id:"facade", group:"运维修复类", anchor:"repair", name:"幕墙清洗机器人", en:"FACADE CLEANER",
    photo:"assets/img/facade.jpg",
    desc:"高空外立面幕墙清洗，蓝白吸附式机身，四角吸盘转轮与上下清洗滚刷，替代人员高空作业。",
    parts:"吸附吸盘组 · 转轮行走机构 · 上下清洗滚刷 · 供水回收 · 安全系统 · 控制系统",
    ops:"作业前核验吊挂与吸附安全；清洗废液回收；风力超标时停止作业。",
    tags:["高空清洗","幕墙"] },
  { id:"measure", group:"测量类", anchor:"measure", name:"实测实量机器人", en:"DIMENSION SURVEY",
    photo:"assets/img/measure.jpg",
    desc:"自动完成墙面、地面、开间尺寸与平整度实测实量采集，黄色全站仪式机身立于三脚架。",
    parts:"三脚架 · 仪器头 · 测距传感器组 · 视觉识别 · 数据采集系统 · 天线",
    ops:"设定测点与路线；自动采集并生成实测数据；人工复核异常测点。",
    tags:["测距","数据采集"] },
  { id:"layOut", group:"测量类", anchor:"measure", name:"建筑放样机器人", en:"LAYOUT ROBOT",
    photo:"assets/img/layOut.jpg",
    desc:"依据 BIM/图纸在现场完成轴线、边线与标高放样定位，全站仪机身带提手、键盘屏与激光头。",
    parts:"提手框架 · 机身壳 · 激光望远镜 · 操作屏/按键 · 天线 · 基座",
    ops:"设站校核基准；按图纸投射放样线；与图纸复核点位偏差。",
    tags:["放样","激光定位"] }
];

const GROUPS = [
  { anchor:"floor",  title:"楼地面混凝土类" },
  { anchor:"panel",  title:"部品部件安装类" },
  { anchor:"decor",  title:"装饰装修类" },
  { anchor:"repair", title:"运维修复类" },
  { anchor:"measure",title:"测量类" }
];

const CASES = [
  { title:"建筑机器人 vs 传统人工，同场作业效率对比现场实录",
    meta:"抖音 · 多工序人机同场对比",
    url:"https://www.iesdouyin.com/share/video/7721879489248038154",
    stat:"覆盖墙面处理、地面整平、履带抹平、地坪研磨、地坪涂敷、ALC 条板安装等工序，与教材章节一一对应。" },
  { title:"找平机器人 vs 瓦工师傅，地坪找平对比实录",
    meta:"抖音 · 同条件双人工配，比效率与成型质量",
    url:"https://www.iesdouyin.com/share/video/7721886354577050880",
    stat:"机器人调好基准后可连续复制找平，表面平整度高、一次成型；人工需反复收光，适合理解整平/抹平工序的人机分工。" },
  { title:"抹灰人机大战，建筑机器人与传统人工现场对决",
    meta:"抖音 · 抹灰机器人与老师傅同台竞技",
    url:"https://www.iesdouyin.com/share/video/7721886987384278310",
    stat:"从速度到精度同场对比，对应教材腻子/喷涂类机器人章节。" },
  { title:"人工抹灰 vs 机器抹灰，现场对比实录",
    meta:"抖音 · 垂直度/厚度/数据留存对比",
    url:"https://www.iesdouyin.com/share/video/7721885634603896074",
    stat:"人工效果因人而异，机器人按数据标准施工、减少误差，数据可追溯。" },
  { title:"央企智能建造流水线，机器人协同作业实录",
    meta:"抖音 · 中建八局/四局/三局、上海建工、中铁等案例汇总",
    url:"https://www.iesdouyin.com/share/video/7721885852514700553",
    stat:"空中造楼机、钢筋绑扎、地坪三剑客、外墙喷涂等：用工减少约一半，喷涂效率约人工 9 倍，可作行业背景案例。" },
  { title:"建筑机器人 vs 传统人工，工效对比现场实录",
    meta:"抖音 · 各类机器人单方工效与人工成本对比",
    url:"https://www.iesdouyin.com/share/video/7721885307670449471",
    stat:"四盘抹光 400~600㎡/h、履带抹平 200~400㎡/h、智能抹灰最大 500㎡/h，可对照教材质量与效率要点。" }
];

/* 安全：文本一律走 textContent，不用 innerHTML 拼接，杜绝 HTML 注入 */
const bar=document.getElementById("groupsBar");
function el(tag, cls, text){
  const e=document.createElement(tag);
  if(cls) e.className=cls;
  if(text!=null) e.textContent=text;
  return e;
}
/* 图片加载加固：jsDelivr 镜像优先 -> 同源兜底 -> 失败换占位，避免移动端并发破图 */
const IMG_CDN="https://cdn.jsdelivr.net/gh/Jk150531/construction-robot-atlas@main/";
/* 国内 CDN（豆包图床）直连，微信/移动弱网优先走这里 */
const DCDN={
"assets/img/coat.jpg":"https://aka.doubaocdn.com/s/CGZVUx9n4Z",
"assets/img/facade.jpg":"https://aka.doubaocdn.com/s/oEg2c1HGzH",
"assets/img/grind.jpg":"https://aka.doubaocdn.com/s/313V8SojeC",
"assets/img/layOut.jpg":"https://aka.doubaocdn.com/s/VsUXhyKl74",
"assets/img/level.jpg":"https://aka.doubaocdn.com/s/PpMzjsOUZB",
"assets/img/measure.jpg":"https://aka.doubaocdn.com/s/c0o5wHAoge",
"assets/img/paint.jpg":"https://aka.doubaocdn.com/s/Zmu84yaykv",
"assets/img/panelInstall.jpg":"https://aka.doubaocdn.com/s/BtJx6dNGCF",
"assets/img/panelMove.jpg":"https://aka.doubaocdn.com/s/KoKJ8zjou8",
"assets/img/pipeDetect.jpg":"https://aka.doubaocdn.com/s/LUmVBuLb3Y",
"assets/img/pipeRepair.jpg":"https://aka.doubaocdn.com/s/Y91AohjfqA",
"assets/img/putty.jpg":"https://aka.doubaocdn.com/s/riJjh6K1Kg",
"assets/img/screed.jpg":"https://aka.doubaocdn.com/s/UUDwLIuSWu",
"assets/img/tile.jpg":"https://aka.doubaocdn.com/s/AcJdGVrhBu",
"assets/img/trowel.jpg":"https://aka.doubaocdn.com/s/2hGj9rVPq8",
"assets/img/sm/coat.webp":"https://aka.doubaocdn.com/s/Ns43v9SLJK",
"assets/img/sm/facade.webp":"https://aka.doubaocdn.com/s/MsGFwWFzsE",
"assets/img/sm/grind.webp":"https://aka.doubaocdn.com/s/4hEKRUCk6q",
"assets/img/sm/layOut.webp":"https://aka.doubaocdn.com/s/8bQtde6TiM",
"assets/img/sm/level.webp":"https://aka.doubaocdn.com/s/PAH65n44br",
"assets/img/sm/measure.webp":"https://aka.doubaocdn.com/s/N68HsuSMJ5",
"assets/img/sm/paint.webp":"https://aka.doubaocdn.com/s/dzrBCMku33",
"assets/img/sm/panelInstall.webp":"https://aka.doubaocdn.com/s/s64tODHYon",
"assets/img/sm/panelMove.webp":"https://aka.doubaocdn.com/s/4HWs890Ut0",
"assets/img/sm/pipeDetect.webp":"https://aka.doubaocdn.com/s/uGDUiSJ1Jr",
"assets/img/sm/pipeRepair.webp":"https://aka.doubaocdn.com/s/j4I0CJgmUP",
"assets/img/sm/putty.webp":"https://aka.doubaocdn.com/s/6KwPCdNIHU",
"assets/img/sm/screed.webp":"https://aka.doubaocdn.com/s/yOIFh19GiD",
"assets/img/sm/tile.webp":"https://aka.doubaocdn.com/s/UIylojZcVj",
"assets/img/sm/trowel.webp":"https://aka.doubaocdn.com/s/7kPP8MWaK3"
};

function wireShot(im, path){
  const sm=/\.jpg$/.test(path) ? path.replace(/^(.*)assets\/img\//,"$1assets/img/sm/").replace(/\.jpg$/,".webp") : null;
  const tries=[];
  const d1=DCDN[path]||null, d0=(sm&&DCDN[sm])||null;
  if(d1) tries.push(d1);
  if(d0) tries.push(d0);
  if(sm) tries.push(sm);
  tries.push(path); tries.push(IMG_CDN+path);
  if(sm) tries.push(IMG_CDN+sm);

  let k=0, timer=null;
  const arm=()=>{
    clearTimeout(timer);
    timer=setTimeout(()=>{ if(im.naturalWidth===0 && k<tries.length-1){ k++; im.src=tries[k]; arm(); } }, 6000);
  };
  const fail=()=>{
    clearTimeout(timer);
    im.style.display="none";
    const box=im.parentElement;
    if(box && !box.querySelector(".imgph")){
      const ph=document.createElement("span");
      ph.className="imgph"; ph.textContent="实拍图暂时加载失败";
      ph.setAttribute("style","position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:13px;letter-spacing:.06em;color:rgba(242,245,249,.45);background:linear-gradient(135deg,#12161c,#0b0e13)");
      box.appendChild(ph);
    }
  };
  im.addEventListener("error",()=>{ k++; if(k<tries.length){ im.src=tries[k]; arm(); } else fail(); });
  im.addEventListener("load",()=>clearTimeout(timer));
  im.dataset.src=tries[0];
  return im;
}
const picIO=("IntersectionObserver" in window) ? new IntersectionObserver((es)=>{
  for(const e of es){ if(e.isIntersecting){ const i=e.target; if(i.dataset.src && !i.getAttribute("src")) i.src=i.dataset.src; picIO.unobserve(i); } }
},{rootMargin:"500px 0px"}) : null;
function lazyAttach(im){
  im.loading="lazy"; im.decoding="async";
  if(picIO) picIO.observe(im);
  else if(im.dataset.src) im.src=im.dataset.src;
  return im;
}
GROUPS.forEach(g=>{
  const a=el("a","gchip",g.title); a.href="#"+g.anchor; a.dataset.anchor=g.anchor;
  bar.appendChild(a);
});

/* 机型卡片 */
const catalog=document.getElementById("catalog");
let idx=0;
GROUPS.forEach(g=>{
  const list=ROBOTS.filter(r=>r.anchor===g.anchor);
  if(!list.length) return;
  const block=el("section","group-block"); block.id=g.anchor;
  const gt=el("div","group-title");
  gt.appendChild(el("span","gn",g.title));
  gt.appendChild(el("span","gline"));
  gt.appendChild(el("span","gc",list.length+" 类"));
  block.appendChild(gt);
  const cards=el("div","cards");
  list.forEach((r,i)=>{
    idx++;
    const card=el("article", i===0 ? "card feature" : (i===1 ? "card wide" : "card"));
    const pic=el("div","pic");
    const img=document.createElement("img"); img.alt=r.name+"实拍参考"; wireShot(img, r.photo); lazyAttach(img);
    const no=el("span","idx"); const nb=el("b",null,String(idx).padStart(2,"0")); no.appendChild(nb);
    const tag=el("div","tag");
    r.tags.forEach(t=>tag.appendChild(el("span",null,t)));
    pic.append(img,no,tag);
    const body=el("div","body");
    body.appendChild(el("div","name",r.name));
    body.appendChild(el("div","en",r.en));
    body.appendChild(el("p","desc",r.desc));
    const meta=el("div","meta");
    const row1=el("div","row"); row1.appendChild(el("b",null,"结构组成")); row1.appendChild(el("span",null,r.parts));
    const row2=el("div","row"); row2.appendChild(el("b",null,"作业要点")); row2.appendChild(el("span",null,r.ops));
    meta.append(row1,row2); body.appendChild(meta);
    const v3=el("button","view3d"); v3.type="button";
    const ic=el("span","ic"); ic.textContent="🧊";
    const tx=el("span",null,"查看 3D 模型");
    v3.append(ic,tx); v3.dataset.id=r.id; body.appendChild(v3);
    card.append(pic,body);
    cards.appendChild(card);
  });
  block.appendChild(cards);
  catalog.appendChild(block);
});
const statNum=el("div","num"); statNum.id="statCount"; statNum.textContent=ROBOTS.length;
document.getElementById("statCount")?.replaceWith(statNum);
const small=document.createElement("small"); small.textContent="类"; statNum.appendChild(small);

/* 案例 */
const caseList=document.getElementById("caseList");
CASES.forEach(c=>{
  const cse=el("div","case");
  cse.appendChild(el("div","ct",c.title));
  cse.appendChild(el("div","cm",c.meta));
  cse.appendChild(el("div","cs",c.stat));
  const a=document.createElement("a"); a.href=c.url; a.target="_blank"; a.rel="noopener,noreferrer"; a.textContent="查看原视频 →";
  cse.appendChild(a);
  caseList.appendChild(cse);
});

/* 入场：Observer + 视口兜底 */
function revealIn(){
  document.querySelectorAll(".card,.case").forEach(el=>{
    const r=el.getBoundingClientRect();
    if(r.top<innerHeight-30 && r.bottom>0) el.classList.add("in");
  });
}
const io=new IntersectionObserver((entries)=>{
  entries.forEach(e=>{ if(e.isIntersecting) e.target.classList.add("in"); });
},{threshold:.1,rootMargin:"0px 0px -6% 0px"});
document.querySelectorAll(".card,.case").forEach(el=>io.observe(el));
addEventListener("load",revealIn,{once:true});
addEventListener("scroll",revealIn,{passive:true});
revealIn();

/* 鼠标视差：卡片跟随指针轻微透视倾斜（桌面端） */
const cardsAll=document.querySelectorAll(".card");
if(matchMedia("(pointer:fine)").matches){
  cardsAll.forEach(card=>{
    card.addEventListener("pointermove",e=>{
      const r=card.getBoundingClientRect();
      const x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
      card.style.transform=`perspective(900px) rotateY(${x*7}deg) rotateX(${-y*7}deg) translateY(-4px)`;
    });
    card.addEventListener("pointerleave",()=>{ card.style.transform=""; });
  });
}

/* 背景光斑滚动视差 */
const glows=[...document.querySelectorAll(".glow")];
if(matchMedia("(pointer:fine)").matches){
  addEventListener("scroll",()=>{
    const y=scrollY;
    glows.forEach(g=>{ const d=parseFloat(g.dataset.depth||0.05); g.style.transform=`translateY(${y*d}px)`; });
  },{passive:true});
}

/* 进度条 + 当前分组高亮 */
const prog=document.getElementById("prog");
const anchors=GROUPS.map(g=>document.getElementById(g.anchor));
const chips=[...document.querySelectorAll(".gchip")];
function onScroll(){
  const h=document.documentElement;
  const p=h.scrollTop/(h.scrollHeight-h.clientHeight||1);
  prog.style.width=(p*100)+"%";
  let cur=GROUPS[0].anchor;
  anchors.forEach(a=>{ if(a && a.getBoundingClientRect().top<160) cur=a.id; });
  chips.forEach(c=>c.classList.toggle("on",c.dataset.anchor===cur));
}
addEventListener("scroll",onScroll,{passive:true});

export { ROBOTS, GROUPS, CASES };

