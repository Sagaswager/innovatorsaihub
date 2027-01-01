'use strict';
// Server-only reference implementation. Never import into the Vite browser bundle.
const { DatabaseSync } = require('node:sqlite');
const DAY = 86400000;
const RULES = Object.freeze({
  signup: [['signup_created',0,'utility'],['onboarding_day1',DAY,'marketing'],['onboarding_day3',3*DAY,'marketing']],
  paid_activated: [['paid_activated',0,'utility']],
  renewal_due: [['renewal_due',0,'utility']],
  payment_failed: [['payment_failed',0,'utility']]
});
const validTime = n => Number.isSafeInteger(n) && n > 0;
function need(ok, message) { if (!ok) throw new Error(message); }
function plan(event) {
  need(event && typeof event.id==='string' && event.id.length>0 &&
    typeof event.userId==='string' && event.userId.length>0 &&
    Object.hasOwn(RULES,event.type) && validTime(event.occurredAt) && Number.isSafeInteger(event.occurredAt+3*DAY), 'invalid event');
  // The trusted caller must authenticate the event and use a stable provider event ID.
  return RULES[event.type].map(([kind,delay,category])=>({
    key: JSON.stringify([event.userId,event.id,kind]), userId:event.userId,
    eventId:event.id, kind, category, dueAt:event.occurredAt+delay
  }));
}
function gate(job, contact, template, now) {
  if (!contact || contact.opted_out || !contact.whatsapp_opt_in) return 'no_whatsapp_consent';
  if (job.category==='marketing' && !contact.marketing_opt_in) return 'no_marketing_consent';
  if (job.kind.startsWith('onboarding_') && contact.paid) return 'already_paid';
  if (job.kind==='renewal_due' && !contact.paid) return 'not_active_paid';
  if (!template || template.approved !== true || template.category!==job.category ||
      typeof template.name!=='string' || !template.name ||
      typeof template.language!=='string' || !template.language) return 'template_not_approved';
  if (now-job.dueAt>DAY) return 'stale';
  return null;
}
// All scheduled outbound messages use an approved template, even inside the 24h window.
// Never treat a signup as a marketing opt-in. Store proof and event provenance upstream.
class Outbox {
  constructor(path=':memory:') {
    this.db = new DatabaseSync(path);
    this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS contacts (
      id TEXT PRIMARY KEY, phone TEXT NOT NULL, whatsapp_opt_in INTEGER NOT NULL DEFAULT 0,
      marketing_opt_in INTEGER NOT NULL DEFAULT 0, opted_out INTEGER NOT NULL DEFAULT 0,
      paid INTEGER NOT NULL DEFAULT 0, consent_ref TEXT);
    CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS jobs (
      key TEXT PRIMARY KEY, user_id TEXT NOT NULL, event_id TEXT NOT NULL,
      kind TEXT NOT NULL, category TEXT NOT NULL, due_at INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending', reason TEXT, provider_id TEXT);
    CREATE INDEX IF NOT EXISTS jobs_due ON jobs(status,due_at);`);
  }
  close(){this.db.close()}
  contact(id, {phone, whatsapp=false, marketing=false, optedOut=false, paid=false, consentRef=null}) {
    need(typeof id==='string' && id && /^\+[1-9]\d{7,14}$/.test(phone), 'invalid contact');
    need(!marketing || whatsapp, 'marketing requires WhatsApp consent');
    need(!whatsapp || (typeof consentRef==='string' && consentRef.length>0), 'consent evidence required');
    this.db.prepare(`INSERT INTO contacts VALUES(?,?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET phone=excluded.phone, whatsapp_opt_in=excluded.whatsapp_opt_in,
      marketing_opt_in=excluded.marketing_opt_in, opted_out=MAX(contacts.opted_out,excluded.opted_out),
      paid=excluded.paid, consent_ref=excluded.consent_ref`).run(id,phone,+whatsapp,+marketing,+optedOut,+paid,consentRef);
  }
  optOut(id) { this.db.prepare('UPDATE contacts SET opted_out=1 WHERE id=?').run(id); }
  ingest(event) {
    const jobs=plan(event), payload=JSON.stringify([event.userId,event.type,event.occurredAt]);
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const prev=this.db.prepare('SELECT payload FROM events WHERE id=?').get(event.id);
      if (prev) { need(prev.payload===payload,'event ID reused with different payload'); this.db.exec('COMMIT'); return 0; }
      this.db.prepare('INSERT INTO events VALUES(?,?)').run(event.id,payload);
      const insert=this.db.prepare('INSERT INTO jobs(key,user_id,event_id,kind,category,due_at) VALUES(?,?,?,?,?,?)');
      for(const j of jobs) insert.run(j.key,j.userId,j.eventId,j.kind,j.category,j.dueAt);
      this.db.exec('COMMIT'); return jobs.length;
    } catch(e) {this.db.exec('ROLLBACK'); throw e;}
  }
  // Preview only. No provider requests or status changes.
  preview(now, templates={}) {
    need(validTime(now),'invalid clock');
    return this.db.prepare("SELECT * FROM jobs WHERE status='pending' AND due_at<=? ORDER BY due_at,key").all(now).map(r=>{
      const job={key:r.key,userId:r.user_id,eventId:r.event_id,kind:r.kind,category:r.category,dueAt:r.due_at};
      const contact=this.db.prepare('SELECT * FROM contacts WHERE id=?').get(job.userId);
      const reason=gate(job,contact,templates[job.kind],now);
      return {...job,decision:reason?'hold':'ready',reason};
    });
  }
}
module.exports={Outbox,plan,gate,RULES};
