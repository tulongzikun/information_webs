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
const palettes=[["古典","#6bc7b9",["Presocratic","Classical Greek","Hellenistic & Roman"]],["东方","#e4b270",["Eastern"]],["中世纪","#a6abaa",["Medieval"]],["近代与启蒙","#90aee8",["Renaissance & Early Modern","Enlightenment"]],["德国观念论与19世纪","#d9b46c",["German Idealism","19th Century"]],["分析哲学","#88c795",["Analytic"]],["欧陆与当代","#bf9cdf",["Phenomenology & Existentialism","Critical Theory & Postwar","Post-structuralism"]],["政治思想","#e18e8b",["Political & Conservative"]]];
const pos=new Map(nodes.map(n=>[n.id,n.x+" "+n.y]));
const d=edges.filter(e=>e[2]==="i").map(([a,b])=>"M"+pos.get(a)+"L"+pos.get(b)).join("");
draw("path",{d,stroke:"#90b8b3","stroke-opacity":.35,"stroke-width":1.2,fill:"none"});
for(const n of nodes){
  draw("circle",{cx:n.x,cy:n.y,r:3+28*Math.sqrt(n.bridge),
    fill:palettes.find(p=>p[2].includes(n.era))?.[1]||"#abc"});
}
for(const n of [...nodes].sort((a,b)=>b.bridge-a.bridge).slice(0,6)){
  draw("text",{x:n.x,y:n.y-21,"text-anchor":"middle",fill:"#eef6ec","font-size":21,
    stroke:"#102021","stroke-width":6,"paint-order":"stroke"},n.zh);
}
