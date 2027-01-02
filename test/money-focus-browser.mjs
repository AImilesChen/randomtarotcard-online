// Local files only. Block all external requests, including when testing consent.
import { chromium } from 'playwright';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const area='money',config=JSON.parse(fs.readFileSync('content/money-topics.json'));
const out='../docs/qa-money-1432/';
fs.mkdirSync(out, {recursive:true});
const site = 'https://randomtarotcard.online';
const errors = [];
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-background-networking']});
try {
for (const [width,height,focus] of [[1440,900,'subscriptions'],[390,844,'gifts'],[360,800,'saving'],[1366,768,'friends'],[320,640,''],[768,1024,'impulse'],[414,896,'everyday'],[1280,800,'purchase'],[375,812,'mood']]) {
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
  await page.addInitScript(()=>localStorage.setItem('rtc:analytics:v1',JSON.stringify({allow:false,until:Date.now()+86400000})));
  await page.goto(site+'/'+area+'-tarot');
  await snap('start');

  assert.equal(await loc('.loveChoices img').evaluateAll(imgs=>imgs.filter(img=>img.naturalWidth===640).length),8);
  assert.equal(await loc('#setup textarea').count(),0);
  if (width===1440){
    await click('[data-situation=impulse]');
    await loc('[data-index="0"]').press('Enter');
    await click('[data-action=money-change]');
    assert.ok(await loc('.loveChoices').isVisible());
    assert.ok(await loc('.switch').first().isHidden());
    await click('[data-situation=saving]');
    assert.equal(await loc('.slots .filled').count(),1);
    await click('[data-action=undo-pick]');
    await click('[data-action=money-change]');
    await click('.loveSkip');
    await click('[data-action=money-change]');
  }
  if (width===390) await loc('.moneyTools .switch').click();
  const entry = width===1440 ? '[data-focus=subscriptions][data-prompt="1"]' : focus ? '[data-situation="'+focus+'"]' : '.loveSkip';
  const question=width===1440 ? await loc(entry).innerText() : config[focus]?.topic;
  await click(entry);
  const pick=()=>loc('[data-index="0"]').press('Enter');
  await loc('[data-index="0"]').waitFor();
  if(focus)assert.equal(await loc('.topicPick h1').innerText(),config[focus].title);
  assert.equal(await loc('.topicPick .progress,.topicPick .loveFocus,.topicPick .undoPick').count(),0);
  await click('[data-action=next]');
  assert.ok(await loc('.row button').first().getAttribute('data-index')!=='0');
  await click('[data-action=prev]');
  await snap('pick');
  for(const prompt of ['Pick 3 Cards','Pick 2 More Cards','Pick Your Last Card']){
    assert.equal(await loc('.pager span').evaluate(e=>e.firstChild.textContent),prompt);
    await pick();
  }
  await snap('ready');
  assert.deepEqual(await loc('.loveReady button').evaluateAll(bs=>bs.map(b=>b.dataset.action)),['reveal','undo-pick']);
  await click('[data-action=undo-pick]'); await pick();
  await click('[data-action=reveal]');
  if(fail){await loc('[data-action=reload]').waitFor();fail=false;await click('[data-action=reload]')}
  await loc('.guidedTogether').waitFor();
  await page.evaluate(()=>scrollTo(0,0));
  await snap('result');
  assert.equal(await loc('.readingCards .readingCase').count(),3);
  assert.equal(await loc('.readingCards .jumpTopics,.readingReminder').count(),0);
  assert.equal(await loc('.readingCards article a').count(),3);
  assert.equal(await loc('.readingConnect + .loveFollow + .readingOffer').count(),1);
  assert.equal(await loc('.readingStep h3').innerText(),'Try this without spending');
  assert.ok(await loc('.readingCards article').evaluateAll(rows=>rows.every(row=>row.querySelector('.explanation').innerText.split(/\s+/).length>=90)));
  if(width===1440||width===390){
    for(const [name,sel] of [['detail','#pos-1'],['connections','.readingConnect'],['cards','.readingCards']])
      await loc(sel).screenshot({path:out+name+'-'+width+'.png'});
  }
  if(focus){
    assert.equal(await loc('.loveFocus').innerText(),question);
    assert.deepEqual(await loc('.summary b').evaluateAll(bs=>bs.map(b=>b.lastChild.textContent)),config[focus].slots);
    assert.ok((await loc('#offerTitle').innerText()).includes(config[focus].report));
    assert.deepEqual(await loc('.slots em').allTextContents(),[]);
  }
  const answers=new Set();
  for(let j=0;j<3;j++){
    await loc('.loveFollow button').nth(j).click();
    answers.add(await loc('.loveReply').innerText());
  }
  assert.equal(answers.size,3);
  await loc('.loveFollow').screenshot({path:out+'follow-'+width+'.png'});
  await loc('.readingOffer').screenshot({path:out+'offer-'+width+'.png'});
  assert.ok((await loc('.offerPrice').innerText()).includes('$6.99'));
  await click('[data-action=save]'); await click('[data-action=confirm-save]');
  const saved=await page.evaluate(()=>JSON.stringify(localStorage));
  assert.ok(saved.includes('v1.money3.'));
  if(focus) assert.ok(!saved.includes(question) && !saved.includes('moneyTopic'));
  assert.ok(!requests.some(url=>url.includes('moneyTopic')));
  await loc('#reportEmail').fill('guest@example.com');
  await click('#reportCheckout .primary');
  await loc('#reportCheckout [role=alert]').waitFor();
  const input=drafts.at(-1);
  assert.equal(input.moneyTopic,focus||undefined);
  assert.equal(input.question,'');
  assert.equal(input.theme,'money');
  assert.deepEqual(input.hand,await loc('.summary img').evaluateAll(imgs=>imgs.map(img=>({id:img.src.split('/').pop().split('.')[0],reversed:img.classList.contains('reversed')}))));
  if(width===390) assert.ok(input.hand.every(c=>!c.reversed));
  if(width===1440){
    await click('.offerQuestion');
    await click('.useQuestion');
    assert.equal(await loc('#reportPrompt').inputValue(),question);
    await click('#reportCheckout .primary');
    await loc('#reportCheckout [role=alert]').waitFor();
    assert.equal(drafts.at(-1).question,question);
  }
  await click('[data-action=again]');
  assert.ok(await loc('.loveStart').isVisible());
  if(width===1440){
    await page.goto(site+'/#reading=v1.money3.seven-of-cups~u.four-of-pentacles~r.temperance~u');
    await loc('.guidedTogether').waitFor();
    assert.equal(await loc('.loveFocus,.readingOffer,.loveFollow').count(),0);
  }
  await ctx.close();
  console.log('passed',width,focus);
}
assert.deepEqual(errors,[]);
}finally{console.log('Unexpected requests/errors:',errors.slice(0,4));await browser.close()}
