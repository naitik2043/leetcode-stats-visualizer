const {test,expect}=require("@playwright/test");
test("operations dashboard presents live health, history and incident fallback states",async({page})=>{
 await page.route("**/api/health",(route)=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({status:"ok",checks:{database:"ok"},timestamp:"2026-12-01T06:00:00.000Z",durationMs:24})}));
 await page.route("https://raw.githubusercontent.com/**",(route)=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({schemaVersion:1,records:[
 {id:"1-1",timestamp:new Date(Date.now()-60*60*1000).toISOString(),status:"ok",httpStatus:200,databaseStatus:"ok",durationMs:100},
 {id:"2-1",timestamp:new Date(Date.now()-30*60*1000).toISOString(),status:"failed",httpStatus:503,databaseStatus:"unavailable",durationMs:220}]})}));
 await page.route("https://api.github.com/repos/**/issues**",(route)=>route.fulfill({status:200,contentType:"application/json",body:"[]"}));
 await page.goto("/operations.html");await expect(page.locator("#service-state")).toHaveText("Operational");
 await expect(page.locator("#database-state")).toHaveText("Healthy");await expect(page.locator("#success-rate")).toHaveText("50.0%");
 await expect(page.locator("#average-latency")).toHaveText("160 ms");await expect(page.locator("#history-rows")).toContainText("Failed");
 await expect(page.locator("#incident-list")).toContainText("No open incidents");
});