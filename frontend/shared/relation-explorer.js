"use strict";
const calligraphy=window.CALLIGRAPHY_ATLAS;
const {nodes,edges,groups,colors}=calligraphy||window.STAR_RAIL_ATLAS;
if(calligraphy){
 for(const n of nodes){
  if(n.community==="作品")n.shape="square";
 }
}
const $=id=>document.getElementById(id);
const byId=new Map(nodes.map(n=>[n.id,n]));
const enabled=new Set(Object.keys(colors));
const dot=c=>`<i class="dot" style="background:${c}"></i>`;
const mobile=matchMedia("(max-width:700px)");
let selected=calligraphy?"兰亭序":"开拓者", view="network", metric="bridge", search="", group="";
const norm=s=>s.toLowerCase().replace(/[\s·.《》]/g,"");
const archive=new Map((calligraphy?.archive||[]).map(n=>[n.id,n]));
const workMatches=(w,q)=>norm(w.title+w.name).includes(q);
const lineageIds=new Set();
const isLearning=([a,b,t])=>["师承","取法"].includes(t)&&!byId.get(a).shape&&!byId.get(b).shape;
if(calligraphy)for(const edge of edges){
 if(isLearning(edge)){lineageIds.add(edge[0]);lineageIds.add(edge[1])}
 const [a,b,type,note]=edge;
 const work=[a,b].map(id=>byId.get(id)).find(n=>n.shape);
 if(work){
  work.terms=(work.terms||"")+" "+(note.match(/神龙本|虞摹本|褚摹本|独孤本|定武本|唐摹本/g)||[]).join(" ");
  if(type==="创作")work.terms+=" "+a;
 }
}
let lineage=false;
const matches=n=>!search||n.works?.some(w=>workMatches(w,search))||norm(n.zh+n.name+(n.path||"")+n.community+(n.terms||"")).includes(search);
const inGroup=n=>lineage?lineageIds.has(n.id):!group||n.community===group;
const touchesGroup=([a,b])=>inGroup(byId.get(a))||inGroup(byId.get(b));
let context=new Set();
const activeNode=n=>inGroup(n)||context.has(n.id);
const relevant=()=>edges.filter(e=>enabled.has(e[2])&&(lineage?isLearning(e):touchesGroup(e)));
const format=n=>metric==="bridge"?n.bridge.toFixed(3):String(n[metric]);
const metricName=()=>$("metric").selectedOptions[0].textContent;
const selectedLinks=()=>relevant().filter(([a,b])=>(a===selected||b===selected)&&activeNode(byId.get(a))&&activeNode(byId.get(b)));
const other=([a,b])=>a===selected?b:a;
let neighbors=new Set(),positions=new Map();
function arrange(){
 const links=selectedLinks();
 neighbors=new Set(links.map(other));
 positions=new Map([[selected,[0,0]]]);
 links.forEach((link,i)=>{
  const angle=2*Math.PI*i/links.length-Math.PI/2;
  const r=links.length>12&&i%2===0?205:338;
  positions.set(other(link),[Math.cos(angle)*r,Math.sin(angle)*r]);
 });
}
function connectionTip(n){
 const link=selectedLinks().find(e=>other(e)===n.id);
 return link?n.zh+" · "+link[2]+"\n"+link[3]:n.zh+" · "+format(n)+"\n"+n.community+(n.path?" · "+n.path:"");
}
const graph=mountAtlas({
 tooltip:connectionTip,
 nodes,activeNode,relevant,matches,choose,caption:g=>g,format,metricName,
 color:n=>groups[n.community],relationColors:colors,
 nearLabel:n=>neighbors.has(n.id)||!!n.path||!!group&&inGroup(n),
 position:n=>view==="ego"?(positions.get(n.id)||[0,0]):lineage?[n.studyx??0,n.studyy??0]:[n.x,n.y],
 directed:!!calligraphy, dashed:t=>["传称","评析"].includes(t),
 title:document.title,filename:calligraphy?"calligraphy.png":"star-rail.png",
 state:()=>({metric,selected,view,search})
});
function list(){
 $("search").parentElement.classList.toggle("searching",!!search);
 const sorted=[...nodes].sort((a,b)=>b[metric]-a[metric]);
 const shown=sorted.filter(n=>inGroup(n)&&matches(n));
 if(calligraphy&&search)shown.sort((a,b)=>Number(norm(b.zh)===search)-Number(norm(a.zh)===search));
 const extra=calligraphy&&!group&&!lineage?[...archive.values()].filter(matches):[];
 $("rankTitle").textContent=(search?"搜索结果":"节点索引")+" · "+(shown.length+(search?extra.length:0));
 $("ranking").innerHTML=shown.map(n=>`<button class="rankRow ${n.id===selected?'selected':''}" data-id="${n.id}"><span>${sorted.findIndex(x=>x[metric]===n[metric])+1}</span><span>${dot(groups[n.community])}${n.zh}</span><span class="value">${format(n)}</span></button>`).join("")+(!search&&extra.length?'<h3>仅有档案 · '+extra.length+'</h3>':'')+
 extra.map(n=>`<button class="rankRow" data-archive="${n.id}"><span>—</span><span>${dot(groups[n.community])}${n.zh}</span><span class="value">档案</span></button>`).join("")||'<p class="hint">没有匹配的节点</p>';
 if(calligraphy&&search&&extra.length){
  const exact=[...$("ranking").querySelectorAll("[data-archive]")].find(b=>norm(b.dataset.archive)===search);
  if(exact)$("ranking").prepend(exact);
 }
}
function relation(e){
 const [a,b,type,note,ref]=e;
 const button=`<button class="relation" data-id="${other(e)}"><b style="color:${colors[type]}">${type}</b>${calligraphy?(a===selected?"→ ":"← "):""}${other(e)}<small>${note}</small></button>`;
 if(!calligraphy)return button;
 const [title,url]=calligraphy.sources[ref];
 const label=type==="传称"?"存疑":type==="评析"?"风格判断":ref.startsWith("sh")?"书史":ref==="wb"||ref==="wd"||ref==="wa"?"文献":ref==="40"?"史传":url.includes("npm.edu.tw")?"台北故宫":url.includes("shanghaimuseum")?"上海博物馆":url.includes("colbase")?"东京国立博物馆":"故宫资料";
 return button+`<a class="cite" target="_blank" rel="noopener" href="${url}">${label} · ${title} ↗</a>`;
}
function worksPanel(n,query=""){
 if(!n.works?.length)return "";
 const entries=[...n.works].sort((a,b)=>Number(workMatches(b,query))-Number(workMatches(a,query)));
 return `<h3>关联作品 · ${entries.length}</h3>`+entries.map(w=>{
  const [title,url]=calligraphy.sources[w.ref];
  const hit=query&&workMatches(w,query);
  return `<details class="work" ${hit?"open":""}><summary>${w.title} <small>${w.kind}</small></summary>
   <p class="note">${w.name} · ${w.note}</p>${w.bio.startsWith("故宫博物院藏")?"":`<p class="note">${w.bio}</p>`}
   <a class="cite" href="${url}" target="_blank" rel="noopener">${title} ↗</a></details>`;
 }).join("");
}
function showArchive(n,q){
 $("archiveBody").innerHTML=`<h2>${n.zh}</h2><p>${n.name}</p><p class="note">${n.bio}</p><p class="hint">暂未收录其他关系，仅保留档案。</p>${worksPanel(n,q)}`;
 $("archiveDialog").showModal();
 $("archiveDialog").scrollTop=0;
}
let workQuery="";
function profile(){
 const n=byId.get(selected), links=selectedLinks();
 const source=n.path?"星神":n.community==="背景人物与往事"||n.community==="二相乐园"?"特殊:搜索/"+n.zh:n.zh;
 $("details").innerHTML=`<h2>${calligraphy?(n.shape?n.community:"人物")+"档案":n.path?"星神档案":"人物档案"}</h2>
 <div class="person" style="border-color:${groups[n.community]}"><div class="selected-name">${n.zh}</div><p>${n.path?"「"+n.path+"」 · ":""}${n.name}</p></div>
 <span>${dot(groups[n.community])}${n.community}</span>
 <p class="note">${n.bio}</p>
 ${worksPanel(n,workQuery)}
 <div id="facts">介数 ${n.bridge.toFixed(3)}　·　全图直接关系 ${n.degree} 条${calligraphy&&!n.shape?`<p>直接传承 ${n.pupils} 人　·　跨代取法 ${n.periods} 个时期</p>`:""}</div>
 <div class="actions"><button id="focus">定位节点</button><button id="toggleView">${view==="ego"?"返回全图":"只看关系圈"}</button></div>
 <h3>当前关系 · ${links.length} 条</h3>
 ${links.map(relation).join("")||'<p class="hint">当前筛选下没有直接关系。</p>'}
 ${calligraphy?"":`<div class="source-note"><a href="https://wiki.biligame.com/sr/${source.split("/").map(encodeURIComponent).join("/")}" target="_blank" rel="noopener">查阅${n.path?"星神":"角色"}资料 ↗</a></div>`}`;
 $("toggleView").onclick=()=>switchView(view==="ego"?"network":"ego");
 $("focus").onclick=()=>{graph.locate(n);if(mobile.matches)$("canvas").scrollIntoView({block:"center"})};
}
function refresh(){
 if(calligraphy){
  $("lineage").setAttribute("aria-pressed",lineage);
  $("lineage").textContent=lineage?"恢复全部人物与作品":"只看师承与取法";
 }
 context=new Set(group?relevant().flatMap(([a,b])=>[a,b]):[]);
 arrange();list();profile();
 $("metricHint").textContent=metric==="periods"?"按直接学习者所处的不同年代标签计数，同一标签只计一次，剔除本人所在时期。":metric==="pupils"?"统计由该人物发出的师承与取法关系。":metric==="bridge"?"越多最短路径经过该节点，节点越大。按全图计算。":"按全图中直接相连的节点数排列。";
 for(const b of document.querySelectorAll("[data-type]"))b.setAttribute("aria-pressed",enabled.has(b.dataset.type));
 for(const b of document.querySelectorAll("[data-group]"))b.setAttribute("aria-pressed",!lineage&&group===b.dataset.group);
 for(const v of ["network","ego"])$(v).classList.toggle("active",view===v);
 graph.render();
}
function choose(id,focus=false){
 workQuery=search;
 if(!inGroup(byId.get(id)))group="";
 selected=id;$("details").scrollTop=0;
 if(search)search=$("search").value="";
 if(mobile.matches)$("options").open=false;
 refresh();
 if(view==="ego")graph.resetTransform();
 if(focus&&view!=="ego")graph.locate(byId.get(id));else graph.render();
}
function switchView(v){view=v;graph.resetTransform();refresh()}
if(calligraphy)$("lineage").onclick=()=>{
 lineage=!lineage;
 group=search=$("search").value="";
 enabled.clear();
 for(const t of lineage?["师承","取法"]:Object.keys(colors))enabled.add(t);
 if(!inGroup(byId.get(selected)))selected="王羲之";
 $("details").scrollTop=0;
 switchView("network");
};
$("network").onclick=()=>{lineage=false;group=search=$("search").value="";Object.keys(colors).forEach(t=>enabled.add(t));switchView("network")};
$("ego").onclick=()=>switchView("ego");
$("metric").value=metric;
$("metric").onchange=e=>{metric=e.target.value;refresh()};
$("options").open=!mobile.matches;
$("search").oninput=e=>{search=norm(e.target.value);if(search){if(lineage){lineage=false;Object.keys(colors).forEach(t=>enabled.add(t))}group="";view="network";graph.resetTransform();if(mobile.matches)$("options").open=false}refresh()};
$("search").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();$("ranking").querySelector("button")?.click()}};
$("key").innerHTML=$("types").innerHTML=Object.keys(colors).map(t=>`<button data-type="${t}" title="切换${t}连线">${dot(colors[t])}${t}</button>`).join("");
$("groups").innerHTML=["",...Object.keys(groups)].map(g=>`<button class="choice" data-group="${g}">${dot(groups[g]||"#fff")}${g||"全部节点"}<small>${nodes.filter(n=>!g||n.community===g).length}</small></button>`).join("");
document.addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;
 const {id,type,group:g}=b.dataset;
 if(lineage&&(id&&!lineageIds.has(id)||g!==undefined||type&&!["师承","取法"].includes(type))){
  lineage=false;
  if(!type)Object.keys(colors).forEach(t=>enabled.add(t));
 }
 if(b.closest("#routes")){graph.resetTransform();Object.keys(colors).forEach(t=>enabled.add(t))}
 if(b.dataset.archive)showArchive(archive.get(b.dataset.archive),search);
 if(id)choose(id,!b.closest("#routes"));
 if(type){if(enabled.has(type))enabled.delete(type);else enabled.add(type);refresh()}
 if(g!==undefined){
  group=group===g?"":g;search=$("search").value="";
  if(!inGroup(byId.get(selected)))selected=nodes.find(inGroup).id;
  $("details").scrollTop=0;
  if(mobile.matches)$("options").open=false;
  switchView("network");
 }
});
$("about").onclick=()=>$("sources").showModal();
$("close").onclick=()=>$("sources").close();
const initial=new URLSearchParams(location.search).get("group");
if(Object.hasOwn(groups,initial)){
 group=initial;
 selected=nodes.find(inGroup).id;
}
const start=new URLSearchParams(location.search).get("node");
if(calligraphy&&start){
 const owner=[...nodes,...archive.values()].find(n=>n.works?.some(w=>w.title===start));
 if(owner)workQuery=norm(start);
 const id=owner?.id||start;
 if(archive.has(id))showArchive(archive.get(id),workQuery);
 else if(byId.has(id)){group="";selected=id}
}
refresh();graph.resize();
