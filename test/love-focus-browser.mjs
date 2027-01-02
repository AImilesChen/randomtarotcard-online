// Local files only. Block all external requests, including when testing consent.
import { chromium } from 'playwright';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const career=process.argv.includes('--career');
const area=career?'career':'love';
const config=career?JSON.parse(fs.readFileSync('content/career-topics.json')):null;
const out = '../docs/qa-'+area+'-1432/';
fs.mkdirSync(out, {recursive:true});
const site = 'https://randomtarotcard.online';
const errors = [];
const privateText = career ? 'How could I show my skills with a sample project?' : 'What would help me enjoy my quiet weekend?';
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-background-networking']});
try {
for (const [width,height,focus] of career?[[1440,900,'interview'],[390,844,'search'],[360,800,'direction'],[1366,768,'team'],[320,640,''],[768,1024,'stress'],[414,896,'change'],[1280,800,'promotion'],[375,812,'business']]:[[1440,900,'thoughts'],[390,844,'repair'],[360,800,'partners'],[1366,768,'single'],[320,640,''],[768,1024,'dating'],[414,896,'feelings'],[1280,800,'contact'],[375,812,'breakup']]) {
  const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce',hasTouch:width<800});
  let fail=width===360;
  const requests=[],drafts=[];
  await ctx.route('**/*',route=>{
    const req=route.request(),url=new URL(req.url()), path=url.pathname;
    requests.push(req.url()+' '+(req.postData()||''));
    if (url.origin!==site) {errors.push(url.origin);return route.abort()}
    if (path==='/api/stripe/auth/me') return route.fulfill({json:{email:null}});
    if (path==='/api/stripe/status') return route.fulfill({json:{sales:true}});
    if (path==='/api/stripe/session') return route.fulfill({json:{}});
    if (path==='/api/stripe/preview') {
      const {input,requestId}=req.postDataJSON();
      drafts.push(input);
      return route.fulfill({json:{amount:699,currency:'USD',id:'R-1111111111111111',version:requestId,status:'preview'}});
    }
    if (path==='/api/stripe/checkout') return route.fulfill({status:403,json:{error:'closed'}});
    if (fail && path.endsWith('/'+area+'-readings.json')) return route.fulfill({status:503,body:''});
    const file='dist'+(path==='/'?'/index':path)+(path.includes('.')?'':'.html');
    if (req.method()!=='GET'||!fs.existsSync(file)){errors.push(path);return route.abort()}
    return route.fulfill({path:file});
  });
  const page=await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror',e=>errors.push(e.message));
  const loc=s=>page.locator(s);
  const click=s=>loc(s).click();
  async function snap(name){
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:out+name+'-'+width+'.png',animations:'disabled'});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow '+width);
  }
  await page.addInitScript(()=>localStorage.setItem('rtc:analytics:v1',JSON.stringify({allow:true,until:Date.now()+86400000})));
  await page.goto(site+'/'+area+'-tarot');
  await snap('start');
  const primary=focus?'#setup .primary':'.loveSkip';
  const bottom=async()=>await loc(primary).evaluate(e=>Math.ceil(e.getBoundingClientRect().bottom));
  assert.equal(await loc('#setup button:visible').count(),9);
  assert.equal(await loc('.loveChoices img').evaluateAll(imgs=>imgs.filter(i=>i.naturalWidth===640).length),8);
  assert.equal(await loc('.loveChoices').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),width>900?4:2);
  if(width===390) await loc('.loveLayout').screenshot({path:out+'all-mobile.png'});
  assert.ok(await loc('#question').isHidden());
  if(width>900) assert.ok(await loc('.loveSkip').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight));
  const mutual = career?'[data-situation="interview"]':'[data-situation="dating"]';
  await click(mutual);
  assert.ok(await loc('.loveChoices').isHidden());
  assert.equal(await loc('.loveAsk button:visible').count(),2);
  await page.evaluate(()=>scrollTo(0,0));
  await snap('mutual');
  await loc('#question').fill(privateText);
  if(!career){
  await click('.loveSampleLink');
  await loc('.loveBoard').waitFor();
  await snap('pairs');
  assert.equal(await loc('.loveSlot').count(),6);
  await click('[data-flip="1"]');
  await click('.loveUndo');
  assert.equal(await loc('.loveSlot img').count(),0);
  if(width===1440) {
    for(let i=0;i<6;i++) await loc('[data-flip="'+i+'"]').press('Enter');
  } else await click('[data-all]');
  assert.equal(await loc('.loveSlot img').count(),6);
  assert.equal(await loc('.loveSlot img.inverted').count(),2);
  await click('[data-all]');
  await loc('.loveVerdict').waitFor();
  const answers=new Set();
  for (let i=0;i<3;i++) {
    await loc('.lenses button').nth(i).click();
    answers.add(await loc('.loveVerdict').textContent());
    await loc('.loveFollow button').nth(1).click();
    assert.match(await loc('.loveReply').textContent(),i===2?/new here/:/Saturday/);
    await click('.loveReportDemo summary');
    assert.equal(await loc('.loveReportDemo li').count(),7);
    assert.equal(await loc('.loveSix form, #reportCheckout').count(),0);
  }
  assert.equal(answers.size,3);
  await loc('.lenses button').first().click();
  await loc('.loveFollow button').nth(1).click();
  await page.evaluate(()=>scrollTo(0,0));
  await snap('compare');
  if ([390,1440].includes(width)) await loc('.loveSix').screenshot({path:out+'full-'+width+'.png'});
  await click('.loveReturn');
  }
  assert.equal(await loc('#question').inputValue(),privateText);
  await click('#loveClear');
  await click('.loveChange');
  await page.evaluate(()=>scrollTo(0,0));
  if (width===1440) {
    if(career){
      for(const item of await loc('[data-action=career-prompt]').all()){
        await item.click();
        assert.equal(await loc('#question').inputValue(), await item.textContent());
        assert.equal(await loc('.loveSubject h2').textContent(),config[await item.getAttribute('data-focus')].topic);
        await click('#loveClear');
        await click('.loveChange');
      }
    }else{
    await loc('[data-action=love-prompt][data-focus=single]').first().click();
    assert.match(await loc('#question').inputValue(),/connection/);
    await click('#loveClear');
    await click('.loveChange');
    }
  }
  if (focus) {
    const choice='[data-situation="'+focus+'"]';
    await click(choice);
    assert.equal(await loc('.loveSubject img').getAttribute('src'),'/'+area+'/'+focus+'.webp');
    await page.evaluate(()=>scrollTo(0,0));
    await snap('selected');
    console.log('selected CTA',await bottom());
    assert.ok(await bottom()<=height);
    assert.equal(await loc('#question').inputValue(),'');
    await loc('#question').fill(privateText);
    await click('.loveChange');
    await click(choice);
    assert.equal(await loc('#question').inputValue(),privateText);
  } else {
    await click(mutual);
    await loc('#reverse').uncheck({force:true});
    await click('.loveChange');
  }
  // Deterministic fixture for visual comparisons. Keep all other randomness native.
  const interview=career && focus==='interview';
  await page.evaluate(interview=>{
    const ids=document.body.dataset.ids.split(',');
    const original=crypto.getRandomValues.bind(crypto);
    const target=interview?['the-magician','ten-of-wands','three-of-cups']:['ace-of-wands','ten-of-swords','eight-of-pentacles'];
    const hand=[...target,...ids.filter(x=>!target.includes(x))];
    const values=ids.map(x=>Number(target.slice(0,interview?1:2).includes(x)));
    for(let i=ids.length-1;i>0;i--){
      const j=ids.indexOf(hand[i]);values.push(j);
      [ids[i],ids[j]]=[ids[j],ids[i]];
    }
    if(document.querySelector('#reverse').checked) crypto.getRandomValues=arr=>{
      if(arr instanceof Uint32Array && arr.length===1 && values.length){arr[0]=values.shift();return arr}
      return original(arr);
    };
  },interview);
  await click(primary);
  const pick=()=>loc('[data-index="0"]').press('Enter');
  await pick();
  assert.equal(await loc('.topicGuide nav:visible, [data-action=reveal], [data-action=restart]').count(),0);
  if (focus){
    await snap('pick');
    assert.equal(await loc('.topicPick .loveFocus,.topicPick .progress').count(),0);
    assert.ok(!(await loc('.topicPick').innerText()).includes(privateText));
    await click('.loveEdit');
    assert.equal(await loc('#question').inputValue(),privateText);
    await click(primary);
    assert.match(await loc('#guidedStatus').textContent(),/1 of 3/);
    assert.equal(await loc('.pager span').evaluate(e=>e.firstChild.textContent),'Pick 2 More Cards');
  }
  await pick();
  await click('[data-action=undo-pick]');
  await pick();
  if (width === 1280 || width === 390) await click('[data-index="0"]');
  else await pick();
  const ready=loc('.loveReady');
  await snap('ready');
  assert.equal(await ready.locator('.slots .back').count(),3);
  assert.equal(await ready.locator('.slots em').count(),3);
  assert.equal(await ready.locator('.filled,.progress,.ready,.loveEdit,.check').count(),0);
  assert.equal(await ready.locator('.topicCaption').count(),focus ? 1 : 0);
  if(focus)assert.equal(await ready.locator('h1').innerText(),await loc('[data-situation="'+focus+'"] strong').textContent());
  assert.ok(!(await ready.innerText()).includes(privateText));
  assert.equal(await loc('.topicGuide nav:visible').count(),0);
  assert.deepEqual(await ready.locator('button').evaluateAll(bs=>bs.map(b=>b.dataset.action)),['reveal','undo-pick']);
  assert.ok(await loc('[data-action=reveal]').evaluate(b=>b===document.activeElement));
  assert.ok(await ready.evaluate(e=>e.querySelector('.primary').getBoundingClientRect().top -
    e.querySelector('.slots').getBoundingClientRect().bottom >= 23));
  assert.ok(await loc('.undoPick').evaluate(b=>b.getBoundingClientRect().bottom<=innerHeight));
  assert.match(await loc('#guidedStatus').textContent(),/Ready to reveal/);
  await click('[data-action=undo-pick]');
  assert.match(await loc('#guidedStatus').textContent(),/2 of 3/);
  assert.ok(await loc('[data-index="0"]').evaluate(b=>b===document.activeElement));
  await pick();
  await click('[data-action=reveal]');
  if(fail){await loc('[data-action=reload]').waitFor(); fail=false; await click('[data-action=reload]')}
  await loc('.guidedTogether').waitFor();
  assert.ok(await loc('.topicGuide nav').isVisible());
  await page.evaluate(()=>scrollTo(0,0));
  await snap('result');
  assert.equal(await loc('.summary.'+area+'3 a').count(),3);
  assert.equal(await loc('.readingOffer').count(),1);
  assert.equal(await loc('.loveFollow button').count(),3);
  if(career && focus){
    assert.ok((await loc('#offerTitle').innerText()).includes(config[focus].report));
    assert.deepEqual(await loc('.summary b').evaluateAll(els=>els.map(e=>e.lastChild.textContent)),config[focus].slots);
    assert.match(await loc('.offerPrice').textContent(),/\$6\.99/);
  }
  {
    assert.match(await loc('.offerPrice').textContent(),/\$6\.99/);
    assert.equal(await loc('.readingCards .readingCase').count(),3);
    assert.equal(await loc('.readingCards .jumpTopics,.readingReminder').count(),0);
    assert.equal(await loc('.readingCards article a').count(),3);
    assert.equal(await loc('.readingConnect + .loveFollow + .readingOffer').count(),1);
    assert.ok(await loc('.readingCards article').evaluateAll(rows=>rows.every(row=>row.querySelector('.explanation').innerText.split(/\s+/).length>=90)));
    if(width===1440||width===390){
      for(const [name,sel] of [['detail','#pos-1'],['connections','.readingConnect'],['cards','.readingCards']])
        await loc(sel).screenshot({path:out+name+'-'+width+'.png'});
    }
  }
  const followUps=new Set();
  for(let i=0;i<3;i++) {
    await loc('.loveFollow button').nth(i).click();
    followUps.add(await loc('.loveReply').textContent());
  }
  assert.equal(followUps.size,3);
  await loc('.loveFollow').screenshot({path:out+'follow-'+width+'.png'});
  if(focus){
    assert.match(await loc('.guidedTogether').textContent(),interview?/The Magician reversed.*Ten of Wands.*Three of Cups/:/Ace of Wands reversed.*Ten of Swords reversed.*Eight of Pentacles/);
    assert.equal(await loc('.loveFocus p').textContent(),privateText);
    assert.equal(await loc('#reportPrompt').inputValue(),'');
    assert.ok(await loc('.useQuestion').isVisible());
    await loc('.guidedTogether').screenshot({path:out+'reading-'+focus+'-'+width+'.png'});
    await loc('.readingOffer').screenshot({path:out+'offer-'+width+'.png'});
    await click('.useQuestion');
    assert.equal(await loc('#reportPrompt').inputValue(),privateText);
    await click('.clearQuestion');
  } else {
    assert.ok(await loc('.loveFocus').count()===0);
    assert.ok(await loc('.useQuestion').isHidden());
    assert.equal(await loc('.summary .reversed').count(),0);
  }
  await click('[data-action=save]');await click('[data-action=confirm-save]');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('random-tarot:history:v1'))[0]);
  assert.ok(saved.key.startsWith("v1."+area+"3."));
  assert.match(saved.key,/^v1\.(love|career)3(\.[a-z-]+~[ru]){3}$/);
  assert.ok(!JSON.stringify(saved).includes(privateText));
  assert.doesNotMatch(JSON.stringify(saved),/dating|partners|single|breakup|quiet weekend/);
  assert.ok(!requests.some(x=>x.includes(privateText)));
  assert.ok(!await page.evaluate(q=>JSON.stringify([localStorage,sessionStorage,location.href]).includes(q),privateText));
  const checkout=async()=>{
    await loc('#reportEmail').fill('guest@example.com');
    await click('#reportCheckout .primary');
    await loc('#reportCheckout [role=alert]').waitFor();
    const input=drafts.at(-1);
    assert.equal(input.spread,area+'3');
    assert.equal(input.careerTopic,career && focus || undefined);
    if(focus)assert.deepEqual(input.hand.map(c=>[c.id,c.reversed]),interview?[['the-magician',true],['ten-of-wands',false],['three-of-cups',false]]:[['ace-of-wands',true],['ten-of-swords',true],['eight-of-pentacles',false]]);
    assert.equal(input.hand.length,3);
    assert.ok(!Object.hasOwn(input,'situation'));
    return input.question;
  };
  assert.equal(await checkout(),'');
  if (focus){
    await click('.useQuestion');
    assert.equal(await checkout(),privateText);
  }
  await click('[data-action=again]');
  assert.equal(await loc('#question').inputValue(),'');
  assert.ok(await loc('.loveStart').isVisible());
  await page.goto(site+'/#reading='+saved.key);
  await loc('.guidedTogether').waitFor();
  assert.equal(await loc('.loveFocus,.readingOffer').count(),0);
  await ctx.close();
}
assert.deepEqual(errors,[]);
} finally { console.log('Unexpected requests / errors',errors.slice(0,6)); await browser.close(); }
