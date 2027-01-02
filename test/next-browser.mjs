// All requests are intercepted, including the simulated checkout failure.
import { chromium } from 'playwright';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { nextReading } from '../src/lib/next.ts';

const dist=process.env.RELEASE_DIST || 'dist';
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const deck=read(dist+'/deck.json'), guides=read(dist+'/single-readings.json'), rows=read(dist+'/next-readings.json');
const ids=read('content/cards.json').map(c=>c.id), sizes=[], seen=new Set();
for(let j=0;j<78*24;j++) {
  const cards=[0,1,2].map(i=>{
    const key=ids[(j+i*(1+Math.floor(j/78)))%78]+':'+((Math.floor(j/78)>>i)&1?'reversed':'upright');
    return {key,name:deck.sides[key].name};
  });
  const cases=new Set();
  for(const focus of ['general','love','career','money']) {
    const {notes,depth:d,check}=nextReading(cards,rows,deck.sides,guides,focus);
    const parts=[d.headline,d.tension,...d.overview,...notes.flatMap(n=>Object.values(n)),...d.connection,d.step,d.avoid,check];
    assert.ok(parts.every(x=>x && !/undefined|[<>]/.test(x)));
    const words=parts.join(' ').trim().split(/\s+/).length;
    assert.ok(words>=710 && words<=910,words);
    sizes.push(words);
    assert.ok(d.tension.includes(rows[cards[0].key][0]));
    assert.equal(d.headline,rows[cards[1].key][1]);
    assert.equal(check,rows[cards[2].key][2]);
    cases.add(d.step);
    cards.forEach(({key},i)=>{
      assert.ok(notes[i].scene.includes(focus==='general'?guides[key].story:guides[key][focus].reading));
      seen.add([key,i,focus].join('/'));
    });
  }
  assert.equal(cases.size,4);
}
assert.equal(seen.size,78*2*3*4);
console.log(sizes.length,'readings, words',Math.min(...sizes),Math.max(...sizes),seen.size,'position variants');

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-background-networking']});
const origin='https://randomtarotcard.online',errors=[],secret='What can I learn from my last role?';
const csp=fs.readFileSync(dist+'/_headers','utf8').match(/Content-Security-Policy: (.*)/)[1].trim();
const shots=process.env.NEXT_SHOTS;
if (shots) fs.mkdirSync(shots,{recursive:true});
try {
 for(const [width,height] of [[390,844],[1366,768],[320,568],[375,667],[360,740],[412,780],[768,1024],[1280,720]]) {
  const p=await browser.newPage({viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce'});
  p.setDefaultTimeout(5000);
  const snap=async name=>{if(shots)await p.screenshot({path:shots+'/'+name+width+'.png'})};
  p.on('pageerror',e=>errors.push(e.message));
  let fail=width===768, preview, checkout=0;
  await p.route('**/*',async r=>{
    const req=r.request(),u=new URL(req.url());
    try {
      assert.equal(u.origin,origin);
      if (u.pathname==='/api/stripe/preview') {
        preview=req.postDataJSON();
        return r.fulfill({json:{id:'R-0000000000000001',version:preview.requestId,status:'preview',currency:'USD',amount:699}});
      }
      assert.ok(!JSON.stringify([req.url(),req.postData(),req.headers()]).includes(secret));
      if(u.pathname==='/api/stripe/checkout') {
        checkout++;
        return r.fulfill({status:503,json:{error:'closed'}});
      }
      if(u.pathname==='/api/stripe/auth/me')return r.fulfill({json:{email:null}});
      if(u.pathname==='/api/stripe/status')return r.fulfill({json:{sales:true}});
      if(u.pathname==='/api/stripe/session')return r.fulfill({json:{ok:true}});
      if(u.pathname==='/api/stripe/saved-order')return r.fulfill({json:{existing:null}});
      if(u.pathname==='/api/feedback/access')return r.fulfill({json:{member:false,admin:false,stamp:'offline',intake:true}});
      assert.ok(!u.pathname.startsWith('/api/'),u.pathname);
      if(fail && u.pathname.endsWith('/single-readings.json'))return r.fulfill({status:503});
      const path=dist+(u.pathname==='/'?'/index':u.pathname)+(u.pathname.includes('.')?'':'.html');
      assert.ok(fs.existsSync(path),path);
      return r.fulfill({path,headers:path.endsWith('.html')?{'content-security-policy':csp}:{}});
    }catch(e){errors.push(e.message);await r.abort()}
  });
  const get=s=>p.locator(s),click=s=>get(s).first().click();
  const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),String(width));
  await p.goto(origin+'/next-step-tarot');
  await p.evaluate(()=>document.fonts.ready);
  await fits();
  const cornerClear=()=>p.waitForFunction(()=>{
    const f=document.querySelector('#feedbackFloat');
    if (!f || !f.checkVisibility({visibilityProperty:true})) return true;
    const b=f.getBoundingClientRect();
    return ![...document.querySelectorAll('main a,main button,main .readingConnect,main .readingOffer')].some(e=>{
      const r=e.getBoundingClientRect();
      return r.right>b.left && r.left<b.right && r.top<b.bottom && r.bottom>b.top;
    });
  });
  await cornerClear();
  await snap('start');
  assert.equal(await get('#analytics').count(),0);
  const btn=await get('#setup .primary').boundingBox();
  assert.ok(btn.y+btn.height<=height,JSON.stringify({width,btn}));
  assert.equal(await get('[data-action=next-prompt]').count(),24);
  await click('[data-action=next-prompt]');
  assert.equal(await get('#question').inputValue(),await get('[data-action=next-prompt]').first().innerText());
  p.once('dialog',d=>d.accept());
  await click('[data-action=next-prompt][data-focus=career]');
  assert.equal(await get('[data-lens=career]').getAttribute('aria-pressed'),'true');
  await get('#question').fill('<b>Private & personal</b>');
  p.once('dialog',d=>d.dismiss());
  await click('[data-action=next-prompt]');
  await click('label.switch');
  await click('#setup .primary');
  await get('[data-index]').first().waitFor();
  assert.equal(await get('.timeQuery').innerText(),'<b>Private & personal</b>');
  assert.equal(await get('.timeQuery b,.undoPick,[data-action=reveal]').count(),0);
  assert.equal(await get('.nextGuide nav').isVisible(),false);
  await click('[data-index]');
  await click('[data-action=edit-time]');
  await get('#question').fill(secret);
  await click('#setup .primary');
  assert.equal(await get('.slots .back').count(),1);
  await click('[data-action=undo-pick]');
  await fits();
  await snap('pick');
  for(let i=0;i<3;i++)await click('[data-index]');
  await fits();
  await snap('ready');
  await click('[data-action=reveal]');
  if(fail) {
    await get('[data-action=reload]').waitFor();
    const hand=await get('.summary img').evaluateAll(imgs=>imgs.map(i=>i.src));
    fail=false;
    await click('[data-action=reload]');
    await get('.readingConnect').waitFor();
    assert.deepEqual(await get('.summary img').evaluateAll(imgs=>imgs.map(i=>i.src)),hand);
  }
  await get('.readingConnect').waitFor();
  await fits();
  await snap('result');
  await get('.readingStep').evaluate(e=>e.scrollIntoView({block:'center'}));
  await cornerClear();
  await snap('step');
  assert.equal(await get('.timeQuery').innerText(),secret);
  assert.equal(await get('.readingCards .readingCase').count(),3);
  assert.deepEqual(await get('.summary .orientation').allTextContents(),['Upright','Upright','Upright']);
  assert.equal(await get('.readingOffer').count(),1);
  assert.deepEqual(await get('.readingStep h3').allTextContents(),['Try today','Avoid for now','Watch for']);
  assert.match(await get('.readingOffer').innerText(),/Turn Your Reading Into a 7-Day Action Plan/i);
  assert.equal(await get('.readingReminder').count(),0);
  assert.match(await get('.readingOffer').innerText(),/\$6.99/);
  assert.equal(await get('#reportPrompt').inputValue(),'');
  await click('#stage [data-action=share]');
  assert.ok(!(await get('dialog[open]').innerHTML()).includes(secret));
  await p.keyboard.press('Escape');
  await click('#stage [data-action=save]');
  await p.keyboard.press('Escape');
  assert.ok(!(await p.evaluate(()=>JSON.stringify([sessionStorage,localStorage,location.href]))).includes(secret));
  await get('.readingOffer').evaluate(e=>e.scrollIntoView({block:'center'}));
  await cornerClear();
  await snap('offer');
  assert.equal(preview,undefined);
  if(width!==320){
    await click('.useQuestion');
    assert.equal(await get('#reportPrompt').inputValue(),secret);
  }
  await get('#reportEmail').fill('reader@example.test');
  await click('#reportCheckout [type=submit]');
  await p.waitForFunction(()=>document.querySelector('#reportCheckout [role=alert]')?.innerText.includes('paused'));
  assert.equal(preview.input.question,width===320?'':secret);
  assert.equal(preview.input.spread,'next3');
  assert.equal(preview.input.hand.length,3);
  assert.equal(checkout,1);
  await click('[data-action=again]');
  assert.equal(await get('#question').inputValue(),'');
  assert.equal(await get('[data-lens=general]').getAttribute('aria-pressed'),'true');
  if(width===320) await get('#question').fill('a'.repeat(300));
  await click('.guidedDeck');
  await fits();
  if(width===320) {
    await click('[data-action=edit-time]');
    await get('#question').fill('');
    await click('#setup .primary');
  }
  for(let i=0;i<3;i++)await click('[data-index]');
  await click('[data-action=reveal]');
  await get('.readingConnect').waitFor();
  assert.equal(await get('.useQuestion').isVisible(),false);
  await p.goto(origin+'/#reading=v1.next3.the-empress~u.knight-of-pentacles~r.the-fool~r');
  await get('.timelineShared').waitFor();
  assert.deepEqual(await get('.summary .orientation').allTextContents(),['Upright','Reversed','Reversed']);
  assert.equal(await get('.timeQuery').count(),0);
  console.log('Passed',width,height);
  await p.close();
 }
} finally {await browser.close();if(errors.length)console.error(errors.slice(0,5))}
assert.deepEqual(errors,[]);
