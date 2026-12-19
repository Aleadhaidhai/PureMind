// Rebuild with node build.cjs. HaGeZi NSFW snapshot, GPL-3.0, grouped and converted for Chrome.
const fs=require('fs');
const list=fs.readFileSync(__dirname+'/domains.txt','utf8').split(/\r?\n/).filter(x=>x&&!x.startsWith('#'));
const rules=[];
for(let i=0;i<list.length;i+=500)rules.push({id:rules.length+1,priority:10,action:{type:'redirect',redirect:{extensionPath:'/blocked.html'}},condition:{requestDomains:list.slice(i,i+500),resourceTypes:['main_frame']}});
fs.writeFileSync(__dirname+'/rules.json',JSON.stringify(rules));
console.log(list.length,rules.length);
