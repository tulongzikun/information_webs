"use strict";
const {nodes,edges}=window.PHILOSOPHY_ATLAS, byId=new Map(nodes.map(n=>[n.id,n])), $=id=>document.getElementById(id);
const eraNames={"Presocratic":"前苏格拉底","Classical Greek":"古典希腊","Hellenistic & Roman":"希腊化与罗马","Eastern":"东方思想","Medieval":"中世纪","Renaissance & Early Modern":"文艺复兴与近代早期","Enlightenment":"启蒙时代","German Idealism":"德国观念论","19th Century":"19世纪","Phenomenology & Existentialism":"现象学与存在主义","Analytic":"分析哲学","Political & Conservative":"政治与保守思想","Critical Theory & Postwar":"批判理论与战后","Post-structuralism":"后结构主义","Additional":"扩展人物（未分期）"};
const color=n=>n.community?'hsl('+((n.community*137.508+37)%360)+' 58% 69%)':'#99aaaa';
const groups=new Map();
for(const n of nodes){
  if(!n.community)continue;
  if(!groups.has(n.community))groups.set(n.community,[]);
  groups.get(n.community).push(n);
}
const titles=new Map();
for(const [title,...ids] of window.PHILOSOPHY_COMMUNITIES||[]){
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
let metric=$("metric").value, selected=byId.has("deleuze")?"deleuze":nodes[0].id, view="network", era="", search="";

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

const everyone=()=>listSorted().concat(nodes.filter(n=>n[metric]==null));
const position=(sorted,n)=>n[metric]==null?"—":sorted.findIndex(x=>x[metric]===n[metric])+1;
const {asof,scoreSource}=window.PHILOSOPHY_ATLAS;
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
 return (window.PHILOSOPHY_ATLAS.sources[e[0]+"|"+e[1]]||[]).map(k=>sources[k]).join(" · ");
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
 const profile=window.PHILOSOPHY_PROFILES?.[n.id]||{};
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
function setView(v){view=v;["network","timeline","ego"].forEach(k=>$(k).classList.toggle("active",v===k));resetTransform();if(v==="ego")fitEgo();render()}
["network","timeline","ego"].forEach(k=>$(k).onclick=()=>{setView(k);filterGraph()});
$("search").oninput=e=>{search=e.target.value.trim().toLowerCase();rank();render()};$("search").onkeydown=e=>{if(e.key==="Enter"){const n=everyone().find(n=>matches(n)&&activeNode(n));if(n)choose(n.id,true)}};
$("metric").onchange=e=>{metric=e.target.value;rank();details();render()};
$("era").onchange=e=>{era=e.target.value;filterGraph()};
["inf","crit","resp"].forEach(id=>$(id).onchange=()=>{rank();if(view==="ego")fitEgo();render()});
$("methodBtn").onclick=()=>$("modal").classList.add("open");$("close").onclick=()=>$("modal").classList.remove("open");$("modal").onclick=e=>{if(e.target===$("modal"))$("modal").classList.remove("open")};window.onkeydown=e=>{if(e.key==="Escape")$("modal").classList.remove("open")};
function file(name,body,type){const u=URL.createObjectURL(new Blob([body],{type}));download(name,u);setTimeout(()=>URL.revokeObjectURL(u),1000)}
$("csv").onclick=()=>{const cols=["id","name","zh","era","born","inDegree","outDegree","degree","pagerank","bridge","school","entropy","schoolSample","community","communityEntropy","qid","rank","score"];file("philosophers-2026.csv","\ufeff"+cols.join(",")+"\n"+nodes.map(n=>cols.map(k=>'"'+String(n[k]??"").replace(/"/g,'""')+'"').join(",")).join("\n"),"text/csv;charset=utf-8")};$("json").onclick=()=>file("philosophy-relations-2026.json",JSON.stringify({asof:window.PHILOSOPHY_ATLAS.asof,sources:window.PHILOSOPHY_ATLAS.sources,legend:sources,otherSource:"web",edges},null,2),"application/json");
$("minimum").value=0;$("community").value="";$("era").value="";$("search").value="";
const {resize,render,resetTransform,locate,fitEgo,download}=mountAtlas({
 nodes, color, activeNode, relevant, matches, choose, caption, format, metricName, eraNames,
 incomingColor, outgoingColor, title:"哲学史网络图谱 · 2026", filename:"philosophy-atlas.png",
 state:()=>({metric,selected,view,search}),
 beforeDraw(){refreshMiniKey();
$("keyToggle").innerHTML=swatch(community||selectedNode()?.community)+(community?"筛选中 · "+community+" · 图例":"社区颜色图例");
}
});
rank();details();resize();
