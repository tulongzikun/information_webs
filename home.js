"use strict";
const {nodes,edges,asof}=window.ATLAS;
document.getElementById("people").textContent=nodes.length;
document.getElementById("links").textContent=edges.length;
let svg=document.querySelector(".graph");
function draw(tag,attrs,label=""){
  const el=document.createElementNS(svg.namespaceURI,tag);
  for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
  el.textContent=label;
  svg.append(el);
}
const pos=new Map(nodes.map(n=>[n.id,n.x+" "+n.y]));
const d=edges.filter(e=>e[2]==="i").map(([a,b])=>"M"+pos.get(a)+"L"+pos.get(b)).join("");
draw("path",{d,stroke:"#90b8b3","stroke-opacity":.14,"stroke-width":1.2,fill:"none"});
for(const n of nodes){
  draw("circle",{cx:n.x,cy:n.y,r:1.7+28*Math.sqrt(n.bridge),
    fill:n.community?`hsl(${(n.community*137.508+37)%360} 58% 69%)`:"#abc"});
}
for(const n of [...nodes].sort((a,b)=>b.bridge-a.bridge).slice(0,4)){
  draw("text",{x:n.x,y:n.y-21,"text-anchor":"middle",fill:"#eef6ec","font-size":21,
    stroke:"#102021","stroke-width":6,"paint-order":"stroke"},n.zh);
}
svg=document.getElementById("stars");
const rail=window.RAIL;
document.getElementById("cast").textContent=rail.nodes.length;
document.getElementById("ties").textContent=rail.edges.length;
const cast=new Map(rail.nodes.map(n=>[n.id,n]));
for(const [a,b,t] of rail.edges){
 const u=cast.get(a),v=cast.get(b);
 draw("line",{x1:u.x,y1:u.y,x2:v.x,y2:v.y,stroke:rail.colors[t],"stroke-width":2,opacity:.5});
}
for(const n of rail.nodes)if(n.path)draw("path",{d:"M0 -15L4 -4 15 0 4 4 0 15 -4 4 -15 0 -4 -4Z",transform:"translate("+n.x+" "+n.y+")",fill:rail.groups[n.community]});else draw("circle",{cx:n.x,cy:n.y,r:6+24*Math.sqrt(n.bridge),fill:rail.groups[n.community]});
for(const id of ["开拓者","景元","星期日","卡芙卡","布洛妮娅","白厄","砂金","黑塔","绯英","阿哈","钟表匠"]){
 const n=cast.get(id);
 draw("text",{x:n.x,y:n.y-27,"text-anchor":"middle",fill:"#f6eddc","font-size":30,stroke:"#152139","stroke-width":7,"paint-order":"stroke"},id);
}

svg=document.getElementById("ink");
const inkNodes=new Map(window.INK.nodes.map(n=>[n.id,n]));
for(const [a,b,t] of window.INK.edges){
 const u=inkNodes.get(a),v=inkNodes.get(b);
 draw("line",{x1:u.x,y1:u.y,x2:v.x,y2:v.y,stroke:window.INK.colors[t],"stroke-width":3,opacity:.52});
}
for(const n of inkNodes.values()){
 const fill=window.INK.groups[n.community],r=9+24*Math.sqrt(n.bridge);
 if(["作品","版本"].includes(n.community))draw("rect",{x:n.x-r,y:n.y-r,width:r*2,height:r*2,fill,transform:"rotate("+(n.community==="版本"?45:0)+" "+n.x+" "+n.y+")"});
 else draw("circle",{cx:n.x,cy:n.y,r,fill});
}
for(const id of ["王羲之","兰亭序","赵孟頫","颜真卿","集王圣教序","米芾","柳公权"]){
 const n=inkNodes.get(id);
 draw("text",{x:n.x,y:n.y-34,"text-anchor":"middle",fill:"#fae4ca","font-size":39,stroke:"#281e18","stroke-width":8,"paint-order":"stroke"},id);
}
