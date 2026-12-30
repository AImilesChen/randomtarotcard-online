import { endReplay } from './analytics';
import '../styles/account.css';

type Profile = { email: string | null; trusted?: boolean };
export const signedIn = () => document.cookie.split(/;\s*/).includes('__Host-rtc-member=1');
const messages: Record<string,string> = {
  code:'That code is incorrect or expired. Check the email address and code.',
  limit:'Please wait before trying again. You can request a new code after a minute.',
  mail_unavailable:'We couldn’t send the code. Please try again later.',
  email:'Enter a valid delivery email.',
  access:'Please sign in again to continue.',
  challenge:'Your sign-in window expired. Try again.',
  identity:'Google sign-in could not be verified. Please try again.',
  unavailable:'Sign-in is unavailable. You can still buy as a guest.',
};
async function request<T>(path:string, data:Record<string,string>={}):Promise<T>{
  const res=await fetch('/api/stripe/auth/'+path,{method:'POST',headers:{'Content-Type':'application/json'},
    credentials:'same-origin',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',
    body:JSON.stringify(data),signal:AbortSignal.timeout(16000)});
  const body=await res.json();
  if(!res.ok) throw Error(body.error);
  return body;
}

let profile:Promise<Profile>|undefined;
const current = () => profile ??= request<Profile>('me').catch(e=>{profile=undefined;throw e;});
export function fillDeliveryEmail(input:HTMLInputElement){
  if(!signedIn())return;
  const pending=current();
  pending.then(p=>{
    if(pending===profile && signedIn() && p.email && input.isConnected && !input.value && input!==document.activeElement){
      input.value=p.email;
      input.dataset.prefilled='true';
      input.addEventListener('input',()=>delete input.dataset.prefilled,{once:true});
    }
  }).catch(()=>{ /* Email remains editable without profile access. */ });
}

export function setupAccount(){
  const dialog=document.querySelector<HTMLDialogElement>('#accountBox');
  if(!dialog || !document.querySelector('header [data-account]')) return;
  const box=dialog;
  const channel=typeof BroadcastChannel==='function'? new BroadcastChannel('rtc-account'):null;
  let cycle=0;
  let busy=false;
  const trigger=document.querySelector<HTMLButtonElement>('header [data-account]')!;
  const label=trigger.querySelector<HTMLElement>('.accountLabel')!;
  const initial=trigger.querySelector<HTMLElement>('.accountInitial')!;
  function nav(){
    const member=signedIn();
    const text=member?'My Account':'Sign in';
    label.textContent=text;
    trigger.setAttribute('aria-label',member?text:'Sign in with Google');
    if(member)trigger.setAttribute('aria-haspopup','dialog');else trigger.removeAttribute('aria-haspopup');
    trigger.toggleAttribute('data-signed-in',member);
    initial.hidden=true;
    initial.textContent='';
    if(!member)return;
    const pending=current();
    pending.then(p=>{
      if(pending!==profile)return;
      if(!p.email || !signedIn()){
        profile=undefined;
        if(!signedIn())update(false);
        return;
      }
      initial.textContent=p.email[0].toUpperCase();
      initial.hidden=false;
    }).catch(()=>{ /* Keep the user icon when the profile is offline. */ });
  }
  function update(broadcast=true){
    nav();
    for(const input of document.querySelectorAll<HTMLInputElement>('#reportEmail,#deliveryEmail')){
      if(input.dataset.prefilled){input.value='';delete input.dataset.prefilled;}
      fillDeliveryEmail(input);
    }
    window.dispatchEvent(new Event('rtc-account-change'));
    if(broadcast) channel?.postMessage('changed');
  }
  const refresh=()=>{
    profile=undefined;
    if(location.pathname==='/my-reports'){location.reload();return;}
    box.close();
    update(false);
  };
  if(channel) channel.onmessage=refresh;
  window.addEventListener('pageshow',e=>{if(e.persisted) refresh();});
  nav();
  box.onclose=()=>{cycle++;box.replaceChildren();};
  box.oncancel=e=>{if(busy)e.preventDefault();};
  function render(title:string,content:string){
    cycle++;
    box.innerHTML='<button class="acctClose" aria-label="Close" type="button">×</button>'+
      '<div class="acctStar" aria-hidden="true">✦</div><h2 id="accountTitle"></h2>'+content+
      '<div class="acctError" role="alert" hidden></div>';
    box.querySelector('h2')!.textContent=title;
    box.querySelector<HTMLButtonElement>('.acctClose')!.onclick=()=>box.close();
    if(!box.open)box.showModal();
    box.scrollTop=0;
  }
  function button(id:string,fn:()=>void){box.querySelector<HTMLButtonElement>('#'+id)!.onclick=fn;}
  function error(e:unknown){
    const el=box.querySelector<HTMLElement>('.acctError');
    if(!el)return;
    el.hidden=false;
    el.textContent=messages[(e as Error).message]||'We couldn’t complete this step. Please try again.';
  }
  async function run(fn:()=>Promise<void>){
    if(busy)return;
    busy=true;
    const controls=box.querySelectorAll<HTMLInputElement|HTMLButtonElement>('input,button');
    controls.forEach(el=>el.disabled=true);
    try{await fn();}catch(e){error(e);}finally{busy=false;controls.forEach(el=>el.disabled=false);}
  }
  let popup:Window|null=null;
  let watch=0;
  const results=typeof BroadcastChannel==='function'?new BroadcastChannel('rtc-google-result'):null;
  function resetPopup(){
    clearInterval(watch);
    popup=null;
    trigger.removeAttribute('aria-busy');
  }
  function retryLogin(message:string){
    render('Google sign-in',`<p class="acctNotice"></p>
      <button id="retryLogin" class="btn primary">Try again</button>
      <button id="stayGuest" class="acctLink">Continue as a guest</button>`);
    box.querySelector('.acctNotice')!.textContent=message;
    button('stayGuest',()=>box.close());
    button('retryLogin',()=>{box.close();void login();});
  }
  async function finishLogin(){
    if(!popup)return;
    resetPopup();
    profile=undefined;
    try{
      const p=await current();
      if(!p.email || !signedIn())throw Error('access');
      update();
    }catch{retryLogin(messages.identity);}
  }
  if(results) results.onmessage=({data})=>{
    if(!popup)return;
    if(data==='ok')void finishLogin();
    else if(data==='cancel')resetPopup();
    else if(data==='error'){resetPopup();retryLogin(messages.identity);}
  };
  async function login(){
    if(popup&&!popup.closed){popup.focus();return;}
    resetPopup();
    const child=window.open('about:blank','_blank','popup,width=510,height=680');
    if(!child){
      retryLogin('Allow pop-ups for this site to sign in. Your reading is still here.');
      return;
    }
    child.opener=null;
    popup=child;
    trigger.setAttribute('aria-busy','true');
    try{
      child.document.title='Google sign-in';
      child.document.body.textContent='Opening Google…';
      const {url}=await request<{url:string}>('authorize');
      if(popup!==child)return;
      if(child.closed){resetPopup();return;}
      const target=new URL(url);
      if(target.origin!=='https://accounts.google.com'||target.pathname!=='/o/oauth2/v2/auth')throw Error('unavailable');
      child.location.replace(target.href);
      const expires=Date.now()+600000;
      watch=window.setInterval(()=>{
        if(signedIn()){void finishLogin();return;}
        if(Date.now()>expires){resetPopup();return;}
        if(child.closed){
          clearInterval(watch);
          trigger.removeAttribute('aria-busy');
          if(!results)resetPopup();
        }
      },600);
    }catch{
      if(popup!==child)return;
      child.close();
      resetPopup();
      retryLogin(messages.unavailable);
    }
  }
  window.addEventListener('focus',()=>{
    if(popup&&signedIn())void finishLogin();
  });
  window.addEventListener('pagehide',resetPopup);
  function linkOrders(p:Profile){
    render('Link previous orders',`<p>Use the email you paid with. We’ll send a six-digit code to link available guest reports.</p>
      <form id="linkEmail"><label>Delivery email<input required type="email" maxlength="120" autocomplete="email"></label>
      <button type="submit" class="btn primary">Send code</button></form>
      <button class="acctLink" id="backAccount">Back to account</button>`);
    button('backAccount',()=>account(p));
    const form=box.querySelector('form')!;
    const input=form.querySelector('input')!;
    if(!p.trusted)input.value=p.email||'';
    form.onsubmit=e=>{
      e.preventDefault();
      const email=input.value.trim();
      void run(async()=>{
        await request('send',{email});
        render('Check your email',`<p>Enter the code sent to <strong></strong>. It expires in 10 minutes.</p>
          <form><label>Verification code<input required type="text" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code"></label>
          <button type="submit" class="btn primary">Link reports</button></form>
          <button class="acctLink" id="backEmail">Change email or request a new code</button>`);
        box.querySelector('strong')!.textContent=email;
        button('backEmail',()=>linkOrders(p));
        const code=box.querySelector('input')!;
        code.focus();
        box.querySelector('form')!.onsubmit=ev=>{
          ev.preventDefault();
          void run(async()=>{
            const {count}=await request<{count:number}>('link',{email,code:code.value});
            update();
            account(p,count===0?'No new guest reports were found for this address.':count===1?'One report linked.':count+' reports linked.');
          });
        };
      });
    };
  }
  function leave(remove=false){
    void run(async()=>{
      await request(remove?'delete':'logout',remove?{confirm:'delete-account'}:{});
      profile=undefined;
      box.close();
      if(location.pathname==='/my-reports'){
        channel?.postMessage('changed');
        history.replaceState(null,'','/my-reports');
        location.reload();
      }else update();
    });
  }
  function account(p:Profile,notice=''){
    render('My Account',`<p class="acctAddress"></p>
      <p class="acctNotice"></p>
      <a href="/my-reports" class="btn primary" id="openReports">My Reports →</a>
      <button class="btn acctSaved" id="openSaved">Saved Readings <small>This browser</small></button>
      <button class="acctLink" id="linkOrders">Link Previous Orders</button>
      <a href="/my-reports#recover" class="acctLink" id="findOrder">Find My Order</a>
      <button class="acctLink" id="signOut">Sign out</button>
      <details><summary>Account settings</summary>
      <p>Deleting the account signs you out everywhere. Paid reports remain available by email until expiry. To delete a report, open it in My Reports first.</p>
      <button class="acctLink" id="removeAccount">Delete account</button></details>`);
    box.querySelector('.acctAddress')!.textContent=p.email;
    box.querySelector('.acctNotice')!.textContent=notice||(p.trusted?'':'Verify your delivery email to link earlier guest purchases.');
    box.querySelector<HTMLAnchorElement>('#openReports')!.onclick=()=>box.close();
    box.querySelector<HTMLAnchorElement>('#findOrder')!.onclick=()=>box.close();
    button('openSaved',()=>{
      box.close();
      document.querySelector<HTMLButtonElement>('footer [data-action="history"]')?.click();
    });
    button('linkOrders',()=>linkOrders(p));
    button('signOut',()=>leave());
    button('removeAccount',()=>{
      render('Delete your account?',`<p>This removes your sign-in and account links on all devices. It won’t cancel orders or delete payment records.</p>
        <button id="cancelDelete" class="btn primary">Keep account</button>
        <button id="confirmDelete" class="acctLink">Delete my account</button>`);
      button('cancelDelete',()=>account(p,notice));
      button('confirmDelete',()=>leave(true));
    });
  }
  document.addEventListener('click',async e=>{
    const target=(e.target as Element).closest('[data-account],[data-link-orders]');
    if(!target)return;
    endReplay();
    if(!signedIn()) return login();
    render('Your account','<p>Loading…</p>');
    const version=cycle;
    try{
      profile=undefined;
      const p=await current();
      if(version!==cycle)return;
      if(!p.email){update(false);return retryLogin(messages.access);}
      if(target.hasAttribute('data-link-orders'))linkOrders(p);else account(p);
    }catch(e){if(version===cycle)error(e);}
  });
}
