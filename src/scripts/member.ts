import {journal,closeJournal,discard} from './journal';
import {current, signedIn, messages, request, notifyOtherTabs, type Profile } from './account';
import {decode, entries, forget, spreads, parseDrawDate, type Entry, type Picked, type Spread} from '../lib/model';

type Order={steps?:number;done?:number;id:string;paid:number;amount:number;currency:string;status:string;expires:number;delivery?:string;spread:Spread;theme:string;hand:Picked[]};
const hub=document.querySelector<HTMLElement>('#memberHub')!;
const body=hub.querySelector<HTMLElement>('#mhBody')!;
const side=hub.querySelector<HTMLElement>('.mhSide')!;
const note=hub.querySelector<HTMLElement>('#mhNotice')!;
const names=new Map<string,string>(JSON.parse(hub.dataset.names!));
const ids=new Set(document.body.dataset.ids!.split(','));
const date=(n:number|Date)=>new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric'}).format(n);
const library=<T>(action:string,fields:Record<string,unknown>={})=>request<T>('library',{action,...fields});
let profile:Profile, version=0, timer=0;
const labels:Record<string,string>={feedback:'My Feedback',reports:'My Reports',journal:'Tarot Journal',saved:'Saved Readings',orders:'Order History',settings:'Settings',missing:'Missing a report?'};
const status:Record<string,string>={ready:'Ready',queued:'Preparing',working:'In progress',retry:'Preparing',review:'Under review',refunding:'Refund pending',refunded:'Refunded',deleted:'Report deleted',expired:'Expired'};
const themes:Record<string,string>={general:'Personal',growth:'Personal Growth',love:'Love',career:'Career',money:'Money'};
function el<K extends keyof HTMLElementTagNameMap>(tag:K,cls='',txt=''){
  const n=document.createElement(tag);n.className=cls;n.textContent=txt;return n;
}
function link(label:string,href:string,cls='mhText'){
  const a=el('a',cls,label);a.href=href;return a;
}
function btn(label:string,fn:()=>void,cls='mhText'){
  const b=el('button',cls,label);b.type='button';b.onclick=fn;return b;
}
function issue(e:unknown){
  const code=(e as Error).message;
  if(code==='access'){location.reload();return;}
  note.textContent=code==='full'?'Your account holds 250 readings. Remove one to save another.':
    messages[code]||'Something went wrong. Please try again.';
}
async function perform(b:HTMLButtonElement,task:()=>Promise<void>){
  if(b.disabled)return;
  b.disabled=true;
  note.textContent='';
  const v=version;
  try{await task();}catch(e){if(v===version)issue(e);}finally{b.disabled=false;}
}
function empty(title:string,copy:string,...links:HTMLElement[]){
  const box=el('section','mhEmpty');
  box.append(el('span','mhStar','✦'),el('h3','',title),el('p','',copy),...links);
  return box;
}
function guest(){
  version++;clearTimeout(timer);
  side.hidden=true;
  side.querySelector('.mhEmail')!.textContent='';
  side.querySelector('.mhAvatar')!.textContent='';
  note.textContent='';
  const go=el('button','btn primary','Sign in');go.dataset.account='';
  body.replaceChildren(empty('My Account','Sign in to see your reports, saved readings and orders.',go,link('Find a guest order →','/my-reports#recover')));
}
function art(cards:Picked[]){
  const fan=el('div','mhArt');fan.setAttribute('aria-hidden','true');
  if(!cards.length){fan.classList.add('mhBack');return fan;}
  const subset=cards.slice(0,3);
  subset.forEach(({id,reversed},index)=>{
    if(!ids.has(id))return;
    const img=el('img');img.alt='';img.src='/cards/'+id+'.webp';img.loading='lazy';
    const slot=index-(subset.length-1)/2;
    img.style.transform='translateX('+slot*46+'%) rotate('+(slot*10+(reversed?180:0))+'deg)';
    fan.append(img);
  });
  return fan;
}
function badge(o:Order){
  const b=el('span','mhBadge',status[o.status]||'Processing');
  if(o.status==='ready')b.classList.add('isReady');
  return b;
}
function report(o:Order){
  const row=el('article','mhRow');
  const info=el('div','mhInfo'), actions=el('div','mhActions');
  const title=themes[o.theme]||'Personal';
  const ready=o.status==='ready';
  const name=title+' Tarot Report';
  info.append(badge(o),el('h3','',name),el('p','', (o.hand.length===1?'One card':o.hand.length===3?'Three cards':'Six cards')+'  ·  '+date(o.paid)));
  if(ready){
    info.append(el('small','', 'Available until '+date(o.expires)));
    if(o.steps){
      const n=(o.done??0).toString(2).replaceAll('0','').length;
      const progress=el('progress','mhProgress');
      progress.max=o.steps;
      progress.value=n;
      progress.setAttribute('aria-label','Action plan');
      info.append(el('small','mhPlan','Action plan · '+n+' / '+o.steps),progress);
      actions.append(link(n===o.steps?'Review plan →':n?'Continue my plan →':'Start my plan →','/my-reports#plan/'+o.id));
    }
    if(o.delivery==='failed')info.append(el('p','','Email delivery failed. Your report is here.'));
    actions.append(link('Read report →','/my-reports#order/'+o.id,'btn primary'),link('Print / Save PDF','/my-reports#pdf/'+o.id));
  }else{
    info.append(el('small','','We’ll email you when it’s ready.'));
    actions.append(btn('Check status',()=>void render(),'btn'));
  }
  row.append(art(o.hand),info,actions);
  return row;
}
function historyRow(o:Order){
  const row=el('article','mhOrder');
  const label=el('div');
  label.append(el('strong','',date(o.paid)),el('small','',o.id));
  const amount=new Intl.NumberFormat('en-US',{style:'currency',currency:o.currency}).format(o.amount/100);
  row.append(label,el('strong','',amount+' '+o.currency.toUpperCase()),badge(o));
  if(o.status==='ready')row.append(link('View details →','/my-reports#details/'+o.id));
  else if(['queued','working','retry'].includes(o.status))row.append(link('My Reports →','/my-account'));
  else row.append(link('Refund help →','/contact#paid-help'));
  return row;
}
async function orders(tab:string,v:number,offset:number){
  const {rows,count}=await library<{rows:Order[];count:number}>(tab,{offset});
  if(v!==version)return;
  const reports=tab==='reports';
  body.querySelectorAll('.mhRow,.mhOrder,.mhEmpty,.mhTools,.mhMissing').forEach(n=>n.remove());
  if(!rows.length&&offset)return void location.replace('#'+tab);
  if(!rows.length)body.append(empty(reports?'Your first report starts here':'No orders yet',
    reports?'Choose a reading and turn your cards into a personal report with a seven-day plan.':'Your paid orders will appear here.',
    link('Explore personal reports →','/six-card-report','btn primary')));
  else{
    for(const o of rows)body.append(reports?report(o):historyRow(o));
    if(offset||count>offset+12){
      const nav=el('div','mhTools');
      if(offset)nav.append(link('← Newer','#'+tab+'/'+(offset-12)));
      if(count>offset+12)nav.append(link('Older →','#'+tab+'/'+(offset+12)));
      body.append(nav);
    }
    if(rows.some(o=>['queued','working','retry'].includes(o.status)) && !document.hidden)
      timer=window.setTimeout(()=>{if(!document.hidden&&v===version)void render(true);},30000);
  }
  const help=el('div','mhTools');
  help.append(link('Missing a report?','#missing','mhText mhMissing'),link('Refunds & cancellations','/refund-policy','mhText mhMissing'),link('Withdraw from contract','/my-reports#withdraw','mhText mhMissing'));
  body.append(help);
}
function confirmAction(container:HTMLElement,question:string,action:string,task:()=>Promise<void>){
  const old=Array.from(container.childNodes);
  const yes=btn(action,()=>void perform(yes,task),'mhDanger');
  const cancel=btn('Cancel',()=>{container.replaceChildren(...old);container.querySelector('button')?.focus();});
  container.replaceChildren(el('small','',question),yes,cancel);cancel.focus();
}
function savedRow(entry:Entry,local:boolean,copied=false){
  const reading=decode(entry.key,ids)!;
  const row=el('article','mhRow'),info=el('div','mhInfo'),actions=el('div','mhActions');
  const first=reading.cards[0];
  const title=reading.cards.length===1?names.get(first.id)!:spreads[reading.spread].label;
  const detail=reading.cards.length===1?spreads[reading.spread].label+' · '+(first.reversed?'Reversed':'Upright'):
    reading.cards.slice(0,3).map(c=>names.get(c.id)).join(' · ')+(reading.cards.length>3?' +3':'');
  info.append(el('h3','',title),el('p','',detail),el('small','',date(parseDrawDate(entry.drawDate)??entry.time)));
  const open=btn('Open reading →',()=>location.assign('/?view=saved#saved='+(local?'':'cloud-')+entry.ref),'btn');
  actions.append(open);
  if(local&&!copied){
    const copy=btn('Copy to account',()=>void perform(copy,async()=>{
      await library('save',{key:entry.key,drawDate:entry.drawDate});
      if(copy.isConnected)await render(false,'Copied to your account. The browser copy is unchanged.');
    }));
    actions.append(copy);
  }else if(local)info.append(el('small','','Also saved to your account'));
  actions.append(btn('Remove',()=>confirmAction(actions,local?'Remove from this browser?':'Remove from all signed-in devices?','Remove',async()=>{
    if(local)forget(localStorage,ids,entry.ref);
    else await library('remove',{ref:entry.ref});
    if(actions.isConnected)await render(false,'Reading removed.');
  }),'mhQuiet'));
  row.append(art(reading.cards),info,actions);return row;
}
async function saved(v:number){
  const {entries:items}=await library<{entries:Entry[]}>('saved');
  if(v!==version)return;
  body.append(el('p','mhHint','These readings sync across your signed-in devices.'));
  if(!items.length)body.append(empty('No account readings yet','Draw a card and choose Save to account, or copy an existing reading from this browser.',link('Draw a card →','/','btn primary')));
  for(const item of items)body.append(savedRow(item,false));
  try{
    const here=entries(localStorage,ids);
    if(here.length){
      body.append(el('h3','mhSub','This browser'),el('p','mhHint','These readings stay on this device unless you copy them to your account.'));
      for(const item of here)body.append(savedRow(item,true,items.some(i=>i.key===item.key && (i.drawDate||'')===(item.drawDate||''))));
    }
  }catch{body.append(el('p','','Browser storage is unavailable.'));}
}
function missing(email=''){
  const box=el('div','mhPanel');
  const form=el('form');form.id='linkEmail';
  const label=el('label','','Delivery email');
  const input=el('input');input.type='email';input.required=true;input.maxLength=120;input.autocomplete='email';
  input.value=email||(!profile.trusted?profile.email||'':'');
  label.append(input);
  const submit=el('button','btn primary','Send code');submit.type='submit';
  form.append(label,submit);
  box.append(el('p','',profile.trusted?'Active guest reports for your sign-in email appear automatically. To link reports bought with another email, verify it below.':'Enter the email used for your guest purchase. We’ll send a six-digit verification code.'),form,
    link('Use an order number instead →','/my-reports#recover'));
  body.append(box,link('← Back to reports','/my-account','mhText mhMissing'));
  form.onsubmit=e=>{
    e.preventDefault();
    const address=input.value.trim();
    void perform(submit,async()=>{
      await request('send',{email:address});
      if(!form.isConnected)return;
      const code=el('input');code.autocomplete='one-time-code';code.required=true;code.inputMode='numeric';code.maxLength=6;code.pattern='[0-9]{6}';
      label.replaceChildren('Verification code',code);submit.textContent='Link reports';
      box.querySelector('p')!.textContent='Enter the code sent to '+address+'. It expires in 10 minutes.';
      form.append(btn('Change email or resend',()=>{box.nextElementSibling?.remove();box.remove();note.textContent='';missing(address);}));
      code.focus();
      form.onsubmit=event=>{
        event.preventDefault();
        void perform(submit,async()=>{
          const {count}=await request<{count:number}>('link',{email:address,code:code.value});
          if(!form.isConnected)return;
          history.replaceState(null,'','/my-account');
          await render(false,count?'Your guest reports are now linked.':'No additional active reports were found for that email.');
        });
      };
    });
  };
}
async function leave(remove=false){
  await request(remove?'delete':'logout',remove?{confirm:'delete-account'}:{});
  guest();
  notifyOtherTabs();
  location.replace('/');
}
function settings(){
  const box=el('section','mhPanel');
  box.append(el('h3','','Sign-in email'),el('p','',profile.email!),el('p','','Your delivery email is filled in at checkout. You can change it for each purchase.'),link('Privacy policy →','/privacy-policy'));
  const deletion=el('section','mhPanel');
  const controls=el('div','mhTools');
  controls.append(btn('Delete account',()=>confirmAction(controls,'Delete your account and all synced readings? This cannot be undone.','Delete permanently',()=>leave(true)),'mhDanger'));
  deletion.append(el('h3','','Delete account'),el('p','','This signs you out everywhere and removes synced readings, feedback conversations and account links. Browser copies and payment records remain. You can still recover unexpired reports by email.'),controls);
  body.append(box,deletion);
}
async function render(quiet=false,notice=''){
  const v=++version;
  closeJournal();
  clearTimeout(timer);
  const match=location.hash.match(/^#(reports|orders|saved|settings|missing|journal|feedback)(?:\/(today|\d{1,6}))?$/);
  const tab=match?.[1]||'reports';
  const offset=Number(match?.[2])||0;
  hub.classList.toggle('jGuest',tab==='journal' && !signedIn());
  const showJournal=async(member:boolean)=>{
    side.hidden=!member;
    const j=el('section');
    body.replaceChildren(top,j);
    await journal(j,member,names,match?.[2]==='today');
  };
  note.textContent=notice;
  const top=el('div','mhTop');
  top.append(el('h2','',labels[tab]));
  if(tab==='reports')top.append(link('+ New report','/six-card-report','btn'));
  const loading=el('p','','Loading…');loading.setAttribute('role','status');
  if(!quiet)body.replaceChildren(top,loading);
  try{
    if(!signedIn()){
      if(tab==='journal')return await showJournal(false);
      return guest();
    }
    const p=await current();
    if(v!==version)return;
    if(!p.email)return guest();
    profile=p;
    side.hidden=false;
    side.querySelector('.mhAvatar')!.textContent=p.email[0].toUpperCase();
    side.querySelector('.mhEmail')!.textContent=p.email;
    for(const a of side.querySelectorAll<HTMLAnchorElement>('[data-section]')){
      if(a.dataset.section===(tab==='missing'?'reports':tab))a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    }
    const admin=side.querySelector<HTMLAnchorElement>('#fbAdmin')!;
    admin.hidden=true;
    void import('./support-api').then(m=>m.access()).then(a=>{
      if(v===version)admin.hidden=!a.admin
    }).catch(()=>{});
    if(tab==='feedback'){
      const wrap=el('section','fbMine');body.replaceChildren(top,wrap);
      const m=await import('./my-feedback');
      if(v===version)await m.myFeedback(wrap);
      return;
    }
    if(tab==='settings'||tab==='missing'){body.replaceChildren(top);if(tab==='missing')missing();else settings();return;}
    if(tab==='journal')await showJournal(true);
    else if(tab==='saved')await saved(v);
    else await orders(tab,v,offset);
  }catch(e){
    if(v!==version)return;
    issue(e);
    if(v===version)body.replaceChildren(top,btn('Try again',()=>void render(),'btn'));
  }finally{loading.remove();}
}
const signOut=hub.querySelector<HTMLButtonElement>('#signOut')!;
signOut.onclick=()=>{if(discard())void perform(signOut,()=>leave());};
window.addEventListener('rtc-feedback-saved',()=>{if(location.hash==='#feedback')void render()});
window.addEventListener('hashchange',e=>{
  if(!discard()){history.replaceState(null,'',e.oldURL);return;}
  window.scrollTo(0,0);void render();});
window.addEventListener('rtc-account-change',()=>location.reload());
window.addEventListener('pagehide',()=>{guest();body.replaceChildren();});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){clearTimeout(timer);return;}
  if(location.hash.startsWith('#journal') && hub.classList.contains('jGuest')===!signedIn())return;
  if(!signedIn())guest();
  else if(location.hash==='#feedback')return;
  else if(!['#missing','#settings'].includes(location.hash))void render();
});
void render();
