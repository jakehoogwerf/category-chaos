import "jsr:@supabase/functions-js/edge-runtime.d.ts";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS"};
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response(null,{headers:cors});
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 try{
 const url=Deno.env.get("SUPABASE_URL")!, key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
 const token=req.headers.get("Authorization");
 if(!token?.startsWith("Bearer "))return reply({error:"Authentication required"},401);
 const auth=await fetch(url+"/auth/v1/user",{headers:{apikey:key,Authorization:token}});
 if(!auth.ok)return reply({error:"Invalid session"},401);
 const user=await auth.json();
 if(!user.id)return reply({error:"Invalid session"},401);
 const raw=await req.text(); if(raw.length>4096)return reply({error:"Request too large"},413);
 const body=JSON.parse(raw); const action=body.action;
 if(!["create","join","state"].includes(action))return reply({error:"Invalid action"},400);
 const payload=body.payload;
 if(!payload||typeof payload!=="object"||Array.isArray(payload))return reply({error:"Invalid payload"},400);
 if(action==="join"&&(!/^\d{6}$/.test(payload.pin)||typeof payload.nickname!=="string"||payload.nickname.length>24))return reply({error:"Invalid PIN or nickname"},400);
 if(action==="state"&&!/^[0-9a-f-]{36}$/i.test(payload.room_id))return reply({error:"Invalid room"},400);
 const bucket=["join","create","state","answer"].includes(action)?action:"control";
const limit=await fetch(url+"/rest/v1/rpc/chaos_rate_limit",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({actor_id:user.id,bucket_name:bucket})});
if(!limit.ok)return reply({error:"Service temporarily unavailable"},503);
if(await limit.json()!==true)return reply({error:"Too many requests. Try again shortly."},429);
const result=await fetch(url+"/rest/v1/rpc/chaos_lobby",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({actor:user.id,action,payload})});
 const data=await result.json();
 if(!result.ok){const allowed=["Room limit reached","Room unavailable","Game already started","Room full","Invalid nickname","Nickname taken","Could not allocate PIN"];return reply({error:allowed.includes(data.message)?data.message:"Unable to complete request"},400);}
 return reply(data);
 }catch{return reply({error:"Unable to complete request"},400);}
});