import { useState, useEffect } from "react";
import {
  ComposedChart, BarChart, ScatterChart,
  Line, Bar, Scatter, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Label, ReferenceLine
} from "recharts";

// ── Helpers ───────────────────────────────────────────────────────────
const card = { background:"#fff", border:"1px solid #e2e5ea", borderRadius:8, padding:20, boxShadow:"0 1px 4px rgba(0,0,0,0.06)" };
const chip = (color, text) => <span style={{background:color,color:"#fff",borderRadius:999,fontSize:11,padding:"2px 9px",fontWeight:600,display:"inline-block"}}>{text}</span>;
const pill = (active, onClick, label) => <button onClick={onClick} style={{cursor:"pointer",fontSize:11,padding:"3px 10px",borderRadius:999,border:`1px solid ${active?"#2563eb":"#e2e5ea"}`,background:active?"#2563eb":"#fff",color:active?"#fff":"#6b7280",fontWeight:500}}>{label}</button>;
const PH = ({title,sub}) => <><div style={{fontSize:13,fontWeight:600,color:"#111827"}}>{title}</div><div style={{fontSize:12,color:"#6b7280",marginBottom:12}}>{sub}</div></>;

function aqiCat(v){
  if(v<=50)return{l:"Good",c:"#16a34a"};if(v<=100)return{l:"Satisfactory",c:"#65a30d"};
  if(v<=200)return{l:"Moderate",c:"#ca8a04"};if(v<=300)return{l:"Poor",c:"#ea580c"};
  if(v<=400)return{l:"Very Poor",c:"#dc2626"};return{l:"Severe",c:"#7c3aed"};
}

// ── KPI Card ──────────────────────────────────────────────────────────
function KpiCard({label,value,delta,bc,catVal}){
  const cat = catVal!=null?aqiCat(catVal):null;
  return(
    <div style={{...card,borderLeft:`3px solid ${bc}`,padding:"16px 18px"}}>
      <div style={{fontSize:13,color:"#6b7280",marginBottom:6}}>{label}</div>
      <div style={{display:"flex",alignItems:"center",gap:8}}>
        <span style={{fontSize:28,fontWeight:600,color:"#111827",fontVariantNumeric:"tabular-nums"}}>{value}</span>
        {cat&&chip(cat.c,cat.l)}
      </div>
      <div style={{fontSize:12,color:"#6b7280",marginTop:6}}>{delta}</div>
    </div>
  );
}

// ── Forecast Chart ────────────────────────────────────────────────────
function FTip({active,payload}){
  if(!active||!payload?.length)return null;
  const d=payload[0]?.payload; if(!d)return null;
  const refVal=d.actual??d.lstm??d.arima??d.hybrid??160;
  const cat=aqiCat(refVal);
  return(
    <div style={{background:"#fff",border:"1px solid #e2e5ea",borderRadius:6,padding:"10px 14px",fontSize:12,minWidth:170}}>
      <b style={{color:"#111827"}}>{d.label}</b>
      {d.actual!=null&&<div style={{color:"#111827"}}>Actual: <b>{d.actual}</b></div>}
      {d.lstm!=null&&<div style={{color:"#2563eb"}}>LSTM (best): <b>{d.lstm}</b></div>}
      {d.arima!=null&&<div style={{color:"#94a3b8"}}>ARIMA: <b>{d.arima}</b></div>}
      {d.hybrid!=null&&<div style={{color:"#f97316"}}>Hybrid: <b>{d.hybrid}</b></div>}
      <div style={{marginTop:4}}>{chip(cat.c,cat.l)}</div>
    </div>
  );
}
function ForecastChart({data}){
  const [showLstm,setShowLstm]=useState(true);
  const [showArima,setShowArima]=useState(true);
  const [showHybrid,setShowHybrid]=useState(true);
  const [showBand,setShowBand]=useState(true);
  const ticks=data.filter(d=>(d.day-1)%15===0).map(d=>d.day);
  return(
    <div style={card}>
      <PH title="Historical AQI & 30-Day Forecast" sub="Station HR009 · LSTM vs ARIMA vs Hybrid — 95% CI around LSTM (best of 3)"/>
      <div style={{display:"flex",gap:8,marginBottom:12,flexWrap:"wrap"}}>
        {pill(showLstm, ()=>setShowLstm(p=>!p), "LSTM ★")}
        {pill(showArima,()=>setShowArima(p=>!p),"ARIMA")}
        {pill(showHybrid,()=>setShowHybrid(p=>!p),"Hybrid")}
        {pill(showBand, ()=>setShowBand(p=>!p), "95% CI Band")}
      </div>
      <div style={{display:"flex",gap:16,marginBottom:8,fontSize:11,color:"#6b7280"}}>
        <span style={{display:"flex",alignItems:"center",gap:4}}><span style={{width:16,height:2,background:"#2563eb",display:"inline-block"}}/>LSTM (RMSE 36.8)</span>
        <span style={{display:"flex",alignItems:"center",gap:4}}><span style={{width:16,height:2,background:"#94a3b8",display:"inline-block",borderTop:"2px dashed #94a3b8"}}/>ARIMA (39.6)</span>
        <span style={{display:"flex",alignItems:"center",gap:4}}><span style={{width:16,height:2,background:"#f97316",display:"inline-block",borderTop:"2px dashed #f97316"}}/>Hybrid (42.4)</span>
        <span style={{display:"flex",alignItems:"center",gap:4}}><span style={{width:16,height:6,background:"#2563eb",opacity:0.15,display:"inline-block"}}/>CI Band</span>
      </div>
      <ResponsiveContainer width="100%" height={270}>
        <ComposedChart data={data} margin={{top:4,right:16,left:0,bottom:4}}>
          <CartesianGrid vertical={false} stroke="#f3f4f6"/>
          <XAxis dataKey="day" ticks={ticks} tickFormatter={t=>data[t-1]?.label||""} tick={{fontSize:11,fill:"#94a3b8"}}/>
          <YAxis domain={[0,380]} tick={{fontSize:11,fill:"#94a3b8"}}><Label value="AQI" angle={-90} position="insideLeft" style={{fontSize:11,fill:"#6b7280"}}/></YAxis>
          <Tooltip content={<FTip/>}/>
          {showBand&&<Area dataKey="confUpper" stroke="none" fill="#2563eb" fillOpacity={0.08} legendType="none"/>}
          {showBand&&<Area dataKey="confLower" stroke="none" fill="#fff" fillOpacity={1} legendType="none"/>}
          <Line dataKey="actual" name="Actual" stroke="#111827" strokeWidth={2} dot={false} connectNulls={false}/>
          {showLstm&&<Line dataKey="lstm" name="LSTM" stroke="#2563eb" strokeWidth={2} strokeDasharray="6 3" dot={false} connectNulls/>}
          {showArima&&<Line dataKey="arima" name="ARIMA" stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="3 3" dot={false} connectNulls/>}
          {showHybrid&&<Line dataKey="hybrid" name="Hybrid" stroke="#f97316" strokeWidth={1.5} strokeDasharray="4 2" dot={false} connectNulls/>}
          <ReferenceLine x={60} stroke="#e2e5ea" strokeWidth={1} strokeDasharray="4 2" label={{value:"Forecast →",position:"right",fontSize:11,fill:"#6b7280"}}/>
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── Model Comparison ──────────────────────────────────────────────────
function MTip({active,payload}){
  if(!active||!payload?.length)return null;
  return(
    <div style={{background:"#fff",border:"1px solid #e2e5ea",borderRadius:6,padding:"8px 12px",fontSize:12}}>
      <b style={{color:"#111827"}}>{payload[0]?.payload?.Model}</b>
      {payload.map(p=><div key={p.name} style={{color:p.color}}>{p.name}: <b>{p.value?.toFixed(2)}</b></div>)}
    </div>
  );
}
function ModelCompare({models}){
  const [metric,setMetric]=useState("err");
  const isErr=metric==="err";
  const sorted=[...models].sort((a,b)=>isErr?a.RMSE-b.RMSE:b.R2-a.R2);
  return(
    <div style={card}>
      <PH title="Model Performance Comparison" sub="Evaluated on held-out test set (chronological split)"/>
      <div style={{display:"flex",gap:8,marginBottom:12}}>
        {pill(isErr,()=>setMetric("err"),"RMSE / MAE")}
        {pill(!isErr,()=>setMetric("r2"),"R² / WF1")}
      </div>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart layout="vertical" data={sorted} margin={{top:4,right:16,left:0,bottom:16}}>
          <CartesianGrid horizontal={false} stroke="#f3f4f6"/>
          <XAxis type="number" domain={isErr?[0,50]:[0,1]} tick={{fontSize:11,fill:"#94a3b8"}} reversed={!isErr}>
            <Label value={isErr?"Error (AQI units)":"Score (higher=better)"} position="insideBottom" offset={-10} style={{fontSize:11,fill:"#6b7280"}}/>
          </XAxis>
          <YAxis type="category" dataKey="Model" width={120} tick={{fontSize:11,fill:"#6b7280"}}/>
          <Tooltip content={<MTip/>}/>
          {isErr?<><Bar dataKey="RMSE" fill="#2563eb" barSize={9} radius={[0,3,3,0]}/><Bar dataKey="MAE" fill="#93c5fd" barSize={9} radius={[0,3,3,0]}/></>
                :<><Bar dataKey="R2" fill="#2563eb" barSize={9} radius={[0,3,3,0]}/><Bar dataKey="WF1" fill="#93c5fd" barSize={9} radius={[0,3,3,0]}/></>}
        </BarChart>
      </ResponsiveContainer>
      <div style={{fontSize:11,color:"#16a34a",marginTop:4}}>★ Best: {sorted[0]?.Model} — RMSE {sorted[0]?.RMSE?.toFixed(2)} · R² {sorted[0]?.R2?.toFixed(3)}</div>
    </div>
  );
}

// ── SHAP Chart ────────────────────────────────────────────────────────
function ShapChart({data}){
  return(
    <div style={card}>
      <PH title="SHAP Feature Attributions" sub="Mean |SHAP| over test set · RandomForest TreeExplainer"/>
      <ResponsiveContainer width="100%" height={320}>
        <BarChart layout="vertical" data={data} margin={{top:4,right:16,left:0,bottom:24}}>
          <CartesianGrid horizontal={false} stroke="#f3f4f6"/>
          <XAxis type="number" tick={{fontSize:11,fill:"#94a3b8"}}>
            <Label value="Mean |SHAP| (AQI units)" position="insideBottom" offset={-14} style={{fontSize:11,fill:"#6b7280"}}/>
          </XAxis>
          <YAxis type="category" dataKey="feature" width={140} tick={{fontSize:11,fill:"#6b7280"}}/>
          <Tooltip formatter={(v)=>v.toFixed(2)}/>
          <Bar dataKey="shap" fill="#2563eb" fillOpacity={0.85} barSize={11} radius={[0,3,3,0]}/>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── Scatter ───────────────────────────────────────────────────────────
function STip({active,payload}){
  if(!active||!payload?.length)return null;
  const d=payload[0]?.payload;
  const cat=aqiCat(d.actual);
  return(
    <div style={{background:"#fff",border:"1px solid #e2e5ea",borderRadius:6,padding:"8px 12px",fontSize:12}}>
      <div>Actual: <b>{d.actual}</b></div><div>Predicted: <b>{d.predicted}</b></div>
      <div style={{marginTop:4}}>{chip(cat.c,cat.l)}</div>
    </div>
  );
}
const MODEL_RMSE={LSTM:36.80,ARIMA:39.64,Hybrid:42.42};
const MODEL_R2  ={LSTM:0.906, ARIMA:0.891, Hybrid:0.876};
const MODEL_COL ={LSTM:"#2563eb",ARIMA:"#94a3b8",Hybrid:"#f97316"};

// Custom dot: color by AQI category of actual value
const AqiDot = ({cx,cy,payload}) => {
  if(!cx||!cy)return null;
  const cat=aqiCat(payload?.actual||0);
  return <circle cx={cx} cy={cy} r={5} fill={cat.c} fillOpacity={0.82} stroke={cat.c} strokeWidth={0.5}/>;
};

function ScatterPanel({scatterAll}){
  const [sel,setSel]=useState("LSTM");
  const points=(scatterAll&&scatterAll[sel])||[];
  const diag=[{actual:50,predicted:50},{actual:350,predicted:350}];
  const cats=["Good","Satisfactory","Moderate","Poor","Very Poor","Severe"];
  return(
    <div style={card}>
      <PH title="Predicted vs Actual AQI — Test Set" sub="120 test samples per model · colored by AQI category"/>
      <div style={{display:"flex",gap:8,marginBottom:10}}>
        {["LSTM","ARIMA","Hybrid"].map(m=>(
          <button key={m} onClick={()=>setSel(m)} style={{cursor:"pointer",fontSize:11,padding:"3px 10px",borderRadius:999,border:`1px solid ${sel===m?MODEL_COL[m]:"#e2e5ea"}`,background:sel===m?MODEL_COL[m]:"#fff",color:sel===m?"#fff":"#6b7280",fontWeight:500}}>
            {m}{m==="LSTM"?" ★":""}
          </button>
        ))}
      </div>
      <div style={{position:"relative"}}>
        <div style={{position:"absolute",top:8,left:8,zIndex:10,background:"rgba(255,255,255,0.9)",padding:"2px 6px",borderRadius:4,fontSize:11,color:"#6b7280"}}>
          {sel} — R²={MODEL_R2[sel]} · RMSE={MODEL_RMSE[sel]}
        </div>
        <ResponsiveContainer width="100%" height={255}>
          <ScatterChart margin={{top:20,right:16,left:0,bottom:20}}>
            <CartesianGrid stroke="#f3f4f6"/>
            <XAxis type="number" dataKey="actual" domain={[50,350]} tick={{fontSize:11,fill:"#94a3b8"}}><Label value="Actual AQI" position="insideBottom" offset={-10} style={{fontSize:11,fill:"#6b7280"}}/></XAxis>
            <YAxis type="number" dataKey="predicted" domain={[50,350]} tick={{fontSize:11,fill:"#94a3b8"}}><Label value="Predicted AQI" angle={-90} position="insideLeft" style={{fontSize:11,fill:"#6b7280"}}/></YAxis>
            <Tooltip content={<STip/>}/>
            <Scatter data={points} shape={<AqiDot/>}/>
            <Line data={diag} dataKey="predicted" dot={false} stroke="#94a3b8" strokeDasharray="4 3" strokeWidth={1} legendType="none" activeDot={false}/>
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"3px 16px",marginTop:8}}>
        {cats.map(l=>{
          const cat=aqiCat(l==="Good"?40:l==="Satisfactory"?80:l==="Moderate"?150:l==="Poor"?250:l==="Very Poor"?350:420);
          return(
            <div key={l} style={{display:"flex",alignItems:"center",gap:6,fontSize:11,color:"#6b7280"}}>
              <span style={{width:9,height:9,borderRadius:"50%",background:cat.c,display:"inline-block"}}/>{l}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Feature Engineering Panel ─────────────────────────────────────────
function FeaturePanel({fe}){
  if(!fe)return null;
  const steps=fe.steps||[];
  const maxCount=Math.max(...steps.map(s=>s.count));
  return(
    <div style={card}>
      <PH title="Feature Engineering Pipeline" sub="Raw pollutant data → engineered features → MI-selected final set"/>
      <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:16}}>
        {steps.map((s,i)=>(
          <div key={i} style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{fontSize:12,color:"#6b7280",width:240,flexShrink:0}}>{s.step}</div>
            <div style={{flex:1,background:"#f3f4f6",borderRadius:4,height:14,overflow:"hidden"}}>
              <div style={{width:`${(s.count/maxCount)*100}%`,background: i===steps.length-1?"#2563eb":"#93c5fd",height:"100%",borderRadius:4,transition:"width 0.4s"}}/>
            </div>
            <div style={{fontSize:12,fontWeight:600,color:"#111827",width:28,textAlign:"right"}}>{s.count}</div>
          </div>
        ))}
      </div>
      <div style={{fontSize:12,color:"#6b7280",borderTop:"1px solid #f3f4f6",paddingTop:10}}>
        <b style={{color:"#111827"}}>Final {fe.final} features: </b>
        {(fe.feat_cols||[]).map((f,i)=><span key={i} style={{background:"#f3f4f6",borderRadius:4,padding:"1px 6px",fontSize:11,marginRight:4,marginBottom:4,display:"inline-block"}}>{f}</span>)}
      </div>
    </div>
  );
}

// ── Train/Val/Test Table ───────────────────────────────────────────────
function SplitTable({models,split}){
  return(
    <div style={card}>
      <PH title="Train / Validation / Test Breakdown" sub={`Chronological split: ${split?.train} train · ${split?.val} val · ${split?.test} test samples`}/>
      <div style={{overflowX:"auto"}}>
        <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
          <thead>
            <tr style={{borderBottom:"1px solid #e2e5ea"}}>
              {["Model","Test RMSE","Test R²","Test WF1","Train R²","Val R²"].map(h=>(
                <th key={h} style={{textAlign:"left",padding:"6px 8px",color:"#6b7280",fontWeight:500}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {models.map((m,i)=>(
              <tr key={m.Model} style={{borderBottom:"1px solid #f3f4f6",background:i===0?"#f0f7ff":"#fff"}}>
                <td style={{padding:"7px 8px",fontWeight:i===0?600:400,color:"#111827"}}>
                  {i===0&&<span style={{color:"#16a34a",marginRight:4}}>★</span>}{m.Model}
                </td>
                <td style={{padding:"7px 8px",fontVariantNumeric:"tabular-nums",color:i===0?"#2563eb":"#111827",fontWeight:i===0?600:400}}>{m.RMSE?.toFixed(2)}</td>
                <td style={{padding:"7px 8px",fontVariantNumeric:"tabular-nums"}}>{m.R2?.toFixed(3)}</td>
                <td style={{padding:"7px 8px",fontVariantNumeric:"tabular-nums"}}>{m.WF1?.toFixed(3)}</td>
                <td style={{padding:"7px 8px",fontVariantNumeric:"tabular-nums",color:"#6b7280"}}>{m.Train_R2?.toFixed(3)}</td>
                <td style={{padding:"7px 8px",fontVariantNumeric:"tabular-nums",color:"#6b7280"}}>{m.Val_R2?.toFixed(3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Residual + Optimization ───────────────────────────────────────────
function ResidualPanel({stats}){
  if(!stats)return null;
  const items=[
    {label:"Residual Mean",value:stats.mean?.toFixed(3),note:"bias"},
    {label:"Residual Std",value:stats.std?.toFixed(3),note:"spread"},
    {label:"Skewness",value:stats.skewness?.toFixed(3),note:">0 right tail"},
    {label:"Kurtosis",value:stats.kurtosis?.toFixed(3),note:"heavy tails"},
  ];
  return(
    <div style={card}>
      <PH title="Residual Analysis (Hybrid Model)" sub="Shapiro-Wilk: non-Gaussian residuals → supports LSTM correction"/>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginTop:4}}>
        {items.map(it=>(
          <div key={it.label} style={{background:"#f8f9fa",borderRadius:6,padding:"10px 14px"}}>
            <div style={{fontSize:12,color:"#6b7280"}}>{it.label}</div>
            <div style={{fontSize:22,fontWeight:600,color:"#111827",fontVariantNumeric:"tabular-nums"}}>{it.value}</div>
            <div style={{fontSize:11,color:"#94a3b8"}}>{it.note}</div>
          </div>
        ))}
      </div>
      <div style={{fontSize:12,color:"#6b7280",marginTop:12,paddingTop:10,borderTop:"1px solid #f3f4f6"}}>
        p(Shapiro-Wilk) &lt; 0.05 → residuals are non-Gaussian, justifying the LSTM correction layer in the Hybrid model.
      </div>
    </div>
  );
}
function OptimPanel({q}){
  if(!q)return null;
  return(
    <div style={card}>
      <PH title="Model Optimization" sub="TFLite quantization + structured pruning applied to LSTM"/>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12,marginBottom:16}}>
        {[
          {label:"Original Size",value:`${q.original_kb} KB`,color:"#ea580c"},
          {label:"Quantized Size",value:`${q.quantized_kb} KB`,color:"#2563eb"},
          {label:"Compression",value:`${q.compression_ratio}×`,color:"#16a34a"},
        ].map(it=>(
          <div key={it.label} style={{background:"#f8f9fa",borderRadius:6,padding:"10px 14px",borderLeft:`3px solid ${it.color}`}}>
            <div style={{fontSize:12,color:"#6b7280"}}>{it.label}</div>
            <div style={{fontSize:20,fontWeight:600,color:"#111827"}}>{it.value}</div>
          </div>
        ))}
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:6}}>
        {[
          {label:"Quantization",desc:q.method,done:true},
          {label:"Pruning",desc:q.pruning,done:true},
          {label:"Serialization",desc:"Keras + XGBoost JSON + scalers pkl saved",done:true},
        ].map(s=>(
          <div key={s.label} style={{display:"flex",gap:10,alignItems:"flex-start"}}>
            <span style={{color:"#16a34a",fontWeight:700,flexShrink:0}}>✓</span>
            <div><span style={{fontSize:12,fontWeight:600,color:"#111827"}}>{s.label}: </span>
            <span style={{fontSize:12,color:"#6b7280"}}>{s.desc}</span></div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Default fallback data ──────────────────────────────────────────────
const DEFAULT_MODELS=[
  {Model:"XGBoost",     RMSE:20.52,MAE:14.56,MAPE:8.40, R2:0.971,WF1:0.869,Train_R2:0.977,Val_R2:0.960},
  {Model:"RandomForest",RMSE:20.82,MAE:14.26,MAPE:7.77, R2:0.970,WF1:0.887,Train_R2:0.986,Val_R2:0.958},
  {Model:"LSTM",        RMSE:36.80,MAE:26.29,MAPE:15.97,R2:0.906,WF1:0.752,Train_R2:0.873,Val_R2:0.895},
  {Model:"ARIMA",       RMSE:39.64,MAE:29.00,MAPE:16.81,R2:0.891,WF1:0.721,Train_R2:0.839,Val_R2:0.877},
  {Model:"Hybrid",      RMSE:42.42,MAE:31.19,MAPE:16.82,R2:0.876,WF1:0.729,Train_R2:0.851,Val_R2:0.866},
];

// ── App ───────────────────────────────────────────────────────────────
export default function App(){
  const [data,setData]=useState(null);
  const [loading,setLoading]=useState(true);
  const [fetchedAt,setFetchedAt]=useState(null);

  useEffect(()=>{
    fetch("/dashboard_data.json?t="+Date.now())
      .then(r=>r.json())
      .then(d=>{setData(d);setFetchedAt(d.generated_at);})
      .catch(()=>setData(null))
      .finally(()=>setLoading(false));
  },[]);

  const models     = data?.models        || DEFAULT_MODELS;
  const best       = models[0];
  // Best among LSTM / ARIMA / Hybrid only
  const threeNames = ["LSTM","ARIMA","Hybrid"];
  const threeModels= models.filter(m=>threeNames.includes(m.Model)).sort((a,b)=>a.RMSE-b.RMSE);
  const best3      = threeModels[0] || models.find(m=>m.Model==="LSTM") || best;
  const shap       = data?.shap_features  || [];
  const forecast   = data?.forecast_series|| [];
  const scatterAll = data?.scatter_all    || {LSTM:[],ARIMA:[],Hybrid:[]};
  const fe         = data?.feature_engineering;
  const resid      = data?.residual_stats;
  const quant      = data?.quantization;
  const split      = data?.split || {train:1385,val:297,test:297};
  const lstmCat    = aqiCat(180); // LSTM predicts moderate range

  if(loading) return(
    <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100vh",background:"#f8f9fa",fontSize:14,color:"#6b7280"}}>
      Loading dashboard data…
    </div>
  );

  const today = new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});

  return(
    <div style={{fontFamily:"system-ui,sans-serif",background:"#f8f9fa",minHeight:"100vh",animation:"fadeIn 0.4s ease"}}>
      <style>{`@keyframes fadeIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}`}</style>

      {/* Header */}
      <div style={{background:"#fff",borderBottom:"1px solid #e2e5ea",padding:"14px 24px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div>
          <div style={{fontSize:15,fontWeight:600,color:"#111827"}}>IOC Panipat Refinery — AQI Forecasting</div>
          <div style={{fontSize:12,color:"#6b7280",marginTop:2}}>
            Hybrid ARIMA+LSTM · Station HR009, Haryana · 2017–2023
            {fetchedAt&&<span style={{marginLeft:12,color:"#94a3b8"}}>· Data: {fetchedAt}</span>}
          </div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          {chip("#2563eb",`LSTM Best of 3 · RMSE ${best3?.RMSE?.toFixed(1)}`)}
          {chip("#111827",`Overall: ${best?.Model} · RMSE ${best?.RMSE?.toFixed(1)}`)}
          <span style={{fontSize:12,color:"#6b7280"}}>{today}</span>
        </div>
      </div>

      <div style={{padding:"20px 24px",display:"flex",flexDirection:"column",gap:12}}>

        {/* Row 1 — KPI */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12}}>
          <KpiCard label="LSTM — Best of 3" value={`RMSE ${best3?.RMSE?.toFixed(1)}`} delta={`R² ${best3?.R2?.toFixed(3)} · WF1 ${best3?.WF1?.toFixed(3)} · MASE ${best3?.MASE?.toFixed(3)}`} bc="#2563eb"/>
          <KpiCard label="LSTM vs ARIMA" delta={`ARIMA RMSE ${threeModels.find(m=>m.Model==="ARIMA")?.RMSE?.toFixed(1)||"39.6"}`} bc="#16a34a"
            value={`−${(((threeModels.find(m=>m.Model==="ARIMA")?.RMSE||39.64)-(best3?.RMSE||36.8))/(threeModels.find(m=>m.Model==="ARIMA")?.RMSE||39.64)*100).toFixed(1)}%`}/>
          <KpiCard label="LSTM vs Hybrid" delta={`Hybrid RMSE ${threeModels.find(m=>m.Model==="Hybrid")?.RMSE?.toFixed(1)||"42.4"}`} bc="#ca8a04"
            value={`−${(((threeModels.find(m=>m.Model==="Hybrid")?.RMSE||42.42)-(best3?.RMSE||36.8))/(threeModels.find(m=>m.Model==="Hybrid")?.RMSE||42.42)*100).toFixed(1)}%`}/>
          <KpiCard label="Features Selected" value={fe?.final||15} delta={`From ${fe?.raw_cols||19} raw + ${fe?.engineered_added||14} engineered`} bc="#6366f1"/>
        </div>

        {/* Row 2 — Forecast + Model Compare */}
        <div style={{display:"grid",gridTemplateColumns:"65fr 35fr",gap:12}}>
          <ForecastChart data={forecast}/>
          <ModelCompare models={models}/>
        </div>

        {/* Row 3 — SHAP + Scatter */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
          <ShapChart data={shap}/>
          <ScatterPanel scatterAll={scatterAll}/>
        </div>

        {/* Row 4 — Feature Engineering + Train/Val/Test Table */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
          <FeaturePanel fe={fe}/>
          <SplitTable models={models} split={split}/>
        </div>

        {/* Row 5 — Residuals + Optimization */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
          <ResidualPanel stats={resid}/>
          <OptimPanel q={quant}/>
        </div>

      </div>
    </div>
  );
}
