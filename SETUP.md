# Setup guide — copy this project for yourself

A step-by-step for cloning the inbound voice AI agent stack and running it for your own business.

The flow is: **clone repo → database → deploy → phone → voice AI → CRM → automation → fill in settings → test**.

---

## 1. Get the code

- Fork or clone the repo on GitHub
- Run `npm install` locally to make sure it builds

## 2. Sign up for accounts (do these in parallel)

- **Neon** — database — [neon.tech](https://neon.tech)
- **Vercel** — hosting — [vercel.com](https://vercel.com)
- **Twilio** — phone number — [twilio.com](https://twilio.com)
- **Ultravox** — voice AI — [ultravox.ai](https://ultravox.ai) — get on a paid plan for concurrency
- **GoHighLevel** — CRM + calendar — already have it? skip. Otherwise get a sub-account
- **n8n** — automation — self-host or [n8n.cloud](https://n8n.cloud)

## 3. Database

- In Neon, create a project → copy the `DATABASE_URL`
- Locally: drop it in `.env.local`, then run `npx tsx lib/seed.ts` to create tables

## 4. Deploy to Vercel

- Push your fork to GitHub
- Import the repo into Vercel
- Add env vars in Vercel:
  - `DATABASE_URL` — from Neon
  - `NEXT_PUBLIC_APP_URL` — your `https://your-app.vercel.app` URL
  - `N8N_LOOKUP_CONTACT_URL`, `N8N_CALENDAR_AVAILABILITY_URL`, `N8N_BOOK_APPOINTMENT_URL` — fill these in step 8
- Deploy

## 5. Twilio

- Buy a phone number
- Set the **Voice webhook** to: `https://your-app.vercel.app/api/twilio/inbound` (POST)
- Grab the **Account SID** and **Auth Token** — you'll paste them in the Settings page later

## 6. Ultravox

- Create an agent
- Import the Twilio number into Ultravox (their docs walk you through it)
- Pick a voice → copy the **Voice ID**
- Copy the **API key** and **Agent ID**
- Set the `call.ended` webhook to: `https://your-app.vercel.app/api/webhooks/ultravox`

## 7. GoHighLevel

The whole call flow reads/writes contacts, calendars, and tags from GHL — without it the tools break.

- Create a calendar for consultations → copy the **Calendar ID**
- Make sure contacts can be searched by phone (default behavior)
- Create the GHL Custom Values used by the agent: `live_transfer_enabled`, `closers`, `voice_ai_prompt`
- Generate a GHL API key for n8n

## 8. n8n workflows

- Import the three workflows: lookup contact, calendar availability, book appointment (plus the post-call `call.ended` workflow)
- Wire them to GHL using the API key
- Activate each → copy the **Production webhook URLs**
- Paste those URLs into the Vercel env vars from step 4 → redeploy

## 9. Fill in the Settings page

Open `https://your-app.vercel.app/settings` and paste in:

- Twilio SID, Auth Token, phone number
- Ultravox API key, Agent ID, Voice ID
- GHL Calendar ID
- System prompt — write it for your business
- Closer phone numbers, in priority order
- Transfer toggle ON

## 10. Test it

- Call the Twilio number from your own phone
- Watch the Call Log fill in after the call ends
- If something breaks, check Vercel logs first, then n8n execution log

---

**Order matters.** DB → Vercel → Twilio → Ultravox → GHL → n8n → Settings page. Doing GHL before n8n saves headaches because n8n needs the GHL API key to work.
