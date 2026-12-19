importScripts('detect.js');
const store=chrome.storage.local,dnr=chrome.declarativeNetRequest;
const defaults={enabled:true,words:true,safe:true,delay:5,allow:[],deny:[]};
const google=['google.com','google.com.hk','google.com.tw','google.co.jp','google.co.uk','google.com.sg','google.ca','google.de','google.fr','google.com.au','google.co.in'];
function rules(p){
  const r=[];
  function add(priority,action,condition){
    r.push({id:r.length+1,priority,action,condition:{resourceTypes:['main_frame'],...condition}});
  }
  if(!p.enabled)add(100,{type:'allow'},{urlFilter:'*'});
  else{
    if(p.allow.length)add(50,{type:'allow'},{requestDomains:p.allow});
    if(p.deny.length)add(30,{type:'redirect',redirect:{extensionPath:'/blocked.html'}},{requestDomains:p.deny});
    if(p.safe)add(20,{type:'redirect',redirect:{transform:{queryTransform:{addOrReplaceParams:[{key:'safe',value:'active'}]}}}},
      {requestDomains:google,regexFilter:'^https?://(www[.])?google[.][a-z.]+/(search|images|webhp)([?]|$)'});
  }
  return r;
}
async function sync(p){
  const old=await dnr.getDynamicRules();
  await dnr.updateDynamicRules({removeRuleIds:old.map(r=>r.id),addRules:rules(p)});
  await chrome.action.setBadgeText({text:p.enabled?'':'停'});
}
function normalize(lines){
  const values=lines.split(/[\s,，]+/).filter(Boolean).map(s=>{
    if(!/^[\p{L}\p{N}.-]+$/u.test(s))throw Error('只填写域名，不含协议、路径和通配符。');
    const h=new URL('https://'+s).hostname.replace(/\.$/,'');
    if(h.length>253||!/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]+$/.test(h))throw Error('无效域名：'+s);
    return h;
  });
  if(values.length>500)throw Error('每个列表最多 500 项。');
  return [...new Set(values)];
}
function day(){const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000}
async function handle(m,sender){
  const data=await store.get(null),p=data.prefs||defaults,today=day();
  let {pending=null,counts={},start=today}=data;
  if(m.op==='init'||!data.prefs){
    await sync(p);
    await store.set({prefs:p,start});
  }
  if(m.op==='hit'&&p.enabled&&sender.url?.split('#')[0]===chrome.runtime.getURL('blocked.html')){
    counts[today]=(counts[today]||0)+1;
    for(const key in counts)if(Number(key)<today-29)delete counts[key];
    await store.set({counts});
  }
  if(m.op==='cancel'){await store.remove('pending');pending=null}
  let next;
  if(m.op==='save'){
    if(pending)throw Error('请先取消或确认正在等待的更改。');
    const {enabled,words,safe,delay}=m;
    if(![enabled,words,safe].every(v=>typeof v==='boolean')||![0,5,15,30].includes(delay))throw Error('设置不合法');
    next={enabled,words,safe,delay,allow:normalize(m.allow),deny:normalize(m.deny)};
    if(next.deny.some(h=>exempt(h,next.allow)))throw Error('白名单已覆盖黑名单中的域名，请移除冲突项。');
    const weaker=!enabled||(p.words&&!words)||(p.safe&&!safe)||delay<p.delay||
      next.allow.some(h=>!p.allow.includes(h))||p.deny.some(h=>!next.deny.includes(h));
    if(p.enabled&&p.delay&&weaker){
      pending={next,until:Date.now()+p.delay*60000};
      await store.set({pending});next=null;
    }
  }
  if(m.op==='confirm'){
    if(!pending||Date.now()<pending.until)throw Error('冷静期尚未结束');
    next=pending.next;
  }
  if(next){
    if(next.enabled&&!p.enabled)start=today;
    try{await sync(next);await store.set({prefs:next,start,pending:null})}
    catch(e){await sync(p);throw e}
    pending=null;
  }
  const prefs=next||p;
  return {prefs,pending,days:prefs.enabled?Math.max(1,today-start+1):0,week:Array.from({length:7},(_,i)=>counts[today-6+i]||0)};
}
// A single writer prevents two tabs from losing increments or overwriting a pending change.
let tail=Promise.resolve();
function queue(m,s){const job=tail.then(()=>handle(m,s));tail=job.catch(()=>{});return job}
chrome.runtime.onInstalled.addListener(()=>queue({op:'init'}));
chrome.runtime.onStartup.addListener(()=>queue({op:'init'}));
chrome.runtime.onMessage.addListener((m,s,reply)=>{
  if(!s.url?.startsWith(chrome.runtime.getURL('')))return;
  queue(m,s).then(reply,e=>reply({error:e.message}));return true;
});
