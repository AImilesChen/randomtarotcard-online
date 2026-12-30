import { endReplay } from './analytics';
import '../styles/account.css';

export type Profile = { email: string | null; trusted?: boolean };
export const signedIn = () => document.cookie.split(/;\s*/).includes('__Host-rtc-member=1');
export const messages: Record<string,string> = {
  code:'That code is incorrect or expired. Check the email address and code.',
  limit:'Please wait before trying again. You can request a new code after a minute.',
  mail_unavailable:'We couldn’t send the code. Please try again later.',
  email:'Enter a valid delivery email.',
  access:'Please sign in again to continue.',
  challenge:'Your sign-in window expired. Try again.',
  identity:'Google sign-in could not be verified. Please try again.',
  unavailable:'Sign-in is unavailable. You can still buy as a guest.',
};
export async function request<T>(path:string, data:Record<string,unknown>={}):Promise<T>{
  const res=await fetch('/api/stripe/auth/'+path,{method:'POST',headers:{'Content-Type':'application/json'},
    credentials:'same-origin',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',
    body:JSON.stringify(data),signal:AbortSignal.timeout(16000)});
  const body=await res.json();
  if(!res.ok) throw Error(body.error);
  return body;
}

let profile:Promise<Profile>|undefined;
export const current = () => profile ??= request<Profile>('me').catch(e=>{profile=undefined;throw e;});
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

let channel:BroadcastChannel|null=null;
export function notifyOtherTabs(){channel?.postMessage('changed');}
export function setupAccount(){
  const dialog=document.querySelector<HTMLDialogElement>('#accountBox');
  if(!dialog || !document.querySelector('header [data-account]')) return;
  const box=dialog;
  channel=typeof BroadcastChannel==='function'? new BroadcastChannel('rtc-account'):null;
  const center=location.pathname==='/my-account';
  const trigger=document.querySelector<HTMLButtonElement>('header [data-account]')!;
  const label=trigger.querySelector<HTMLElement>('.accountLabel')!;
  const initial=trigger.querySelector<HTMLElement>('.accountInitial')!;
  function nav(){
    const member=signedIn();
    const text=member?'My Account':'Sign in';
    label.textContent=text;
    trigger.setAttribute('aria-label',text);
    if(member)trigger.removeAttribute('aria-haspopup');else trigger.setAttribute('aria-haspopup','dialog');
    if(center && member)trigger.setAttribute('aria-current','page');else trigger.removeAttribute('aria-current');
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
    if(broadcast) notifyOtherTabs();
  }
  const refresh=()=>{
    profile=undefined;
    if(center||location.pathname==='/my-reports'||location.hash.startsWith('#saved=cloud-')){location.reload();return;}
    box.close();
    update(false);
  };
  if(channel) channel.onmessage=refresh;
  window.addEventListener('pageshow',e=>{if(e.persisted) refresh();});
  nav();
  let timer=0;
  let pendingEmail='',resendAt=0;
  box.onclose=()=>{
    if(box.open)return;
    clearInterval(timer);
    box.replaceChildren();
  };
  function render(title:string,content:string){
    clearInterval(timer);
    box.innerHTML='<button class="acctClose" aria-label="Close" type="button">×</button>'+
      '<div class="acctStar" aria-hidden="true">✦</div><h2 id="accountTitle"></h2>'+content+
      '<div class="acctError" role="alert" hidden></div>';
    box.querySelector('h2')!.textContent=title;
    box.querySelector<HTMLButtonElement>('.acctClose')!.onclick=()=>box.close();
    if(!box.open)box.showModal();
    box.scrollTop=0;
  }
  function button(id:string,fn:()=>void){box.querySelector<HTMLButtonElement>('#'+id)!.onclick=fn;}
  function signIn(edit=false){
    const verifying=!!pendingEmail && !edit && Date.now()<resendAt+9*60_000;
    render(verifying?'Check your email':'Sign in',verifying?`
      <p id="acctDestination">Enter the code sent to <strong></strong>.<br>It expires in 10 minutes.</p>
      <form>
        <label for="loginCode">6-digit code</label>
        <input id="loginCode" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autocomplete="one-time-code" aria-describedby="acctDestination" />
        <button class="btn primary" type="submit">Sign in</button>
      </form>
      <div class="acctActions">
        <button class="acctLink" id="changeEmail">Change email</button>
        <button class="acctLink" id="resendCode">Resend code</button>
      </div>`:`
      <button class="btn" id="googleLogin">Continue with Google</button>
      <div class="acctOr">or</div>
      <form>
        <label for="loginEmail">Email address</label>
        <input id="loginEmail" type="email" required autocomplete="email" maxlength="120" placeholder="you@example.com" autocapitalize="none" spellcheck="false" />
        <button class="btn primary" type="submit">Send sign-in code</button>
      </form>
      <small>No password needed. <a href="/privacy-policy" target="_blank" rel="noopener noreferrer">Privacy policy</a></small>`);
    const form=box.querySelector('form')!;
    const field=form.querySelector('input')!;
    const submit=form.querySelector('button')!;
    const error=box.querySelector<HTMLElement>('.acctError')!;
    form.insertBefore(error,submit);
    const resend=box.querySelector<HTMLButtonElement>('#resendCode');
    function countdown(){
      const seconds=Math.ceil((resendAt-Date.now())/1000);
      if(!resend)return;
      resend.disabled=seconds>0 || field.disabled;
      resend.textContent=seconds>0?'Resend in '+seconds+'s':'Resend code';
      if(seconds<=0)clearInterval(timer);
    }
    async function send(verify:boolean){
      if(field.disabled)return;
      const value=field.value.trim();
      const email=verifying?pendingEmail:value.toLowerCase();
      if(!verifying && email===pendingEmail && Date.now()<resendAt){signIn();return;}
      const label=submit.textContent;
      error.hidden=true;
      for(const el of box.querySelectorAll<HTMLButtonElement>('button:not(.acctClose)'))el.disabled=true;
      field.disabled=true;
      submit.textContent=verify?'Signing in…':'Sending code…';
      try{
        if(verify){
          const p=await request<Profile>('email/verify',{email,code:value});
          if(!p.email || !signedIn())throw Error('access');
          pendingEmail='';
          profile=Promise.resolve(p);
          box.close();
          update();
        }else{
          await request('email/send',{email});
          pendingEmail=email;
          resendAt=Date.now()+60000;
          if(box.open && form.isConnected)signIn();
        }
      }catch(e){
        if(!box.open || !form.isConnected)return;
        const reason=e instanceof Error?e.message:'';
        error.textContent=reason==='email'?'Enter a valid email address.':
          reason==='limit'?'Please wait before requesting another code. Check your inbox for the last one.':
          messages[reason] || 'Couldn’t connect. Please try again.';
        error.hidden=false;
        for(const el of box.querySelectorAll<HTMLButtonElement>('button'))el.disabled=false;
        field.disabled=false;
        submit.textContent=label;
        countdown();
        field.focus();
        field.select();
      }
    }
    form.onsubmit=e=>{e.preventDefault();void send(verifying);};
    if(verifying){
      box.querySelector('strong')!.textContent=pendingEmail;
      button('changeEmail',()=>signIn(true));
      button('resendCode',()=>void send(false));
      timer=window.setInterval(countdown,1000);
      countdown();
      field.focus();
    }else{
      if(edit)field.value=pendingEmail;
      button('googleLogin',()=>{box.close();void login();});
      if(edit || matchMedia('(pointer:fine)').matches)field.focus();
    }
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
      <button id="useEmail" class="acctLink">Use email instead</button>
      <button id="stayGuest" class="acctLink">Continue as a guest</button>`);
    box.querySelector('.acctNotice')!.textContent=message;
    button('stayGuest',()=>box.close());
    button('useEmail',()=>signIn(true));
    button('retryLogin',()=>{box.close();void login();});
  }
  async function finishLogin(){
    if(!popup)return;
    resetPopup();
    profile=undefined;
    try{
      const p=await current();
      if(!p.email || !signedIn())throw Error('access');
      pendingEmail='';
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
  document.addEventListener('click',e=>{
    const target=(e.target as Element).closest('[data-account]');
    if(!target)return;
    endReplay();
    if(!signedIn()){
      if(popup && !popup.closed){popup.focus();return;}
      resetPopup();
      return signIn();
    }
    location.assign('/my-account');
  });
}
