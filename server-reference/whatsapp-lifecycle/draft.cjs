'use strict';
// Server-only, human-reviewed INTERNAL suggestions. Never send model text to WhatsApp.
const TOPICS=['account_access','first_task','setup_help','billing_status','human_support'];
const SCHEMA={type:'object',properties:{
  topic:{type:'string',enum:TOPICS}, note:{type:'string'}
},required:['topic','note'],additionalProperties:false};
function validate(x) {
  if(!x || Object.keys(x).length!==2 || !TOPICS.includes(x.topic) ||
    typeof x.note!=='string' || x.note.length>240 || !x.note.trim()) throw Error('invalid draft');
  return {topic:x.topic,note:x.note.trim()};
}
// Pass only a coarse event type, not phone numbers, payment details or message content.
async function suggest({provider,apiKey,model,eventType,fetchImpl=fetch}) {
  if(!['signup','paid_activated','renewal_due','payment_failed'].includes(eventType)) throw Error('invalid event type');
  if(!apiKey || !model) throw Error('server configuration required');
  const prompt='Create an internal operator note for this lifecycle event: '+eventType+
    '. Choose a relevant topic and write one concise, factual suggestion. Do not invent account details.';
  let url,headers,body;
  if(provider==='openai') {
    url='https://api.openai.com/v1/responses';
    headers={'Authorization':'Bearer '+apiKey,'Content-Type':'application/json'};
    body={model,input:prompt,max_output_tokens:180,text:{format:{type:'json_schema',name:'operator_note',strict:true,schema:SCHEMA}}};
  } else if(provider==='gemini') {
    if(!/^[a-zA-Z0-9._-]+$/.test(model)) throw Error('invalid model');
    url='https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent';
    headers={'x-goog-api-key':apiKey,'Content-Type':'application/json'};
    body={contents:[{role:'user',parts:[{text:prompt}]}],generationConfig:{maxOutputTokens:180,responseMimeType:'application/json',responseJsonSchema:SCHEMA}};
  } else throw Error('unsupported provider');
  const res=await fetchImpl(url,{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
  if(!res.ok) throw Error('draft provider failed: '+res.status);
  const data=await res.json();
  const raw=provider==='openai'
    ? (data.output??[]).flatMap(o=>o.content??[]).filter(c=>c.type==='output_text').map(c=>c.text).join('')
    : (data.candidates?.[0]?.content?.parts??[]).map(p=>p.text??'').join('');
  return validate(JSON.parse(raw));
}
module.exports={suggest,validate,SCHEMA};
