const test=require("node:test"),assert=require("node:assert/strict");
const{buildRecord,appendMetric,MAX_RECORDS}=require("../../scripts/append-health-metric");
const env=(overrides={})=>({HEALTH_TIMESTAMP:"2026-12-01T06:00:00.000Z",HEALTH_STATUS:"ok",HEALTH_HTTP_STATUS:"200",HEALTH_DATABASE_STATUS:"ok",HEALTH_DURATION_MS:"124",GITHUB_RUN_ID:"123456",GITHUB_RUN_ATTEMPT:"1",GITHUB_RUN_URL:"https://github.com/naitik2043/leetcode-stats-visualizer/actions/runs/123456",...overrides});
test("builds a minimal privacy-safe operations record",()=>{
 const r=buildRecord(env({EMAIL:"private@example.com",CLIENT_IP:"203.0.113.2"}));
 assert.deepEqual(r,{id:"123456-1",timestamp:"2026-12-01T06:00:00.000Z",status:"ok",httpStatus:200,databaseStatus:"ok",durationMs:124,runUrl:"https://github.com/naitik2043/leetcode-stats-visualizer/actions/runs/123456"});
 assert.equal("EMAIL"in r,false);assert.equal("CLIENT_IP"in r,false);
});
test("normalizes invalid health status and bounded numeric fields safely",()=>{
 const r=buildRecord(env({HEALTH_STATUS:"unknown",HEALTH_HTTP_STATUS:"900",HEALTH_DURATION_MS:"999999999",HEALTH_DATABASE_STATUS:"private-error"}));
 assert.equal(r.status,"failed");assert.equal(r.httpStatus,0);assert.equal(r.durationMs,0);assert.equal(r.databaseStatus,"unknown");
});
test("deduplicates attempts, sorts records and retains only newest bounded history",()=>{
 const old=Array.from({length:MAX_RECORDS+3},(_,i)=>({id:"old-"+i,timestamp:new Date(Date.UTC(2026,0,1,0,i)).toISOString()}));
 const r=buildRecord(env()),result=appendMetric([...old,r],{...r,status:"failed"});
 assert.equal(result.records.length,MAX_RECORDS);assert.equal(result.records.filter(x=>x.id===r.id).length,1);assert.equal(result.records.at(-1).status,"failed");
 assert.ok(new Date(result.records[0].timestamp)<=new Date(result.records.at(-1).timestamp));
});
test("rejects invalid run metadata and non-canonical action run URLs",()=>{
 assert.throws(()=>buildRecord(env({GITHUB_RUN_ID:"not-an-id"})),/run ID/);
 assert.throws(()=>buildRecord(env({GITHUB_RUN_URL:"https://attacker.example/run/123"})),/canonical GitHub Actions/);
});