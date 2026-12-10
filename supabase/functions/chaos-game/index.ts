const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS"};
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
const uuid=(v:unknown)=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
Deno.serve(async(req)=>{
if(req.method==="OPTIONS")return new Response(null,{headers:cors});
if(req.method!=="POST")return reply({error:"Method not allowed"},405);
try{
const url=Deno.env.get("SUPABASE_URL")!,key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,token=req.headers.get("Authorization");
if(!token?.startsWith("Bearer "))return reply({error:"Authentication required"},401);
const auth=await fetch(url+"/auth/v1/user",{headers:{apikey:key,Authorization:token}});
if(!auth.ok)return reply({error:"Invalid session"},401);
const user=await auth.json();if(!uuid(user.id))return reply({error:"Invalid session"},401);
const raw=await req.text();if(raw.length>8192)return reply({error:"Request too large"},413);
const {action,payload}=JSON.parse(raw);
if(!["start","show_start","answer","review","close_question","judge","judge_group","score","state","assign","display","advance"].includes(action)||!payload||!uuid(payload.room_id))return reply({error:"Invalid request"},400);
if(action==="close_question"&&!uuid(payload.round_id))return reply({error:"Invalid question"},400);
if(action==="answer"&&(!uuid(payload.category_id)||typeof payload.answer!=="string"||payload.answer.length>120))return reply({error:"Invalid answer"},400);
if((action==="judge"||action==="judge_group")&&(!uuid(payload.answer_id)||!["accepted","rejected"].includes(payload.verdict)))return reply({error:"Invalid verdict"},400);
if((action==="start"||action==="show_start")&&(!Array.isArray(payload.categories)||(action==="show_start"?payload.categories.length!==1:payload.categories.length<3)||payload.categories.length>12||payload.categories.some((x:unknown)=>typeof x!=="string"||!x.trim()||x.length>100)))return reply({error:"Invalid categories"},400);
if(action==="score"&&(payload.bonus_id!=null&&!uuid(payload.bonus_id)||payload.feature_ids!=null&&(!Array.isArray(payload.feature_ids)||payload.feature_ids.length>3||payload.feature_ids.some((id:unknown)=>!uuid(id)))))return reply({error:"Invalid highlights or bonus"},400);
if(action==="advance"&&payload.expected_position!==undefined&&(!Number.isInteger(payload.expected_position)||payload.expected_position<1||payload.expected_position>12))return reply({error:"Invalid reveal position"},400);
const bucket=["join","create","state","answer"].includes(action)?action:action==="display"?"state":"control";
const limit=await fetch(url+"/rest/v1/rpc/chaos_rate_limit",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({actor_id:user.id,bucket_name:bucket})});
if(!limit.ok)return reply({error:"Service temporarily unavailable"},503);
if(await limit.json()!==true)return reply({error:"Too many requests. Try again shortly."},429);
if(action==="assign"&&(!Number.isInteger(payload.team_count)||payload.team_count<2||payload.team_count>10))return reply({error:"Invalid team count"},400);
if(action==="assign"){
const assigned=await fetch(url+"/rest/v1/rpc/chaos_assign_teams",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({actor:user.id,room:payload.room_id,team_count:payload.team_count})});
if(!assigned.ok)return reply({error:"Cannot assign teams"},400);
}
const result=await fetch(url+"/rest/v1/rpc/chaos_game",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({actor:user.id,action:action==="assign"?"state":action,payload})});
const data=await result.json();
if(!result.ok){const allowed=["Room unavailable","Cannot start","Game complete","Invalid categories","Round closed","Invalid answer","Invalid category","Cannot review","Cannot judge","Review incomplete","Cannot advance","Answer changed by teammate","Assign all players to teams","No players","Use question start","Invalid bonus","Invalid highlights","Teacher password required for custom categories"];return reply({error:allowed.includes(data.message)?data.message:"Unable to complete request"},400);}
return reply(data);
}catch{return reply({error:"Unable to complete request"},400);}
});