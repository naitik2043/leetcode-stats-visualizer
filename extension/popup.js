"use strict";
const APP_URL = "https://leetmetric-sooty.vercel.app/dashboard.html";
const titleInput = document.getElementById("title");
const difficultyInput = document.getElementById("difficulty");
const urlInput = document.getElementById("url");
const captureButton = document.getElementById("capture");
const statusNode = document.getElementById("status");
let currentTab = null;
function setStatus(text){statusNode.textContent=text;}
function extractFromTab(tabId){
 return new Promise((resolve,reject)=>{
  chrome.tabs.sendMessage(tabId,{type:"LEETMETRIC_CAPTURE_PROBLEM"},response=>{
   if(!chrome.runtime.lastError && response){resolve(response);return;}
   chrome.scripting.executeScript({target:{tabId},func:()=>{
    const match=location.pathname.match(/^\/problems\/([a-z0-9-]+)/i);if(!match)return null;
    const node=document.querySelector('[data-cy="question-title"],h1');
    const text=node?node.textContent.trim().replace(/^\d+\.\s*/,""):"";
    const candidates=Array.from(document.querySelectorAll('[diff],[data-difficulty],[class*="difficulty"]'));
    let difficulty="Medium";for(const item of candidates){const v=String(item.getAttribute("diff")||item.getAttribute("data-difficulty")||item.textContent||"");const found=["Easy","Medium","Hard"].find(x=>v.toLowerCase().includes(x.toLowerCase()));if(found){difficulty=found;break;}}
    return {title:text||match[1].replace(/-/g," "),difficulty,problemUrl:"https://leetcode.com/problems/"+match[1]+"/"};
   }}).then(result=>resolve(result&&result[0]&&result[0].result)).catch(reject);
  });
 });
}
async function init(){const tabs=await chrome.tabs.query({active:true,currentWindow:true});currentTab=tabs[0];if(!currentTab||!/^https:\/\/leetcode\.com\/problems\//.test(currentTab.url||"")){setStatus("Navigate to a LeetCode problem page to capture it.");captureButton.disabled=true;return;}try{const data=await extractFromTab(currentTab.id);if(!data){setStatus("Could not read a problem title from this page. You can enter it manually.");return;}titleInput.value=data.title;difficultyInput.value=data.difficulty;urlInput.value=data.problemUrl;setStatus("Problem detected. Review the title, then add it to your private queue.");}catch(e){setStatus("Could not read the page. Check the extension permissions and reload LeetCode.");}}
captureButton.addEventListener("click",()=>{const title=titleInput.value.trim(),problemUrl=urlInput.value;if(title.length<2||!/^https:\/\/leetcode\.com\/problems\/[a-z0-9-]+\/$/i.test(problemUrl)){setStatus("A title and valid LeetCode problem page are required.");return;}const url=new URL(APP_URL);url.searchParams.set("extension","1");url.searchParams.set("title",title);url.searchParams.set("difficulty",difficultyInput.value);url.searchParams.set("problemUrl",problemUrl);chrome.tabs.create({url:url.toString()});setStatus("Opening LeetMetric. Sign in there to save this problem.");});
init();
