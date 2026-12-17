const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const root='https://test.invalid/tasca/',handlers={},data=new Map()
let online=true
const self={registration:{scope:root},addEventListener:(type,f)=>handlers[type]=f,clients:{claim:async()=>{}},skipWaiting:async()=>{}}
const caches={keys:async()=>[],open:async()=>({match:async k=>data.get(k)?.clone(),put:async(k,v)=>data.set(k,v)})}
const fetch=async url=>{
 if(!online)throw Error('offline')
 return new Response(fs.readFileSync('docs/'+(url.slice(root.length)||'index.html')))
}
vm.runInNewContext(fs.readFileSync('docs/sw.js','utf8'),{self,URL,caches,fetch})
async function run(){
 for(const event of ['install','activate'])await new Promise((resolve,reject)=>handlers[event]({waitUntil:p=>p.then(resolve,reject)}))
 online=false
 for(const url of [...data.keys(),root+'?code=111',root+'index.html']){
 const res=await new Promise((resolve,reject)=>handlers.fetch({request:{method:'GET',url},respondWith:p=>p.then(resolve,reject)}))
 assert((await res.arrayBuffer()).byteLength)
 }
 console.log(data.size,'assets available with network disabled in simulation')
}
run()
