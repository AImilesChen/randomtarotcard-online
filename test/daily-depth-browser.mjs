// Run against static output. No remote requests, account, checkout or AI.
import { chromium } from 'playwright';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {dailyDepth,modes} from '../src/lib/daily-depth.ts';
import {dailyKey} from '../src/lib/model.ts';
const dist=process.env.RELEASE_DIST || 'dist';
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const deck=read('content/deck.json'),singles=read(dist+'/single-readings.json');
const sizes=[];
for(const [side,single] of Object.entries(singles)){
  const variants=modes.map(mode=>dailyDepth(side,mode,deck,single));
  for(const field of ['headline','action','scene','evening']){
    assert.equal(new Set(variants.map(v=>v[field])).size,4,side+' '+field);
  }
  for(const variant of variants){
    for(const [k,v] of Object.entries(variant)) if(k!=='detail')assert.ok(v?.trim(),side+' '+k);
    const words=Object.values(variant).join(' ').match(/[a-z]+(?:[’'-][a-z]+)*/gi).length;
    assert.ok(words>=400 && words<=550,side+' '+words);
    sizes.push(words);
  }
}
assert.equal(sizes.length,624);
console.log('Daily variants',sizes.length,'words including image detail',Math.min(...sizes),Math.max(...sizes));
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-background-networking']});
const origin='https://randomtarotcard.online',errors=[],secret='TEST_DAILY_Q',note='TEST_LOCAL_NOTE';
const csp=fs.readFileSync(dist+'/_headers','utf8').match(/Content-Security-Policy: (.*)/)[1].trim();
try {
 for(const [width,height] of [[1366,768],[390,844],[768,1024],[320,640]]){
  const p=await browser.newPage({viewport:{width,height},serviceWorkers:'block',timezoneId:'Asia/Shanghai',reducedMotion:'reduce'});
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',async r=>{
    const req=r.request(),u=new URL(req.url());
    try{
      assert.equal(u.origin,origin);
      const payload=JSON.stringify([req.url(),req.postData(),req.headers()]);
      assert.ok(!payload.includes(secret) && !payload.includes(note));
      if(u.pathname==='/api/stripe/auth/me')return r.fulfill({json:{email:null}});
      if(u.pathname==='/api/stripe/status')return r.fulfill({json:{sales:true}});
      if(u.pathname==='/api/stripe/session')return r.fulfill({json:{}});
      if(u.pathname==='/api/stripe/saved-order')return r.fulfill({json:{existing:null}});
      if(u.pathname==='/api/feedback/access')return r.fulfill({json:{member:false,admin:false,stamp:'offline',intake:true}});
      assert.ok(!u.pathname.startsWith('/api/'),u.pathname);
      const path=dist+(u.pathname==='/'?'/index':u.pathname)+(u.pathname.includes('.')?'':'.html');
      assert.ok(fs.existsSync(path),path);
      return r.fulfill({path,headers:path.endsWith('.html')?{'content-security-policy':csp}:{}});
    }catch(e){errors.push(e.message);await r.abort()}
  });
  const get=s=>p.locator(s),click=s=>get(s).click();
  const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),String(width));
  await p.clock.setFixedTime(new Date('2027-01-02T09:00:00+08:00'));
  await p.goto(origin+'/daily-tarot');
  await p.evaluate(()=>document.fonts.ready);
  await fits();
  const btn=await get('#setup .btn').boundingBox();
  assert.ok(btn.y+btn.height<=height,JSON.stringify(btn));
  await click('#setup [data-lens=work]');
  await get('#question').fill(secret+' <b>Focus?</b>');
  await click('#setup .btn');
  await get('.dayName').waitFor();
  const card=await get('.dayName').innerText();
  assert.equal(await get('#stage [aria-pressed=true]').innerText(),'Work');
  assert.equal(await get('.dayAsk summary b').count(),0);
  assert.equal(await get('.separateDraw').getAttribute('href'),'/');
  await click('.dayZoom');await get('.dailyLarge').waitFor();await p.keyboard.press('Escape');
  await get('#dayNote').fill(note);
  const scenes=new Set();
  for(const mode of modes){
    await click('#stage [data-lens='+mode+']');
    scenes.add(await get('[data-copy=scene]').innerText());
    assert.equal(card,await get('.dayName').innerText());
    assert.equal(note,await get('#dayNote').inputValue());
    await fits();
  }
  assert.equal(scenes.size,4);
  await click('.daySave');
  assert.equal(await get('#dayLocal').textContent(),'Saved in this browser only.');
  assert.ok(!(await p.evaluate(()=>JSON.stringify(localStorage))).includes(secret));
  assert.equal(await get('#reportPrompt').inputValue(),'');
  assert.match(await get('.offerPrice').innerText(),/\$6\.99/);
  await click('.dayAsk summary');
  await get('#dailyPrompt').fill(secret+' changed');
  assert.equal(await get('#reportPrompt').inputValue(),'');
  await click('.useQuestion');
  assert.equal(await get('#reportPrompt').inputValue(),secret+' changed');
  await click('#stage [data-action=share]');
  assert.doesNotMatch(await get('dialog[open]').innerHTML(),/TEST_DAILY_Q|TEST_LOCAL_NOTE/);
  await p.keyboard.press('Escape');
  await p.reload();
  await get('.dayName').waitFor();
  assert.equal(card,await get('.dayName').innerText());
  assert.equal(await get('#stage [aria-pressed=true]').innerText(),'Money');
  assert.equal(await get('#dailyPrompt').inputValue(),'');
  assert.equal(await get('#dayNote').inputValue(),note);
  await click('.dayJournal a');
  assert.equal(await get('#jText').inputValue(),note);
  await get('#jText').fill(note+' edited');await click('.jSave');
  await p.goto(origin+'/daily-tarot');
  assert.equal(await get('#dayNote').inputValue(),note+' edited');
  p.once('dialog',dialog=>dialog.accept());
  await click('.dayDelete');
  assert.equal(await get('#dayNote').inputValue(),'');
  assert.ok(!(await p.evaluate(()=>JSON.stringify(localStorage))).includes(note));
  await p.clock.setFixedTime(new Date('2027-01-03T00:01:00+08:00'));
  await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await click('.newDay');
  await get('.dailyBack').waitFor();
  await p.evaluate(k=>localStorage.setItem(k,JSON.stringify({date:'2027-1-3',key:'v1.daily.king-of-pentacles~r'})),dailyKey);
  await p.reload();await click('#stage [data-lens=work]');
  assert.match(await get('[data-copy=scene]').innerText(),/colleague brings you a draft/);
  await fits();
  if(width===390){
    await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Storage blocked','SecurityError')}}));
    await p.goto(origin+'/daily-tarot');
    await click('.dailyBack');
    await get('.dayName').waitFor();
    assert.ok(await get('#dayNote').isDisabled());
    assert.match(await get('.nextDraw').innerText(),/Temporary card/);
  }
  assert.deepEqual(errors,[]);
  console.log('Offline reading, diary, report, privacy and midnight passed',width);
  await p.close();
 }
}finally{await browser.close()}
