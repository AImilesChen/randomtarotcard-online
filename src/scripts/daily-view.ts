import type { Deck } from '../lib/content';
import type { SingleGuide } from '../lib/one-card';
import { dailyDepth, modes, type Mode, type DailyDepth } from '../lib/daily-depth';
import { add, noteSlot, record, type DayState } from './journal-data';

export function layout(face:string,name:string,orientation:string,date:string,more:string,temporary:boolean) {
  return `<div class="dayReading todayHero" data-clarity-mask="true">
    <button class="dayZoom" type="button" data-action="answer-zoom" aria-label="Enlarge ${name}, ${orientation}">${face}</button>
    <div class="dayName"><time>${date}</time><h1>${name}</h1><span class="badge">${orientation}</span></div>
    <div class="dayText">
      <div class="daySwitch"></div>
      <div role="status"><p data-copy="headline"></p></div>
      <p data-copy="opening"></p>
      <section class="dayAction"><h2>Try this today</h2><p data-copy="action"></p></section>
      <div class="nextDraw">${temporary?'Temporary card':'New card at local midnight'}<a class="separateDraw" href="/">Draw a random card →</a></div>
    </div>
  </div>
  <article class="dayInsight" data-clarity-mask="true">
    <details class="dayAsk"><summary></summary>
      <textarea id="dailyPrompt" maxlength="300" autocomplete="off" rows="2" spellcheck="false" aria-label="Your question for today"></textarea>
      <small>Your question stays here. The focus you choose shapes the reading.</small>
    </details>
    <h2 data-copy="title"></h2>
    <p data-copy="scene"></p><p data-copy="caution"></p>
    <h2>Reading the image</h2>
    <p data-copy="story"></p>
    <details><summary data-copy="study"></summary><p data-copy="observation"></p>${more}</details>
    <h2>A small experiment</h2>
    <p data-copy="setup"></p><p data-copy="experiment"></p><p data-copy="practice"></p>
    <blockquote data-copy="question"></blockquote>
    <section id="tonight">
      <h2>Tonight’s reflection</h2>
      <p data-copy="detail"></p>
      <p data-copy="evening"></p>
      <p data-copy="reflection"></p>
      <label for="dayNote">My private note</label>
      <textarea id="dayNote" rows="3" maxlength="1000" autocomplete="off" spellcheck="false" placeholder="What stood out today?" aria-describedby="dayLocal"></textarea>
      <small id="dayLocal" role="status">Saved only in this browser. Leave out sensitive details.</small>
      <div class="dayJournal"><button type="button" class="btn primary daySave" disabled>Save to Journal</button>
      <button type="button" class="dayDelete" hidden>Delete note</button><a href="/my-account#journal/today">My Tarot Journal →</a></div>
    </section>
  </article>`;
}

export function bind(stage:HTMLElement,setup:HTMLElement,deck:Deck,single:SingleGuide,side:string,
  question:string,info:DayState,day:string,key:string,ids:Set<string>,restore:boolean) {
  const find=<T extends HTMLElement=HTMLElement>(s:string)=>stage.querySelector<T>(s)!;
  const slot=noteSlot(info.scope,day,key);
  const field=find<HTMLTextAreaElement>('#dayNote');
  const prompt=find<HTMLTextAreaElement>('#dailyPrompt');
  const save=find<HTMLButtonElement>('.daySave');
  const remove=find<HTMLButtonElement>('.dayDelete');
  const status=find('#dayLocal');
  const summary=find('.dayAsk summary');
  const syncQuestion=()=>{summary.textContent=prompt.value.trim()?'Your question · '+prompt.value.trim():'Add a question for today';};
  prompt.value=question;
  prompt.oninput=syncQuestion;
  syncQuestion();
  find('.daySwitch').append(setup.querySelector('.dayModes')!.cloneNode(true));
  const buttons=stage.querySelectorAll<HTMLButtonElement>('[data-lens]');
  let selected:Mode='general';
  let saved='',focus='';
  try {
    saved=localStorage.getItem(slot)||'';
    focus=saved && (localStorage.getItem(slot+':focus')||'');
  } catch {
    field.disabled=true;
    status.textContent='Allow browser storage to keep a journal here.';
  }
  field.value=saved;
  function sync(){
    save.disabled=!field.value.trim() || (saved===field.value && selected===focus);
    remove.hidden=!saved;
  }
  function show(mode:Mode){
    selected=mode;
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lens===mode)));
    const copy=dailyDepth(side,mode,deck,single);
    stage.querySelectorAll<HTMLElement>('[data-copy]').forEach(node=>{
      const text=copy[node.dataset.copy as keyof DailyDepth];
      node.textContent=text;
      node.hidden=!text;
    });
    sync();
  }
  buttons.forEach(b=>b.onclick=()=>show(b.dataset.lens as Mode));
  const initial=restore && focus ? focus : find('[data-lens][aria-pressed="true"]').dataset.lens;
  show(modes.find(mode=>mode===initial)??'general');
  field.oninput=()=>{sync();status.textContent=field.value===saved?'This browser only.':'Unsaved changes · This browser only.';};
  function conflict(){
    if ((localStorage.getItem(slot)||'')===saved && (localStorage.getItem(slot+':focus')||'')===focus) return false;
    status.textContent='This note changed in another tab. Copy your changes and reload first.';
    return true;
  }
  save.onclick=()=>{
    try {
      if(conflict() || save.disabled)return;
      const existing=record(info.scope,day,ids);
      const remote=info.item?.key===key ? info.item : undefined;
      if(existing && existing.key!==key && !remote){
        status.textContent='Another card is saved today. Open My Tarot Journal to review it.';
        return;
      }
      const item=remote ?? existing ?? add(info.scope,day,key,ids);
      localStorage.setItem(slot,field.value);
      saved=field.value;
      localStorage.setItem(slot+':focus',selected);
      focus=selected;
      const form=stage.querySelector<HTMLFormElement>('#reportCheckout');
      if(form)form.dataset.savedRef=item.ref;
      status.textContent='Saved in this browser only.';
      sync();
    } catch {status.textContent='Couldn’t save everything. Copy your note before leaving.';}
  };
  remove.onclick=()=>{
    try {
      if(!confirm('Delete this private note from this browser?') || conflict())return;
      localStorage.removeItem(slot+':focus');
      localStorage.removeItem(slot);
      field.value=saved=focus='';
      status.textContent='Note deleted. Your card stays in the journal.';
      sync();
    } catch {status.textContent='Unable to delete the note. Check your browser storage.';}
  };
  function warn(e:BeforeUnloadEvent){
    if(saved!==field.value){e.preventDefault();}
  }
  window.addEventListener('beforeunload',warn);
  return ()=>{
    window.removeEventListener('beforeunload',warn);
    field.value=prompt.value=summary.textContent='';
  };
}
