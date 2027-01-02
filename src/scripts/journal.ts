import {decode,encode,entries,localDate,parseDrawDate,todaysCard,type Entry} from '../lib/model';
import type {Deck} from '../lib/content';
import {readingFile} from './reading-files';
import {readingOffer,bindOffer} from './reading-offer';
import {readChoice} from './analytics';
import {active,add,drawKey,enable,guestScope,identity,noteSlot,keys,record,rpc,valid,type CalendarData,type DayCard} from './journal-data';
import {request} from './account';
import '../styles/journal.css';

function event(name:'journal_opened'|'journal_day_viewed'|'daily_note_saved'){
  if(!readChoice())return;
  void fetch('/api/stripe/journal-event',{method:'POST',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',
    headers:{'Content-Type':'application/json'},body:JSON.stringify({event:name})}).catch(()=>{});
}
function el<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls=''){
  const n=document.createElement(tag);n.textContent=text;n.className=cls;return n;
}
function link(text:string,url:string,cls='mhText'){
  const n=el('a',text,cls);n.href=url;return n;
}
const thumbs=new Map<string,string>(JSON.parse(document.querySelector<HTMLElement>('#memberHub')?.dataset.thumbs??'[]'));
function image(key:string,ids:Set<string>,small=false){
  const card=decode(key,ids)!.cards[0];
  const img=el('img','','jFace'+(card.reversed?' jReverse':''));
  img.alt='';img.loading='lazy';img.src=(small && thumbs.get(card.id))||'/cards/'+card.id+'.webp';
  return img;
}
function stamp(day:string){
  return parseDrawDate(day)!.toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'});
}
let dirty=false;
let detach:undefined|(()=>void);
export function discard(){
  if(dirty && !confirm('Discard your unsaved note?'))return false;
  dirty=false;return true;
}
export function closeJournal(){
  detach?.();detach=undefined;dirty=false;
}
window.addEventListener('beforeunload',e=>{
  if(dirty)e.preventDefault();
});
window.addEventListener('pagehide',closeJournal);

export async function journal(root:HTMLElement,member:boolean,names:Map<string,string>,focusToday:boolean){
  const ids=new Set(names.keys());
  const account:CalendarData=member?await rpc('list'):{scope:guestScope,sync:false,items:[]};
  if(!root.isConnected)return;
  const {scope}=account;
  const prefix=identity(scope);
  const noteKey=(item:DayCard)=>noteSlot(scope,item.day,item.key);
  const noteOf=(item:DayCard)=>localStorage.getItem(noteKey(item))||'';
  const first=new Date();first.setDate(1);first.setHours(12,0,0,0);
  const month=new Date(first);
  const remote=new Map(account.items.filter(x=>valid(x,ids)).map(x=>[x.day,x]));
  const device=new Map<string,DayCard>();
  const today=localDate();
  const all=new Map<string,DayCard>();
  let available=true,onlyNotes=false;
  const notice=el('div','','jNotice');notice.setAttribute('role','status');
  const main=el('div','','jMain');
  root.className='journal';
  root.setAttribute('data-clarity-mask','true');
  root.append(notice,main);
  function reload() {
    device.clear();all.clear();
    try{
      for(const k of keys(prefix+'day:')){
        const d=k.slice((prefix+'day:').length);
        const item=record(scope,d,ids);
        if(item)device.set(d,item);
      }
    }catch{available=false;notice.textContent='Browser storage is unavailable. Local notes and calendar changes are disabled.';}
    device.forEach((x,k)=>all.set(k,x));
    remote.forEach((x,k)=>all.set(k,x));
  }
  function button(label:string,fn:()=>unknown,cls='mhText'){
    const b=el('button',label,cls);b.type='button';
    b.onclick=async()=>{
      if(b.disabled)return;
      b.disabled=true;
      if(available)notice.textContent='';
      try{await fn();}catch{
        notice.textContent='Couldn’t save or load this change. Check storage and your connection, then try again.';
        notice.scrollIntoView({block:'nearest'});
      }finally{b.disabled=b.classList.contains("jSave") && !dirty;}
    };
    return b;
  }
  function nameOf(item:DayCard){
    const c=decode(item.key,ids)!.cards[0];
    return names.get(c.id)!+(c.reversed?' · Reversed':' · Upright');
  }
  function clearView(){
    detach?.();detach=undefined;
    main.replaceChildren();
  }
  const recorded=()=>available && active(scope);
  function pending(){
    if(!available)return;
    const card=todaysCard(localStorage,ids,today,drawKey(scope));
    if(!card)return;
    const key=encode(card);
    if(device.get(today)?.key===key || remote.get(today)?.key===key)return;
    return key;
  }
  function keep(key:string,day:string,ref?:string){
    const item=add(scope,day,key,ids,ref);
    if(item.key!==key){notice.textContent='You already have a different local card on this date. It has been kept.';return;}
    reload();return item;
  }
  function hero(){
    const current=pending();
    const box=el('div','','jIntro');
    if(!recorded()&&available&&!account.sync){
      box.append(el('p','Save today’s card and future daily draws in this browser. You can pause anytime.'),
        button('Start my journal',()=>{
          enable(scope,true);
          if(current)keep(current,today);
          calendar();
        },'btn primary'));
    }else if(current){
      box.append(button('Keep today’s card in this browser',()=>{keep(current,today);calendar();},'btn'));
    }
    if(!member)box.append(el('small','Guest journal · Anyone who uses this browser can see guest notes.'));
    if(member && account.sync)box.append(el('small','Card sync on · Notes stay in this browser'));
    if(box.childNodes.length)main.append(box);
  }
  function calendar(){
    if(!discard())return;
    clearView();reload();
    const y=month.getFullYear(),m=month.getMonth();
    const stats=el('div','','jStats');
    const tally=new Map<string,number>();
    let notes=0;
    for(const item of [...all.values(),...Array.from(device.values()).filter(i=>i.key!==all.get(i.day)?.key)]){
      const id=decode(item.key,ids)!.cards[0].id;
      tally.set(id,(tally.get(id)??0)+1);
      if(available && noteOf(item))notes++;
    }
    const common=[...tally].sort((a,b)=>b[1]-a[1]);
    const total=common.reduce((n,[,x])=>n+x,0);
    for(const [label,value] of [['Cards drawn',String(total)],['Journal entries',String(notes)],['Active days',String(all.size)],
      ['Most drawn',!common.length?'—':common[0][1]===common[1]?.[1]?'Tie · '+common[0][1]+' each':names.get(common[0][0])!]]){
      const stat=el('div');stat.append(el('strong',value),el('small',label));stats.append(stat);
    }
    if(total)main.append(stats);
    hero();
    const panel=el('section','','jCalendar');
    const head=el('div','','jMonth');
    const change=(amount:number)=>{month.setMonth(m+amount);calendar();main.querySelector<HTMLElement>('h3')?.focus({preventScroll:true});};
    const back=button('‹',()=>change(-1)),next=button('›',()=>change(1));
    back.setAttribute('aria-label','Previous month');next.setAttribute('aria-label','Next month');
    next.disabled=month>=first;
    const title=el('h3',month.toLocaleDateString('en-US',{month:'long',year:'numeric'}));
    title.tabIndex=-1;
    head.append(back,title,next);
    const grid=el('div','','jGrid');
    for(const d of ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'])grid.append(el('span',d));
    for(let i=0;i<(month.getDay()+6)%7;i++)grid.append(el('i'));
    for(let n=1;n<=new Date(y,m+1,0).getDate();n++){
      const day=localDate(new Date(y,m,n,12)),item=all.get(day);
      const local=device.get(day);
      const alt=local && item && local.key!==item.key?local:undefined;
      const marked=available && item && (noteOf(item)||(alt && noteOf(alt)));
      const visible=item && (!onlyNotes || marked);
      const dayButton=visible?button('',()=>open(onlyNotes && alt && noteOf(alt)?alt:item),'jCell'):el('div','','jCell blank');
      dayButton.append(el('b',String(n)));
      if(today===day)dayButton.setAttribute('aria-current','date');
      if(visible){
        dayButton.setAttribute('aria-label',stamp(day)+' · '+nameOf(item)+(marked?' · Note':'')+(alt?' · Two cards':''));
        dayButton.append(image(item.key,ids,true));
        if(marked) dayButton.classList.add('marked');
        if(alt)dayButton.append(el('small','2','jPair'));
      }
      grid.append(dayButton);
    }
    const tools=el('div','','jTools');
    const filter=button('● With notes',()=>{onlyNotes=!onlyNotes;calendar();});
    filter.setAttribute('aria-pressed',String(onlyNotes));
    tools.append(button('Today',()=>{month.setTime(first.getTime());onlyNotes=false;calendar();}),filter);
    panel.append(head,grid,tools);
    if(onlyNotes && !grid.querySelector('button'))panel.append(el('p','No notes this month.'));
    main.append(panel);
    if(total && !grid.querySelector('button') && !onlyNotes)panel.append(el('p','No cards recorded this month.'));
    const call=el('div','','jBottom');
    call.append(link(all.has(today)||pending()?'View today’s card →':'Draw today’s card →','/daily-tarot','btn primary'));
    main.append(call);
    settings();
  }
  function settings(){
    const details=el('details','','jSettings');
    details.append(el('summary','Storage & sync'));
    if(available){
      details.append(el('p',recorded()?'New daily draws are saved in this browser.':'Automatic browser history is off.'),
        button(recorded()?'Pause local history':'Keep new daily cards',()=>{enable(scope,!recorded());calendar();}),
        button('Import saved daily cards',async()=>{
          const rows:Entry[]=member?(await request<{entries:Entry[]}>('library',{action:'saved'})).entries:entries(localStorage,ids);
          let added=0;
          for(const row of rows){
            if(!row.drawDate || !parseDrawDate(row.drawDate) || !row.key.startsWith('v1.daily.') || all.has(row.drawDate))continue;
            if(keep(row.key,row.drawDate,/^[a-f0-9]{32}$/.test(row.ref)?row.ref:undefined))added++;
          }
          calendar();notice.textContent=added+' dated readings added to this browser. Existing dates were kept.';
        }));
    }
    if(member){
      details.append(el('p','Sync new draws from signed-in devices. Only the date, card and direction are copied. Earlier cards and private notes stay here.'),
        button(account.sync?'Turn off card sync':'Turn on card sync',async()=>{
          const res=await rpc<{sync:boolean}>(account.sync?'disable':'enable',{scope});
          account.sync=res.sync;calendar();
          notice.textContent=account.sync?'Sync enabled for new draws.':'Sync paused. Previously synced cards remain in your account.';
        }));
      if(remote.size)details.append(button('Clear synced calendar',async()=>{
        if(!confirm('Remove synced journal cards on all devices and turn off sync? Browser copies and local notes stay here.'))return;
        await rpc('clear',{scope});account.sync=false;
        remote.clear();calendar();
      },'mhDanger'));
    }
    if(available){
      details.append(button('Delete all local notes',()=>{
        if(!confirm('Delete every note in this journal on this browser?'))return;
        for(const k of keys(prefix+'note:'))localStorage.removeItem(k);
        calendar();
      },'mhDanger'),button('Clear local journal',()=>{
        if(!confirm('Clear this journal and its notes from this browser and stop local history? Today’s draw and account copies stay.'))return;
        for(const k of keys(prefix))if(k!==drawKey(scope))localStorage.removeItem(k);
        calendar();
      },'mhDanger'));
    }
    main.append(details);
  }
  function editor(item:DayCard){
    const panel=el('div','','jNote');
    const key = noteKey(item);
    const field=el('textarea');field.id='jText';field.rows=4;field.maxLength=1000;
    field.placeholder='What stood out today?';field.autocomplete='off';field.spellcheck=false;
    const label=el('label','My private note');label.htmlFor=field.id;
    const lens=localStorage.getItem(key+':focus');
    if(lens && ['general','work','love','money'].includes(lens)) label.textContent+=' · '+lens[0].toUpperCase()+lens.slice(1);
    const status=el('small','This browser only · Leave out sensitive details.');
    status.setAttribute('role','status');
    const count=el('small');
    let saved=noteOf(item);field.value=saved;
    const save=button('Save my note',()=>{
      if(!field.value.trim() || field.value===saved)return;
      if(saved!==noteOf(item) && !confirm('This note changed in another tab. Replace it?'))return;
      const existing=record(scope,item.day,ids);
      if(!existing)add(scope,item.day,item.key,ids,item.ref);
      localStorage.setItem(key,field.value);
      saved=field.value;sync();
      status.textContent='Saved in this browser only.';
      event('daily_note_saved');
    },'btn primary jSave');
    const remove=button('Delete note',()=>{
      if(!confirm('Delete this note from this browser?'))return;
      if(noteOf(item)!==saved){status.textContent='This note changed in another tab. Reopen it before deleting.';return;}
      localStorage.removeItem(key+':focus');localStorage.removeItem(key);field.value=saved='';sync();status.textContent='Note deleted.';
    },'mhDanger');
    function sync(){
      dirty=field.value!==saved;count.textContent=field.value.length+' / 1000';
      remove.hidden=!saved;save.disabled=!dirty || !field.value.trim();
    }
    field.oninput=sync;sync();
    const controls=el('div','','jNoteControls');controls.append(save,remove,count);
    panel.append(label,field,controls,status);
    return panel;
  }
  async function open(item:DayCard,focus=false){
    if(!discard())return;
    clearView();event('journal_day_viewed');
    const reading=decode(item.key,ids)!;
    const c=reading.cards[0],side=c.id+':'+(c.reversed?'reversed':'upright');
    const box=el('article','','jDetail');
    const go=button('← Calendar',()=>{calendar();root.scrollIntoView({block:'start'});});
    const local=device.get(item.day),cloud=remote.get(item.day);
    const synced=cloud?.key===item.key;
    const other = synced ? local : cloud;
    const heading=el('div','','jFocus');
    const text=el('div');
    text.append(el('small',stamp(item.day)+' · '+(synced?'Account':'This browser')),el('h3',names.get(c.id)),el('strong',c.reversed?'Reversed':'Upright'));
    heading.append(image(item.key,ids),text);
    main.append(go,box);
    box.append(heading);
    if(other && other.key!==item.key)box.append(el('p','Two different draws were kept for this date.'),button(synced?'View browser copy →':'View account copy →',()=>open(other)));
    const readingText=el('section');
    box.append(readingText);
    if(available)box.append(editor(item));
    const controls=el('div','','jTools');
    if(!synced && account.sync)controls.append(button('Copy card to account',async()=>{
      if(!discard())return;
      const res=await rpc<{item:DayCard;conflict:boolean}>('add',{day:item.day,key:item.key,scope});
      remote.set(item.day,res.item);reload();await open(item);
    }));
    if(synced)controls.append(button('Remove synced card',async()=>{
      if(!discard()||!confirm('Remove this date from the account calendar on every device? Local copies stay.'))return;
      await rpc('remove',{scope,ref:cloud.ref});remote.delete(item.day);calendar();
    },'mhDanger'));
    if(local?.key===item.key)controls.append(button('Remove local entry',()=>{
      if(!discard()||!confirm('Delete this journal entry and its local note? Today’s draw and synced copies stay.'))return;
      localStorage.removeItem(noteKey(item)+':focus');localStorage.removeItem(noteKey(item));localStorage.removeItem(prefix+'day:'+item.day);calendar();
    },'mhDanger'));
    box.append(controls);
    const purchase=el('div','','jOffer');purchase.id='stage';
    purchase.innerHTML=readingOffer('daily',names.get(c.id)!).panel;
    main.append(purchase);
    detach=bindOffer(purchase,reading,'','daily',item.ref);
    root.scrollIntoView({block:'start'});
    const data=await Promise.all([readingFile('/quick.json').then(r=>r.json() as Promise<Deck>),import('../../content/daily-guide.json')]).catch(()=>null);
    if(!box.isConnected)return;
    if(data){
      const [deck,guides]=data;
      const guide=(guides.default as Record<string,{context:string;evening:string}>)[side];
      readingText.append(el('small',deck.sides[side].keywords.split(', ').join(' · ')),el('h4','Try this today'),el('p',deck.daily[side]),
        el('h4','What it means today'),el('p',deck.sides[side].meaning+' '+guide.context),
        el('h4','Tonight’s reflection'),el('p',guide.evening),
        link('View full meaning →','/tarot-card-meanings/'+c.id));
    }else readingText.append(el('p','Couldn’t load the reading. Your notes are still available.'),button('Try again',()=>open(item)));
    if(focus)box.querySelector('textarea')?.focus();
  }
  reload();
  event('journal_opened');
  if(focusToday && available){
    const key=pending();
    const current=key?keep(key,today):device.get(today)??remote.get(today);
    if(current){await open(current,true);return;}
  }
  calendar();
}
