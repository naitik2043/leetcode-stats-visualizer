(() => {
  const $ = (id) => document.getElementById(id);
  const HISTORY_URL = "https://raw.githubusercontent.com/naitik2043/leetcode-stats-visualizer/ops-metrics/docs/ops-history.json";
  const ISSUES_URL = "https://api.github.com/repos/naitik2043/leetcode-stats-visualizer/issues?state=open&labels=ops-alert&per_page=5";
  const DAY_MS = 86400000;
  const dateOf = (v) => { const d = new Date(v); return Number.isFinite(d.getTime()) ? d : null; };
  const setText = (id, value) => { const element=$(id); if(element) element.textContent=String(value); };
  const displayTime = (v) => { const d=dateOf(v); return d ? d.toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short",timeZone:"UTC"})+" UTC" : "Unknown"; };
  const average = (values) => values.length ? values.reduce((a,b)=>a+b,0)/values.length : null;

  function renderLive(payload, latency, failed) {
    const dbOk = Boolean(payload && payload.checks && payload.checks.database === "ok");
    const ok = !failed && payload && payload.status === "ok" && dbOk;
    $("service-state").textContent=ok?"Operational":"Degraded";
    $("service-state").dataset.state=ok?"ok":"error";
    setText("service-detail",ok?"The live health endpoint responded successfully.":"The current health check did not complete successfully.");
    $("database-state").textContent=dbOk?"Healthy":"Unavailable";
    $("database-state").dataset.state=dbOk?"ok":"error";
    setText("database-detail",payload && Number.isFinite(Number(payload.durationMs))?"Database ping: "+Math.round(Number(payload.durationMs))+" ms":"MongoDB ping status");
    setText("last-checked","Live check: "+new Date().toLocaleTimeString());
    if(latency!==null)setText("latency-detail","Latest live response: "+Math.round(latency)+" ms");
  }
  function renderHistory(raw) {
    const cutoff=Date.now()-DAY_MS;
    const rows=Array.isArray(raw&&raw.records)?raw.records.filter((r)=>r&&dateOf(r.timestamp)&&dateOf(r.timestamp).getTime()>=cutoff&&["ok","failed"].includes(r.status)).sort((a,b)=>new Date(b.timestamp)-new Date(a.timestamp)).slice(0,30):[];
    const ok=rows.filter((r)=>r.status==="ok"&&Number(r.httpStatus)===200&&r.databaseStatus==="ok");
    const times=rows.map((r)=>Number(r.durationMs)).filter((n)=>Number.isFinite(n)&&n>=0&&n<=300000);
    const pct=rows.length?100*ok.length/rows.length:null, avg=average(times);
    setText("success-rate",pct===null?"—":pct.toFixed(1)+"%");
    setText("success-detail",rows.length?ok.length+" of "+rows.length+" scheduled probes":"No checks recorded in this window");
    setText("average-latency",avg===null?"—":Math.round(avg)+" ms");
    setText("latency-detail",rows.length?"Average of scheduled endpoint checks":"Waiting for the first scheduled check");
    setText("history-range",rows.length?rows.length+" checks · 24 hours":"No recent checks");
    const body=$("history-rows");body.replaceChildren();
    if(!rows.length){
      const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=5;td.className="ops-empty-cell";
      td.textContent="Historical data is not available yet. The hourly monitor publishes its first record after it runs on the default branch.";
      tr.appendChild(td);body.appendChild(tr);setText("history-note","The live health check above is independent of the historical monitor.");return;
    }
    rows.forEach((r)=>{
      const tr=document.createElement("tr"),vals=[displayTime(r.timestamp),r.status==="ok"?"Healthy":"Failed",
        Number.isFinite(Number(r.httpStatus))?String(r.httpStatus):"—",
        r.databaseStatus==="ok"?"Healthy":r.databaseStatus==="unavailable"?"Unavailable":"Unknown",
        Number.isFinite(Number(r.durationMs))?Math.round(Number(r.durationMs))+" ms":"—"];
      vals.forEach((v,i)=>{const td=document.createElement("td");if(i===1){const badge=document.createElement("span");badge.className="ops-status"+(r.status==="ok"?"":" failed");badge.textContent=v;td.appendChild(badge);}else td.textContent=v;tr.appendChild(td);});
      body.appendChild(tr);
    });
    setText("history-note","Showing up to 30 scheduled probes from the last 24 hours. Hourly sampling may miss brief interruptions between checks.");
  }
  async function loadIncidents(){
    const host=$("incident-list");
    try{
      const response=await fetch(ISSUES_URL,{headers:{Accept:"application/vnd.github+json"},cache:"no-store"});
      if(!response.ok)throw new Error("Incident register unavailable.");
      const issues=(await response.json()).filter((i)=>!i.pull_request);setText("incident-count",issues.length+" open");
      if(!issues.length){host.textContent="No open incidents are currently recorded.";host.className="ops-empty";return;}
      host.replaceChildren();
      issues.forEach((issue)=>{
        const card=document.createElement("article");card.className="ops-incident";
        const title=document.createElement("strong");title.textContent=issue.title||"Service incident";
        const detail=document.createElement("p");detail.textContent="Opened "+displayTime(issue.created_at)+" · #"+issue.number;
        const link=document.createElement("a");link.href=issue.html_url;link.target="_blank";link.rel="noreferrer";link.textContent="View incident and acknowledgement ↗";
        card.append(title,detail,link);host.appendChild(card);
      });
    }catch{setText("incident-count","Unavailable");host.textContent="The public incident register could not be loaded. The monitoring workflow remains available on GitHub.";host.className="ops-empty";}
  }
  async function refresh(){
    const button=$("refresh-ops");button.disabled=true;button.textContent="Refreshing…";
    try{
      const start=performance.now(),response=await fetch("/api/health",{cache:"no-store",headers:{Accept:"application/json"}});
      const latency=Math.max(0,performance.now()-start),payload=await response.json().catch(()=>({}));
      renderLive(payload,latency,!response.ok);
    }catch{renderLive(null,null,true);}
    const results=await Promise.allSettled([
      fetch(HISTORY_URL,{cache:"no-store"}).then(async(r)=>{if(!r.ok)throw new Error("No history yet");return r.json();}),
      loadIncidents()
    ]);
    if(results[0].status==="fulfilled")renderHistory(results[0].value);
    else{renderHistory({records:[]});setText("history-note","Historical checks will appear after the hourly workflow publishes its first record. No extra Vercel variable is required.");}
    button.disabled=false;button.textContent="Refresh status";
  }
  $("refresh-ops").addEventListener("click",refresh);refresh();
})();