'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Outbox,plan}=require('./outbox.cjs');
const {suggest,validate}=require('./draft.cjs');
const T=1760000000000, DAY=86400000;
const templates=Object.fromEntries(['signup_created','onboarding_day1','onboarding_day3','paid_activated','renewal_due','payment_failed'].map(k=>
 [k,{name:k,language:'en_US',approved:true,category:k.startsWith('onboarding_')?'marketing':'utility'}]));
const event=(type='signup',id='ev1',occurredAt=T)=>({type,id,occurredAt,userId:'u1'});
function box(){const b=new Outbox();b.contact('u1',{phone:'+919999999999',whatsapp:true,marketing:true,consentRef:'consent-test'});return b;}
test('signup schedules three steps, replay is idempotent',()=>{
 const b=box();assert.equal(b.ingest(event()),3);assert.equal(b.ingest(event()),0);
 assert.throws(()=>b.ingest(event('payment_failed','ev1')));
 assert.equal(b.preview(T,templates).length,1);
 assert.equal(b.preview(T+DAY,templates).length,2);
 assert.equal(b.preview(T+3*DAY,templates).filter(x=>x.kind==='onboarding_day3')[0].decision,'ready');b.close();
});
test('no consent, missing approval and category mismatch hold',()=>{
 const b=new Outbox();b.ingest(event());assert.equal(b.preview(T,templates)[0].reason,'no_whatsapp_consent');
 b.contact('u1',{phone:'+919999999999',whatsapp:true,consentRef:'ref'});
 assert.equal(b.preview(T,{})[0].reason,'template_not_approved');
 assert.equal(b.preview(T+DAY,templates).find(x=>x.kind==='onboarding_day1').reason,'no_marketing_consent');
 assert.equal(b.preview(T,{signup_created:{...templates.signup_created,category:'marketing'}})[0].reason,'template_not_approved');b.close();
});
test('opt-out persists across contact updates',()=>{
 const b=box();b.ingest(event());b.optOut('u1');
 b.contact('u1',{phone:'+919999999999',whatsapp:true,marketing:true,consentRef:'ref'});
 assert.equal(b.preview(T,templates)[0].reason,'no_whatsapp_consent');b.close();
});
test('paid users do not receive signup nudges; stale jobs held',()=>{
 const b=box();b.ingest(event());b.contact('u1',{phone:'+919999999999',whatsapp:true,marketing:true,paid:true,consentRef:'ref'});
 assert.equal(b.preview(T+DAY,templates).find(x=>x.kind==='onboarding_day1').reason,'already_paid');
 assert.equal(b.preview(T+5*DAY,templates)[0].reason,'stale');b.close();
});
test('billing events have independent templates; renewal requires active paid state',()=>{
 const b=box();for(const type of ['paid_activated','renewal_due','payment_failed']) b.ingest(event(type,type));
 assert.equal(b.preview(T,templates).find(x=>x.kind==='renewal_due').reason,'not_active_paid');
 b.contact('u1',{phone:'+919999999999',whatsapp:true,paid:true,consentRef:'ref'});
 assert.equal(b.preview(T,templates).find(x=>x.kind==='renewal_due').decision,'ready');b.close();
});
test('invalid events and consent rejected',()=>{
 assert.throws(()=>plan(event('unknown')));const b=new Outbox();
 assert.throws(()=>b.contact('u1',{phone:'+919999999999',whatsapp:true}));b.close();
});
test('provider outputs are validated and only event type is transmitted',async()=>{
 for(const provider of ['openai','gemini']){
  let req;const note=JSON.stringify({topic:'first_task',note:'Offer setup guidance.'});
  const data=provider==='openai'?{output:[{content:[{type:'output_text',text:note}]}]}:{candidates:[{content:{parts:[{text:note}]}}]};
  const got=await suggest({provider,apiKey:'test',model:'test-model',eventType:'signup',fetchImpl:async(url,opts)=>{req={url,opts};return {ok:true,json:async()=>data}}});
  assert.equal(got.topic,'first_task');assert.ok(req.opts.body.includes('signup'));
 }
 assert.throws(()=>validate({topic:'unknown',note:'x'}));
 await assert.rejects(()=>suggest({provider:'openai',apiKey:'test',model:'test',eventType:'bad'}));
});
