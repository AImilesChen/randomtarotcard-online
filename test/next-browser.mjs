import {chromium} from 'playwright';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-background-networking']});
const dir=process.env.RELEASE_DIST||'dist', out='../docs/qa-v135/',site='https://randomtarotcard.online', errors=[];
try{
for(const [width,height] of [[390,844],[1440,900],[320,640],[360,740],[768,1024]]){
const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce'});
let fail=width===320;
await ctx.route('**/*',async route=>{
 const req=route.request(),u=new URL(req.url());
 if(u.origin!==site){errors.push(u.origin);return route.abort()}
 if(u.pathname==='/api/stripe/auth/me')return route.fulfill({json:{email:null}});
 if(u.pathname==='/api/stripe/status')return route.fulfill({json:{sales:true}});
 if(req.method()!=='GET'){errors.push(u.pathname);return route.abort()}
 if(fail && u.pathname.endsWith('next-readings.json'))return route.fulfill({status:503,body:''});
 const file=dir+(u.pathname==='/'?'/index':u.pathname)+(u.pathname.includes('.')?'':'.html');
 if(!fs.existsSync(file)){errors.push(file);return route.abort()}
 return route.fulfill({path:file});
});
const p=await ctx.newPage();p.setDefaultTimeout(6300);p.on('pageerror',e=>errors.push(e.message));
async function shot(key){
 await p.evaluate(()=>document.fonts.ready);
 await p.screenshot({path:out+key+'-'+width+'.png'});
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),key+'/'+width);
}
await p.goto(site+'/next-step-tarot');await shot('start');
console.log(width,await p.locator('main').innerText().then(s=>s.split(/\s+/).length),await p.locator('#setup .primary').evaluate(e=>e.getBoundingClientRect().bottom));
await p.locator('[data-action=next-prompt]').first().click();
assert.ok(await p.locator('#guidedFocus').isVisible());
await p.locator('#setup .primary').click();
for(let i=0;i<3;i++)await p.locator('[data-index="1"]').press('Enter');
await p.locator('[data-action=undo-pick]').click();
await p.locator('[data-index="2"]').press('Enter');
await p.locator('[data-action=reveal]').click();
if(fail){await p.locator('[data-action=reload]').waitFor();fail=false;await p.locator('[data-action=reload]').click()}
await p.locator('.guidedTogether').waitFor();
assert.equal(await p.locator('.summary.next3 a').count(),3);
await p.evaluate(()=>scrollTo(0,0));await shot('result');
await p.locator('.readingOffer').screenshot({path:out+'order-'+width+'.png'});
await p.locator('[data-action=save]').click();await p.locator('[data-action=confirm-save]').click();
const key=await p.evaluate(()=>JSON.parse(localStorage.getItem('random-tarot:history:v1'))[0].key);
assert.match(key,/^v1\.next3(\.[a-z-]+~[ru]){3}$/);
await p.goto(site+'/#reading='+key);await p.locator('.summary.next3').waitFor();assert.equal(await p.locator('.readingOffer').count(),0);
await p.goto(site+'/#reading='+key.replace('next3','three'));await p.locator('.summary.three').waitFor();
await p.goto(site+'/six-card-report#next3/read');await p.locator('[data-reader=next3] .rpCover').waitFor();await shot('sample');
await p.goto(site+'/tarot-spreads');await shot('directory');
await ctx.close();
}
assert.deepEqual(errors,[]);
}finally{console.log(errors.slice(0,5));await browser.close()}