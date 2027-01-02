import { dailyKey, decode, encode, localDate, parseDrawDate, todaysCard, type Reading } from '../lib/model';
import { request } from './account';

export type DayCard = {day:string;key:string;ref:string};
export type CalendarData = {scope:string;sync:boolean;items:DayCard[]};
export const guestScope='guest';
export const rpc = <T>(op:string,fields:Record<string,unknown>={})=>
  request<T>('library',{action:'journal',op,...fields});
export function identity(scope:string){
  if(scope!==guestScope && !/^[a-f0-9]{32}$/.test(scope))throw Error('access');
  return 'rtc:journal:v1:'+scope+':';
}
export function noteSlot(scope:string,day:string,key:string){
  return identity(scope)+'note:'+day+':'+key;
}
export function drawKey(scope:string){
  return scope===guestScope?dailyKey:identity(scope)+'today';
}
export function valid(item:DayCard,ids:Set<string>){
  return item && parseDrawDate(item.day) && /^(?:[a-f0-9]{32}|[a-f0-9]{48})$/.test(item.ref) && decode(item.key,ids)?.spread==='daily';
}
export function record(scope:string,day:string,ids:Set<string>):DayCard|undefined{
  const row=JSON.parse(localStorage.getItem(identity(scope)+'day:'+day)??'null');
  if(row && (!valid(row,ids)||row.day!==day))throw Error('invalid');
  return row??undefined;
}
export function keys(prefix:string){
  return Object.keys(localStorage).filter(k=>k.startsWith(prefix));
}
export function add(scope:string,day:string,key:string,ids:Set<string>,ref=crypto.randomUUID().replaceAll('-','')){
  const prior=record(scope,day,ids);
  if(prior)return prior;
  const item={day,key,ref};
  if(!valid(item,ids))throw Error('invalid');
  localStorage.setItem(identity(scope)+'day:'+day,JSON.stringify(item));
  return item;
}
export function active(scope:string){
  return localStorage.getItem(identity(scope)+'enabled')==='1';
}
export function enable(scope:string,value:boolean){
  localStorage.setItem(identity(scope)+'enabled',value?'1':'0');
}
export function currentCard(scope:string,day:string,ids:Set<string>){
  const current=todaysCard(localStorage,ids,day,drawKey(scope));
  if(current)return current;
  const row=record(scope,day,ids);
  return row?decode(row.key,ids):null;
}
export type DayState = {scope:string;sync:boolean;item?:DayCard};
export async function resolveDay(member:boolean,day:string,ids:Set<string>){
  const profile:DayState=member?await rpc('preferences'):{scope:guestScope,sync:false};
  const info:DayState=profile.sync?await rpc('today',{day,scope:profile.scope}):profile;
  identity(info.scope);
  let local;
  try{local=currentCard(info.scope,day,ids);}catch{return info;}
  if(info.item && valid(info.item,ids) && info.item.day===day && !local){
    try{localStorage.setItem(drawKey(info.scope),JSON.stringify({key:info.item.key,date:day}));}catch{/* Keep the account card in memory. */}
  }
  return info;
}
export async function remember(info:DayState,day:string,reading:Reading,ids:Set<string>){
  const key=encode(reading);
  let failed=false;
  try{if(active(info.scope))add(info.scope,day,key,ids);}catch{failed=true;}
  if(info.sync && day===localDate()){
    const {item}=await rpc<{item:DayCard}>('add',{day,key,scope:info.scope});
    if(item.key!==key){
      add(info.scope,day,key,ids);
      return 'Another card is saved to your account today. Both are available in your journal.';
    }
    info.item=item;
  }
  return failed?'The local journal could not be updated. Check browser storage.':'';
}
