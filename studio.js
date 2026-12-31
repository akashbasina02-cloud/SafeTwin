"use strict";
(()=>{
const c=$("factory"), labelLayer=$("sceneLabels"), gl=c.getContext("webgl",{alpha:true,antialias:true,premultipliedAlpha:false});
const V=(x,y,z)=>[x,y,z], add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,s)=>a.map(v=>v*s), dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm=a=>mul(a,1/Math.max(1e-8,Math.hypot(...a)));
let mode="facility", exploded=true, partIndex=0, yaw=.72,pitch=.57,zoom=1, drag=null, selectedParts=[], meshes=[], pins=[], walkIndex=-1, currentVP, currentEye, width=0,height=0, fallbackCtx=null;
const PAL={steel:"#c3cdd2",dark:"#293e46",black:"#142729",teal:"#46c9b4",amber:"#f2c94c",gold:"#ffd166",pipe:"#60a7a8",white:"#e3e9dd",green:"#69f0bf",red:"#ff607a"};
function component(name,desc){return{name,desc,objects:[]}}
function obj(p,shape,pos,scale,color,axis){p.objects.push({shape,pos,scale,color,axis})}
function B(p,x,y,z,w,h,d,c=PAL.steel){obj(p,"box",[x,y,z],[w,h,d],c)}
function C(p,x,y,z,r,h,c=PAL.steel,axis=[0,1,0]){obj(p,"cyl",[x,y,z],[r,h,r],c,axis)}
function R(p,x,y,z,r,t,c=PAL.steel,axis=[0,1,0]){obj(p,"ring",[x,y,z],[r,t,r],c,axis)}
function pipe(p,a,b,r=.1,color=PAL.pipe){let delta=sub(b,a);C(p,...mul(add(a,b),.5),r,Math.hypot(...delta),color,norm(delta))}
function bolts(p,x,y,z,r,count=8){for(let i=0;i<count;i++){let a=i*Math.PI*2/count;C(p,x+Math.cos(a)*r,y,z+Math.sin(a)*r,.045,.12,PAL.amber)}}
function equipment(type){
let parts=[],part=(n,d)=>{let p=component(n,d);parts.push(p);return p};
const base=part("Mounting base","Illustrative structural support that anchors the equipment assembly.");
B(base,0,.12,0,3.3,.24,2.8,PAL.dark);B(base,0,.28,0,2.9,.08,2.5,PAL.black);for(let x of[-1.3,1.3])for(let z of[-1.05,1.05])C(base,x,.34,z,.08,.1,PAL.amber);
if(["filter","filler","capper","labeler","packer","bodyin","weld","paint","engine","interior","dispatch"].includes(type)){
  const vehicle=["bodyin","weld","paint","engine","interior","dispatch"].includes(type);
  let frame=part(vehicle?"Station support & frame":"Stainless frame","Illustrative machine support and service enclosure.");
  B(frame,0,.38,0,3.0,.25,2.55,PAL.dark);for(let x of[-1.35,1.35])for(let z of[-1.05,1.05])B(frame,x,1.0,z,.13,1.55,.13,PAL.steel);
  if(type==="filter"){let b=part("Filter housings","Representative filtration vessels separate material through the virtual flow path.");for(let x of[-.88,0,.88]){C(b,x,1.35,0,.33,1.8,PAL.steel);R(b,x,2.25,0,.35,.08,PAL.dark)}let t=part("Transfer manifold","Virtual inlet and outlet header.");pipe(t,[-1.3,2.35,0],[1.3,2.35,0],.13,PAL.teal);for(let x of[-.88,0,.88])pipe(t,[x,2.25,0],[x,2.5,0],.1);let c=part("Control indicator","Illustrative flow and inspection interface.");B(c,1.15,1.4,.75,.4,.7,.35,PAL.dark);B(c,1.15,1.63,.955,.27,.19,.04,PAL.teal)}
  else if(type==="filler"||type==="capper"){
   let b=part("Bottle guide & rotary table","Virtual production bottles enter and leave the rotating station.");C(b,0,.82,0,1.15,.18,PAL.steel);R(b,0,.94,0,1.06,.09,PAL.dark);for(let i=0;i<8;i++){let t=i*Math.PI/4;C(b,.88*Math.cos(t),1.13,.88*Math.sin(t),.12,.34,"#89c7cf");C(b,.88*Math.cos(t),1.32,.88*Math.sin(t),.068,.1,PAL.white)}
   let n=part(type==="filler"?"Filling nozzles":"Capping heads",type==="filler"?"Stylized filling heads above the bottle transport table.":"Stylized cap application heads inside the virtual rotary station.");for(let i=0;i<8;i++){let t=i*Math.PI/4;C(n,.88*Math.cos(t),1.87,.88*Math.sin(t),.10,.44,PAL.teal)}
   let h=part("Upper rotary drive","Representative top cover and central drive.");C(h,0,2.22,0,1.12,.25,PAL.steel);C(h,0,2.53,0,.29,.37,PAL.dark);B(h,1.4,1.6,.76,.32,.55,.35,PAL.dark)
  }else if(type==="labeler"){
    let b=part("Bottle conveyor","Representative labelled bottles pass through a guided transport line.");B(b,0,.91,0,2.85,.22,1.1,PAL.dark);for(let i=0;i<9;i++)C(b,-1.15+i*.27,1.08,0,.07,.9,PAL.steel,[0,0,1]);
    let l=part("Label stock & applicator rollers","Illustrative label supply and label transfer section.");for(let x of[-.75,.75]){C(l,x,1.61,-.5,.42,.24,PAL.white);C(l,x,1.85,-.5,.13,.2,PAL.dark)}C(l,0,1.31,.45,.28,.8,PAL.teal);let n=part("Service enclosure","Virtual machine enclosure and indicator.");B(n,0,2.13,-.4,2.25,.24,1.05,PAL.steel);B(n,1.23,1.6,-.65,.3,.57,.38,PAL.dark)
  }else if(type==="packer"){
    let b=part("Case infeed","Illustrative infeed conveyor for packed goods.");B(b,0,.77,0,3.0,.22,1.32,PAL.dark);for(let i=0;i<10;i++)C(b,-1.35+i*.3,.95,0,.09,1.16,PAL.steel,[0,0,1]);
    let a=part("Pick-and-place gantry","Schematic handling gantry over the case packing area.");B(a,-.98,1.7,0,.18,1.88,.18,PAL.steel);B(a,.98,1.7,0,.18,1.88,.18,PAL.steel);B(a,0,2.61,0,2.1,.21,.35,PAL.teal);B(a,0,2.13,0,.55,.6,.55,PAL.amber);
    let c=part("Packaging & output guide","Representative cartons and outfeed guide.");B(c,.7,1.19,0,.76,.48,.8,"#b9a077");B(c,-.8,1.18,0,.65,.45,.66,"#b9a077")
  }else if(type==="weld"){
    let b=part("Vehicle holding fixture","Representative positioning fixture surrounding a body shell.");B(b,0,.73,0,2.6,.25,1.8,PAL.dark);for(let x of[-1.18,1.18])B(b,x,1.0,.75,.15,.55,.22,PAL.amber);
    let a=part("Robotic weld arm","Illustrative multi-joint assembly arm. Motion is purely virtual.");for(let x of[-1.13,1.13]){C(a,x,1.04,-.60,.30,.50,PAL.dark);pipe(a,[x,1.29,-.6],[x,2.44,-.52],.19,PAL.amber);C(a,x,2.44,-.52,.25,.31,PAL.dark,[0,0,1]);pipe(a,[x,2.44,-.52],[x*.42,2.14,.02],.15,PAL.amber);pipe(a,[x*.42,2.14,.02],[x*.3,1.65,.05],.10,PAL.steel)}
    let c=part("Safety frame","Open cutaway view of the illustrative cell's guarding.");for(let x of[-1.47,1.47]){B(c,x,1.44,-1.18,.09,2.12,.09,PAL.amber);B(c,x,1.44,1.18,.09,2.12,.09,PAL.amber)}B(c,0,2.55,-1.18,3,.10,.10,PAL.amber)
  }else if(type==="paint"){
    let a=part("Paint booth enclosure","Cutaway shell of the virtual painting station.");B(a,0,1.54,-1.02,3.0,2.2,.14,PAL.steel);B(a,-1.43,1.55,0,.12,2.24,2.1,PAL.steel);B(a,1.43,2.53,0,.12,.25,2.1,PAL.steel);B(a,0,2.65,0,3.0,.14,2.1,PAL.steel);
    let b=part("Applicator assembly","Stylized coating application equipment.");pipe(b,[-1.12,1.0,-.6],[-1.0,2.30,-.5],.13,PAL.amber);pipe(b,[-1.0,2.30,-.5],[0,1.86,0],.13,PAL.amber);B(b,0,1.86,0,.34,.22,.2,PAL.dark);
    let v=part("Air handling module","Illustrative air-handling enclosure.");B(v,0,2.87,-.35,1.4,.42,1.05,PAL.dark);for(let x of[-.42,.42])R(v,x,3.1,-.35,.33,.08,PAL.teal)
  }else if(type==="engine"||type==="interior"){
    let b=part("Assembly lift","Virtual lift and positioning equipment.");B(b,0,.91,0,2.65,.20,1.65,PAL.dark);for(let x of[-1.15,1.15])B(b,x,1.27,-.7,.22,1.25,.20,PAL.amber);
    let a=part(type==="engine"?"Component mounting module":"Interior tool module","Stylized installation module showing the structure of the assembly station.");B(a,0,2.1,-.62,2.5,.24,.31,PAL.steel);B(a,0,1.65,-.35,.65,.65,.58,PAL.teal);for(let x of[-.34,.34])C(a,x,1.18,-.2,.12,.38,PAL.amber)
    let c=part("Service cabinet","Representative electrical and service equipment.");B(c,1.22,1.14,-.86,.50,1.65,.6,PAL.dark);B(c,1.22,1.64,-.54,.32,.22,.04,PAL.teal)
  }else{
    let a=part("Vehicle transfer rollers","Virtual chassis transport station.");B(a,0,.74,0,3.1,.2,1.7,PAL.dark);for(let i=0;i<12;i++)C(a,-1.43+i*.26,.90,0,.10,1.55,PAL.steel,[0,0,1]);let b=part("Guide & inspection gantry","Stylized transfer frame and status marker.");for(let x of[-1.35,1.35])B(b,x,1.55,-.91,.16,2.0,.16,PAL.steel);B(b,0,2.55,-.91,2.85,.16,.2,PAL.teal);B(b,1.1,2.24,-.88,.25,.36,.32,PAL.amber)
  }
}else if(type==="tank"||type==="reactor"){
const reactor=type==="reactor",r=reactor?1.0:.85;
let a=part(reactor?"Reactor shell":"Vessel shell","Outer housing of the illustrative vessel. The shell encloses the internal process zone.");
C(a,0,1.55,0,r,2.35,PAL.steel);R(a,0,.48,0,r,.09,PAL.dark);R(a,0,2.64,0,r,.085,PAL.dark);
let b=part("Internal process assembly",reactor?"Representative central mixing shaft and paddles, shown as separate schematic components.":"Representative internal baffle and central sensor guide, shown for illustration.");
C(b,0,1.58,0,.16,2.1,PAL.teal);for(let y of[.88,1.55,2.21]){B(b,0,y,0,1.36,.12,.22,PAL.amber);B(b,0,y,0,.22,.12,1.36,PAL.amber)}
let d=part("Top flange & cover","Removable cover and decorative flange fasteners, separating the vessel housing from its access assembly.");
C(d,0,2.82,0,r+.04,.18,PAL.dark);C(d,0,2.97,0,r*.65,.16,PAL.steel);bolts(d,0,2.96,0,r*.88);
let e=part(reactor?"Drive & instrument":"Instrument mast","Virtual measurement and service assembly. No real sensor is connected.");
C(e,0,3.2,0,.26,.35,PAL.teal);C(e,0,3.48,0,.12,.25,PAL.steel);B(e,.55,3.12,0,.43,.37,.44,PAL.dark);
let f=part("Inlet & outlet connections","Schematic flow paths connecting this asset to surrounding virtual process equipment.");
pipe(f,[-1.48,.91,0],[-.73,.91,0],.17);pipe(f,[.7,1.82,0],[1.52,1.82,0],.17);for(let x of[-1.46,1.49])C(f,x,x<0?.91:1.82,0,.28,.12,PAL.amber,[1,0,0]);
}else if(type==="pump"){
let m=part("Drive motor","Illustrative motor casing supplies motion to the pump's drive train.");C(m,-.8,1.05,0,.5,1.35,PAL.steel,[1,0,0]);for(let i=0;i<7;i++)R(m,-1.35+i*.17,1.05,0,.51,.065,PAL.dark,[1,0,0]);B(m,-.85,1.58,0,.42,.26,.35,PAL.teal);
let s=part("Coupling & shaft","Connects the stylized motor and pump rotor, shown apart during inspection.");C(s,.02,1.05,0,.13,.86,PAL.amber,[1,0,0]);C(s,.02,1.05,0,.25,.25,PAL.dark,[1,0,0]);
let h=part("Pump casing","Outer body surrounding the rotating assembly.");C(h,.83,1.05,0,.67,.79,PAL.steel,[1,0,0]);R(h,1.21,1.05,0,.68,.08,PAL.teal,[1,0,0]);
let i=part("Impeller","A simplified representation of the pump's rotating flow component.");C(i,.83,1.05,0,.53,.14,PAL.amber,[1,0,0]);for(let n=0;n<6;n++){let t=n*Math.PI/3;pipe(i,[.88,1.05,0],[.88,1.05+.44*Math.cos(t),.44*Math.sin(t)],.065,PAL.black)}
let p=part("Flow connections","Visualizes the virtual inlet and discharge paths.");pipe(p,[.86,1.53,0],[.86,2.0,0],.22);C(p,.86,2.03,0,.33,.14,PAL.teal);pipe(p,[1.12,1.05,0],[1.57,1.05,0],.22)
}else if(type==="pipe"){
let a=part("Manifold body","Illustrative transfer manifold and branch connections.");pipe(a,[-1.48,1,0],[1.48,1,0],.34,PAL.steel);
let b=part("Branch pipes","Separate branch paths represent connected process zones.");for(let x of[-.9,0,.9]){pipe(b,[x,1,0],[x,1,1.2],.18,PAL.pipe);C(b,x,1,1.2,.28,.15,PAL.dark,[0,0,1])}
let d=part("Flange assembly","Exploded end flanges and symbolic fasteners.");for(let x of[-1.35,1.35]){C(d,x,1,0,.47,.13,PAL.amber,[1,0,0]);R(d,x,1,0,.38,.08,PAL.dark,[1,0,0])}
let e=part("Valve & indicator","Virtual valve and state marker.");C(e,0,1.52,0,.15,.65,PAL.teal);R(e,0,1.91,0,.34,.1,PAL.amber)
}else if(type==="power"||type==="cnc"||type==="qc"){
let a=part(type==="power"?"Cabinet frame":type==="cnc"?"Machine frame":"Inspection frame","Representative outer support, separated to reveal internal components.");B(a,0,1.52,-.8,2.8,2.5,.18,PAL.steel);B(a,-1.3,1.52,0,.18,2.5,1.75,PAL.steel);B(a,1.3,1.52,0,.18,2.5,1.75,PAL.steel);B(a,0,2.82,0,2.8,.17,1.75,PAL.steel);
let b=part(type==="power"?"Internal modules":type==="cnc"?"Working spindle":"Optical head","Schematic inner working module, not a real hardware specification.");
if(type==="power"){for(let x of[-.85,0,.85])for(let y of[.8,1.45,2.1]){B(b,x,y,-.28,.65,.49,.65,PAL.dark);B(b,x,y,.065,.44,.16,.07,PAL.teal)}}else{C(b,0,1.87,0,.34,.9,PAL.teal);C(b,0,1.31,0,.16,.25,PAL.amber);B(b,0,.95,0,1.8,.2,1.5,PAL.dark)}
let d=part(type==="power"?"Connection panel":"Service panel","Schematic equipment interface and condition indicators.");B(d,0,1.5,.84,2.65,2.35,.16,PAL.dark);B(d,.48,2.12,.95,.68,.37,.08,PAL.teal);for(let x of[-.55,-.2,.15])C(d,x,1.7,.96,.075,.09,PAL.amber,[0,0,1]);
}else if(type==="exchanger"||type==="cooler"){
let a=part("Outer housing","Stylized metal enclosure for the heat transfer assembly.");if(type==="exchanger"){B(a,0,.55,0,2.6,.3,1.9,PAL.dark);B(a,-1.25,1.3,0,.25,1.4,1.9,PAL.steel);B(a,1.25,1.3,0,.25,1.4,1.9,PAL.steel)}else{B(a,0,.86,0,2.7,1,2.1,PAL.dark)}
let b=part(type==="exchanger"?"Tube bundle":"Cooling core","Illustrative internal heat transfer paths.");for(let y of[.9,1.3,1.7])for(let z of[-.62,0,.62])pipe(b,[-1.05,y,z],[1.05,y,z],.12,PAL.pipe);
let d=part(type==="exchanger"?"Cover & fins":"Fan assembly","Separated heat-transfer surface or representative fan assembly.");
if(type==="cooler"){for(let x of[-.65,.65]){R(d,x,1.57,0,.54,.1,PAL.steel);C(d,x,1.58,0,.18,.22,PAL.amber);for(let i=0;i<5;i++){let a=i*Math.PI*2/5;pipe(d,[x,1.59,0],[x+.42*Math.cos(a),1.59,.42*Math.sin(a)],.075,PAL.teal)}}}else for(let i=0;i<9;i++)B(d,-1.1+i*.275,2.03,0,.09,.12,1.9,PAL.steel);
let e=part("Process connections","Illustrative flow connections between the heat-transfer module and the virtual process.");pipe(e,[-1.4,1.15,0],[-1.7,1.15,0],.19);pipe(e,[1.4,1.15,0],[1.7,1.15,0],.19)
}else if(type==="robot"){
let a=part("Rotary base","Illustrative foundation and rotating joint.");C(a,-.75,.62,0,.63,.53,PAL.steel);C(a,-.75,.96,0,.41,.25,PAL.amber);
let b=part("Shoulder joint & arm","Stylized articulated assembly.");pipe(b,[-.75,1.08,0],[-.55,2.36,0],.23,PAL.amber);C(b,-.55,2.36,0,.32,.38,PAL.dark,[0,0,1]);
let d=part("Upper arm","Separately inspectable articulated segment.");pipe(d,[-.55,2.36,0],[.89,2.09,0],.19,PAL.amber);C(d,.89,2.09,0,.25,.36,PAL.dark,[0,0,1]);
let e=part("End effector","Schematic tool attachment, not a robot control interface.");pipe(e,[.89,2.09,0],[1.05,1.35,0],.14,PAL.steel);B(e,1.05,1.25,0,.58,.15,.45,PAL.teal);for(let x of[.85,1.25])B(e,x,1.03,0,.1,.35,.15,PAL.steel)
}else{
let a=part("Conveyor frame","Illustrative frame supporting the material movement zone.");B(a,0,.63,0,3.05,.6,1.42,PAL.dark);for(let x of[-1.1,1.1])for(let z of[-.55,.55])B(a,x,.4,z,.17,.6,.17,PAL.steel)
let b=part("Roller assembly","Individual rollers represent the material transfer mechanism.");for(let i=0;i<11;i++)C(b,-1.32+i*.264,.98,0,.12,1.22,PAL.steel,[0,0,1])
let d=part("Drive housings","Schematic drive and return assemblies.");for(let x of[-1.43,1.43])C(d,x,.98,0,.19,1.45,PAL.teal,[0,0,1])
let e=part("Conveyed item","A fictional package traveling through the virtual flow network.");B(e,.25,1.27,0,.8,.53,.77,PAL.amber);B(e,.25,1.54,0,.22,.03,.77,PAL.white)
}
// Additional construction detail is grouped with the corresponding editable assembly.
const footing=parts[0];for(let x of[-1.35,1.35])for(let z of[-1.05,1.05]){C(footing,x,.34,z,.12,.08,PAL.steel);C(footing,x,.405,z,.055,.09,PAL.amber)}
if(type==="tank"||type==="reactor"){
 const shell=parts[1];for(let y of[.75,1.48,2.19])R(shell,0,y,0,type==="reactor"?1.018:.865,.035,"#6e8990");
 // Schematic access ladder and guarded top platform.
 for(let z of[-.24,.24])pipe(shell,[-1.05,.42,z],[-1.05,2.8,z],.045,PAL.steel);
 for(let y=.55;y<2.75;y+=.24)pipe(shell,[-1.05,y,-.24],[-1.05,y,.24],.035,PAL.amber);
 const cover=parts[3];for(let y of[2.9,3.16])R(cover,0,y,0,1.03,.045,PAL.steel);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;pipe(cover,[.92*Math.cos(a),2.87,.92*Math.sin(a)],[.92*Math.cos(a),3.18,.92*Math.sin(a)],.035,PAL.steel)}
}else if(type==="pump"){
 const casing=parts[3];for(let i=0;i<8;i++){const a=i*Math.PI/4;C(casing,1.24,1.05+.58*Math.cos(a),.58*Math.sin(a),.047,.12,PAL.amber,[1,0,0])}
 const connections=parts[5];for(let x of[1.22,1.48])R(connections,x,1.05,0,.27,.065,PAL.steel,[1,0,0]);R(connections,.86,1.97,0,.29,.07,PAL.steel);
}else if(["filler","capper"].includes(type)){
 const frame=parts[1];for(let x of[-1.42,1.42])for(let z of[-1.1,1.1]){B(frame,x,1.4,z,.075,1.7,.075,PAL.steel);B(frame,x,2.29,z,.13,.06,.13,PAL.steel)}
 for(let y of[.90,1.50,2.23]){pipe(frame,[-1.42,y,-1.1],[1.42,y,-1.1],.045,PAL.steel);pipe(frame,[-1.42,y,-1.1],[-1.42,y,1.1],.045,PAL.steel)}
 const drive=parts[4];for(let i=0;i<10;i++){let a=i*2*Math.PI/10;C(drive,1.04*Math.cos(a),2.38,1.04*Math.sin(a),.04,.09,PAL.dark)}
}else if(["robot","weld","engine","interior"].includes(type)){
 const frame=parts[0];for(let x of[-1.55,1.55])for(let z of[-1.25,1.25])B(frame,x,.9,z,.085,1.55,.085,PAL.amber);
 for(let y of[.7,1.55]){pipe(frame,[-1.55,y,-1.25],[1.55,y,-1.25],.045,PAL.amber);pipe(frame,[-1.55,y,-1.25],[-1.55,y,1.25],.045,PAL.amber)}
 for(let z=-1.12;z<=1.12;z+=.27)B(frame,-1.55,1.14,z,.035,.76,.035,PAL.dark)
}
return parts;
}
function rgb(hex){return [parseInt(hex.slice(1,3),16)/255,parseInt(hex.slice(3,5),16)/255,parseInt(hex.slice(5,7),16)/255]}
function carSurfaces(){const sections=[[-.50,.38,-.12],[-.40,.48,.08],[-.20,.49,.34],[.13,.49,.44],[.32,.46,.08],[.50,.37,-.05]];const ring=([x,w,roof])=>[[x,-.48,-w*.82],[x,-.26,-w],[x,.01,-w],[x,roof,-w*.62],[x,roof,w*.62],[x,.01,w],[x,-.26,w],[x,-.48,w*.82]];let out=[],rings=sections.map(ring);const face=pts=>{let n=norm(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])));const c=pts.reduce((a,b)=>add(a,b),[0,0,0]).map(v=>v/pts.length);if(dot(n,c)<0)n=mul(n,-1);out.push({pts,n})};for(let i=0;i<rings.length-1;i++){let a=rings[i],b=rings[i+1];for(let j=0;j<a.length;j++){let k=(j+1)%a.length;face([a[j],a[k],b[k],b[j]])}}face(rings[0].slice().reverse());face(rings.at(-1));return out}
function unitMesh(kind){let data=[];const tri=(a,b,c,n1,n2=n1,n3=n1)=>data.push(...a,...n1,...b,...n2,...c,...n3);const quad=(a,b,c,d,n)=>{tri(a,b,c,n);tri(a,c,d,n)};
if(kind==="car"){for(const f of carSurfaces())for(let i=1;i<f.pts.length-1;i++)tri(f.pts[0],f.pts[i],f.pts[i+1],f.n)}else if(kind==="box"){const p=[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]];for(const [a,b,c,d,n] of [[0,3,2,1,[0,0,-1]],[4,5,6,7,[0,0,1]],[0,4,7,3,[-1,0,0]],[1,2,6,5,[1,0,0]],[0,1,5,4,[0,-1,0]],[3,7,6,2,[0,1,0]]])quad(p[a],p[b],p[c],p[d],n)}
else if(kind==="cyl"){let N=24;for(let i=0;i<N;i++){let a=i*Math.PI*2/N,b=(i+1)*Math.PI*2/N,na=[Math.cos(a),0,Math.sin(a)],nb=[Math.cos(b),0,Math.sin(b)],p0=[na[0],-.5,na[2]],p1=[nb[0],-.5,nb[2]],p2=[nb[0],.5,nb[2]],p3=[na[0],.5,na[2]];tri(p0,p3,p2,na,na,nb);tri(p0,p2,p1,na,nb,nb);tri([0,.5,0],p2,p3,[0,1,0]);tri([0,-.5,0],p0,p1,[0,-1,0])}}
else{let N=24,T=8;let pt=(a,b)=>[(.89+.11*Math.cos(b))*Math.cos(a),.5*Math.sin(b),(.89+.11*Math.cos(b))*Math.sin(a)],nn=(a,b)=>norm([Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)]);for(let i=0;i<N;i++)for(let j=0;j<T;j++){let a=i*2*Math.PI/N,b=(i+1)*2*Math.PI/N,u=j*2*Math.PI/T,v=(j+1)*2*Math.PI/T;tri(pt(a,u),pt(b,u),pt(b,v),nn(a,u),nn(b,u),nn(b,v));tri(pt(a,u),pt(b,v),pt(a,v),nn(a,u),nn(b,v),nn(a,v))}}
return new Float32Array(data)}
function matMul(a,b){let r=Array(16).fill(0);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)r[i*4+j]+=a[k*4+j]*b[i*4+k];return r}
function perspective(f,a,n,z){let s=1/Math.tan(f/2);return[s/a,0,0,0,0,s,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0]}
function look(eye,target){let z=norm(sub(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);return[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]}
function transform(o){let y=norm(o.axis||[0,1,0]),x=norm(cross(y,Math.abs(y[2])>.95?[1,0,0]:[0,0,1])),z=norm(cross(x,y)); // right-handed basis
let s=o.scale,p=o.pos;return [x[0]*s[0],x[1]*s[0],x[2]*s[0],0,y[0]*s[1],y[1]*s[1],y[2]*s[1],0,z[0]*s[2],z[1]*s[2],z[2]*s[2],0,p[0],p[1],p[2],1]}
function project(p){let a=currentVP,x=p[0],y=p[1],z=p[2];let w=a[3]*x+a[7]*y+a[11]*z+a[15];return{x:(.5+.5*(a[0]*x+a[4]*y+a[8]*z+a[12])/w)*width,y:(.5-.5*(a[1]*x+a[5]*y+a[9]*z+a[13])/w)*height,w}}
let bind={},program,loc={};
if(gl){
try{
function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec3 aPos;attribute vec3 aNormal;uniform mat4 uVP;uniform mat4 uModel;uniform vec3 uScale;varying vec3 vNormal;varying vec3 vPos;void main(){vec4 p=uModel*vec4(aPos,1.0);vPos=p.xyz;vNormal=normalize(mat3(uModel)*(aNormal/(uScale*uScale)));gl_Position=uVP*p;}'));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 vNormal;varying vec3 vPos;uniform vec3 uColor;uniform vec3 uEye;uniform float uGlow;void main(){vec3 n=normalize(vNormal);vec3 l=normalize(vec3(-0.5,1.0,0.7));float dif=max(0.0,dot(n,l));float fill=max(0.0,dot(n,normalize(vec3(0.8,0.5,-0.9))));float spec=pow(max(0.0,dot(n,normalize(l+normalize(uEye-vPos)))),24.0);vec3 col=uColor*(0.46+0.72*dif+0.22*fill)+vec3(0.40,0.52,0.57)*spec*.40;col=mix(col,uColor*1.25,uGlow);gl_FragColor=vec4(col,1.0);}'));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
for(let n of ["aPos","aNormal"])loc[n]=gl.getAttribLocation(program,n);for(let n of ["uVP","uModel","uScale","uColor","uEye","uGlow"])loc[n]=gl.getUniformLocation(program,n);
for(let k of["box","cyl","ring","car"]){let ar=unitMesh(k),b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,ar,gl.STATIC_DRAW);bind[k]={b,len:ar.length/6}}
gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
}catch(e){console.warn("Studio renderer fallback",e)}
}
const gpuReady=!!program&&!!bind.box;
function append(o,offset=[0,0,0],scale=1,asset=null,idx=null){meshes.push({...o,pos:add(mul(o.pos,scale),offset),scale:mul(o.scale,scale),asset,idx})}
function floor(kind){let p=component("floor","");const wide=kind==="facility";
if(wide){B(p,0,-.18,-.5,27,.36,17,"#7d878c");B(p,0,-.42,-.5,27.5,.2,17.5,"#24363c");for(let x=-13;x<=13;x+=1)B(p,x,.012,-.5,.016,.016,16.7,"#5c686d");for(let z=-8;z<=7;z+=1)B(p,0,.013,z,26.8,.016,.015,"#5c686d");
for(let x=-13;x<13;x+=.75){B(p,x,.024,-.65,.35,.018,.04,PAL.amber);B(p,x,.024,.65,.35,.018,.04,PAL.amber)}
for(let x of[-11,-5.5,0,5.5,11]){B(p,x,1.95,-7,.22,3.9,.26,PAL.dark);B(p,x,.18,-7,.6,.36,.6,PAL.steel);B(p,x,3.89,-7,.34,.18,.4,PAL.amber);B(p,x,.65,6.8,.17,1.3,.17,PAL.dark)}
B(p,0,3.9,-7,22.5,.25,.25,PAL.steel);B(p,0,.17,-7,23,.34,.23,PAL.dark);
for(let x of[-8.2,-2.75,2.75,8.2]){B(p,x,1.43,-7,4.8,2.4,.16,"#39525b");for(let k=-1;k<=1;k++)B(p,x+k*1.3,2.2,-6.89,1.1,.65,.035,"#74979a");B(p,x,3.12,-6.8,2.1,.11,.16,PAL.teal)}
for(let z of[-5,-1,3,6.8])B(p,-11.8,1.2,z,.17,2.4,.20,PAL.dark);
B(p,-11.8,2.4,.6,.18,.17,13.2,PAL.steel);
for(let x of[-10.5,-7,-3.5,0,3.5,7,10.5])B(p,x,3.97,-6.55,1.05,.07,.25,"#b9e2d9");
for(let x of[-12.4,-6.2,0,6.2,12.4]){B(p,x,2.35,-7.85,.26,4.7,.29,"#6d8089");B(p,x,4.59,-7.85,.52,.16,.48,PAL.steel);B(p,x,.15,-7.85,.60,.30,.56,PAL.dark);for(let y of[.40,3.96])B(p,x,y,-7.65,.45,.15,.12,PAL.amber)}
B(p,0,4.65,-7.85,25.2,.27,.27,PAL.steel);for(let x of[-9.1,-3.1,3.1,9.1]){pipe(p,[x-2.9,4.4,-7.78],[x,3.98,-7.78],.055,PAL.steel);pipe(p,[x,3.98,-7.78],[x+2.9,4.4,-7.78],.055,PAL.steel)}
// Utility rack with staggered stainless conduits; no real control mechanism.
for(let y of[3.27,3.55])pipe(p,[-12.3,y,-7.2],[12.3,y,-7.2],.09,y<3.4?PAL.teal:PAL.steel);
for(let x of[-10,-5,0,5,10]){pipe(p,[x,3.56,-7.2],[x,3.56,-5.7],.07,PAL.steel);C(p,x,3.56,-7.2,.14,.075,PAL.dark,[1,0,0])}
for(let x=-12.4;x<12.4;x+=.8){B(p,x,.024,6.85,.4,.022,.06,PAL.amber)}
for(let x of[-12.7,12.7])for(let z of[-5,0,5]){C(p,x,.52,z,.10,1.02,PAL.amber);C(p,x,.93,z,.11,.18,PAL.dark)}

}else{C(p,0,-.15,0,4.4,.28,"#2a4145");R(p,0,.035,0,4.25,.10,PAL.teal);R(p,0,.05,0,3.2,.07,"#587674");}
p.objects.forEach(o=>append(o));}
function rebuild(){
meshes=[];pins=[];floor(mode);
if(mode==="facility"){
const f=F();let p=component("net","");
if(f.supply.length){for(const [a1,b1] of f.edges.slice(0,f.supply.length)){let a=sel(a1),b=sel(b1),z=(a.z+b.z)/2;let l=[[a.x,1.12,a.z],[a.x,1.12,z],[b.x,1.12,z],[b.x,1.12,b.z]];for(let i=1;i<l.length;i++)if(Math.hypot(...sub(l[i],l[i-1]))>.01)pipe(p,l[i-1],l[i],.14,PAL.pipe)}}
for(let i=0;i<f.line.length-1;i++){let a=sel(f.line[i]),b=sel(f.line[i+1]),delta=sub([b.x,0,b.z],[a.x,0,a.z]),d=Math.hypot(...delta),middle=[(a.x+b.x)/2,.44,(a.z+b.z)/2],axis=norm(delta);obj(p,"box",middle,[.22,d-.5,1.18],PAL.dark,axis);
for(let k=1;k<Math.round(d*3);k++){let t=k/Math.round(d*3),x=a.x+delta[0]*t,z=a.z+delta[2]*t;const v=[-axis[2],0,axis[0]];C(p,x,.62,z,.073,1.25,PAL.steel,v)}
}
p.objects.forEach(o=>append(o));
for(const a of f.assets){const parts=equipment(a.type);for(let i=0;i<parts.length;i++)for(const o of parts[i].objects)append(o,[a.x,0,a.z],1.07,a.id,i);pins.push({id:a.id,name:a.name,pos:[a.x,a.type==="reactor"||a.type==="tank"?4.1:3.35,a.z]});}
}else{
const a=sel(state.selected),p=equipment(a.type);selectedParts=p;
const count=p.length;
p.forEach((part,i)=>{let avg=part.objects.reduce((acc,o)=>add(acc,o.pos),[0,0,0]).map(v=>v/part.objects.length);
let off=exploded&&i>0?[(i-(count-1)/2)*2.25, .8+(i%2)*.65, (i%2===0?-.72:.72)]:[0,0,0];
if(exploded&&i===0)off=[-(count-1)*1.10,0,0];
if(exploded&&i>0)off=sub(off,[avg[0],0,avg[2]]);
part.objects.forEach(o=>append(o,off,1,null,i));let maxY=Math.max(...part.objects.map(o=>o.pos[1]+Math.max(o.scale[1]/2,.15)));pins.push({id:i,name:part.name,pos:exploded?[off[0]+avg[0],maxY+off[1]+.55+(i%2)*.45,off[2]+avg[2]]:[avg[0],maxY+.35,avg[2]]})});
}
renderPins();
}
function renderPins(){labelLayer.innerHTML=pins.map(p=>'<button type="button" class="'+(mode==="facility"?"asset-pin":"part-pin")+'" data-pin="'+p.id+'" aria-label="'+(mode==="facility"?"Inspect ":"Select component ")+p.name+'" title="'+p.name+'">'+(mode==="facility"?p.id:(p.id+1)+" · "+p.name)+'</button>').join("");}
function updatePins(){const states=result.assets;for(let i=0;i<pins.length;i++){const pin=pins[i],el=labelLayer.children[i],p=project(pin.pos);if(!el)continue;const visible=p.w>0&&p.x>15&&p.x<width-15&&p.y>10&&p.y<height-10;el.style.display=visible&&!(mode==="anatomy"&&!exploded&&i!==partIndex)?"block":"none";el.style.left=p.x+"px";el.style.top=p.y+"px";if(mode==="facility"){const a=states.find(a=>a.id===pin.id);el.className="asset-pin "+(a?.status||"")+" "+(pin.id===state.selected?"selected":"")}else el.className="part-pin "+(partResult(state.selected,i)?.status||"healthy")+" "+(i===partIndex?"selected":"")}}
function meshColor(o){
 if(o.idx===null||o.idx===undefined)return o.color;
 const id=mode==="facility"?o.asset:state.selected;if(!id)return o.color;
 const p=partResult(id,o.idx),a=result.assets.find(a=>a.id===id);
 if(p?.status==="critical")return colors.critical;if(p?.status==="warn")return colors.warn;
 if(mode==="facility"&&o.idx===0&&a?.status==="warn"&&a?.propagated>=25)return colors.warn;
 if(mode==="facility"&&o.idx===0&&a?.status==="critical")return "#972b3d";
 if(mode==="facility"&&id===state.selected&&o.idx===0)return "#73e5c5";
 if(mode==="anatomy"&&o.idx===partIndex)return "#70eacb";
 return o.color;
}
function visualMeshes(now){
 if(mode!=="facility")return meshes;
 const f=F(),p=state.production||{units:[],station:[],supplyFactor:1},arr=[],moving=state.hasRun?state.time:now/3000;
 const status=id=>result.assets.find(x=>x.id===id)?.status;
 // Virtual robotic motion follows the simulation clock and stops at a dangerous station.
 for(const m of meshes){
  const a=m.asset?sel(m.asset):null;
  if(a&&(["robot","weld"].includes(a.type)||["filler","capper"].includes(a.type))&&m.idx===2&&status(a.id)!=="critical"){
   const t=["filler","capper"].includes(a.type)?moving*.8:Math.sin(moving*1.7)*.23,dx=m.pos[0]-a.x,dz=m.pos[2]-a.z;const rot=v=>[v[0]*Math.cos(t)-v[2]*Math.sin(t),v[1],v[0]*Math.sin(t)+v[2]*Math.cos(t)];
   const pos=rot([dx,m.pos[1],dz]);arr.push({...m,pos:[a.x+pos[0],pos[1],a.z+pos[2]],axis:m.axis?rot(m.axis):[0,1,0]});
  }else arr.push(m)
 }
 const dyn=component("dynamic","");
 const putBottle=(x,y,z,stage)=>{C(dyn,x,y+.15,z,.13,.31,stage>1?"#d5d49a":"#9ce3dd");C(dyn,x,y+.34,z,.065,.1,"#e3e9dd");if(stage>0)C(dyn,x,y+.40,z,.09,.06,"#f2c94c");if(stage>1)C(dyn,x,y+.15,z,.139,.13,"#2ca6a0")};
 const putCar=(x,y,z,stage,direction)=>{let paint=stage<2?"#b8c4c5":stage%2===0?"#e9eceb":"#4f8dad";B(dyn,x,y+.15,z,1.30,.17,.61,PAL.dark);obj(dyn,"car",[x,y+.46,z],[1.59,.76,.80],paint);B(dyn,x+.15,y+.64,z,.54,.10,.61,"#52767f");B(dyn,x-.35,y+.59,z,.21,.12,.55,"#52767f");for(let dx of[-.50,.50])for(let dz of[-.36,.36]){C(dyn,x+dx,y+.16,z+dz,.18,.14,PAL.black,[0,0,1]);C(dyn,x+dx,y+.16,z+dz+Math.sign(dz)*.075,.09,.045,PAL.steel,[0,0,1])}for(let z1 of[-.22,.22]){B(dyn,x+.77,y+.39,z+z1,.05,.10,.16,"#e0ebdf");B(dyn,x-.77,y+.40,z+z1,.05,.09,.14,"#c53347")}};
 const units=p.units.length||state.hasRun?p.units:f.line.map((_,i)=>({id:i,s:i,p:.35,rank:0}));
 for(const u of units){
  const a=sel(f.line[u.s]),b=sel(f.line[u.s+1]||f.line[u.s]),prev=sel(f.line[Math.max(0,u.s-1)]);let dx=b.x-a.x,dz=b.z-a.z;if(a.id===b.id){dx=a.x-prev.x;dz=a.z-prev.z}
  const l=Math.hypot(dx,dz)||1;let t=Math.min(.75,Math.max(-.2,u.p-.18)),x=a.x+dx*t-dx/l*u.rank*(f.supply.length?.54:1.10),z=a.z+dz*t-dz/l*u.rank*(f.supply.length?.54:1.10);
  if(f.supply.length){if(u.s===f.line.length-1&&u.p>.6)B(dyn,x,.95,z,.48,.50,.48,"#c4a56f");else{putBottle(x,.7,z-.19,u.s);putBottle(x,.7,z+.19,u.s)}}else putCar(x,.72,z,u.s);
 }
 if(f.supply.length){
  // Animated tracer packets along the virtual liquid-feed connections.
  for(const a of f.assets.filter(a=>a.type==="tank"||a.type==="reactor")){let level=state.hasRun&&p.supplyFactor===0?Math.max(.15,.85-state.time*.025):.68+.15*Math.sin(moving*.37);C(dyn,a.x+.94,1.45,a.z+.79,.09,1.93,"#2a4b50");C(dyn,a.x+.94,.48+level*.96,a.z+.79,.13,level*1.92,"#77efd6");for(let y of[.48,2.42])C(dyn,a.x+.94,y,a.z+.79,.18,.10,PAL.steel)}let frac=(moving*.50)%1;for(let j=0;j<f.supply.length;j++){const a=sel(f.supply[j]),b=sel(f.supply[j+1]||f.line[0]);if(!state.hasRun||p.supplyFactor>0){for(let k=0;k<3;k++){let t=(frac+k/3)%1;C(dyn,a.x+(b.x-a.x)*t,1.18,a.z+(b.z-a.z)*t,.12,.16,"#74fee0")}}}
 }
 // Vertical queue/status beacons make congestion and stops visible in the factory.
 for(const st of p.station){let a=sel(st.id);if(!a)continue;if(st.state==="STOPPED"||st.queue>0){let co=st.state==="STOPPED"?"#ff3a50":"#ffc45f";C(dyn,a.x+1.40,3.05,a.z+.75,.11,.42,PAL.dark);C(dyn,a.x+1.40,3.34,a.z+.75,.18,.20,co);if(st.queue>0)for(let i=0;i<Math.min(st.queue,3);i++)B(dyn,a.x-.8+i*.34,.12,a.z+1.52,.23,.07,.28,co)}}
 dyn.objects.forEach(o=>arr.push({...o,asset:null,idx:null}));return arr;
}
function drawGPU(now){gl.viewport(0,0,c.width,c.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);gl.uniformMatrix4fv(loc.uVP,false,currentVP);gl.uniform3fv(loc.uEye,currentEye);
let bound=null;for(const o of visualMeshes(now)){if(o.shape!==bound){let b=bind[o.shape];gl.bindBuffer(gl.ARRAY_BUFFER,b.b);gl.enableVertexAttribArray(loc.aPos);gl.vertexAttribPointer(loc.aPos,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(loc.aNormal);gl.vertexAttribPointer(loc.aNormal,3,gl.FLOAT,false,24,12);bound=o.shape}
let color=meshColor(o),glow=color===colors.critical?.22:0;gl.uniformMatrix4fv(loc.uModel,false,transform(o));gl.uniform3fv(loc.uScale,o.scale);gl.uniform3fv(loc.uColor,rgb(color));gl.uniform1f(loc.uGlow,glow);gl.drawArrays(gl.TRIANGLES,0,bind[o.shape].len)}
}
// Polygon renderer uses the same geometry and camera when hardware WebGL is unavailable.
function buildSurfaces(kind){
let out=[];const add=(pts,n)=>out.push({pts,n});
if(kind==="car")return carSurfaces();
if(kind==="box"){
const p=[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]];
for(let [a,b,c,d,n]of [[0,3,2,1,[0,0,-1]],[4,5,6,7,[0,0,1]],[0,4,7,3,[-1,0,0]],[1,2,6,5,[1,0,0]],[0,1,5,4,[0,-1,0]],[3,7,6,2,[0,1,0]]])add([p[a],p[b],p[c],p[d]],n);
}else if(kind==="cyl"){
const N=18;let bot=[],top=[];
for(let i=0;i<N;i++){let a=i*2*Math.PI/N;bot.push([Math.cos(a),-.5,Math.sin(a)]);top.push([Math.cos(a),.5,Math.sin(a)])}
for(let i=0;i<N;i++){let k=(i+1)%N,a=(i+.5)*2*Math.PI/N;add([bot[i],bot[k],top[k],top[i]],[Math.cos(a),0,Math.sin(a)])}
add(top,[0,1,0]);add(bot,[0,-1,0]);
}else{
const N=18,T=6;let pt=(a,b)=>[(.89+.11*Math.cos(b))*Math.cos(a),.5*Math.sin(b),(.89+.11*Math.cos(b))*Math.sin(a)];
for(let i=0;i<N;i++)for(let j=0;j<T;j++){let a=i*2*Math.PI/N,b=(i+1)*2*Math.PI/N,u=j*2*Math.PI/T,v=(j+1)*2*Math.PI/T;add([pt(a,u),pt(b,u),pt(b,v),pt(a,v)],norm([Math.cos((a+b)/2)*Math.cos((u+v)/2),Math.sin((u+v)/2),Math.sin((a+b)/2)*Math.cos((u+v)/2)]))}
}
return out;}
const surfaces={box:buildSurfaces("box"),cyl:buildSurfaces("cyl"),ring:buildSurfaces("ring"),car:buildSurfaces("car")};
function world(m,p){return[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]]}
function lightColor(col,fac){const a=rgb(col);return "rgb("+a.map(v=>Math.min(255,Math.round(v*fac*255))).join(",")+")"}
function drawFallback(now){
if(!fallbackCtx){const f=$("fallback");f.style.display="block";f.style.pointerEvents="none";fallbackCtx=f.getContext("2d")}
const f=$("fallback"),d=c.width/Math.max(width,1);if(f.width!==c.width||f.height!==c.height){f.width=c.width;f.height=c.height}
const g=fallbackCtx;g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,width,height);const faces=[],ground=[],light=norm([-.7,1,.55]);
for(const o of visualMeshes(now)){
let color=meshColor(o);
const m=transform(o),sc=o.scale;
for(const face of surfaces[o.shape]){
let worldPts=face.pts.map(p=>world(m,p)),center=worldPts.reduce((a,p)=>add(a,p),[0,0,0]).map(x=>x/worldPts.length);
const v=face.n,normal=norm([m[0]*v[0]/sc[0]**2+m[4]*v[1]/sc[1]**2+m[8]*v[2]/sc[2]**2,m[1]*v[0]/sc[0]**2+m[5]*v[1]/sc[1]**2+m[9]*v[2]/sc[2]**2,m[2]*v[0]/sc[0]**2+m[6]*v[1]/sc[1]**2+m[10]*v[2]/sc[2]**2]);
const toEye=sub(currentEye,center);if(dot(normal,toEye)<0)continue;
const clipped=[];for(let i=0;i<worldPts.length;i++){const a=worldPts[i],b=worldPts[(i+1)%worldPts.length],wa=project(a).w,wb=project(b).w,inside=wa>1.1,next=wb>1.1;if(inside)clipped.push(a);if(inside!==next){const t=(1.1-wa)/(wb-wa);clipped.push(add(a,mul(sub(b,a),t)))}}if(clipped.length<3)continue;const p=clipped.map(project);let diff=Math.max(0,dot(normal,light)),fill=Math.max(0,dot(normal,norm([.85,.55,-.6]))),spec=Math.pow(Math.max(0,dot(normal,norm(add(light,norm(toEye))))),18);
const fc={p,d:p.reduce((a,b)=>a+b.w,0)/p.length,fill:lightColor(color,.56+.61*diff+.16*fill+.24*spec)};
const isGround=(mode==="facility"&&o.pos[1]<.04&&!o.asset)||(mode==="anatomy"&&o.idx===null&&o.pos[1]<.1);
(isGround?ground:faces).push(fc);
}}
const render=fc=>{g.beginPath();for(let i=0;i<fc.p.length;i++){let p=fc.p[i];if(i===0)g.moveTo(p.x,p.y);else g.lineTo(p.x,p.y)}g.closePath();g.fillStyle=fc.fill;g.fill();g.strokeStyle=fc.fill;g.lineWidth=.5;g.stroke()};
ground.sort((a,b)=>b.d-a.d).forEach(render);
if(mode==="facility")for(const a of F().assets){const p=project([a.x,.14,a.z]),q=project([a.x+1.7,.14,a.z]),r=project([a.x,.14,a.z+1.7]);g.beginPath();g.ellipse(p.x,p.y,Math.max(10,Math.abs(q.x-p.x)+Math.abs(r.x-p.x)),Math.max(5,Math.abs(q.y-p.y)+Math.abs(r.y-p.y)),0,0,Math.PI*2);g.fillStyle="#04171944";g.fill();}
faces.sort((a,b)=>b.d-a.d).forEach(render);
}
function positionCamera(){const r=c.getBoundingClientRect();width=r.width;height=r.height;let d=Math.min(devicePixelRatio||1,1.65),w=Math.round(width*d),h=Math.round(height*d);if(c.width!==w||c.height!==h){c.width=w;c.height=h}let target=mode==="facility"?[0,.75,-.2]:[0,1.75,0];if(mode==="facility"&&walkIndex>=0){const a=sel(F().line[walkIndex]);target=[a.x,1.15,a.z]}let dist=(mode==="facility"?(walkIndex>=0?8.7:35):exploded?16.8:8.7)/zoom;const aspect=width/Math.max(height,1);if(aspect<1.05)dist*=1.05/aspect;currentEye=add(target,[Math.sin(yaw)*Math.cos(pitch)*dist,Math.sin(pitch)*dist,Math.cos(yaw)*Math.cos(pitch)*dist]);currentVP=matMul(perspective(.76,aspect,.1,120),look(currentEye,target))}
function partsUI(){const a=sel(state.selected);txt("anatomyTitle",a.id+" · "+a.name);txt("anatomyDesc","Select a part, edit its virtual conditions, then run. Red = danger.");$("partsList").innerHTML=selectedParts.map((p,i)=>'<button data-component="'+i+'" class="'+(i===partIndex?"selected":"")+'">'+(i+1)+'. '+p.name+'</button>').join("");const p=selectedParts[partIndex]||selectedParts[0];if(window.onStudioPart)window.onStudioPart(a.id,partIndex,p.name,p.desc);$("partInfo").hidden=false}
function open(id,i=0){if(!sel(id))return;state.selected=id;mode="anatomy";partIndex=Math.max(0,Math.min(i,equipment(sel(id).type).length-1));exploded=true;yaw=.34;pitch=.37;zoom=1;setUI();rebuild();partsUI();refresh();document.querySelector(".visual").scrollIntoView({block:"nearest",behavior:"smooth"})}
function facility(){mode="facility";walkIndex=-1;yaw=.72;pitch=.57;zoom=1;setUI();rebuild()}
function setUI(){const anatomy=mode==="anatomy";$("inspectHud").hidden=!anatomy;$("partsStrip").hidden=!anatomy;$("partInfo").hidden=!anatomy;$("facilityMode").classList.toggle("selected",!anatomy);$("structureMode").classList.toggle("selected",anatomy);$("assembled").classList.toggle("selected",!exploded);$("exploded").classList.toggle("selected",exploded);txt("sceneHint",anatomy?"SELECT A COMPONENT TO INSPECT":"SELECT A MACHINE TO OPEN ANATOMY");$("scene").classList.toggle("anatomy",anatomy)}
function selectPart(i){if(!selectedParts[i])return;partIndex=i;partsUI()}
window.openAnatomy=open;window.setStudioFacility=facility;window.updateSelectedPart=partsUI;window.studioCatalog=()=>Object.fromEntries(F().assets.map(a=>[a.id,equipment(a.type).map(p=>p.name)]));
labelLayer.addEventListener("click",e=>{const b=e.target.closest("[data-pin]");if(!b)return;if(mode==="facility"){open(b.dataset.pin)}else selectPart(Number(b.dataset.pin))});
$("partsList").onclick=e=>{const b=e.target.closest("[data-component]");if(b)selectPart(Number(b.dataset.component))};
$("facilityMode").onclick=facility;$("structureMode").onclick=()=>open(state.selected);$("backFacility").onclick=facility;
$("assembled").onclick=()=>{exploded=false;yaw=.7;pitch=.4;zoom=1;setUI();rebuild();partsUI()};$("exploded").onclick=()=>{exploded=true;yaw=.34;pitch=.37;zoom=1;setUI();rebuild();partsUI()};
$("walk").onclick=()=>{if(mode!=="facility")facility();walkIndex=(walkIndex+1)%F().line.length;yaw=.12;pitch=.32;zoom=1;state.selected=F().line[walkIndex];state.part=0;editorRows();refresh();txt("sceneHint","FLOOR VIEW · "+sel(state.selected).name+" · click Floor view to advance")};$("orbit").onclick=()=>{walkIndex=-1;yaw=mode==="facility"?.72:.35;pitch=mode==="facility"?.57:.37;zoom=1;$("top").classList.remove("selected");$("orbit").classList.add("selected")};
$("top").onclick=()=>{walkIndex=-1;yaw=0;pitch=1.54;zoom=1;$("orbit").classList.remove("selected");$("top").classList.add("selected")};$("fit").onclick=()=>$("orbit").click();const z=d=>zoom=M.clamp(zoom+d,.5,2.1);$("zoomIn").onclick=()=>z(.14);$("zoomOut").onclick=()=>z(-.14);
c.addEventListener("pointerdown",e=>{drag={x:e.clientX,y:e.clientY,yaw,pitch,moved:false};c.setPointerCapture(e.pointerId)});
c.addEventListener("pointermove",e=>{if(!drag)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>5)drag.moved=true;if(drag.moved){yaw=drag.yaw-dx*.008;pitch=M.clamp(drag.pitch+dy*.007,.12,1.54)}});
c.addEventListener("pointerup",e=>{if(!drag)return;if(!drag.moved){let b=c.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;let ps=pins.map(p=>({...p,p:project(p.pos)})).map(p=>({...p,d:Math.hypot(p.p.x-x,p.p.y+23-y)})).filter(p=>p.d<76).sort((a,b)=>a.d-b.d);if(ps.length){if(mode==="facility")open(ps[0].id);else selectPart(ps[0].id)}}drag=null});
c.addEventListener("pointercancel",()=>drag=null);c.addEventListener("wheel",e=>{e.preventDefault();z(e.deltaY>0?-.08:.08)},{passive:false});c.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){yaw+=e.key==="ArrowLeft"?-.17:.17;e.preventDefault()}if(e.key==="+"||e.key==="=")z(.1);if(e.key==="-")z(-.1)});
let prev=0,key="";function frame(now){window.tickSimulation(now);if(now-prev>32){let next=[mode,state.plant,state.selected,state.time,state.revision,walkIndex,partIndex,exploded,yaw,pitch,zoom,c.clientWidth,c.clientHeight].join("|");if(gpuReady||next!==key){positionCamera();if(gpuReady)drawGPU(now);else drawFallback(now);updatePins();key=next}prev=now}requestAnimationFrame(frame)}
window.initCustom(window.studioCatalog());facility();requestAnimationFrame(frame);
})();
