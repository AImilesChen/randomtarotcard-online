// Built files only. Intercept every request, including the simulated checkout failure.
import { chromium } from 'playwright';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { interpretDecision } from '../src/lib/decision.ts';

const dist=process.env.RELEASE_DIST || 'dist';
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const deck=read(dist+'/deck.json'), guides=read(dist+'/single-readings.json');
const ids=read('content/cards.json').map(c=>c.id), sizes=[], seen=new Set();
for(let j=0;j<78*64;j++) {
  const stride=[1,5,7,11,17,19,23,25][Math.floor(j/78)%8];
  const cards=Array.from({length:6},(_,i)=>({id:ids[(j+stride*i)%78],reversed:Boolean((Math.floor(j/78)>>i)&1)}));
  const cases=new Set();
  for (const focus of ['general','love','career','money']) {
    const {notes,depth:d,check}=interpretDecision(cards,deck,guides,focus);
    const parts=[d.headline,d.tension,...d.overview,...notes.flatMap(n=>Object.values(n)),...d.connection,...(d.pattern?[d.pattern]:[]),d.step,check];
    assert.ok(parts.every(x=>x && !/undefined|[<>]/.test(x)));
    const words=parts.join(' ').trim().split(/\s+/).length;
    assert.ok(words>=1050 && words<=1360,words);
    sizes.push(words);
    cases.add(d.overview[0]);
    assert.equal(d.connection.length,3);
    cards.forEach(({id,reversed},i)=>{
      const key=id+':'+(reversed?'reversed':'upright');
      const pos=['self','want','fear','support','obstacle','outcome'][i];
      assert.ok(notes[i].lead.includes(deck.interpretations[key+':six:'+pos]));
      assert.ok(notes[i].scene.includes(focus==='general'?guides[key].story:guides[key][focus].reading));
      seen.add([key,pos,focus].join('/'));
    });
  }
  assert.equal(cases.size,4);
}
assert.equal(seen.size,78*2*6*4);
console.log(sizes.length,'readings, words',Math.min(...sizes),Math.max(...sizes),seen.size,'position variants');

const patternFor=(hand,reverse=0)=>interpretDecision(hand.map((id,i)=>({id,reversed:i<reverse})),deck,guides,'general').depth.pattern;
const mixed=['the-fool','the-empress','ten-of-wands','two-of-swords','six-of-cups','four-of-pentacles'];
assert.equal(patternFor(mixed),undefined);
assert.match(patternFor(ids.slice(0,6)),/6 Major Arcana/);
assert.match(patternFor(mixed,3),/3 reversed/);
assert.match(patternFor([...mixed.slice(0,5),'six-of-wands']),/positions 5 and 6/);
assert.match(patternFor(['ace-of-cups','king-of-cups',...mixed.slice(2)]),/3 cards in Cups/);

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-background-networking']});
const origin='https://randomtarotcard.online',errors=[],secret='What can I learn from my last role?';
const csp=fs.readFileSync(dist+'/_headers','utf8').match(/Content-Security-Policy: (.*)/)[1].trim();
const shots=process.env.SIX_SHOTS;
if (shots) fs.mkdirSync(shots,{recursive:true});
try {
 for(const [width,height] of [[320,568],[375,667],[360,740],[390,844],[412,780],[768,1024],[1280,720],[1366,768]]) {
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
  await p.goto(origin+'/six-card-tarot');
  await p.evaluate(()=>document.fonts.ready);
  await fits();
  await snap('start');
  const btn=await get('#setup .primary').boundingBox();
  assert.ok(btn.y+btn.height<=height,JSON.stringify({width,btn}));
  assert.equal(await get('[data-action=six-prompt]').count(),24);
  assert.equal(await get('#analytics').count(),0);
  if(width===390){
    await get('#six-examples').scrollIntoViewIfNeeded();
    await click('[data-action=reading-top]');
    assert.ok(await get('.sixDeck').evaluate(n=>document.activeElement===n));
  }
  await click('[data-action=six-prompt]');
  assert.equal(await get('#question').inputValue(),await get('[data-action=six-prompt]').first().innerText());
  await click('[data-lens=career]');
  await get('#question').fill('<b>Private & personal</b>');
  p.once('dialog',d=>d.dismiss());
  await click('[data-action=six-prompt]');
  await click('label.switch');
  await click('#setup .primary');
  await get('[data-index]').first().waitFor();
  assert.equal(await get('.timeQuery').innerText(),'<b>Private & personal</b>');
  assert.equal(await get('.timeQuery b,.undoPick,[data-action=reveal]').count(),0);
  assert.equal(await get('.sixGuide nav').isVisible(),false);
  await click('[data-index]');
  await click('[data-action=edit-time]');
  await get('#question').fill(secret);
  await click('#setup .primary');
  assert.equal(await get('.slots .back').count(),1);
  await click('[data-action=undo-pick]');
  await fits();
  await snap('pick');
  for(let i=0;i<6;i++)await click('[data-index]');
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
  assert.equal(await get('.timeQuery').innerText(),secret);
  assert.equal(await get('.readingCards .readingCase').count(),6);
  assert.equal(await get('.pairHeading').count(),3);
  assert.ok(await p.evaluate(()=>{
    const y=s=>document.querySelector(s).getBoundingClientRect().top;
    return y('.readingCards')<y('.readingConnect') && y('.readingConnect')<y('.readingOffer');
  }));
  assert.deepEqual(await get('.summary .orientation').allTextContents(),Array(6).fill('Upright'));
  assert.equal(await get('.readingOffer').count(),1);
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
  assert.equal(preview.input.spread,'six');
  assert.equal(preview.input.hand.length,6);
  assert.equal(checkout,1);
  await click('[data-action=again]');
  assert.equal(await get('#question').inputValue(),'');
  assert.equal(await get('[data-lens=general]').getAttribute('aria-pressed'),'true');
  await click('.guidedDeck');
  for(let i=0;i<6;i++)await click('[data-index]');
  await click('[data-action=reveal]');
  await get('.readingConnect').waitFor();
  assert.equal(await get('.useQuestion').isVisible(),false);
  await p.goto(origin+'/#reading=v1.six.the-empress~u.knight-of-pentacles~r.the-fool~r.justice~u.eight-of-wands~u.temperance~u');
  await get('.decisionResult .readingConnect').waitFor();
  assert.deepEqual(await get('.summary .orientation').allTextContents(),['Upright','Reversed','Reversed','Upright','Upright','Upright']);
  assert.equal(await get('.timeQuery').count(),0);
  assert.equal(await get('.decisionResult h1').innerText(),'Shared six-card reading');
  if(width===1366){
    await p.goto(origin+'/free-tarot-reading');
    await click('label:has(input[value="six"])');
    await click('#setup .primary');
    for(let i=0;i<6;i++)await click('[data-index]');
    await click('[data-action=reveal]');
    await get('.readingConnect').waitFor();
    assert.equal(await get('.pairHeading').count(),3);
    const hand=()=>get('.summary img').evaluateAll(imgs=>imgs.map(i=>i.src));
    const original=await hand();
    await click('.rows .moreLink');
    await click('.returnToReading');
    await get('.readingConnect').waitFor();
    assert.deepEqual(await hand(),original);
    await click('#stage [data-action=save]');
    await click('[data-action=confirm-save]');
    await click('[data-action=history]');
    await get('.record').first().waitFor();
    assert.equal(await get('.thumbnails small').first().innerText(),'+3');
    await click('[data-action=open]');
    await p.waitForURL(u=>u.hash.startsWith('#saved='));
    await get('.readingConnect').waitFor();
    assert.deepEqual(await hand(),original);
  }
  console.log('Passed',width,height);
  await p.close();
 }
} finally {await browser.close();if(errors.length)console.error(errors.slice(0,5))}
assert.deepEqual(errors,[]);
