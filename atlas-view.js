"use strict";
// The host owns filtering and selection. This component owns the viewport and canvas events.
function mountAtlas(options){
 const {nodes, color, activeNode, relevant, matches, choose, caption, format, metricName,
        eraNames={}, incomingColor, outgoingColor, relationColors, beforeDraw}=options;
 const $=id=>document.getElementById(id), cnv=$("canvas"), ctx=cnv.getContext("2d");
 const byId=new Map(nodes.map(n=>[n.id,n]));
 let W=0,H=0,DPR=1,zoom=1,panX=0,panY=0,drag=null,drawn=[],fit=1,maxMetric=1;
 let metric, selected, view, search;
 function sync(){({metric,selected,view,search}=options.state())}
 sync();
const zoomLevel=$("zoomLevel");
function resize(){const r=cnv.getBoundingClientRect();W=r.width;H=r.height;DPR=Math.min(devicePixelRatio||1,2);cnv.width=W*DPR;cnv.height=H*DPR;fit=Math.min(W/960,(H-125)/900);render()}
new ResizeObserver(resize).observe(cnv);
// Use the variable part of the radius, independent of pixels and canvas scale.
const relativeRadius=n=>Math.sqrt(Math.max(0,n[metric]??0)/maxMetric);
function radius(n){if(relationColors)return ((n.path?7:4)+9*relativeRadius(n))*Math.min(1,Math.max(.65,fit*1.5));return n[metric]==null?1.4:1.5+10*relativeRadius(n)}
const threshold=z=>.05*Math.pow(2/z,Math.log2(5));
const clamp01=v=>Math.max(0,Math.min(1,v));
function labelOpacity(n,index){
 if(relationColors && (view==="ego"||options.nearLabel?.(n)))return 1;
 if(n.id===selected || (search && matches(n)))return 1;
 // Stagger identical radii, including zero/missing values near maximum zoom.
 const limit=threshold(zoom);
 const r=relativeRadius(n);
 const bySize=relationColors?clamp01(zoom*2-index/nodes.length*2):r>0?clamp01((r/limit-1)*3):clamp01((zoom-7-index/nodes.length*10));
 const budget=(relationColors?48:24)*zoom*zoom;
 return Math.min(bySize,clamp01((budget-index)/Math.max(1,budget*.16)));
}
function drawLink(a,b,t,pos,highlight,reciprocal){
 const na=byId.get(a),nb=byId.get(b);
 const [x,y]=pos.get(a),[u,v]=pos.get(b);
 const angle=Math.atan2(v-y,u-x),dx=Math.cos(angle),dy=Math.sin(angle);
 const offset=reciprocal?2:0;
 const x1=x-dy*offset,y1=y+dx*offset,x2=u-dy*offset,y2=v+dx*offset;
 const stroke=relationColors?relationColors[t]:t==="c"?"#e99b93":t==="r"?"#e4ca85":
   highlight?(b===selected?incomingColor:outgoingColor):color(na);
 const dim=search&&!matches(na)&&!matches(nb);
 ctx.globalAlpha=highlight?.95:dim?.035:view==="ego"?.4:relationColors?.33:.12;
 ctx.strokeStyle=stroke;
 ctx.lineWidth=highlight?(relationColors && W<500?1.2:1.8):.75;
 ctx.setLineDash(options.dashed?.(t)?[5,4]:relationColors||t==="i"?[]:[4,4]);
 ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
 ctx.setLineDash([]);
 if(!highlight||(!options.directed&&(relationColors||t!=="i")))return;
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
function getPos(n){if(options.position)return options.position(n);if(view==="timeline"){const y=Math.max(-700,Math.min(2026,n.year??-700));const e=Math.max(0,Object.keys(eraNames).indexOf(n.era));const xx=-420+(y+700)/2726*840;const jitter=((nodeIndex.get(n.id)*31)%13-6)*3.6;return [xx,-310+e*48+jitter]}return[n.x,n.y]}
function point(n){const p=getPos(n),f=fit*zoom;return[W/2+panX+p[0]*f,H/2+panY+p[1]*f]}
function render(){sync();if(!W||!H)return;ctx.setTransform(DPR,0,0,DPR,0,0);ctx.clearRect(0,0,W,H);maxMetric=Math.max(1e-10,...nodes.map(n=>n[metric]??0));const rel=relevant(), visible=new Set(nodes.filter(activeNode).map(n=>n.id));const neighborhood=new Set([selected]);rel.forEach(([a,b])=>{if(a===selected)neighborhood.add(b);if(b===selected)neighborhood.add(a)});
const show=n=>visible.has(n.id)&&(view!=="ego"||neighborhood.has(n.id));
if(view==="ego"||relationColors){
 $("nodeCount").textContent=nodes.filter(show).length;
 $("edgeCount").textContent=rel.filter(([a,b])=>show(byId.get(a))&&show(byId.get(b))).length;
}const pos=new Map(nodes.map(n=>[n.id,point(n)]));const ss=byId.get(selected);const emphasis=!!search||view==="ego";ctx.lineWidth=1;
if(view==="timeline"){ctx.font="11px system-ui";ctx.fillStyle="#91a5a0";ctx.strokeStyle="#334642";for(let y=-500;y<=2000;y+=500){const x=W/2+panX+(-420+(y+700)/2726*840)*fit*zoom;ctx.beginPath();ctx.moveTo(x,72);ctx.lineTo(x,H-62);ctx.stroke();ctx.fillText(y<0?Math.abs(y)+" BCE":String(y),x+3,84)}}
beforeDraw?.();
zoomLevel.textContent=Number(zoom.toFixed(2))+"×";
const highlights=new Map();
const incomingIds=new Set(),outgoingIds=new Set(),highlighted=[];
for(const [a,b,t] of rel){
 if(!show(byId.get(a))||!show(byId.get(b)))continue;
 if(a!==selected&&b!==selected){drawLink(a,b,t,pos,false,false);continue}
 highlighted.push([a,b,t]);
 if(relationColors)highlights.set(a===selected?b:a,relationColors[t]);
 if(t==="i")(a===selected?outgoingIds:incomingIds).add(a===selected?b:a);
}
const mutual=id=>incomingIds.has(id)&&outgoingIds.has(id);
for(const [a,b,t] of highlighted){
 drawLink(a,b,t,pos,true,t==="i"&&mutual(a===selected?b:a));
}
const accent=id=>relationColors?highlights.get(id):incomingIds.has(id)?incomingColor:outgoingIds.has(id)?outgoingColor:"#d4e9cb";
ctx.globalAlpha=1;drawn=[];let ns=nodes.filter(show).sort((a,b)=>(a[metric]??-1)-(b[metric]??-1));if(ss&&show(ss)){ns=ns.filter(n=>n.id!==selected);ns.push(ss)}
for(const n of ns){const [x,y]=pos.get(n.id);let r=radius(n)*Math.min(zoom,1.7);const focus=n.id===selected,near=neighborhood.has(n.id),match=matches(n);if(x<-50||y<-50||x>W+50||y>H+50)continue;drawn.push({n,x,y,r:Math.max(7,r)});ctx.globalAlpha=focus||near?1:!match?.14:.8;ctx.fillStyle=color(n);ctx.beginPath();
 if(n.shape==="square"){ctx.rect(x-r,y-r,2*r,2*r)}
 else if(n.shape==="diamond"){
  ctx.moveTo(x,y-r*1.25);ctx.lineTo(x+r*1.25,y);ctx.lineTo(x,y+r*1.25);ctx.lineTo(x-r*1.25,y);ctx.closePath();
 }else if(relationColors && n.path){
  for(let i=0;i<8;i++){
   const angle=i*Math.PI/4, length=i%2?r*.38:r;
   ctx.lineTo(x+length*Math.cos(angle),y+length*Math.sin(angle));
  }
  ctx.closePath();
 }else ctx.arc(x,y,r,0,Math.PI*2);
 ctx.fill();if(focus){ctx.strokeStyle="#f0f6e5";ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r+5,0,Math.PI*2);ctx.stroke()}else if(near){ctx.strokeStyle=accent(n.id);ctx.lineWidth=1.7;ctx.stroke();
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
function locate(n){sync();if(view==="ego"){fitEgo()}else{const [x,y]=getPos(n);zoom=Math.max(zoom,1.3);panX=-x*fit*zoom;panY=-y*fit*zoom}render()}
function resetTransform(){panX=0;panY=0;zoom=1}
function fitEgo(){sync();const ids=new Set([selected]);relevant().forEach(([a,b])=>{if(a===selected)ids.add(b);if(b===selected)ids.add(a)});const pts=[...ids].filter(id=>activeNode(byId.get(id))).map(id=>getPos(byId.get(id)));if(!pts.length)return;const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);const loX=Math.min(...xs),hiX=Math.max(...xs),loY=Math.min(...ys),hiY=Math.max(...ys);zoom=Math.min(3,Math.max(.65,Math.min((W-100)/Math.max(80,hiX-loX),(H-160)/Math.max(80,hiY-loY))/fit));panX=-(loX+hiX)/2*fit*zoom;panY=-(loY+hiY)/2*fit*zoom}
function scale(f,cx=W/2,cy=H/2){const next=Math.max(.32,Math.min(18,zoom*f)),ratio=next/zoom;panX=cx-W/2-(cx-W/2-panX)*ratio;panY=cy-H/2-(cy-H/2-panY)*ratio;zoom=next;render()}
$("plus").onclick=()=>scale(1.22);$("minus").onclick=()=>scale(1/1.22);$("reset").onclick=()=>{resetTransform();if(view==="ego")fitEgo();render()};
function coords(e){const r=cnv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]}
function hit(x,y){
 let target=null,best=Infinity;
 for(const d of drawn){const dist=Math.hypot(d.x-x,d.y-y);if(dist<=d.r+3&&dist<=best){best=dist;target=d.n}}
 return target;
}
cnv.addEventListener("wheel",e=>{e.preventDefault();const [x,y]=coords(e);scale(Math.exp(-e.deltaY*.0014),x,y)},{passive:false});
cnv.onpointerdown=e=>{const [x,y]=coords(e);drag={x,y,px:panX,py:panY,moved:false};cnv.setPointerCapture(e.pointerId);cnv.classList.add("dragging")};
cnv.onpointermove=e=>{const[x,y]=coords(e);if(drag){if(Math.hypot(x-drag.x,y-drag.y)>3)drag.moved=true;if(drag.moved){panX=drag.px+x-drag.x;panY=drag.py+y-drag.y;render()}return}const n=hit(x,y);const tt=$("tooltip");tt.style.display=n?"block":"none";if(n){tt.textContent=options.tooltip?options.tooltip(n):n.zh+" · "+format(n)+"\n"+caption(n.community);tt.style.left=Math.max(0,Math.min(x+12,W-tt.offsetWidth-6))+"px";tt.style.top=Math.max(0,Math.min(y+12,H-tt.offsetHeight-6))+"px"}};
cnv.onpointerup=e=>{if(drag&&!drag.moved){const n=hit(...coords(e));if(n)choose(n.id,false)}drag=null;cnv.classList.remove("dragging")};cnv.onpointercancel=()=>{drag=null;cnv.classList.remove("dragging")};cnv.onpointerleave=()=>$("tooltip").style.display="none";
const download=(name,url)=>{const a=document.createElement("a");a.href=url;a.download=name;a.click()};$("export").onclick=()=>{const c=document.createElement("canvas");c.width=cnv.width;c.height=cnv.height;const x=c.getContext("2d");x.fillStyle=relationColors?"#101522":"#142020";x.fillRect(0,0,c.width,c.height);x.drawImage(cnv,0,0);x.fillStyle="#e5eee5";x.font=(14*DPR)+"px system-ui";x.fillText(options.title+" / "+metricName(),18*DPR,24*DPR);download(options.filename,c.toDataURL("image/png"))};
return {resize,render,resetTransform,locate,fitEgo,download};
}
