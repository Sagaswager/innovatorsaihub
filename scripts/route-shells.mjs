/**
 * Static per-route HTML shells — with prerendered content.
 *
 * The site is a client-rendered Vite/React SPA. Originally every route was served
 * the same dist/index.html, so Google filed /services, /portfolio, /contact,
 * /register and /join as "Crawled - currently not indexed": no <h1>, ~30 words of
 * text, one canonical pointing at the homepage.
 *
 * This runs after `vite build` and, for every route, writes dist/<route>/index.html
 * with:
 *   1. that route's own title, description, canonical, Open Graph and Twitter tags
 *   2. a real <h1> plus ~300 words of body copy inside #root (React's createRoot
 *      clears #root on first render, so visitors see the normal app — the copy is
 *      only what a non-JS crawler reads)
 *   3. route-appropriate JSON-LD (the generic FAQPage block is dropped everywhere
 *      except the homepage, where the FAQ is actually rendered)
 *   4. noindex on private routes
 *
 * It also writes dist/404.html, which Vercel serves for unmatched paths with a
 * real 404 status (see the rewrites in vercel.json — there is no catch-all).
 *
 * The metadata mirrors the client-side metadata in App.tsx on purpose: crawlers and
 * visitors must see the same thing.
 *
 * Add a route here when a new public page is added to the sitemap.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const SITE = 'https://www.innovatorsaihub.com';
const DIST = 'dist';
const DEFAULT_IMAGE = '/platform_hero.webp';
/** First publish date for the long-form guides (Article schema). */
const PUBLISHED = '2026-11-09';
/** Long-form guide copy. The React page imports this same file, so the shell a
 *  crawler reads and the page a visitor sees cannot drift apart. */
const ARTICLES = JSON.parse(
  readFileSync(new URL('../content/articles.json', import.meta.url), 'utf8'),
);

/** Homepage FAQ copy. The React homepage renders this same text in
 *  Sections/Services.tsx; the FAQPage JSON-LD in index.html claims it. Until
 *  2026-11-16 the shell carried the schema but none of the copy, so a crawler
 *  read FAQ markup for questions that appeared nowhere on the page — a
 *  structured-data policy problem, not a formatting one. */
const HOME_FAQ = JSON.parse(
  readFileSync(new URL('../content/home-faq.json', import.meta.url), 'utf8'),
);

/** Shown to crawlers and to anyone whose JS has not booted yet. */
const ROUTES = {
  '': {
    title: 'AI Agent Teams & Business Automation | Innovators AI HUB',
    description:
      'Build AI agent teams for business automation, sales and customer workflows. Discover custom AI automation solutions from Innovators AI HUB. Get started.',
    h1: 'AI Agent Teams That Run Your Business Workflows',
    body: [
      'Innovators AI HUB builds and rents AI agent teams — autonomous co-workers that handle customer conversations, outbound prospecting and back-office workflows for growing businesses. Instead of hiring one more person per channel, you hire a small team of specialised agents that works around the clock and never drops a lead.',
      'Each agent owns one job. The WhatsApp AI Agent answers enquiries within seconds, qualifies the buyer, books the meeting and writes the result back to your CRM. The LinkedIn AI Agent researches your ideal buyers, opens personalised conversations and follows up until a call is on the calendar. The Voice Calling AI Agent handles outbound calls and first-line support in natural speech.',
      'Agents can run alone or as a team: a LinkedIn agent warms the lead, a WhatsApp agent keeps the conversation alive, a voice agent closes the booking, and a coordinator agent decides which one speaks next. Everything is wired to the tools you already use — WhatsApp Business API, HubSpot, Salesforce, Zoho, Google Calendar, Sheets or a custom endpoint.',
      'Onboarding is an audit, not a rebuild. We look at how enquiries arrive today, configure the agents around that process, and go live in days rather than quarters. You keep visibility: every conversation, hand-off and booked meeting is logged and can be reviewed by your team.',
      'We also produce AI brand films — cinematic product and brand stories built with generative video — for companies that want their marketing to look as modern as the systems behind it.',
      'Innovators AI HUB is based in Noida, India and works with clients across India and overseas, remotely. To see the agents on a real workflow, book a demo and we will walk through a live conversation end to end.',
    ],
    faq: true,
  },
  'whatsapp-ai-agent': {
    title: 'WhatsApp AI Agent for Business | Innovators AI HUB',
    description:
      'Automate customer support, lead qualification and CRM workflows with a WhatsApp AI Agent for business. Explore smarter WhatsApp automation today.',
    image: '/whatsapp-agent-interface.webp',
    h1: 'WhatsApp AI Agent for Business',
    body: [
      'A WhatsApp AI Agent is an autonomous assistant that answers your customers inside WhatsApp, in the channel they already use, without a human sitting on the phone. It replies in seconds at any hour, asks the qualifying questions your sales team would ask, books the meeting and records everything in your CRM.',
      'Most businesses lose leads in the gap between an enquiry arriving and someone replying. The agent closes that gap. Incoming messages are understood in natural language, including Hindi and Hinglish, so a customer can type freely instead of tapping through a menu. The agent answers product and pricing questions, checks availability, shares a catalogue or brochure, and hands over to a person the moment the conversation needs one.',
      'What it does on a typical day: replies to new enquiries, follows up with people who went quiet, confirms or reschedules appointments, sends order and delivery updates, collects documents, and tags every conversation so your team knows which leads are hot.',
      'Typical setups run on the official WhatsApp Business API with a verified number, connected to HubSpot, Zoho, Salesforce, Google Sheets or your own backend. If you already have a support desk, the agent can feed it rather than replace it.',
      'You stay in control. Escalation rules decide when a human takes over, quiet hours are respected, and every message is logged and reviewable. Nothing about the customer relationship is hidden from you.',
      'Setup starts with a short audit of how enquiries reach you today, then a configured agent tested against real conversations before it goes live on your number. Book a demo to see the agent handle one of your own enquiries.',
      'Before you decide, read [what a WhatsApp AI agent is and how to set one up](/whatsapp-ai-agent-guide), [what an AI agent costs in India](/ai-agent-cost-in-india) and [how an AI agent differs from a chatbot](/ai-agent-vs-chatbot), [what WhatsApp Business API approval requires](/whatsapp-business-api-approval).',
    ],
  },
  'linkedin-ai-agent': {
    title: 'LinkedIn AI Agent for B2B Prospecting | Innovators AI HUB',
    description:
      'Scale B2B prospecting with a LinkedIn AI Agent for sales. Automate personalized outreach, lead generation and follow-ups. Explore the solution today.',
    image: '/linkedin_agent_preview.png',
    h1: 'LinkedIn AI Agent for B2B Prospecting',
    body: [
      'A LinkedIn AI Agent runs your outbound prospecting on LinkedIn: it finds people who match your buyer profile, starts a relevant conversation, follows up, and puts qualified calls on your calendar. Your sales team stops spending the morning on search filters and starts the day with replies and booked meetings.',
      'The work happens in four steps. First, targeting — the agent builds and refines the search from your ideal customer profile: role, seniority, industry, geography, company size. Second, personalisation — every opening message is written from something real on the profile, not a mail-merge field, which is why reply rates hold up. Third, follow-up — the agent tracks who opened, who replied, who went quiet, and follows up on a schedule instead of forgetting. Fourth, hand-off — when someone shows interest, the agent books the call and passes the full context to you.',
      'It also keeps your network warm: it accepts and sorts connection requests, replies to inbound DMs, and can engage with relevant posts so your profile stays visible to the people you are trying to reach.',
      'Safety is part of the design. Daily invitation and message limits are respected, sending is spread across working hours, and accounts are monitored for warnings so volume is reduced before LinkedIn reacts. A human can pause the agent at any time.',
      'Reporting tells you what matters: how many conversations started, how many replied, how many meetings were booked, and which message actually earned the reply.',
      'The agent works alongside your existing CRM, so leads and notes land where your team already looks. Book a demo and we will show the outreach flow against a target list you choose.',
      'Before you decide, read [what an AI agent costs in India](/ai-agent-cost-in-india), [how an AI agent differs from a chatbot](/ai-agent-vs-chatbot) and [what a WhatsApp AI agent is](/whatsapp-ai-agent-guide) and [how much LinkedIn automation is safe](/linkedin-automation-limits) — most LinkedIn replies end up closing on WhatsApp.',
    ],
  },
  services: {
    title: 'Rent AI Co-worker Agents & Teams | Services | Innovators AI HUB',
    description:
      'Browse and hire from our pre-trained AI agent catalog: WhatsApp AI bots, outbound voice calling agents, LinkedIn outreach agents, and custom teams.',
    h1: 'Rent AI Co-worker Agents and Teams',
    body: [
      'You do not have to build an AI system from scratch. Innovators AI HUB rents pre-trained AI co-workers that are already configured for the work Indian businesses do every day — customer support, lead qualification, outbound calling and B2B prospecting — and can be adapted to your process in days.',
      'The catalogue covers four kinds of agent. The WhatsApp AI Agent handles inbound conversations, qualification and appointment booking on the official WhatsApp Business API. The Voice Calling AI Agent makes outbound calls and answers first-line support in natural speech. The LinkedIn AI Agent runs targeted B2B outreach, follow-ups and appointment setting. The Custom Agent Team is built for workflows that do not fit a template: multi-agent setups where a coordinator routes work between specialists.',
      'Every engagement follows the same path. We audit how the work happens today, agree on what the agent is responsible for and what stays human, configure the agent against your tools, test it on real conversations, and then go live. After go-live you get a monthly review of what the agents handled and where they handed over.',
      'Because the agents are rented, there is no platform to buy and no server to maintain. You pay for the agents you use, and you can add a second channel or a second agent when the first one proves itself.',
      'Integrations are standard rather than bespoke: WhatsApp Business API, HubSpot, Zoho, Salesforce, Google Calendar, Sheets, email and custom REST endpoints. If a tool is not on the list, we tell you honestly whether it is worth connecting.',
      'Not sure which agent fits? Start with the audit — it usually shows that one channel is losing the most leads, and that is where the first agent should go.',
    ],
    schema: 'services',
  },
  pricing: {
    title: 'Pricing for AI Agent Teams | Innovators AI HUB',
    description:
      'See what an AI agent costs: the Standard plan from ₹999/month and the Pro plan at ₹14,999, plus custom multi-agent workflows and AI brand films.',
    h1: 'AI Agent Pricing',
    body: [
      'AI agents are rented, not bought. That keeps the entry point low: you start with one agent on one channel, watch what it handles, and add capacity when it earns it. There is no licence fee, no server to maintain and no long implementation project to fund up front.',
      'The Standard plan starts at ₹999 per month and covers a single AI co-worker on one channel — typically the WhatsApp AI Agent handling enquiries, qualification and appointment booking, or the LinkedIn AI Agent running outreach from one profile. It includes setup, connection to your existing tools and the monthly review of what the agent handled.',
      'The Pro plan is ₹14,999 and is built for teams that need more than one agent or more than one channel working together: several WhatsApp numbers, a voice agent alongside the chat agent, a LinkedIn agent feeding the WhatsApp agent, or a coordinator that routes work between specialists. Volume, integrations and reporting depth are agreed in the audit rather than fixed in advance.',
      'Custom multi-agent workflows and AI brand films are quoted per project, because the scope is genuinely different each time — a five-agent sales pipeline is not the same job as a thirty-second brand film.',
      'Every plan starts with an audit of how enquiries reach you today. That audit is what tells you which plan you actually need, and it is common for the answer to be cheaper than expected: one well-configured agent on the busiest channel usually beats three agents nobody monitors.',
      'Prices shown are monthly and exclude applicable taxes. To get an exact quote for your workflow, book a demo and bring one real process to the call.',
    ],
    schema: 'pricing',
  },
  portfolio: {
    title: 'Our Portfolio | Innovators AI HUB',
    description:
      'Explore our portfolio of AI brand films, autonomous agent setups, and advanced automation workflows built by Innovators AI HUB.',
    h1: 'Our Portfolio',
    body: [
      'Our work falls into two halves: systems that run a business process, and films that make the business look the way it now works.',
      'On the systems side we have built autonomous agent setups for real estate, clinics, retail and e-commerce. A real-estate enquiry arrives on WhatsApp, is qualified on budget and locality, and lands as a booked site visit. A clinic receives appointment requests after hours and returns confirmed slots instead of a missed call. A retail business answers product questions from a catalogue and pushes the order to its fulfilment sheet. Each of these is a small team of agents rather than a single chatbot, because qualification, booking and follow-up are different jobs.',
      'On the brand side we produce AI brand films — cinematic shorts built with generative video, blending live action with synthetic environments. These are used for launches, investor decks, landing pages and paid social, where a conventional shoot would cost more and take longer.',
      'We also build the plumbing that makes both halves work: CRM integrations, conversation logging, hand-off rules for when a human must step in, and dashboards that show what the agents did this week.',
      'What ties the portfolio together is scope discipline. Every project starts by naming the one process that will change, the number that will prove it changed, and the point where a person takes over. If a project cannot be described that way, we say so before taking it on.',
      'Want to see something close to your own case? Tell us the process and we will show the nearest build, including what it did not solve.',
    ],
    schema: 'portfolio',
  },
  contact: {
    title: 'Contact Us | Innovators AI HUB',
    description:
      'Get in touch with Innovators AI HUB to hire custom AI agents or build multi-agent workflows tailored to your business operations.',
    h1: 'Contact Innovators AI HUB',
    body: [
      'The fastest way to reach us is WhatsApp on +91 98108 75683 — which is also the channel most of our agents run on, so you can see the experience from the customer side while you ask your question. Email works too: Sagarmasand9@gmail.com.',
      'Come with a process rather than a wish. The most useful first message describes one thing that costs you time today: enquiries answered late, follow-ups forgotten, a sales team spending its morning on LinkedIn search filters, calls that never get made. From that we can usually say within one conversation whether an agent is the right answer.',
      'A typical first call runs thirty minutes. We ask how enquiries arrive, who answers them now, which tools hold the record, and what a good outcome looks like. You leave with a proposed agent, a rough monthly cost and the one number we would watch to judge it. If the honest answer is that you do not need an agent yet, we say that.',
      'We are based in Noida, India and work with clients across India and overseas. Onboarding is remote: setup, integration and testing all happen online, and the agent goes live on your own number or profile.',
      'For press, partnership or hiring questions, the same two contacts work — mention the context in the first line and it reaches the right person.',
      'Prefer to book directly? Use the demo link on this page and pick a slot; the calendar invite includes a short form so the call starts with context instead of introductions.',
    ],
    schema: 'contact',
  },
  register: {
    title: 'AI for Business Event Registration | Innovators AI HUB',
    description:
      'Register for the AI for Business event at Ofis Square, Noida. Meet Founders using AI for 10X Growth, AI Agents workshops, and premium networking.',
    h1: 'AI for Business — Event Registration',
    body: [
      'AI for Business is a working session for founders and operators who want to use AI in the business rather than read about it: founders describing what actually moved their numbers, hands-on agent workshops, and time to talk to the people building these systems.',
      'The day is built around demonstration. Instead of slide decks about the future of AI, you watch an agent take a live enquiry, qualify it, book a meeting and write it into a CRM — then you are shown the configuration behind it. The workshops are small enough that you can bring your own process and leave with a sketch of how an agent would handle it.',
      'Who comes: founders and co-founders of small and mid-sized businesses, sales and operations leads, and marketing teams who are being asked to do more with the same headcount. No technical background is required — if you can describe your customer journey, you can follow the sessions.',
      'What you leave with: a clear view of which of your processes is worth automating first, the realistic monthly cost of doing it, and a shortlist of the tools involved. Several attendees arrive sceptical and leave having cancelled a hiring plan.',
      'The event is held at Ofis Square, Noida. Seats are limited because the workshops are hands-on, and registration is confirmed by email — bring the confirmation with you.',
      'Use the form on this page to register. If you are coming with a colleague, register each person separately so we can size the workshop groups. For group registrations or to ask about accessibility and timings, message us on WhatsApp.',
    ],
    schema: 'register',
  },
  join: {
    title: 'Join Our Team | Innovators AI HUB',
    description: 'Apply for internship and join the Innovators AI HUB team.',
    h1: 'Join the Innovators AI HUB Team',
    body: [
      'We are a small team building and running AI agent systems for client businesses, which means the work is close to the customer and the feedback is immediate. If an agent misreads a real enquiry on Monday, you will know by Monday afternoon.',
      'Internships are the main way people join. Interns here do real work rather than shadowing: writing and testing agent prompts, mapping a client process, checking conversations for quality, building the content that explains what we do. You are given one clear responsibility and the support to get good at it.',
      'What we look for: clear writing, comfort with ambiguity, and the patience to read a hundred conversations to find the pattern. Familiarity with AI tools helps but is not the test — the test is whether you can explain a process so precisely that a machine could follow it. Curiosity about sales, support or operations matters more than a specific degree.',
      'What we offer: direct access to the founders, exposure to live client systems from the first month, and a genuine path to a full-time role for people who take ownership. Internships are based in Noida with some remote work, and are paid for candidates past the trial period.',
      'How to apply: use the form on this page with a short note about the one thing you would want to automate, and a link to anything you have written or built. A two-line honest note beats a template cover letter.',
      'We read every application and reply to those we want to talk to, usually within a week. If you do not hear back, it is a no for this role — not a judgement on your work.',
    ],
    schema: 'join',
  },
  privacy: {
    title: 'Privacy Policy | Innovators AI HUB',
    description:
      'How Innovators AI HUB handles account details and analytics, and how to change your analytics consent.',
    h1: 'Privacy Policy',
    body: [
      'This page explains what Innovators AI HUB collects when you use this website, why, and how you can change your mind.',
      'Analytics. We use Google Analytics 4 to understand which pages are useful. Analytics storage is denied by default: no analytics cookies are set and no data is sent until you press Allow on the consent banner. If you decline, the site works exactly the same. You can change your choice at any time from the same banner.',
      'Account details. If you sign in with Google or register for an event, we store the name and email address you provide, plus the fact that you signed in. That information is used to give you access to the platform and to contact you about the event or service you asked for. It is not sold and not shared with advertisers.',
      'Conversations with our agents. When you message us on WhatsApp or LinkedIn, the conversation may be handled by an AI agent and is stored so that a human can review and follow up. We keep it for as long as needed to serve you, and you can ask us to delete it.',
      'Who else sees data. Our website is hosted on Vercel, analytics is Google Analytics, and messaging runs through the official WhatsApp Business API and LinkedIn. These providers process data on our behalf under their own terms. We do not run advertising pixels or sell data to third parties.',
      'Your choices. Write to Sagarmasand9@gmail.com to ask what we hold about you, to correct it, or to have it deleted. We respond within a reasonable period and will tell you if we cannot comply and why.',
      'Changes. If this policy changes in a way that affects you, the updated version will appear here with a new date.',
    ],
    schema: 'privacy',
  },
  'my-plan': {
    title: 'My Plan | Innovators AI HUB',
    description: 'Your current plan and usage inside Innovators AI HUB.',
    noindex: true,
    h1: 'My Plan',
    body: [
      'This page shows the plan attached to your account, the agents included and current usage. It is visible only to signed-in customers, so it is excluded from search engines.',
    ],
    schema: 'none',
  },
};

// Long-form guides: metadata and body come from content/articles.json.
for (const [slug, article] of Object.entries(ARTICLES)) {
  ROUTES[slug] = {
    title: article.title,
    description: article.description,
    h1: article.h1,
    article,
    schema: 'article',
  };
}

/**
 * Sitemap: which routes go to search engines, at what priority, and — honestly —
 * when that route's copy last changed.
 *
 * The sitemap used to be a hand-maintained `public/sitemap.xml` frozen at the
 * dates the pages were first written, while the copy kept changing (11 and 12
 * Nov link passes). `lastmod` is a recrawl hint: a sitemap that always says
 * "8 November" tells Google nothing changed on pages that did. It is now
 * generated from this table on every build, so it cannot drift from the site.
 *
 * `false` = not for search (private or thin legal page).
 * Every route in ROUTES must appear here, and every key here must be a real
 * route: the build throws if either direction is wrong, so a new page cannot
 * ship without a sitemap decision.
 */
/**
 * The date the shared shell chrome last changed — the head meta block, the CTA +
 * "Guides:" blocks every body ends with, and the footer links. A change here edits
 * EVERY shell's HTML on the same day, so it is a floor for every route's lastmod,
 * whether or not that route's own copy changed (the site-wide guide nav shipped
 * 2026-11-18, which quietly left all 18 sitemap dates a week or more stale).
 * Bump this line whenever shared chrome changes; per-route `updated` stays the
 * date that route's own copy changed, and is never lowered by it.
 */
const SHELL_CHROME_DATE = '2026-11-18';

const SITEMAP = {
  '': { priority: '1.0', changefreq: 'weekly', updated: '2026-11-16' },
  'whatsapp-ai-agent': { priority: '0.9', changefreq: 'weekly', updated: '2026-11-12' },
  'linkedin-ai-agent': { priority: '0.9', changefreq: 'weekly', updated: '2026-11-12' },
  services: { priority: '0.9', changefreq: 'weekly', updated: '2026-11-12' },
  pricing: { priority: '0.9', changefreq: 'monthly', updated: '2026-11-08' },
  portfolio: { priority: '0.8', changefreq: 'monthly', updated: '2026-11-08' },
  contact: { priority: '0.8', changefreq: 'monthly', updated: '2026-11-08' },
  register: { priority: '0.7', changefreq: 'monthly', updated: '2026-11-08' },
  join: { priority: '0.6', changefreq: 'monthly', updated: '2026-11-08' },
  privacy: false,
  'my-plan': false,
  // Guides. 12 Nov only for the three whose copy changed that day (the link
  // pass); the rest kept 9 Nov, the day they were written.
  'whatsapp-ai-agent-guide': { priority: '0.7', changefreq: 'monthly', updated: '2026-11-12' },
  'ai-agent-cost-in-india': { priority: '0.7', changefreq: 'monthly', updated: '2026-11-12' },
  'ai-agent-vs-chatbot': { priority: '0.7', changefreq: 'monthly', updated: '2026-11-09' },
  'whatsapp-business-api-approval': { priority: '0.7', changefreq: 'monthly', updated: '2026-11-09' },
  'voice-ai-agent-use-cases': { priority: '0.7', changefreq: 'monthly', updated: '2026-11-09' },
  'hire-an-ai-agent-checklist': { priority: '0.7', changefreq: 'monthly', updated: '2026-11-12' },
  'linkedin-automation-limits': { priority: '0.7', changefreq: 'monthly', updated: '2026-11-09' },
  'ai-agent-for-real-estate': { priority: '0.7', changefreq: 'monthly', updated: '2026-11-09' },
  'ai-agent-for-clinics': { priority: '0.7', changefreq: 'monthly', updated: '2026-11-09' },
};

for (const key of Object.keys(ROUTES)) {
  if (!(key in SITEMAP)) {
    throw new Error(
      `route-shells: route "${key || 'home'}" has no SITEMAP entry — add one (or false) so the ` +
        'sitemap cannot silently omit a new page',
    );
  }
}
for (const key of Object.keys(SITEMAP)) {
  if (!(key in ROUTES)) {
    throw new Error(`route-shells: SITEMAP lists "${key}" but ROUTES has no such route`);
  }
}

/**
 * When this route's copy last changed — the same value the sitemap publishes.
 *
 * SITEMAP.updated became the honest `lastmod` on 2026-11-14, but the JSON-LD still
 * carried `dateModified: 2026-11-09` on every guide (the day they were written),
 * even for the ones edited on 12 Nov. That is the same stale-date drift the
 * sitemap fix removed, in a second place: two numbers describing one page. Read
 * the date from SITEMAP here too, so there is one source of truth and a shell
 * whose schema contradicts its own sitemap entry cannot be built.
 */
function routeUpdated(key) {
  const entry = SITEMAP[key];
  // `false` = the route is not for search (private or thin legal page), so it has
  // no lastmod to publish; such a shell keeps the original publish date.
  if (entry === false) return PUBLISHED;
  if (!entry || !entry.updated) {
    throw new Error(`route-shells: route "${key || 'home'}" needs a SITEMAP date to publish dateModified`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.updated)) {
    throw new Error(`route-shells: SITEMAP date for "${key || 'home'}" is not YYYY-MM-DD: ${entry.updated}`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(SHELL_CHROME_DATE)) {
    throw new Error(`route-shells: SHELL_CHROME_DATE is not YYYY-MM-DD: ${SHELL_CHROME_DATE}`);
  }
  // Latest of "this route's copy changed" and "the shared chrome changed".
  return entry.updated > SHELL_CHROME_DATE ? entry.updated : SHELL_CHROME_DATE;
}

/**
 * H2 structure for the 8 November shells.
 *
 * Those routes shipped as one wall of prose — an h1 followed by 6 or 7
 * consecutive paragraphs, zero <h2>. Search and AI crawlers got no structure at
 * all. This table groups the SAME paragraphs under named sections: no sentence is
 * rewritten, reordered or padded, the copy is only divided. Indices point into
 * that route's `body` array, and every index must be used exactly once (checked
 * at build time) so no paragraph can silently drop out of the shell.
 */
const SECTION_PLAN = {
  '': [
    ['AI agent teams instead of extra headcount', [0]],
    ['One agent, one job', [1]],
    ['Agents that work as a team', [2]],
    ['Onboarding is an audit, not a rebuild', [3]],
    ['AI brand films, and where we work', [4, 5]],
  ],
  'whatsapp-ai-agent': [
    ['What a WhatsApp AI agent does', [0]],
    ['The gap between an enquiry and a reply', [1]],
    ['What it handles on a typical day', [2]],
    ['Setup, integrations and who stays in control', [3, 4]],
    ['How onboarding works', [5, 6]],
  ],
  'linkedin-ai-agent': [
    ['What a LinkedIn AI agent does', [0]],
    ['Targeting, personalisation, follow-up and hand-off', [1]],
    ['Keeping your network warm', [2]],
    ["Staying inside LinkedIn's limits", [3]],
    ['Reporting, CRM fit and where to read next', [4, 5, 6]],
  ],
  services: [
    ['AI co-workers you can rent', [0]],
    ['Four kinds of agent', [1]],
    ['How an engagement runs', [2]],
    ['Rented, not bought', [3]],
    ['Integrations, and where to start', [4, 5]],
  ],
  pricing: [
    ['AI agents are rented, not bought', [0]],
    ['Standard plan: \u20b9999 per month', [1]],
    ['Pro plan: \u20b914,999 for teams', [2]],
    ['Custom workflows and AI brand films', [3]],
    ['How to choose a plan', [4, 5]],
  ],
  portfolio: [
    ['Two halves: systems and films', [0]],
    ['Agent systems for real estate, clinics, retail and e-commerce', [1]],
    ['AI brand films', [2]],
    ['The plumbing behind both', [3]],
    ['Scope discipline, and how to see the nearest build', [4, 5]],
  ],
  contact: [
    ['How to reach us', [0]],
    ['Come with a process, not a wish', [1]],
    ['What the first call looks like', [2]],
    ['Where we work and how onboarding runs', [3]],
    ['Press, partnerships and booking a slot', [4, 5]],
  ],
  register: [
    ['What AI for Business is', [0]],
    ['A day built around demonstration', [1]],
    ['Who comes', [2]],
    ['What you leave with', [3]],
    ['Venue, seats and how to register', [4, 5]],
  ],
  join: [
    ['A small team, close to the customer', [0]],
    ['Internships are how people join', [1]],
    ['What we look for', [2]],
    ['What we offer', [3]],
    ['How to apply', [4, 5]],
  ],
  privacy: [
    ['Analytics and consent', [0, 1]],
    ['Account details', [2]],
    ['Conversations with our agents', [3]],
    ['Who else sees data', [4]],
    ['Your choices, and changes to this policy', [5, 6]],
  ],
};

/**
 * Small "related pages" block rendered inside the prerendered copy — a plain
 * paragraph of real anchors, so it is visible to a crawler without relying on the
 * React app booting. One line per route; leave a route out to omit the block.
 */
const RELATED = {
  '': [['/services', 'AI co-worker agents'], ['/whatsapp-ai-agent', 'WhatsApp AI Agent'], ['/linkedin-ai-agent', 'LinkedIn AI Agent'], ['/pricing', 'Pricing'], ['/whatsapp-ai-agent-guide', 'WhatsApp AI agent guide']],
  'whatsapp-ai-agent': [['/whatsapp-ai-agent-guide', 'WhatsApp AI agent guide'], ['/whatsapp-business-api-approval', 'WhatsApp Business API approval'], ['/voice-ai-agent-use-cases', 'Voice AI agent use cases'], ['/ai-agent-cost-in-india', 'What an AI agent costs in India'], ['/pricing', 'Pricing']],
  'linkedin-ai-agent': [['/linkedin-automation-limits', 'LinkedIn automation limits'], ['/ai-agent-cost-in-india', 'What an AI agent costs in India'], ['/ai-agent-vs-chatbot', 'AI agent vs chatbot'], ['/hire-an-ai-agent-checklist', 'How to hire an AI agent'], ['/pricing', 'Pricing']],
  services: [['/whatsapp-ai-agent', 'WhatsApp AI Agent'], ['/linkedin-ai-agent', 'LinkedIn AI Agent'], ['/voice-ai-agent-use-cases', 'Voice AI agent use cases'], ['/ai-agent-for-real-estate', 'AI agent for real estate'], ['/ai-agent-for-clinics', 'AI agent for clinics'], ['/portfolio', 'Portfolio'], ['/pricing', 'Pricing']],
  pricing: [['/ai-agent-cost-in-india', 'What an AI agent costs in India'], ['/hire-an-ai-agent-checklist', 'How to hire an AI agent'], ['/services', 'Services'], ['/contact', 'Contact us']],
  portfolio: [['/services', 'Services'], ['/whatsapp-ai-agent', 'WhatsApp AI Agent'], ['/contact', 'Contact us']],
  contact: [['/hire-an-ai-agent-checklist', 'How to hire an AI agent'], ['/pricing', 'Pricing'], ['/services', 'Services']],
  register: [['/services', 'Services'], ['/contact', 'Contact us']],
  join: [['/portfolio', 'Portfolio'], ['/contact', 'Contact us']],
  privacy: [['/contact', 'Contact us']],
};

/** Site-level entities, kept on every route. */
const ORG = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Innovators AI HUB',
  url: SITE,
  logo: `${SITE}/ai-logos.png`,
  email: 'Sagarmasand9@gmail.com',
  telephone: '+91-98108-75683',
  sameAs: [
    'https://www.instagram.com/innovatorsaihub',
    'https://www.linkedin.com/company/108385521/',
  ],
};

const BREADCRUMB = (route, name) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
    { '@type': 'ListItem', position: 2, name, item: `${SITE}/${route}` },
  ],
});

function routeSchema(key, meta) {
  const url = `${SITE}/${key}`;
  const type = meta.schema ?? 'service';
  if (type === 'none') return [];
  const updated = routeUpdated(key);

  if (type === 'article') {
    const a = meta.article;
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: a.h1,
        description: a.description,
        url,
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        datePublished: PUBLISHED,
        dateModified: updated,
        articleSection: a.sections.map((section) => section.h2),
        author: { '@type': 'Organization', name: 'Innovators AI HUB', url: SITE },
        publisher: {
          '@type': 'Organization',
          name: 'Innovators AI HUB',
          url: SITE,
          logo: { '@type': 'ImageObject', url: `${SITE}/ai-logos.png` },
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: a.faq.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
      BREADCRUMB(key, a.h1),
    ];
  }

  if (type === 'pricing') {
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: 'AI Agent — Standard plan',
        description:
          'One AI co-worker on one channel: WhatsApp AI Agent or LinkedIn AI Agent, including setup, integration and monthly review.',
        brand: { '@type': 'Brand', name: 'Innovators AI HUB' },
        offers: {
          '@type': 'Offer',
          price: '999',
          priceCurrency: 'INR',
          availability: 'https://schema.org/InStock',
          url,
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: 'AI Agent — Pro plan',
        description:
          'Multiple agents or channels working together, with agreed volume, integrations and reporting depth.',
        brand: { '@type': 'Brand', name: 'Innovators AI HUB' },
        offers: {
          '@type': 'Offer',
          price: '14999',
          priceCurrency: 'INR',
          availability: 'https://schema.org/InStock',
          url,
        },
      },
      BREADCRUMB(key, meta.h1),
    ];
  }

  if (type === 'contact') {
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'ContactPage',
        name: meta.title,
        url,
        dateModified: updated,
        mainEntity: ORG,
      },
      BREADCRUMB(key, meta.h1),
    ];
  }

  if (type === 'register') {
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'Event',
        name: 'AI for Business',
        description:
          'A working session for founders and operators: live AI agent demonstrations, hands-on workshops and networking.',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        location: {
          '@type': 'Place',
          name: 'Ofis Square',
          address: { '@type': 'PostalAddress', addressLocality: 'Noida', addressCountry: 'IN' },
        },
        organizer: ORG,
        url,
      },
      BREADCRUMB(key, meta.h1),
    ];
  }

  if (type === 'portfolio') {
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: meta.title,
        url,
        dateModified: updated,
        about: 'AI agent systems and AI brand films built by Innovators AI HUB',
      },
      BREADCRUMB(key, meta.h1),
    ];
  }

  if (type === 'privacy' || type === 'join') {
    return [
      { '@context': 'https://schema.org', '@type': 'WebPage', name: meta.title, url, dateModified: updated },
      BREADCRUMB(key, meta.h1),
    ];
  }

  if (type === 'services') {
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'AI co-worker agents available to rent',
        itemListElement: [
          ['WhatsApp AI Agent', `${SITE}/whatsapp-ai-agent`],
          ['LinkedIn AI Agent', `${SITE}/linkedin-ai-agent`],
          ['Voice Calling AI Agent', `${SITE}/services`],
          ['Custom Agent Team', `${SITE}/services`],
        ].map(([name, item], i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name,
          url: item,
        })),
      },
      BREADCRUMB(key, meta.h1),
    ];
  }

  // default: a Service entity for the two agent pages and anything else
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: meta.h1,
      serviceType: meta.h1,
      description: meta.description,
      url,
      provider: {
        '@type': 'Organization',
        name: 'Innovators AI HUB',
        url: SITE,
      },
      areaServed: [
        { '@type': 'Country', name: 'India' },
        { '@type': 'Place', name: 'Worldwide (remote)' },
      ],
    },
    BREADCRUMB(key, meta.h1),
  ];
}

const escapeAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

function replaceOnce(html, pattern, replacement, label, route) {
  if (!pattern.test(html)) {
    throw new Error(`route-shells: ${label} not found in dist/index.html (route "${route}")`);
  }
  return html.replace(pattern, replacement);
}

const ldBlock = (obj, attrs = '') =>
  `<script type="application/ld+json"${attrs ? ` ${attrs}` : ''}>\n${JSON.stringify(obj, null, 2)}\n    </script>`;

/** Drop the shared FAQPage block; it is re-added only where an FAQ is rendered. */
function dropFaqSchema(html) {
  return html.replace(
    /[ \t]*<script type="application\/ld\+json">\s*\{\s*"@context"[\s\S]*?"@type":\s*"FAQPage"[\s\S]*?<\/script>/,
    '',
  );
}

const PRERENDER_STYLE = `<style id="seo-prerender-style">
      #root > .seo-static{max-width:820px;margin:0 auto;padding:96px 20px 48px;font-family:Inter,system-ui,-apple-system,'Segoe UI',sans-serif;color:#18181b;line-height:1.65}
      #root > .seo-static h1{font-size:clamp(26px,4vw,40px);line-height:1.2;font-weight:800;margin:0 0 18px;letter-spacing:-.02em}
      #root > .seo-static h2{font-size:clamp(20px,2.6vw,26px);line-height:1.25;font-weight:700;margin:34px 0 14px;letter-spacing:-.01em}
      #root > .seo-static h3{font-size:17px;line-height:1.35;font-weight:700;margin:22px 0 8px}
      #root > .seo-static p{margin:0 0 14px;font-size:16px}
      #root > .seo-static .seo-answer{font-size:18px;font-weight:500;border-left:4px solid #059669;padding-left:16px;margin:0 0 28px}
      #root > .seo-static ul{padding-left:20px;margin:0 0 18px}
      #root > .seo-static li{margin:0 0 8px;font-size:16px}
      #root > .seo-static table{width:100%;border-collapse:collapse;margin:0 0 20px;font-size:15px}
      #root > .seo-static th{text-align:left;padding:10px 12px 10px 0;border-bottom:2px solid #e4e4e7;font-weight:700}
      #root > .seo-static td{text-align:left;padding:10px 12px 10px 0;border-bottom:1px solid #f1f1f4;vertical-align:top}
      #root > .seo-static a{color:#047857;font-weight:600}
    </style>`;

/** Turn `[label](/path)` into a real anchor for the crawler/no-JS copy. */
const inlineLinks = (text) =>
  text.replace(/\[([^\]]+)\]\((\/[a-z0-9\-/]*)\)/g, '<a href="$2">$1</a>');

/** Markdown siblings for the nine guides: the same copy the shell serves, as
 *  plain text an AI assistant can read without parsing HTML. Written into dist
 *  after the build so one source (content/articles.json) feeds both. */
const mdLinks = (text) =>
  text.replace(/\[([^\]]+)\]\((\/[a-z0-9\-/]*)\)/g, (_, label, href) => `[${label}](${SITE}${href})`);

function articleMarkdown(slug, article) {
  const url = `${SITE}/${slug}`;
  const out = [`# ${article.h1}`, '', mdLinks(article.answer), '', `Canonical: ${url}`, ''];
  for (const section of article.sections) {
    out.push(`## ${section.h2}`, '');
    for (const paragraph of section.paragraphs ?? []) out.push(mdLinks(paragraph), '');
    if (section.list) {
      for (const item of section.list) out.push(`- ${mdLinks(item)}`);
      out.push('');
    }
    if (section.table) {
      out.push(`| ${section.table.head.join(' | ')} |`);
      out.push(`| ${section.table.head.map(() => '---').join(' | ')} |`);
      for (const row of section.table.rows) out.push(`| ${row.join(' | ')} |`);
      out.push('');
    }
    for (const paragraph of section.after ?? []) out.push(mdLinks(paragraph), '');
  }
  out.push('## Frequently asked questions', '');
  for (const item of article.faq) out.push(`### ${item.q}`, '', item.a, '');
  out.push('## Where to go next', '');
  for (const link of article.related) out.push(`- [${link.label}](${SITE}${link.href}) — ${link.text}`);
  out.push('', `Services: ${SITE}/services`, `Pricing: ${SITE}/pricing`, `Contact: ${SITE}/contact`, '');
  return out.join('\n');
}

/** Short labels for the nine guides, used by the site-wide "Guides" nav that
 *  every shell carries. Same links the React footer shows, so the crawler copy
 *  and what a visitor sees cannot disagree. */
const GUIDE_NAV_LABELS = {
  'whatsapp-ai-agent-guide': 'WhatsApp AI agent guide',
  'ai-agent-cost-in-india': 'What an AI agent costs in India',
  'ai-agent-vs-chatbot': 'AI agent vs chatbot',
  'whatsapp-business-api-approval': 'WhatsApp Business API approval',
  'voice-ai-agent-use-cases': 'Voice AI agent use cases',
  'hire-an-ai-agent-checklist': 'How to hire an AI agent',
  'linkedin-automation-limits': 'LinkedIn automation limits',
  'ai-agent-for-real-estate': 'AI agent for real estate',
  'ai-agent-for-clinics': 'AI agent for clinics',
};

/** Site-wide guide links; the current page is dropped so no shell links to itself. */
function guideNavHtml(key) {
  const anchors = Object.entries(GUIDE_NAV_LABELS)
    .filter(([slug]) => slug !== key)
    .map(([slug, label]) => `<a href="${SITE}/${slug}">${label}</a>`)
    .join(' · ');
  return `        <p class="seo-related"><strong>Guides:</strong> ${anchors}</p>`;
}

const CTA = `<p><a href="${SITE}/services">Rent an AI co-worker agent</a> · <a href="${SITE}/pricing">See pricing</a> · <a href="${SITE}/contact">Contact us</a></p>`;

/** Full article body: one h1, real h2 sections, lists, optional table, rendered FAQ. */
function articleHtml(article) {
  const parts = [
    `        <h1>${article.h1}</h1>`,
    `        <p class="seo-answer">${inlineLinks(article.answer)}</p>`,
  ];
  for (const section of article.sections) {
    parts.push(`        <h2>${section.h2}</h2>`);
    for (const paragraph of section.paragraphs ?? []) {
      parts.push(`        <p>${inlineLinks(paragraph)}</p>`);
    }
    if (section.list) {
      parts.push('        <ul>');
      for (const item of section.list) parts.push(`          <li>${inlineLinks(item)}</li>`);
      parts.push('        </ul>');
    }
    if (section.table) {
      parts.push('        <table>');
      parts.push(
        `          <thead><tr>${section.table.head.map((cell) => `<th>${cell}</th>`).join('')}</tr></thead>`,
      );
      parts.push('          <tbody>');
      for (const row of section.table.rows) {
        parts.push(`            <tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`);
      }
      parts.push('          </tbody>');
      parts.push('        </table>');
    }
    if (section.after) {
      for (const paragraph of section.after) {
        parts.push(`        <p>${inlineLinks(paragraph)}</p>`);
      }
    }
  }
  parts.push('        <h2>Frequently asked questions</h2>');
  for (const item of article.faq) {
    parts.push(`        <h3>${item.q}</h3>`, `        <p>${item.a}</p>`);
  }
  parts.push('        <h2>Where to go next</h2>', '        <ul>');
  for (const link of article.related) {
    parts.push(`          <li><a href="${link.href}">${link.label}</a> — ${link.text}</li>`);
  }
  parts.push('        </ul>', `        ${CTA}`);
  return parts.join('\n');
}

/** Shell body: either the plan's h2 sections, or the old flat paragraph list. */
function shellBody(meta, key) {
  const paragraphs = meta.body.map((p) => `<p>${inlineLinks(p)}</p>`);
  const plan = SECTION_PLAN[key];
  if (!plan) return paragraphs.map((p) => `        ${p}`).join('\n');
  const used = plan.flatMap(([, indices]) => indices);
  if (used.length !== paragraphs.length || new Set(used).size !== paragraphs.length) {
    throw new Error(
      `route-shells: SECTION_PLAN for "${key}" must use every body paragraph once ` +
        `(body has ${paragraphs.length}, plan uses ${used.length} with ${new Set(used).size} unique)`,
    );
  }
  const sections = plan
    .map(([h2, indices]) =>
      [`        <h2>${h2}</h2>`, ...indices.map((i) => `        ${paragraphs[i]}`)].join('\n'),
    )
    .join('\n');
  return key === '' ? `${sections}\n${homeFaqHtml()}` : sections;
}

/** The homepage FAQ, as copy — the same questions and answers the schema asserts. */
function homeFaqHtml() {
  const items = HOME_FAQ.map(
    (f) => `        <h3>${f.q}</h3>\n        <p>${f.a}</p>`,
  ).join('\n');
  return `        <h2>Frequently asked questions</h2>\n${items}`;
}

/** Crawler-visible link block; plain anchors, no JS needed. */
function relatedHtml(key) {
  const links = RELATED[key];
  if (!links) return '';
  const anchors = links
    .map(([href, label]) => `<a href="${href}">${label}</a>`)
    .join(' · ');
  return `        <p class="seo-related"><strong>Related pages:</strong> ${anchors}</p>`;
}

function injectContent(html, meta, key) {
  // Every shell ends with the same guide nav, so a crawler that lands on any one
  // route can reach all nine guides in a single hop.
  const nav = guideNavHtml(key);
  const paragraphs = meta.article
    ? `${articleHtml(meta.article)}\n${nav}`
    : `${shellBody(meta, key)}\n${relatedHtml(key) ? relatedHtml(key) + '\n' : ''}        ${CTA}\n${nav}`;
  const block = `<div id="root"><div class="seo-static">
        ${meta.article ? '' : `<h1>${meta.h1}</h1>`}
${paragraphs}
      </div></div>`;
  let out = replaceOnce(html, /<div id="root"><\/div>/, block, '#root placeholder', key || 'home');
  out = replaceOnce(out, /<\/head>/, `${PRERENDER_STYLE}\n  </head>`, '</head>', key || 'home');
  return out;
}

/** Pull the homepage FAQ out of the built template, then remove it from every shell. */
const rawTemplate = readFileSync(join(DIST, 'index.html'), 'utf8');
const FAQ = (() => {
  const blocks = [...rawTemplate.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  for (const [, body] of blocks) {
    try {
      const parsed = JSON.parse(body);
      if (parsed && parsed['@type'] === 'FAQPage') return parsed;
    } catch {
      /* ignore unparsable block */
    }
  }
  throw new Error('route-shells: no FAQPage block found in dist/index.html');
})();

// FAQ rich results require the marked-up questions to be visible on the page.
// This build shipped the FAQPage block with no FAQ copy for months; assert the
// schema and the shell copy are the same Q&As, word for word, so they cannot
// drift again without failing the build.
{
  const entity = FAQ.mainEntity ?? [];
  if (entity.length !== HOME_FAQ.length) {
    throw new Error(
      `route-shells: index.html FAQPage has ${entity.length} questions, content/home-faq.json has ${HOME_FAQ.length}`,
    );
  }
  HOME_FAQ.forEach((f, i) => {
    const e = entity[i] ?? {};
    const schemaAnswer = e.acceptedAnswer?.text ?? '';
    if ((e.name ?? '').trim() !== f.q.trim() || schemaAnswer.trim() !== f.a.trim()) {
      throw new Error(
        `route-shells: homepage FAQ #${i + 1} differs between index.html schema and content/home-faq.json`,
      );
    }
  });
}
const template = dropFaqSchema(rawTemplate);
const written = [];

for (const [key, meta] of Object.entries(ROUTES)) {
  const route = key;
  const url = route ? `${SITE}/${route}` : `${SITE}/`;
  const title = escapeAttr(meta.title);
  const description = escapeAttr(meta.description);
  const image = SITE + (meta.image ?? DEFAULT_IMAGE);

  let html = template;
  const set = (pattern, replacement, label) =>
    (html = replaceOnce(html, pattern, replacement, label, route || 'home'));

  set(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`, '<title>');
  set(
    /<meta name="description" content="[^"]*">/,
    `<meta name="description" content="${description}">`,
    'description',
  );
  set(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`, 'canonical');
  if (meta.article) {
    set(
      /<link rel="canonical" href="[^"]*">/,
      `<link rel="canonical" href="${url}">\n  <link rel="alternate" type="text/markdown" href="${url}.md" title="Markdown version">`,
      'markdown alternate',
    );
  }
  set(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`, 'og:url');
  set(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${title}">`, 'og:title');
  set(
    /<meta property="og:description" content="[^"]*">/,
    `<meta property="og:description" content="${description}">`,
    'og:description',
  );
  set(/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${image}">`, 'og:image');
  set(/<meta name="twitter:url" content="[^"]*">/, `<meta name="twitter:url" content="${url}">`, 'twitter:url');
  set(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${title}">`, 'twitter:title');
  set(
    /<meta name="twitter:description" content="[^"]*">/,
    `<meta name="twitter:description" content="${description}">`,
    'twitter:description',
  );
  set(/<meta name="twitter:image" content="[^"]*">/, `<meta name="twitter:image" content="${image}">`, 'twitter:image');

  if (meta.noindex) {
    set(
      /<meta name="robots" content="[^"]*">/,
      '<meta name="robots" content="noindex, follow">',
      'robots',
    );
  }

  // Structured data: site entities + this route's own entity.
  const siteBlocks = [ORG, ...(meta.faq ? [FAQ] : [])];
  const renderedBlocks = [
    ...siteBlocks.map((b) => ldBlock(b)),
    ...routeSchema(route, meta).map((b) => ldBlock(b, 'data-route-schema="1"')),
  ];
  html = replaceOnce(
    html,
    /<\/head>/,
    `${renderedBlocks.map((b) => `    ${b}`).join('\n')}\n  </head>`,
    'schema injection',
    route || 'home',
  );

  html = injectContent(html, meta, route);

  if (route === '') {
    writeFileSync(join(DIST, 'index.html'), html);
    written.push('/');
  } else {
    mkdirSync(join(DIST, route), { recursive: true });
    writeFileSync(join(DIST, route, 'index.html'), html);
    written.push(`/${route}`);
  }
}

// Real 404: Vercel serves dist/404.html with a 404 status because vercel.json has
// no catch-all rewrite. Unknown paths stop being served as thin homepage copies.
const notFound = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Page not found | Innovators AI HUB</title>
  <meta name="description" content="That page does not exist. Browse AI agent services, pricing or contact Innovators AI HUB.">
  <meta name="robots" content="noindex, follow">
  <link rel="canonical" href="${SITE}/">
  <link rel="icon" type="image/png" href="/favicon-256.png" sizes="256x18">
  <style>
    body{margin:0;font-family:Inter,system-ui,-apple-system,'Segoe UI',sans-serif;color:#18181b;background:#fff}
    main{max-width:640px;margin:0 auto;padding:96px 20px}
    h1{font-size:clamp(26px,4vw,38px);line-height:1.2;margin:0 0 12px;letter-spacing:-.02em}
    p{color:#52525b;line-height:1.65;margin:0 0 14px}
    a{color:#25C667;font-weight:600}
    ul{padding-left:18px;line-height:1.9}
  </style>
</head>
<body>
  <main>
    <h1>This page does not exist</h1>
    <p>The link may be old, mistyped, or the page may have moved. These are the pages people usually want:</p>
    <ul>
      <li><a href="/">AI agent teams — home</a></li>
      <li><a href="/services">Rent an AI co-worker agent</a></li>
      <li><a href="/whatsapp-ai-agent">WhatsApp AI Agent</a></li>
      <li><a href="/linkedin-ai-agent">LinkedIn AI Agent</a></li>
      <li><a href="/pricing">Pricing</a></li>
      <li><a href="/contact">Contact us</a></li>
    </ul>
    <p>Or message us on WhatsApp: <a href="https://wa.me/919810875683">+91 98108 75683</a>.</p>
  </main>
</body>
</html>
`;
writeFileSync(join(DIST, '404.html'), notFound);

// Sitemap, generated from ROUTES + SITEMAP so it cannot drift from the site.
const sitemapEntries = Object.entries(SITEMAP)
  .filter(([, meta]) => meta)
  .map(([route, meta]) => {
    const loc = route ? `${SITE}/${route}` : `${SITE}/`;
    return [
      '  <url>',
      `    <loc>${loc}</loc>`,
      `    <lastmod>${routeUpdated(route)}</lastmod>`,
      `    <changefreq>${meta.changefreq}</changefreq>`,
      `    <priority>${meta.priority}</priority>`,
      '  </url>',
    ].join('\n');
  });
writeFileSync(
  join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries.join(
    '\n',
  )}\n</urlset>\n`,
);

// Markdown siblings for every guide route (batch 4 plumbing): /<slug>.md is
// the same article as text, declared from the HTML via rel=alternate.
const markdownWritten = [];
for (const [slug, article] of Object.entries(ARTICLES)) {
  writeFileSync(join(DIST, `${slug}.md`), articleMarkdown(slug, article));
  markdownWritten.push(`/${slug}.md`);
}
// AI discovery catalog (batch 4 plumbing): public/ai-catalog.json is the single
// source. /.well-known/ai-catalog.json is the same document at the well-known
// discovery path, generated here instead of kept as a second hand-edited copy —
// the static copy shipped 2026-11-09 as v1.0.0 listing 2 of the 4 agent services
// and was still being served on 2026-11-30, long after /ai-catalog.json had moved
// to v1.1.0. Rendering it from the source makes that drift impossible.
const catalog = JSON.parse(readFileSync(join('public', 'ai-catalog.json'), 'utf8'));
mkdirSync(join(DIST, '.well-known'), { recursive: true });
writeFileSync(
  join(DIST, '.well-known', 'ai-catalog.json'),
  `${JSON.stringify(catalog, null, 2)}\n`,
);
console.log(
  `route-shells: wrote /.well-known/ai-catalog.json from public/ai-catalog.json (v${catalog.version}, ${catalog.endpoints?.length ?? 0} endpoints, ${catalog.guides?.length ?? 0} guides)`,
);

console.log(`route-shells: wrote ${markdownWritten.length} markdown siblings -> ${markdownWritten.join(', ')}`);

console.log(`route-shells: wrote ${written.length} shells -> ${written.join(', ')}, plus /404.html, ${sitemapEntries.length} sitemap urls`);
