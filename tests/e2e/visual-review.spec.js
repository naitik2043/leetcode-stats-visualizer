const {test,expect}=require("@playwright/test");
const fs=require("node:fs"),path=require("node:path");
const ROUTES=[["home","/"],["features","/features.html"],["roadmap","/roadmap.html"],["code-lab","/code-lab.html"],["mock-interview","/mock-interview.html"],["operations","/operations.html"]];
test("capture desktop and mobile visual-review screenshots for core product routes",async({page})=>{
 const output=path.resolve("test-results/visual-review");fs.mkdirSync(output,{recursive:true});
 for(const[name,route]of ROUTES){
  await page.setViewportSize({width:1440,height:1000});await page.goto(route);await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:path.join(output,name+"-desktop.png"),fullPage:true,animations:"disabled"});
  await page.setViewportSize({width:390,height:844});await page.reload();await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:path.join(output,name+"-mobile.png"),fullPage:true,animations:"disabled"});
  await expect(page.locator("main")).toBeVisible();
 }
});