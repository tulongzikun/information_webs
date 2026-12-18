"use strict";
const {nodes,edges,groups,colors}=window.RAIL;
const $=id=>document.getElementById(id);
const byId=new Map(nodes.map(n=>[n.id,n]));
const enabled=new Set(Object.keys(colors));
const dot=c=>`<i class="dot" style="background:${c}"></i>`;
const mobile=matchMedia("(max-width:700px)");
let selected="开拓者", view="network", metric="bridge", search="", group="";
const norm=s=>s.toLowerCase().replace(/[\s·.]/g,"");
const matches=n=>!search||norm(n.zh+n.name+(n.path||"")+n.community).includes(search);
const inGroup=n=>!group||n.community===group;
const touchesGroup=([a,b])=>inGroup(byId.get(a))||inGroup(byId.get(b));
let context=new Set();
const activeNode=n=>inGroup(n)||context.has(n.id);
const relevant=()=>edges.filter(e=>enabled.has(e[2])&&touchesGroup(e));
const format=n=>metric==="bridge"?n.bridge.toFixed(3):String(n.degree);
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
 position:n=>view==="ego"?(positions.get(n.id)||[0,0]):[n.x,n.y],
 title:"崩坏：星穹铁道 · 人物关系图",filename:"star-rail.png",
 state:()=>({metric,selected,view,search})
});
function list(){
 $("search").parentElement.classList.toggle("searching",!!search);
 const sorted=[...nodes].sort((a,b)=>b[metric]-a[metric]);
 const shown=sorted.filter(n=>inGroup(n)&&matches(n));
 $("rankTitle").textContent=(search?"搜索结果":"人物索引")+" · "+shown.length;
 $("ranking").innerHTML=shown.map(n=>`<button class="rankRow ${n.id===selected?'selected':''}" data-id="${n.id}"><span>${sorted.findIndex(x=>x[metric]===n[metric])+1}</span><span>${dot(groups[n.community])}${n.zh}</span><span class="value">${format(n)}</span></button>`).join("")||'<p class="hint">没有匹配的人物</p>';
}
function profile(){
 const n=byId.get(selected), links=selectedLinks();
 const source=n.path?"星神":n.community==="背景人物与往事"||n.community==="二相乐园"?"特殊:搜索/"+n.zh:n.zh;
 $("details").innerHTML=`<h2>${n.path?"星神档案":"人物档案"}</h2>
 <div class="person" style="border-color:${groups[n.community]}"><div class="selected-name">${n.zh}</div><p>${n.path?"「"+n.path+"」 · ":""}${n.name}</p></div>
 <span>${dot(groups[n.community])}${n.community}</span>
 <p class="note">${n.bio}</p>
 <div id="facts">介数 ${n.bridge.toFixed(3)}　·　全图直接关系 ${n.degree} 条</div>
 <div class="actions"><button id="focus">定位人物</button><button id="toggleView">${view==="ego"?"返回全图":"只看关系圈"}</button></div>
 <h3>当前关系 · ${links.length} 条</h3>
 ${links.map(e=>`<button class="relation" data-id="${other(e)}"><b style="color:${colors[e[2]]}">${e[2]}</b>${other(e)}<small>${e[3]}</small></button>`).join("")||'<p class="hint">当前筛选下没有直接关系。</p>'}
 <div class="source-note"><a href="https://wiki.biligame.com/sr/${source.split("/").map(encodeURIComponent).join("/")}" target="_blank" rel="noopener">查阅${n.path?"星神":"角色"}资料 ↗</a></div>`;
 $("toggleView").onclick=()=>switchView(view==="ego"?"network":"ego");
 $("focus").onclick=()=>{graph.locate(n);if(mobile.matches)$("canvas").scrollIntoView({block:"center"})};
}
function refresh(){
 context=new Set(group?relevant().flatMap(([a,b])=>[a,b]):[]);
 arrange();list();profile();
 $("metricHint").textContent=metric==="bridge"?"越多最短路径经过该人物，节点越大。按全图计算。":"按全图中直接相连的节点数排列。";
 for(const b of document.querySelectorAll("[data-type]"))b.setAttribute("aria-pressed",enabled.has(b.dataset.type));
 for(const b of document.querySelectorAll("[data-group]"))b.setAttribute("aria-pressed",group===b.dataset.group);
 for(const v of ["network","ego"])$(v).classList.toggle("active",view===v);
 graph.render();
}
function choose(id,focus=false){
 if(!inGroup(byId.get(id)))group="";
 selected=id;$("details").scrollTop=0;
 if(search)search=$("search").value="";
 if(mobile.matches)$("options").open=false;
 refresh();
 if(view==="ego")graph.resetTransform();
 if(focus&&view!=="ego")graph.locate(byId.get(id));else graph.render();
}
function switchView(v){view=v;graph.resetTransform();refresh()}
$("network").onclick=()=>{group=search=$("search").value="";Object.keys(colors).forEach(t=>enabled.add(t));switchView("network")};
$("ego").onclick=()=>switchView("ego");
$("metric").value=metric;
$("metric").onchange=e=>{metric=e.target.value;refresh()};
$("options").open=!mobile.matches;
$("search").oninput=e=>{search=norm(e.target.value);if(search){group="";view="network";graph.resetTransform();if(mobile.matches)$("options").open=false}refresh()};
$("search").onkeydown=e=>{if(e.key==="Enter")$("ranking").querySelector("button")?.click()};
$("key").innerHTML=$("types").innerHTML=Object.keys(colors).map(t=>`<button data-type="${t}" title="切换${t}连线">${dot(colors[t])}${t}</button>`).join("");
$("groups").innerHTML=["",...Object.keys(groups)].map(g=>`<button class="choice" data-group="${g}">${dot(groups[g]||"#fff")}${g||"全部人物"}<small>${nodes.filter(n=>!g||n.community===g).length}</small></button>`).join("");
document.addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;
 const {id,type,group:g}=b.dataset;
 if(id)choose(id,true);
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
refresh();graph.resize();
