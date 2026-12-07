/* Mask case-file scoring. The two score formulas are exact; hazard is a documented policy. */
(() => {
 const tiers={A:['Reality Warping','Possession','Compulsion','Cognitive','Temporal','Persistent','Airborne','Biohazard','Radioactive','Toxic','Neurochemical','Somnolent'],B:['Health Hazard','Spatial','Explosive','Atmospheric','Auditory','Visual','Seismic','Electrical','Corrosive','Thermal','Flammable','Cryogenic','Hydraulic','Magnetic'],C:['Reactive','Intangible','Mimetic','Invisible','Kinetic','Skeletal','Constructive','Enhanced'],D:['Adaptive','Regenerative']};
 const codes=[['Adaptive','A1'],['Airborne','A2'],['Auditory','A3'],['Atmospheric','A4'],['Biohazard','B'],['Cognitive','C1'],['Compulsion','C2'],['Constructive','C3'],['Corrosive','C4'],['Cryogenic','C5'],['Enhanced','E1'],['Explosive','E2'],['Electrical','E3'],['Flammable','F'],['Health Hazard','H1'],['Hydraulic','H2'],['Invisible','I1'],['Intangible','I2'],['Kinetic','K'],['Mimetic','M1'],['Magnetic','M2'],['Neurochemical','N'],['Persistent','P1'],['Possession','P2'],['Regenerative','R1'],['Reactive','R2'],['Radioactive','R3'],['Reality Warping','R4'],['Skeletal','S1'],['Spatial','S2'],['Seismic','S3'],['Somnolent','S4'],['Thermal','T1'],['Toxic','T2'],['Temporal','T3'],['Visual','V']];
 const TRAITS=Object.entries(tiers).flatMap(([tier,names])=>names.map(name=>({name,code:codes.find(([label])=>label===name)[1],tier})));
 const RANGE=['Contact only','A few feet','Across a room','Across a building','City-wide+','Global/indefinite'];
 const THREAT=['No capability of harm','Capability of minor harm','Capability of major harm','Lethal capability','Mass lethal capability','Complete lethal capability'];
 const INSTABILITY=['Stable — unintentional activations impossible','Reliable — unintentional activations rare but possible','Variable — low frequency of unintentional activations','Volatile — moderate frequency of unintentional activations','Critical — high frequency of unintentional activations','Uncontrolled — near constant unintentional activations'];
 function calculate({range=0,threat=0,instability=0,traits=[]}={}){
  for(const n of [range,threat,instability])if(!Number.isInteger(n)||n<0||n>5)throw Error('Ratings must be whole numbers from 0 to 5.');
  const selected=new Set(traits);if([...selected].some(code=>!TRAITS.some(t=>t.code===code)))throw Error('Unknown trait code.');
  // Canonical hazard-tier order makes the same trait combination produce the same ID.
  const chosen=TRAITS.filter(t=>selected.has(t.code)),points=chosen.reduce((sum,t)=>sum+({A:9,B:3,C:1,D:.25}[t.tier]),0),hazard=chosen.length?(points>=9?'A':points>=3?'B':points>=1?'C':'D'):null;
  const risk=10*threat+6*instability+4*range,efficiency=12*threat+8*range-5*instability,traitCode=chosen.map(t=>t.code).join('');
  return {risk,efficiency,hazard,points,traits:chosen,traitCode,id:hazard?`${risk}-${hazard}-${traitCode}-${efficiency}`:''};
 }
 const api={TRAITS,RANGE,THREAT,INSTABILITY,calculate};globalThis.BubbleTasksOrgModel=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
