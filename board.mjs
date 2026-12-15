import { DurableObject } from "cloudflare:workers";

const origins = ["https://ratassgames.site","https://www.ratassgames.site"];
export default {
  async fetch(req,env) {
    const origin=req.headers.get("Origin");
    if (!origins.includes(origin)) return new Response(null,{status:403});
    const headers={"Access-Control-Allow-Origin":origin,"Vary":"Origin","Cache-Control":"no-store",
      "Access-Control-Allow-Headers":"Content-Type, Authorization","Access-Control-Allow-Methods":"GET, POST, DELETE"};
    const reply=(status,data=null)=>new Response(JSON.stringify(data),{status,headers:{...headers,"Content-Type":"application/json"}});
    if(req.method==="OPTIONS") return new Response(null,{headers});
    try {
    const room=env.BOARD.get(env.BOARD.idFromName("ratass"));
    if(req.method==="GET") return reply(200,await room.latest());
    if(req.method==="DELETE"){
      const id=new URL(req.url).pathname.slice(1);
      if(!env.MODERATOR || req.headers.get("Authorization")!=="Bearer "+env.MODERATOR || !/^m\d{13}$/.test(id)) return reply(403);
      await room.remove(id);
      return reply(200);
    }
    if(req.method!=="POST" || req.headers.get("Content-Type")!=="application/json") return reply(400);
    if(Number(req.headers.get("Content-Length"))>6000) return reply(413);
    const reader=req.body?.getReader();
    if(!reader)return reply(400);
    const decoder=new TextDecoder();
    let raw="",size=0;
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>6000){reader.cancel();return reply(413)}
      raw+=decoder.decode(value,{stream:true});
    }
    let data;
    try{data=JSON.parse(raw+decoder.decode())}catch{return reply(400)}
    const name=typeof data?.name==="string"?data.name.trim():"";
    const body=typeof data?.body==="string"?data.body.trim():"";
    if(!body || body.length>800 || name.length>30 || data.website || /https?:|www\.|[\u202a-\u202e\u2066-\u2069]/i.test(name+body)) return reply(400);
    const bytes=new TextEncoder().encode(Math.floor(Date.now()/86400000)+":"+req.headers.get("CF-Connecting-IP"));
    const key=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))).join("-");
    return reply(await room.addMessage(key,name,body));
    } catch(err){console.error("board error",err.message);return reply(503)}
  }
};
export class Board extends DurableObject {
  async latest(){return [...(await this.ctx.storage.list({prefix:"m",reverse:true,limit:50})).values()]}
  async remove(id){await this.ctx.storage.delete(id)}
  async addMessage(key,name,body){
    const db=this.ctx.storage;
    return db.transactionSync(()=>{
      const tx=db.kv;
      const now=Date.now(), recent=(tx.get("recent")||[]).filter(x=>now-x.t<60000);
      if(recent.length>=20 || recent.some(x=>x.key===key)) return 429;
      const id="m"+now;
      if(tx.get(id)) return 429;
      tx.put("recent",[...recent,{key,t:now}]);
      tx.put(id,{id,name,body,time:now});
      const old=new Map(tx.list({prefix:"m",reverse:true,limit:101}));
      if(old.size>100) tx.delete([...old.keys()].pop());
      return 201;
    });
  }
}