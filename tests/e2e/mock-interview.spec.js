const {test,expect}=require("@playwright/test");
test("mock interview timer, prompts, rubric and local practice history work",async({page})=>{
 await page.goto("/mock-interview.html");await expect(page).toHaveTitle(/Mock Interview Practice/);
 await expect(page.locator("#prompt-title")).toHaveText("Pair With a Target");await page.locator("#next-prompt").click();
 await expect(page.locator("#prompt-title")).not.toHaveText("Pair With a Target");
 await page.locator("#duration-select").selectOption("15");await expect(page.locator("#timer-display")).toHaveText("15:00");
 await page.locator("#timer-start").click();await expect(page.locator("#timer-status")).toContainText("in progress");
 await page.locator("#timer-start").click();await expect(page.locator("#timer-status")).toContainText("paused");
 await page.locator("#approach-input").fill("Use a map of value to index and check the complement.");
 await page.locator("#correctness-input").fill("Each complement was checked before storing the current index.");
 await page.locator("#complexity-input").fill("O(n) time and O(n) space.");await page.locator("#edge-input").fill("Test duplicates, negatives and a two-item array.");
 await page.locator("#rating-approach").fill("5");await page.locator("#rating-correctness").fill("4");await page.locator("#save-session").click();
 await expect(page.locator("#history-count")).toHaveText("1 saved");await expect(page.locator("#session-history")).toContainText("Use a map");
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("leetmetric-mock-interview:v1")));
 expect(saved).toHaveLength(1);expect(saved[0].notes.approach).toContain("complement");
});