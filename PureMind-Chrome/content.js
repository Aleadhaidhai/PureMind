// Future local image detector can call redirect('image') after checking preferences.
let prefs,redirecting=false;
function redirect(reason){
  if(redirecting||!chrome.runtime?.id)return;
  redirecting=true;
  location.replace(chrome.runtime.getURL('blocked.html')+'#'+reason);
}
function check(){
  if(!prefs||redirecting)return;
  const reason=detect(location.href,document.title,prefs);
  if(reason)redirect(reason);
}
chrome.storage.local.get('prefs').then(x=>{prefs=x.prefs;check();refreshImages()});
chrome.storage.onChanged.addListener((c,area)=>{if(area==='local'&&c.prefs){prefs=c.prefs.newValue;check();refreshImages()}});
function observe(){
  if(document.head)new MutationObserver(check).observe(document.head,{childList:true,subtree:true,characterData:true});
  check();
}
document.addEventListener('DOMContentLoaded',observe,{once:true});
window.addEventListener('pageshow',check);
window.navigation?.addEventListener('currententrychange',check);

