import {NextRequest, NextResponse} from 'next/server';

// The hosted simulator uses the baseline weights from backend/app/services/risk_engine.py.
const villages = [
  {name:'Village A',xy:[77.2,31.35],rain:60,soil:78,slope:36,hist:.8,exposure:.4,vulnerability:.5},
  {name:'Village B',xy:[77.2,31.25],rain:38,soil:62,slope:15,hist:.7,exposure:.9,vulnerability:.8},
  {name:'Village C',xy:[77.15,31.15],rain:12,soil:20,slope:8,hist:.2,exposure:.1,vulnerability:.1},
];
const round = (n:number) => Math.round(n*100)/100;
function calculate(rain=1,soil=1) {
  return villages.map((v,i)=>{
    const drivers = [
      ['Rainfall',Math.min(100,v.rain*rain),.4,'mm/h'],
      ['Soil saturation',Math.min(100,v.soil*soil),.35,'%'],
      ['Slope',v.slope,.25,'%'],
      ['Historical susceptibility',v.hist,10,'']
    ] as const;
    const top_risk_drivers = drivers.map(([factor,value,weight,unit])=>({
      factor,contribution:round(value*weight),raw_value:round(value)+' '+unit
    })).sort((a,b)=>b.contribution-a.contribution);
    const risk_score=round(top_risk_drivers.reduce((sum,d)=>sum+d.contribution,0));
    const risk_band=risk_score>60?'CRITICAL':risk_score>40?'HIGH':risk_score>20?'WATCH':'LOW';
    const time=risk_score>60?1:risk_score>40?.7:.1;
    return {location_id:i+1,location_name:v.name,geom:{type:'Point',coordinates:v.xy},
      risk_score,risk_band,top_risk_drivers,explanation:top_risk_drivers[0].factor+' contributes most to this simulated score.',
      priority_score:round(risk_score/100*v.exposure*v.vulnerability*time),
      hazard_component:risk_score/100,exposure_component:v.exposure,vulnerability_component:v.vulnerability,
      time_criticality_component:time,estimated_escalation_window:'Simulation only',data_mode:'SIMULATED'};
  }).sort((a,b)=>b.priority_score-a.priority_score).map((p,i)=>({...p,priority_rank:i+1}));
}
const baseline=calculate();
const timestamp=new Date().toISOString();
const json=NextResponse.json;
const missing=()=>json({error:'Unsupported simulation request'},{status:404});
export function GET(req:NextRequest){
  const path=req.nextUrl.pathname.slice(5);
  const alerts=baseline.filter(p=>p.risk_score>40).map(p=>({...p,id:p.location_id,
    severity:p.risk_band,reason:p.explanation,timestamp,status:req.cookies.has('ack'+p.location_id)?'ACKNOWLEDGED':'NEW'}));
  switch(path){
    case 'alerts':return json(alerts);
    case 'priorities':return json(baseline);
    case 'risk':return json({type:'FeatureCollection',features:baseline.map(p=>({type:'Feature',geometry:p.geom,properties:p}))});
    case 'locations':return json(villages.map((v,i)=>({id:i+1,name:v.name})));
    case 'data-sources/status':return json(['Rainfall','Soil saturation','Terrain'].map(name=>({name,status:'Sample',type:'Scenario input',source_type:'Simulated',last_update:timestamp})));
    case 'dashboard/summary':return json({total_monitored_locations:villages.length,
      active_alerts:alerts.filter(a=>a.status==='NEW').length,critical_locations:alerts.filter(a=>a.severity==='CRITICAL').length,
      high_risk_locations:alerts.filter(a=>a.severity==='HIGH').length,average_risk:round(baseline.reduce((s,p)=>s+p.risk_score,0)/baseline.length),
      highest_risk_location:alerts.sort((a,b)=>b.risk_score-a.risk_score)[0]?.location_name,last_updated_timestamp:timestamp});
  }
  const id=Number(path.match(/^locations\/(\d+)$/)?.[1]);
  const p=baseline.find(x=>x.location_id===id);
  if(!p)return missing();
  const v=villages[id-1];
  return json({...p,location_information:{id,name:v.name},geometry:p.geom,current_risk:p.risk_score,
    risk_drivers:p.top_risk_drivers,exposure:v.exposure,vulnerability:v.vulnerability,
    upstream_downstream_explanation:'Illustrative catchment with fixed sample inputs.',
    catchment_information:{id,name:'Sample basin '+id,slope:v.slope,average_rainfall:v.rain,average_soil:v.soil,monitored_locations:1},
    data_provenance:{rainfall:{value:v.rain,unit:'mm/h',source_type:'SIMULATED',source:'Sample'}}});
}
export async function POST(req:NextRequest){
  const id=req.nextUrl.pathname.match(/^\/api\/alerts\/([12])\/acknowledge$/)?.[1];
  if(id){
    const response=json({status:'success'});
    response.cookies.set('ack'+id,'1',{httpOnly:true,sameSite:'lax',path:'/'});
    return response;
  }
  if(req.nextUrl.pathname!='/api/scenarios/run')return missing();
  const body=await req.json().catch(()=>null);
  const r=body?.rainfall_modifier,s=body?.saturation_modifier;
  if(!Number.isFinite(r)||!Number.isFinite(s)||r<.8||r>1.5||s<.8||s>1.3)return json({error:'Invalid modifiers'},{status:400});
  return json(calculate(r,s).map(p=>{
    const b=baseline.find(x=>x.location_id===p.location_id)!;
    return {...p,baseline_score:b.risk_score,scenario_score:p.risk_score,score_delta:round(p.risk_score-b.risk_score),
      baseline_band:b.risk_band,scenario_band:p.risk_band,changed_drivers:p.top_risk_drivers,
      baseline_priority_score:b.priority_score,scenario_priority_score:p.priority_score,
      baseline_rank:b.priority_rank,scenario_rank:p.priority_rank,rank_delta:b.priority_rank-p.priority_rank};
  }));
}
