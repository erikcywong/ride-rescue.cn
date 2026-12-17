import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--no-sandbox']});
for(const rel of ['秒到修-可交互原型.html','website/downloads/miaodaoxiu-web-standalone-v1.1.0.html']){
 const page=await (await browser.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce'})).newPage(); const reqs=[]; const errs=[]; page.on('request',r=>reqs.push(r.url())); page.on('pageerror',e=>errs.push(e.message));
 const url=pathToFileURL(path.resolve(rel)).href; await page.goto(url,{waitUntil:'load'}); await page.waitForTimeout(500);
 await page.locator('#app-shell').waitFor();
 const ext=reqs.filter(u=>/^https?:|^wss?:/i.test(u));
 console.log(rel,'title=',await page.title(),'bytes=',(await import('node:fs')).statSync(rel).size,'externalRequests=',ext.length,'errors=',errs.length,'home=',await page.locator('.home-screen').count());
 if(ext.length) console.log('EXTERNAL',ext.slice(0,5));
 await page.close();
}
await browser.close();
