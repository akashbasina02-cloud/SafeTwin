"use strict";
const SafeModel=(()=>{
const plant=(name,id,subtitle,assets,edges,line,supply,accent,demos)=>({name,id,subtitle,assets:assets.map(([id,name,x,z,type,zone])=>({id,name,x,z,type,zone})),edges,line,supply,accent,demos});
const facilities=[
plant("Beverage manufacturing","BV-01","Liquid processing & bottling",[
["TK-101","Raw water storage",-10,-4.5,"tank","Water preparation"],
["P-102","Sanitary feed pump",-5,-4.5,"pump","Transfer"],
["MX-201","Beverage blending tank",0,-4.5,"reactor","Blending"],
["FL-202","Filter skid",5,-4.5,"filter","Filtration"],
["CH-301","Process chiller",10,-4.5,"exchanger","Thermal conditioning"],
["FL-401","Bottle filling machine",-10,3,"filler","Filling"],
["CP-402","Rotary capper",-5,3,"capper","Capping"],
["LB-403","Label applicator",0,3,"labeler","Labelling"],
["QC-404","Vision inspection",5,3,"qc","Quality control"],
["PK-405","Case packing machine",10,3,"packer","Packaging"]
],[["TK-101","P-102"],["P-102","MX-201"],["MX-201","FL-202"],["FL-202","CH-301"],["CH-301","FL-401"],["FL-401","CP-402"],["CP-402","LB-403"],["LB-403","QC-404"],["QC-404","PK-405"]],
["FL-401","CP-402","LB-403","QC-404","PK-405"],["TK-101","P-102","MX-201","FL-202","CH-301"],"#46d6bf",
[["Pipeline leak","P-102",5,"wear",92],["Pump failure","P-102",1,"vibration",96],["Filler malfunction","FL-401",2,"load",94],["Chiller failure","CH-301",2,"heat",95]]),
plant("Automobile assembly","AU-02","Vehicle body & final assembly",[
["CV-101","Body shell infeed",-10,-4.5,"bodyin","Body shop"],
["RB-201","Robotic welding cell",-5,-4.5,"weld","Body shop"],
["PT-202","Paint booth",0,-4.5,"paint","Paint shop"],
["AS-301","Powertrain assembly",5,-4.5,"engine","Assembly"],
["EL-401","Electrical distribution",10,-4.5,"power","Utilities"],
["TR-302","Transfer conveyor",10,3,"dispatch","Assembly"],
["RB-303","Wheel install robot",5,3,"robot","Assembly"],
["IN-304","Interior assembly",0,3,"interior","Assembly"],
["QC-501","End-of-line inspection",-5,3,"qc","Quality control"],
["DS-502","Vehicle dispatch",-10,3,"dispatch","Finished vehicles"]
],[["CV-101","RB-201"],["RB-201","PT-202"],["PT-202","AS-301"],["AS-301","TR-302"],["TR-302","RB-303"],["RB-303","IN-304"],["IN-304","QC-501"],["QC-501","DS-502"],["EL-401","RB-201"],["EL-401","RB-303"],["EL-401","TR-302"]],
["CV-101","RB-201","PT-202","AS-301","TR-302","RB-303","IN-304","QC-501","DS-502"],[],"#f2c94c",
[["Conveyor stoppage","TR-302",1,"load",96],["Welding robot malfunction","RB-201",2,"vibration",96],["Electrical failure","EL-401",1,"heat",98],["Inspection failure","QC-501",2,"wear",95]])
];
const clamp=(n,a=0,b=100)=>Math.max(a,Math.min(b,n));
function distances(f,source){const d={[source]:0},q=[source];while(q.length){const cur=q.shift();for(const[a,b]of f.edges){if(a===cur&&d[b]===undefined){d[b]=d[cur]+1;q.push(b)}}}return d}
return{facilities,distances,clamp};
})();
if(typeof module!=="undefined")module.exports=SafeModel;
