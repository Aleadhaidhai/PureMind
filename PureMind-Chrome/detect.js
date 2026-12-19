function exempt(host,list){
  return list.some(x=>host===x||host.endsWith('.'+x));
}
function detect(url,title,p){
  const u=new URL(url);
  if(!p.enabled||exempt(u.hostname.replace(/\.$/,''),p.allow))return '';
  if(exempt(u.hostname.replace(/\.$/,''),p.deny))return 'site';
  if(!p.words)return '';
  const hit=s=>/(色情视频|色情网站|成人影片|成人视频|成人网站|黄色网站|成人直播|无码影片|色情直播|\b(?:porn(?:hub|ography|videos?)?|hentai|xvideos|xnxx|sex videos?|adult videos?)\b)/i.test(s.normalize('NFKC'));
  if(['q','wd','word','query','keyword','search_query','search'].some(k=>u.searchParams.getAll(k).some(hit)))return 'search';
  try{if(hit(decodeURIComponent(u.pathname).replace(/[-_]/g,' ')))return 'site'}catch{}
  return hit(title)?'title':'';
}
