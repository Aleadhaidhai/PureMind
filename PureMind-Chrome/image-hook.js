// Optional local detector contract: register a factory receiving onMatch.
// It must return a cleanup function to disconnect observers and release resources.
let imageFactory=null,stopImages=null;
function registerImageDetector(factory){
  imageFactory=factory;
  refreshImages();
}
function refreshImages(){
  stopImages?.();stopImages=null;
  if(!imageFactory||!prefs?.enabled||exempt(location.hostname,prefs.allow))return;
  stopImages=imageFactory(()=>{
    if(prefs?.enabled&&!exempt(location.hostname,prefs.allow))redirect('image');
  });
}
