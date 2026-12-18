"use strict";
const {nodes,edges}=window.ATLAS, byId=new Map(nodes.map(n=>[n.id,n])), $=id=>document.getElementById(id), cnv=$("canvas"),ctx=cnv.getContext("2d");
const eraNames={"Presocratic":"前苏格拉底","Classical Greek":"古典希腊","Hellenistic & Roman":"希腊化与罗马","Eastern":"东方思想","Medieval":"中世纪","Renaissance & Early Modern":"文艺复兴与近代早期","Enlightenment":"启蒙时代","German Idealism":"德国观念论","19th Century":"19世纪","Phenomenology & Existentialism":"现象学与存在主义","Analytic":"分析哲学","Political & Conservative":"政治与保守思想","Critical Theory & Postwar":"批判理论与战后","Post-structuralism":"后结构主义","Additional":"扩展人物（未分期）"};
const color=n=>n.community?'hsl('+((n.community*137.508+37)%360)+' 58% 69%)':'#99aaaa';
const groups=new Map();
for(const n of nodes){
  if(!n.community)continue;
  if(!groups.has(n.community))groups.set(n.community,[]);
  groups.get(n.community).push(n);
}
const titles=new Map();
for(const [title,...ids] of window.COMMUNITY_LABELS||[]){
 const groupId=byId.get(ids[0])?.community;
 if(groupId&&ids.every(id=>byId.get(id)?.community===groupId))titles.set(groupId,title);
}
const groupIds=[...groups.keys()].sort((a,b)=>a-b);
for(const id of groupIds)groups.get(id).sort((a,b)=>b.degree-a.degree);
const groupName=id=>!id?"未分组":titles.get(id)||groups.get(id)[0].zh+" 等";
const caption=id=>id?"社区 "+id+" · "+groupName(id):"未分组";
const swatch=id=>'<i class="dot" aria-hidden="true" style="background:'+color({community:id})+'"></i>';
for(const id of groupIds){
 $("community").add(new Option(caption(id)+"（"+groups.get(id).length+" 人）",id));
}
const hints={communityEntropy:"按直接后继者所属的网络社区计算熵（比特）。社区由影响连线自动识别，编号不代表学派名称。",pagerank:"反向影响图 PageRank；越受重要后继者的继承，分数越高。",outDegree:"数据中受到该人物影响的不同思想家数量。",inDegree:"该人物所继承的不同思想来源数量。",degree:"入度 + 出度，类似2012原图。",bridge:"在无向影响网络中，有多少最短路径经过此人。数值越高，桥接作用越强。",entropy:"直接后继者的流派标签分布越多样、越均衡，熵越高（比特）。无样本者不排名。",score:"2025论文的综合排名，底层百科数据采集于2017年5月；缺失值不参与排序。"};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const metricName=()=> $("metric").selectedOptions[0].textContent;
$("metric").value="bridge";
let metric=$("metric").value, selected=byId.has("deleuze")?"deleuze":nodes[0].id, view="network", era="", search="", W=0,H=0,DPR=1, zoom=1,panX=0,panY=0,drag=null,hover=null,drawn=[],fit=1;
let maxMetric=1;
const relevant=()=>edges.filter(e=>e[2]==="i"?$("inf").checked:e[2]==="c"?$("crit").checked:$("resp").checked);
const value=n=>n[metric];
const format=(n,k=metric)=>n[k]==null?"—":k==="pagerank"?(n[k]*100).toFixed(2)+"%":k==="communityEntropy"||k==="bridge"||k==="entropy"?n[k].toFixed(3):k==="score"?n[k].toFixed(3):String(n[k]);
const listSorted=()=>nodes.filter(n=>n[metric]!=null).sort((a,b)=>b[metric]-a[metric]||a.name.localeCompare(b.name));
let minimum=0,community=0;
const activeNode=n=>(!era||n.era===era)&&n.degree>=minimum&&(!community||n.community===community)&&(view!=="timeline"||n.year!=null);
function filterGraph(){
 minimum=Number($("minimum").value);
 community=Number($("community").value);
 $("minValue").textContent=minimum;
 if(view==="ego"&&!activeNode(selectedNode()))setView("network");
 if(!activeNode(selectedNode())){
   const first=everyone().find(activeNode);
   if(first){selected=first.id;details()}
   else $("details").textContent="没有符合条件的人物，请放宽筛选条件。";
 }else details();
 resetTransform();if(view==="ego")fitEgo();rank();render();
}
$("minimum").oninput=$("community").onchange=filterGraph;
$("core").onclick=()=>{$("minimum").value=4;filterGraph()};
$("allNodes").onclick=()=>{
 $("minimum").value=0;$("community").value=$("era").value=$("search").value=era=search="";
 setView("network");filterGraph()
};
const matches=n=>!search||(n.name+" "+n.zh+" "+n.id+" "+(n.qid||"")).toLowerCase().includes(search);
const selectedNode=()=>byId.get(selected);
Object.entries(eraNames).forEach(([v,label])=>{const o=document.createElement("option");o.value=v;o.textContent=label;$("era").append(o)});
const incomingColor="#65caff", outgoingColor="#ffab58";
$("legend").innerHTML=`<strong id="zoomLevel"></strong><span style="color:${incomingColor}">思想来源 → 本人</span><span style="color:${outgoingColor}">本人 → 后继者</span><button id="keyToggle" aria-haspopup="dialog">● 社区颜色图例</button>`;
const keyPanel=$("colorKey");
function keyRow(id){
 const members=groups.get(id);
 return `<button type="button" data-group="${id}" aria-pressed="${community===id}">
 <span>${swatch(id)}${esc(caption(id))}</span><b>${members.length} 人</b>
 <small>${esc(members.slice(0,3).map(n=>n.zh).join("、"))}</small></button>`;
}
$("keyToggle").onclick=()=>{
 $("keyRows").innerHTML=groupIds.filter(id=>titles.has(id)).map(keyRow).join("")+
 '<h3>其他社区</h3>'+groupIds.filter(id=>!titles.has(id)).map(keyRow).join("");
 keyPanel.showModal();
 $("keyRows").scrollTop=0;
};
for(const id of ["moreKey","headerKey"])if($(id))$(id).onclick=$("keyToggle").onclick;
if($("moreKey"))$("moreKey").textContent="全部 "+groupIds.length+" ›";
const mainGroups=groupIds.filter(id=>titles.has(id)).slice(0,5);
let lastGroup;
function refreshMiniKey(){
 if(!$("miniRows")||lastGroup===community)return;
 lastGroup=community;
 const ids=mainGroups.slice();
 if(community&&!ids.includes(community))ids[ids.length-1]=community;
 $("miniRows").innerHTML=ids.map(id=>`<button data-mini="${id}" aria-pressed="${community===id}" title="再次点击可取消筛选">${swatch(id)}${esc(groupName(id))}</button>`).join("");
}
if($("miniRows"))$("miniRows").onclick=e=>{
 const row=e.target.closest("[data-mini]");
 if(!row)return;
 $("community").value=community===Number(row.dataset.mini)?"":row.dataset.mini;
 filterGraph();
};
keyPanel.onclick=e=>{
 const row=e.target.closest("[data-group]");
 if(row){
  $("community").value=row.dataset.group;
  filterGraph();
 }
 if(row||e.target===keyPanel||e.target.id==="keyClose")keyPanel.close();
};

const zoomLevel=$("zoomLevel");
function resize(){const r=cnv.getBoundingClientRect();W=r.width;H=r.height;DPR=Math.min(devicePixelRatio||1,2);cnv.width=W*DPR;cnv.height=H*DPR;fit=Math.min(W/960,(H-125)/900);render()}
new ResizeObserver(resize).observe(cnv);
// Use the variable part of the radius, independent of pixels and canvas scale.
const relativeRadius=n=>Math.sqrt(Math.max(0,n[metric]??0)/maxMetric);
function radius(n){return n[metric]==null?1.4:1.5+10*relativeRadius(n)}
const threshold=z=>.05*Math.pow(2/z,Math.log2(5));
const clamp01=v=>Math.max(0,Math.min(1,v));
function labelOpacity(n,index){
 if(n.id===selected || (search && matches(n)))return 1;
 // Stagger identical radii, including zero/missing values near maximum zoom.
 const limit=threshold(zoom);
 const r=relativeRadius(n);
 const bySize=r>0?clamp01((r/limit-1)*3):clamp01((zoom-7-index/nodes.length*10));
 const budget=24*zoom*zoom;
 return Math.min(bySize,clamp01((budget-index)/Math.max(1,budget*.16)));
}
function drawLink(a,b,t,pos,highlight,reciprocal){
 const na=byId.get(a),nb=byId.get(b);
 const [x,y]=pos.get(a),[u,v]=pos.get(b);
 const angle=Math.atan2(v-y,u-x),dx=Math.cos(angle),dy=Math.sin(angle);
 const offset=reciprocal?2:0;
 const x1=x-dy*offset,y1=y+dx*offset,x2=u-dy*offset,y2=v+dx*offset;
 const stroke=t==="c"?"#e99b93":t==="r"?"#e4ca85":
   highlight?(b===selected?incomingColor:outgoingColor):color(na);
 const dim=search&&!matches(na)&&!matches(nb);
 ctx.globalAlpha=highlight?.95:dim?.035:view==="ego"?.4:.12;
 ctx.strokeStyle=stroke;
 ctx.lineWidth=highlight?1.8:.75;
 ctx.setLineDash(t==="i"?[]:[4,4]);
 ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
 ctx.setLineDash([]);
 if(!highlight||t!=="i")return;
 const padding=radius(nb)*Math.min(zoom,1.7)+(b===selected?7:2);
 const length=Math.min(7,Math.hypot(u-x,v-y)-padding-radius(na)*Math.min(zoom,1.7));
 if(length<3)return;
 const ax=x2-dx*padding,ay=y2-dy*padding;
 ctx.beginPath();ctx.moveTo(ax,ay);
 ctx.lineTo(ax-length*(dx-.48*dy),ay-length*(dy+.48*dx));
 ctx.lineTo(ax-length*(dx+.48*dy),ay-length*(dy-.48*dx));
 ctx.fillStyle=stroke;ctx.fill();
}
const nodeIndex=new Map(nodes.map((n,i)=>[n.id,i]));
function getPos(n){if(view==="timeline"){const y=Math.max(-700,Math.min(2026,n.year??-700));const e=Math.max(0,Object.keys(eraNames).indexOf(n.era));const xx=-420+(y+700)/2726*840;const jitter=((nodeIndex.get(n.id)*31)%13-6)*3.6;return [xx,-310+e*48+jitter]}return[n.x,n.y]}
function point(n){const p=getPos(n),f=fit*zoom;return[W/2+panX+p[0]*f,H/2+panY+p[1]*f]}
function render(){if(!W||!H)return;ctx.setTransform(DPR,0,0,DPR,0,0);ctx.clearRect(0,0,W,H);maxMetric=Math.max(1e-10,...nodes.map(n=>n[metric]??0));const rel=relevant(), visible=new Set(nodes.filter(activeNode).map(n=>n.id));const neighborhood=new Set([selected]);rel.forEach(([a,b])=>{if(a===selected)neighborhood.add(b);if(b===selected)neighborhood.add(a)});
const show=n=>visible.has(n.id)&&(view!=="ego"||neighborhood.has(n.id));
if(view==="ego"){
 $("nodeCount").textContent=nodes.filter(show).length;
 $("edgeCount").textContent=rel.filter(([a,b])=>show(byId.get(a))&&show(byId.get(b))).length;
}const pos=new Map(nodes.map(n=>[n.id,point(n)]));const ss=byId.get(selected);const emphasis=!!search||view==="ego";ctx.lineWidth=1;
if(view==="timeline"){ctx.font="11px system-ui";ctx.fillStyle="#91a5a0";ctx.strokeStyle="#334642";for(let y=-500;y<=2000;y+=500){const x=W/2+panX+(-420+(y+700)/2726*840)*fit*zoom;ctx.beginPath();ctx.moveTo(x,72);ctx.lineTo(x,H-62);ctx.stroke();ctx.fillText(y<0?Math.abs(y)+" BCE":String(y),x+3,84)}}
refreshMiniKey();
$("keyToggle").innerHTML=swatch(community||selectedNode()?.community)+(community?"筛选中 · "+community+" · 图例":"社区颜色图例");
zoomLevel.textContent=Number(zoom.toFixed(2))+"×";
const incomingIds=new Set(),outgoingIds=new Set(),highlighted=[];
for(const [a,b,t] of rel){
 if(!show(byId.get(a))||!show(byId.get(b)))continue;
 if(a!==selected&&b!==selected){drawLink(a,b,t,pos,false,false);continue}
 highlighted.push([a,b,t]);
 if(t==="i")(a===selected?outgoingIds:incomingIds).add(a===selected?b:a);
}
const mutual=id=>incomingIds.has(id)&&outgoingIds.has(id);
for(const [a,b,t] of highlighted){
 drawLink(a,b,t,pos,true,t==="i"&&mutual(a===selected?b:a));
}
const accent=id=>incomingIds.has(id)?incomingColor:outgoingIds.has(id)?outgoingColor:"#d4e9cb";
ctx.globalAlpha=1;drawn=[];let ns=nodes.filter(show).sort((a,b)=>(a[metric]??-1)-(b[metric]??-1));if(ss&&show(ss)){ns=ns.filter(n=>n.id!==selected);ns.push(ss)}
for(const n of ns){const [x,y]=pos.get(n.id);let r=radius(n)*Math.min(zoom,1.7);const focus=n.id===selected,near=neighborhood.has(n.id),match=matches(n);if(x<-50||y<-50||x>W+50||y>H+50)continue;drawn.push({n,x,y,r:Math.max(7,r)});ctx.globalAlpha=focus||near?1:!match?.14:.8;ctx.fillStyle=color(n);ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();if(focus){ctx.strokeStyle="#f0f6e5";ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r+5,0,Math.PI*2);ctx.stroke()}else if(near){ctx.strokeStyle=accent(n.id);ctx.lineWidth=1.7;ctx.stroke();
 if(mutual(n.id)){ctx.strokeStyle=outgoingColor;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI);ctx.stroke()}}}
const occupied=[];
ctx.textBaseline="middle";
const order=[...ns].sort((a,b)=>(b[metric]??-1)-(a[metric]??-1)||a.id.localeCompare(b.id));
const candidates=[];
order.forEach((n,index)=>{
 const focus=n.id===selected,near=neighborhood.has(n.id);
 if(!focus&&!matches(n)&&!near)return;
 const opacity=labelOpacity(n,index);
 if(opacity<=0)return;
 const [x,y]=pos.get(n.id);
 if(x<0||y<60||x>W||y>H-50)return;
 const priority=focus?4:search&&matches(n)?3:near?2:1;
 candidates.push({n,x,y,focus,near,opacity,priority});
});
for(const {n,x,y,focus,near,opacity} of candidates.sort((a,b)=>b.priority-a.priority)){
 const name=n.zh,r=radius(n)*Math.min(zoom,1.7);
 ctx.font=(focus?"600 ":near?"500 ":"")+(focus?14:near?12:11)+"px system-ui";
 const tw=ctx.measureText(name).width+3, gap=r+(focus?9:4);
 const tx=x+gap+tw<W?x+gap:Math.max(0,x-gap-tw);
 const box=[tx,y-8,tx+tw,y+8];
 if(occupied.some(b=>box[0]<b[2]&&box[2]>b[0]&&box[1]<b[3]&&box[3]>b[1]))continue;
 occupied.push(box);
 ctx.globalAlpha=opacity;ctx.lineWidth=3;ctx.strokeStyle="#152020";
 ctx.strokeText(name,tx,y);
 ctx.fillStyle=focus?"#f5fae9":near&&!mutual(n.id)?accent(n.id):"#c1d1cc";
 ctx.fillText(name,tx,y);
}
ctx.globalAlpha=1;}
const everyone=()=>listSorted().concat(nodes.filter(n=>n[metric]==null));
const position=(sorted,n)=>n[metric]==null?"—":sorted.findIndex(x=>x[metric]===n[metric])+1;
const {asof,scoreSource}=window.ATLAS;
$("snapshot").textContent=$("date").textContent=asof;
$("refCount").textContent=scoreSource.length;
$("matched").textContent=nodes.filter(n=>n.score!=null).length;
$("reference").innerHTML=scoreSource.map(([r,s,name])=>
  '<div class="share"><span>#'+r+' · '+esc(name)+'</span><b>'+s.toFixed(3)+'</b></div>').join("");
const edgeTotal=t=>edges.filter(e=>e[2]===t).length;
$("totals").textContent=nodes.length+' 位思想家、'+edges.length+' 条关系（'+edgeTotal("i")+' 影响、'+edgeTotal("c")+' 批判、'+edgeTotal("r")+' 回应）';
function rank(){
 const sorted=listSorted(), positions=new Map();
 sorted.forEach((n,i)=>{if(!positions.has(n[metric]))positions.set(n[metric],i+1)});
 const subset=everyone().filter(n=>activeNode(n)&&matches(n));
 $("rankTitle").textContent=(search?"搜索结果":"全部人物")+" · "+subset.length;
$("ranking").innerHTML=subset.map(n=>'<button class="rankRow '+(n.id===selected?"selected":"")+'" data-id="'+n.id+'"><span>'+(positions.get(n[metric])??'—')+'</span><span>'+esc(n.zh)+'</span><span class="value">'+format(n)+'</span></button>').join("")||'<p class="hint">没有匹配的人物</p>';$("ranking").querySelectorAll("button").forEach(b=>b.onclick=()=>choose(b.dataset.id,true));$("metricHint").textContent=hints[metric];$("nodeCount").textContent=nodes.filter(activeNode).length;$("edgeCount").textContent=relevant().filter(e=>activeNode(byId.get(e[0]))&&activeNode(byId.get(e[1]))).length;}
const sources={wd:"Wikidata",web:"Philosophy Web",db:"DBpedia influenced",db2:"DBpedia influencedBy"};
function origin(e){
 return (window.ATLAS.sources[e[0]+"|"+e[1]]||[]).map(k=>sources[k]).join(" · ");
}
function profileLinks(n){
 let links="";
 if(n.qid)links+='<a target="_blank" rel="noopener" href="https://www.wikidata.org/wiki/'+n.qid+'">Wikidata · '+n.qid+'</a><br>';
 if(n.wiki)links+='<a target="_blank" rel="noopener" href="https://en.wikipedia.org/wiki/'+encodeURIComponent(n.wiki.replace(/ /g,"_"))+'">查看百科条目</a><br>';
 return links;
}
function communityInfo(n){
 const entries=Object.entries(n.communityShares).sort((a,b)=>b[1]-a[1]);
 return '<div class="metrics"><div class="metric"><b>'+format(n,"communityEntropy")+'</b><span>社区熵 · 比特</span></div><div class="metric"><b>'+(n.community||"—")+'</b><span>所属社区</span></div></div>'+
 (entries.length?'<details><summary>后继者社区分布 · '+n.outDegree+' 人</summary>'+
 entries.map(([id,p])=>'<div class="share"><span>'+swatch(+id)+esc(caption(+id))+'</span><b>'+(p*100).toFixed(1)+'%</b></div>').join("")+'</details>':"");
}
function distribution(n){
 if(!n.schoolSample)return '<p class="hint">暂无带流派标签的直接后继者</p>';
 return '<details><summary>后继者流派分布 · '+n.schoolSample+' 人</summary>'+
   Object.entries(n.schoolShares).map(([label,p])=>
   '<div class="share"><span>'+esc(label)+'</span><b>'+(100*p).toFixed(2)+'%</b></div>').join('')+'</details>';
}
// Reading notes are independent of network metrics and relation filters.
function readingPanel(n){
 const profile=window.PROFILES?.[n.id]||{};
 const {idea,reading=[],fields=[],movements=[],works=[],other=[]}=profile;
 const wd=([id,title])=>'<a target="_blank" rel="noopener" href="https://www.wikidata.org/wiki/'+encodeURIComponent(id)+'">'+esc(title)+'</a>';
 const item=w=>'<li>'+wd(w)+(w[2]?'<p>'+esc(w[2])+'</p>':'')+'</li>';
 const fold=(title,html)=>'<details><summary>'+title+'</summary>'+html+'</details>';
 const topics=(title,list)=>list.length?'<p class="topics">'+title+' · '+list.map(wd).join('、')+'</p>':'';
 const concepts=idea?'<p>'+esc(idea)+'</p>':'<p class="hint">暂未收录思想导读。</p>'+
   topics('研究领域',fields)+topics('相关思潮',movements);
 let books=reading.map(([title,note])=>'<li><b>'+esc(title)+'</b><p>'+esc(note)+'</p></li>').join('');
 if(works.length){
   books='<li class="hint">Wikidata 收录的代表作品</li>'+works.slice(0,3).map(item).join('');
 }
 let supplement='';
 if(works.length>3)supplement+=fold('其余代表作品（'+(works.length-3)+'）','<ul>'+works.slice(3).map(item).join('')+'</ul>');
 if(other.length)supplement+=fold('其他书目 · Wikidata 作者记录','<ul>'+other.map(item).join('')+'</ul>');
 if(n.ideas?.length||n.books?.length){
   const ideas=(n.ideas||[]).map(i=>'<span class="pill">'+esc(i)+'</span>').join('');
   const titles=(n.books||[]).map(([name,year])=>'<div class="book">'+esc(name)+' <span class="small">'+esc(year<0?'公元前'+(-year):year||'')+'</span></div>').join('');
   supplement+=fold('原始概念与书目',ideas+titles);
 }
 if(!idea||!books){
   const q=encodeURIComponent(n.name+' philosophy');
   supplement+='<div class="topics"><a target="_blank" rel="noopener" href="https://plato.stanford.edu/search/searcher.py?query='+q+'">检索哲学百科 ↗</a> · <a target="_blank" rel="noopener" href="https://search.worldcat.org/search?q=au%3A'+encodeURIComponent(n.name)+'">检索馆藏书目 ↗</a></div>';
 }
 return '<section class="reading" aria-label="思想与著作"><h3>核心思想</h3>'+concepts+
  '<h3>核心著作</h3>'+(books?'<ul>'+books+'</ul>':'<p class="hint">暂未收录代表作。</p>')+
  supplement+'</section>';
}

function details(){const n=selectedNode();
if(!n||!activeNode(n)){$("details").textContent="没有符合条件的人物，请放宽筛选条件。";return}
const rankVal=position(listSorted(),n);const incoming=edges.filter(e=>e[2]==="i"&&e[1]===n.id);const outgoing=edges.filter(e=>e[2]==="i"&&e[0]===n.id);const other=edges.filter(e=>e[2]!=="i"&&(e[0]===n.id||e[1]===n.id));
const relRow=(id,label)=>'<button class="relation" data-id="'+id+'"><span>'+esc(byId.get(id).zh)+'</span><small>'+label+'</small></button>';
const group=(title,rows)=>'<h3>'+title+'</h3>'+(rows.length?rows.join(""):'<p class="hint">此数据集未记录</p>');
$("details").innerHTML='<h2>人物档案</h2><div class="selected-name">'+esc(n.zh)+'</div><p class="eng">'+esc(n.name)+'</p><div class="small">'+esc([n.born||'生年未知',n.died].filter(Boolean).join(' — '))+(n.nationality?' · '+esc(n.nationality):'')+'</div><span class="pill" style="color:'+color(n)+'">'+esc(eraNames[n.era]||n.era)+'</span><div class="groupName">'+swatch(n.community)+esc(caption(n.community))+'</div>'+readingPanel(n)+'<div class="metrics"><div class="metric"><b>'+ (rankVal||"—")+'</b><span>当前指标排名'+(" / "+listSorted().length)+'</span></div><div class="metric"><b>'+format(n)+'</b><span>'+esc(metricName().split(" · ")[0])+'</span></div><div class="metric"><b>'+n.inDegree+'</b><span>思想来源</span></div><div class="metric"><b>'+n.outDegree+'</b><span>受其影响</span></div><div class="metric"><b>'+(n.rank?"#"+n.rank:"—")+'</b><span>2017百科排名 / '+scoreSource.length+'</span></div><div class="metric"><b>'+n.bridge.toFixed(3)+'</b><span>介数中心性</span></div><div class="metric"><b>'+format(n,"entropy")+'</b><span>后继者流派熵 · 比特</span></div><div class="metric"><b>'+Object.keys(n.schoolShares).length+'</b><span>后继者流派标签数</span></div></div>'+communityInfo(n)+distribution(n)+'<div class="actions"><button id="focusBtn">定位人物</button><button id="egoBtn">仅看关系</button></div>'+group('<span style="color:'+incomingColor+'">思想来源 → 本人 · '+incoming.length+'</span>',incoming.map(e=>relRow(e[0],origin(e))))+group('<span style="color:'+outgoingColor+'">思想传承 · 后继者 '+outgoing.length+'</span>',outgoing.map(e=>relRow(e[1],origin(e))))+(other.length?group("批判与回应",other.map(e=>relRow(e[0]===n.id?e[1]:e[0],(e[2]==="c"?"批判":"回应")+" · Philosophy Web"))):"")+'<div class="source-note">'+profileLinks(n)+''+ (n.id==="deleuze"?'<a href="https://plato.stanford.edu/entries/deleuze/" target="_blank" rel="noopener">斯坦福哲学百科 · 德勒兹</a><br>':'')+'关系来自公开数据集，不代表已逐条核验的历史结论。</div>';
$("details").querySelectorAll("[data-id]").forEach(b=>b.onclick=()=>choose(b.dataset.id,true));$("focusBtn").onclick=()=>locate(n);$("egoBtn").onclick=()=>setView("ego");}
function choose(id,focus=false){selected=id;$("details").scrollTop=0;
 if(byId.get(id).degree<minimum){minimum=0;$("minimum").value=0;$("minValue").textContent=0}
 if(community&&byId.get(id).community!==community){community=0;$("community").value=""}
 if(view==="timeline"&&byId.get(id).year==null)setView("network");
 if(era&&byId.get(id).era!==era){era="";$("era").value=""}if(view==="ego"){resetTransform();fitEgo()}else if(focus)locate(byId.get(id));rank();details();render()}
function locate(n){if(view==="ego"){fitEgo()}else{const [x,y]=getPos(n);zoom=Math.max(zoom,1.3);panX=-x*fit*zoom;panY=-y*fit*zoom}render()}
function resetTransform(){panX=0;panY=0;zoom=1}
function fitEgo(){const ids=new Set([selected]);relevant().forEach(([a,b])=>{if(a===selected)ids.add(b);if(b===selected)ids.add(a)});const pts=[...ids].filter(id=>activeNode(byId.get(id))).map(id=>getPos(byId.get(id)));if(!pts.length)return;const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);const loX=Math.min(...xs),hiX=Math.max(...xs),loY=Math.min(...ys),hiY=Math.max(...ys);zoom=Math.min(3,Math.max(.65,Math.min((W-100)/Math.max(80,hiX-loX),(H-160)/Math.max(80,hiY-loY))/fit));panX=-(loX+hiX)/2*fit*zoom;panY=-(loY+hiY)/2*fit*zoom}
function setView(v){view=v;["network","timeline","ego"].forEach(k=>$(k).classList.toggle("active",v===k));resetTransform();if(v==="ego")fitEgo();render()}
["network","timeline","ego"].forEach(k=>$(k).onclick=()=>{setView(k);filterGraph()});
$("search").oninput=e=>{search=e.target.value.trim().toLowerCase();rank();render()};$("search").onkeydown=e=>{if(e.key==="Enter"){const n=everyone().find(n=>matches(n)&&activeNode(n));if(n)choose(n.id,true)}};
$("metric").onchange=e=>{metric=e.target.value;rank();details();render()};
$("era").onchange=e=>{era=e.target.value;filterGraph()};
["inf","crit","resp"].forEach(id=>$(id).onchange=()=>{rank();if(view==="ego")fitEgo();render()});
function scale(f,cx=W/2,cy=H/2){const next=Math.max(.32,Math.min(18,zoom*f)),ratio=next/zoom;panX=cx-W/2-(cx-W/2-panX)*ratio;panY=cy-H/2-(cy-H/2-panY)*ratio;zoom=next;render()}
$("plus").onclick=()=>scale(1.22);$("minus").onclick=()=>scale(1/1.22);$("reset").onclick=()=>{resetTransform();if(view==="ego")fitEgo();render()};
function coords(e){const r=cnv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]}
function hit(x,y){return [...drawn].reverse().find(d=>Math.hypot(d.x-x,d.y-y)<=d.r+3)?.n}
cnv.addEventListener("wheel",e=>{e.preventDefault();const [x,y]=coords(e);scale(Math.exp(-e.deltaY*.0014),x,y)},{passive:false});
cnv.onpointerdown=e=>{const [x,y]=coords(e);drag={x,y,px:panX,py:panY,moved:false};cnv.setPointerCapture(e.pointerId);cnv.classList.add("dragging")};
cnv.onpointermove=e=>{const[x,y]=coords(e);if(drag){if(Math.hypot(x-drag.x,y-drag.y)>3)drag.moved=true;if(drag.moved){panX=drag.px+x-drag.x;panY=drag.py+y-drag.y;render()}return}const n=hit(x,y);const tt=$("tooltip");tt.style.display=n?"block":"none";if(n){tt.textContent=n.zh+" · "+format(n)+"\n"+caption(n.community);tt.style.left=Math.max(0,Math.min(x+12,W-tt.offsetWidth-6))+"px";tt.style.top=Math.max(0,Math.min(y+12,H-tt.offsetHeight-6))+"px"}};
cnv.onpointerup=e=>{if(drag&&!drag.moved){const n=hit(...coords(e));if(n)choose(n.id,false)}drag=null;cnv.classList.remove("dragging")};cnv.onpointercancel=()=>{drag=null;cnv.classList.remove("dragging")};cnv.onpointerleave=()=>$("tooltip").style.display="none";
const download=(name,url)=>{const a=document.createElement("a");a.href=url;a.download=name;a.click()};$("export").onclick=()=>{const c=document.createElement("canvas");c.width=cnv.width;c.height=cnv.height;const x=c.getContext("2d");x.fillStyle="#142020";x.fillRect(0,0,c.width,c.height);x.drawImage(cnv,0,0);x.fillStyle="#e5eee5";x.font=(14*DPR)+"px system-ui";x.fillText("哲学史网络图谱 · 2026 / "+metricName(),18*DPR,24*DPR);download("philosophy-atlas.png",c.toDataURL("image/png"))};
$("methodBtn").onclick=()=>$("modal").classList.add("open");$("close").onclick=()=>$("modal").classList.remove("open");$("modal").onclick=e=>{if(e.target===$("modal"))$("modal").classList.remove("open")};window.onkeydown=e=>{if(e.key==="Escape")$("modal").classList.remove("open")};
function file(name,body,type){const u=URL.createObjectURL(new Blob([body],{type}));download(name,u);setTimeout(()=>URL.revokeObjectURL(u),1000)}
$("csv").onclick=()=>{const cols=["id","name","zh","era","born","inDegree","outDegree","degree","pagerank","bridge","school","entropy","schoolSample","community","communityEntropy","qid","rank","score"];file("philosophers-2026.csv","\ufeff"+cols.join(",")+"\n"+nodes.map(n=>cols.map(k=>'"'+String(n[k]??"").replace(/"/g,'""')+'"').join(",")).join("\n"),"text/csv;charset=utf-8")};$("json").onclick=()=>file("philosophy-relations-2026.json",JSON.stringify({asof:ATLAS.asof,sources:ATLAS.sources,legend:sources,otherSource:"web",edges},null,2),"application/json");
$("minimum").value=0;$("community").value="";$("era").value="";$("search").value="";
rank();details();resize();
