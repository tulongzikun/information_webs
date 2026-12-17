"use strict";
const {nodes,edges,asof}=window.ATLAS;
document.getElementById("people").textContent=nodes.length;
document.getElementById("links").textContent=edges.length;
document.getElementById("date").textContent=asof;
const svg=document.querySelector(".graph");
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
