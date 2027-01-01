# WhatsApp lifecycle: server-side reference

This is an isolated **dry-run reference**, not connected to the Vite app, WhatsApp, billing or a live database. No message is sent. Node 22.13+ with built-in `node:sqlite` is required; the existing frontend build does not run these files.

## Flow

| Trusted event | Planned message | Timing | Default category |
| --- | --- | --- | --- |
| Signup completed | Account created confirmation | Immediately | Utility, only if approved as such |
| Signup completed | Helpful first-task check-in | +24h | Marketing |
| Signup completed | Setup help / activation nudge | +72h | Marketing |
| Paid activation confirmed | Subscription activation confirmation | Immediately | Utility |
| Renewal due | Upcoming renewal details | When the billing system emits the event | Utility |
| Payment failed | Payment failure / account action | Immediately | Utility |

Do not call an upsell a utility message. Each template must be approved in the relevant language and category by Meta; actual classification is determined by Meta. Suppress marketing if explicit marketing permission is absent; do not infer it from signup. Record the consent source, timestamp and scope in the production system. Honour STOP and other opt-outs immediately. Existing opt-out cannot be cleared by a routine contact update.

## Run tests

From the repository root:

```sh
node --test server-reference/whatsapp-lifecycle/lifecycle.test.cjs
```

The tests use an in-memory SQLite database and mocked AI HTTP responses. They do not call providers or send messages.

## Preview example

```js
const {Outbox}=require('./server-reference/whatsapp-lifecycle/outbox.cjs');
const outbox=new Outbox(':memory:');
const now=Date.now();
outbox.contact('demo-user',{phone:'+919999999999',whatsapp:true,marketing:false,consentRef:'demo-only'});
outbox.ingest({id:'demo-signup',userId:'demo-user',type:'signup',occurredAt:now});
// The empty registry deliberately holds every job.
console.log(outbox.preview(now,{}));
outbox.close();
```

A registry entry is `{name, language, category, approved:true}` keyed by job kind. Populate only from trusted, currently approved server-side template metadata. Preview returns ready/hold and a reason; it never sends or marks delivery. The planner conservatively requires approved templates even within the 24-hour customer-service window. Free-form service replies need a separately verified inbound timestamp and policy check; do not use this planner to bypass template approval.

## Optional AI assistance

`draft.cjs` offers `suggest({provider,apiKey,model,eventType})` with OpenAI or Gemini. Supply credentials only on a trusted server. It requests a small structured internal operator note, validates it and has a timeout. No phone numbers, payment details or chat text are sent. These notes are not WhatsApp messages and cannot authorize a send. Never put provider keys in Vite environment definitions or browser code. Use a deterministic fallback if the model fails; provider calls can incur cost.

## Production integration checklist

1. Identify the actual backend, authentication, database and payment provider. This repository is a public frontend and is not evidence of the deployed backend.
2. Authenticate signup and billing webhooks, verify signatures and map stable provider event IDs to users. Reconcile current subscription/payment state before each dispatch, including recovered payments and cancellations. Store opt-in proof and opt-outs.
3. Replace the demo SQLite store with the production durable database/queue and transactional outbox; use a unique event/job key, leases, retries with backoff, deduplicated provider callbacks and a dead-letter queue. The reference does not implement a production dispatcher or concurrency-safe claiming.
4. Configure actual approved templates and parameter schemas, current category, locale, opt-in scope, timezone/quiet hours and frequency caps. Suppress stale jobs, paid-user nudges and all opted-out contacts. Recheck immediately before sending. Do not log raw phone numbers or secrets.
5. Connect an approved WhatsApp Business API provider only after review. Record provider message IDs and delivery/read/failure webhooks. A timeout may have sent a message: reconcile before retrying to avoid duplicates. Implement billing event-specific suppression and human escalation.
6. Test on synthetic contacts, then an explicitly authorized small test cohort. Review metrics: activation, conversion, delivery failures, opt-outs and support handoffs. Require approval before enabling live sends.
