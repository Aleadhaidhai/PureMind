const $=id=>document.getElementById(id), popup=!!$('add'),blocked=!!$('leave');
let data,interval,busy=false;
const names={enabled:'网站保护',words:'关键词过滤',safe:'安全搜索',delay:'冷静期',deny:'黑名单',allow:'白名单'};
function show(d){
  data=d;
  const {prefs:p,week,pending}=d;
  $('days').textContent=d.days;$('hits').textContent=week[6];
  if(blocked)return;
  $('state').textContent=p.enabled?'●  保护已开启':'○  保护已关闭';
  document.querySelector('.hero').classList.toggle('off',!p.enabled);
  for(const key of Object.keys(names)){
    if(!$(key))continue;
    if(typeof p[key]==='boolean')$(key).checked=p[key];
    else $(key).value=Array.isArray(p[key])?p[key].join('\n'):p[key];
    $(key).disabled=!!pending;
  }
  if(popup){
    $('foot').textContent='关闭前冷静期 · '+(p.delay?p.delay+' 分钟':'不等待');
    $('add').disabled=!!pending||!p.enabled;
  }else{
    $('save').disabled=!!pending;
    $('chart').replaceChildren(...week.map((n,i)=>{
      const el=document.createElement('div'),bar=document.createElement('i'),date=new Date();
      date.setDate(date.getDate()+i-6);
      bar.style.height=3+78*n/Math.max(1,...week)+'px';
      el.append(String(n),bar,i===6?'今天':date.getDate()+'日');return el;
    }));
  }
  clearInterval(interval);$('wait').hidden=!pending;
  if(pending){
    const lines=[];
    for(const [k,name] of Object.entries(names)){
      const v=pending.next[k];
      if(Array.isArray(v)){
        const added=v.filter(x=>!p[k].includes(x)),removed=p[k].filter(x=>!v.includes(x));
        if(added.length)lines.push(name+'新增 '+added.join('、'));
        if(removed.length)lines.push(name+'移除 '+removed.join('、'));
      }else if(v!==p[k])lines.push(name+' → '+(k==='delay'?v+' 分钟':v?'开':'关'));
    }
    $('change').textContent=lines.join('\n')+'\n等待期间保持原设置。';
    function tick(){
      const s=Math.max(0,Math.ceil((pending.until-Date.now())/1000));
      $('timer').textContent=s?'冷静期 '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):'现在可以确认更改';
      $('confirm').disabled=s>0;
    }
    tick();interval=setInterval(tick,500);
  }
}
async function send(op,fields={}){
  if(busy)return;
  busy=true;
  try{
    const result=await chrome.runtime.sendMessage({op,...fields});
    if(result.error)throw Error(result.error);
    show(result);
    $('msg').textContent=op==='cancel'?'已取消更改':!result.pending&&['confirm','save'].includes(op)?'设置已保存':'';
  }catch(e){
    if(popup&&data)show(data);
    $('msg').textContent=e.message;
  }finally{busy=false}
}
function save(host){
  if(!data)return;
  const p=data.prefs;
  send('save',{enabled:$('enabled').checked,safe:$('safe').checked,words:$('words').checked,
    allow:popup?p.allow.join('\n'):$('allow').value,
    deny:popup?[...p.deny,host||''].join('\n'):$('deny').value,
    delay:popup?p.delay:Number($('delay').value)});
}
if(blocked){
  $('reason').textContent='已拦截 · '+({image:'本地图片检测',search:'搜索关键词',title:'网页标题',site:'网址规则'}[location.hash.slice(1)]||'域名规则');
  $('leave').onclick=()=>chrome.tabs.update({url:'chrome://newtab/'});
  let start;
  $('breathe').onclick=()=>{
    if(start){finish();return}
    start=Date.now();$('breathe').textContent='结束练习';
    document.querySelector('.sun').classList.add('breathing');
    function tick(){
      const t=Math.floor((Date.now()-start)/1000);
      if(t>=60)return finish();
      $('headline').textContent=t%10<4?'轻轻吸气':'慢慢呼气';
      $('desc').textContent='按舒服的节奏呼吸 · 还剩 '+(60-t)+' 秒';
    }
    tick();interval=setInterval(tick,250);
  };
  function finish(){
    clearInterval(interval);start=null;document.querySelector('.sun').classList.remove('breathing');
    $('headline').textContent='给自己一个新的开始。';$('desc').textContent='现在，去做下一件想做的事吧。';$('breathe').textContent='再练习一分钟';
  }
  send(performance.getEntriesByType('navigation')[0]?.type==='navigate'?'hit':'read');
}else{
  $('cancel').onclick=()=>send('cancel');$('confirm').onclick=()=>send('confirm');
  if(popup){
    $('options').onclick=()=>chrome.runtime.openOptionsPage();
    document.querySelectorAll('input').forEach(el=>el.onchange=()=>save());
    $('add').onclick=async()=>{
      const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
      if(!/^https?:/.test(tab?.url||''))return $('msg').textContent='请在普通网页中使用此功能。';
      const host=new URL(tab.url).hostname;
      if(confirm('将 '+host+' 及其子域名加入黑名单？'))save(host);
    };
  }else $('save').onclick=()=>save();
  send('read');
  chrome.storage.onChanged.addListener((c,a)=>{if(a==='local'&&!busy&&(c.pending||c.prefs))send('read')});
}

