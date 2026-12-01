const fs=require("node:fs"),path=require("node:path");const MAX_RECORDS=500;
function integer(v,min,max){const n=Number(v);return Number.isSafeInteger(n)&&n>=min&&n<=max?n:null;}
function load(file){try{const v=JSON.parse(fs.readFileSync(file,"utf8"));return v&&v.schemaVersion===1&&Array.isArray(v.records)?v.records:[];}catch{return[];}}
function buildRecord(env=process.env){
 const timestamp=new Date(env.HEALTH_TIMESTAMP||Date.now());if(!Number.isFinite(timestamp.getTime()))throw new Error("HEALTH_TIMESTAMP must be a valid date.");
 const runId=String(env.GITHUB_RUN_ID||""),attempt=integer(env.GITHUB_RUN_ATTEMPT||"1",1,100);
 if(!/^\d{1,30}$/.test(runId)||!attempt)throw new Error("A valid GitHub Actions run ID and attempt are required.");
 const httpStatus=integer(env.HEALTH_HTTP_STATUS,0,599),durationMs=integer(env.HEALTH_DURATION_MS,0,300000);
 const runUrl=String(env.GITHUB_RUN_URL||"");if(runUrl&&!/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/actions\/runs\/\d+$/.test(runUrl))throw new Error("GITHUB_RUN_URL must be a canonical GitHub Actions run URL.");
 return{id:runId+"-"+attempt,timestamp:timestamp.toISOString(),status:env.HEALTH_STATUS==="ok"?"ok":"failed",
 httpStatus:httpStatus===null?0:httpStatus,databaseStatus:env.HEALTH_DATABASE_STATUS==="ok"?"ok":env.HEALTH_DATABASE_STATUS==="unavailable"?"unavailable":"unknown",
 durationMs:durationMs===null?0:durationMs,runUrl};
}
function appendMetric(existing,record){const rows=existing.filter(x=>x&&typeof x.id==="string"&&x.id!==record.id);rows.push(record);rows.sort((a,b)=>new Date(a.timestamp)-new Date(b.timestamp));return{schemaVersion:1,updatedAt:record.timestamp,records:rows.slice(-MAX_RECORDS)};}
function main(){const input=process.argv[2]||"docs/ops-history.json",output=process.argv[3]||input,record=buildRecord(),history=appendMetric(load(input),record);
 fs.mkdirSync(path.dirname(path.resolve(output)),{recursive:true});fs.writeFileSync(output,JSON.stringify(history,null,2)+"\n",{mode:0o600});process.stdout.write("Recorded health check "+record.id+" ("+record.status+").\n");}
if(require.main===module)main();module.exports={buildRecord,appendMetric,MAX_RECORDS};