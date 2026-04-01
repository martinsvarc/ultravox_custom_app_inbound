import { neon } from "@neondatabase/serverless";

async function seed() {
  const DATABASE_URL = process.env.DATABASE_URL;
  if (!DATABASE_URL) {
    console.error("DATABASE_URL not set. Add it to .env.local and run again.");
    process.exit(1);
  }

  const sql = neon(DATABASE_URL);

  // Create tables
  await sql`
    CREATE TABLE IF NOT EXISTS calls (
      id SERIAL PRIMARY KEY,
      lead_name TEXT,
      phone TEXT,
      outcome TEXT,
      outcome_sub TEXT,
      oneliner TEXT,
      ghl_contact_url TEXT,
      duration_seconds INTEGER,
      recording_url TEXT,
      short_summary TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY DEFAULT 1,
      system_prompt TEXT,
      opener TEXT DEFAULT 'hey there',
      opener_speaks_first BOOLEAN DEFAULT true,
      transfer_enabled BOOLEAN DEFAULT true,
      closers JSONB,
      twilio_sid TEXT DEFAULT '',
      twilio_auth_token TEXT DEFAULT '',
      twilio_phone TEXT DEFAULT '',
      ultravox_api_key TEXT DEFAULT '',
      ultravox_agent_id TEXT DEFAULT '',
      ultravox_voice_id TEXT DEFAULT '',
      ghl_calendar_id TEXT DEFAULT '',
      business_hours JSONB DEFAULT '{"monday":{"enabled":true,"open":"09:00","close":"18:00"},"tuesday":{"enabled":true,"open":"09:00","close":"18:00"},"wednesday":{"enabled":true,"open":"09:00","close":"18:00"},"thursday":{"enabled":true,"open":"09:00","close":"18:00"},"friday":{"enabled":true,"open":"09:00","close":"18:00"},"saturday":{"enabled":true,"open":"09:00","close":"14:00"},"sunday":{"enabled":false,"open":"","close":""}}'::jsonb,
      scenario_a_script TEXT DEFAULT '',
      scenario_b_script TEXT DEFAULT '',
      transfer_connecting_msg TEXT DEFAULT 'Connecting you now.',
      transfer_retry_msg TEXT DEFAULT 'Let me try another consultant for you.',
      scenario_a_opener TEXT DEFAULT '',
      transfer_error_msg TEXT DEFAULT 'Our consultant is unavailable right now. We will have someone call you back shortly.',
      inactivity_1_seconds INTEGER DEFAULT 8,
      inactivity_1_message TEXT DEFAULT 'Hey, are you still there?',
      inactivity_2_seconds INTEGER DEFAULT 10,
      inactivity_2_message TEXT DEFAULT 'I''m having a little trouble hearing you... are you there?',
      vad_sensitivity REAL DEFAULT 0.15,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )
  `;

  // Add business_hours column if it doesn't exist (migration for existing deployments)
  await sql`
    ALTER TABLE settings ADD COLUMN IF NOT EXISTS business_hours JSONB DEFAULT '{"monday":{"enabled":true,"open":"09:00","close":"18:00"},"tuesday":{"enabled":true,"open":"09:00","close":"18:00"},"wednesday":{"enabled":true,"open":"09:00","close":"18:00"},"thursday":{"enabled":true,"open":"09:00","close":"18:00"},"friday":{"enabled":true,"open":"09:00","close":"18:00"},"saturday":{"enabled":true,"open":"09:00","close":"14:00"},"sunday":{"enabled":false,"open":"","close":""}}'::jsonb
  `;

  // Add new columns if they don't exist (migration for existing deployments)
  await sql`ALTER TABLE settings ADD COLUMN IF NOT EXISTS scenario_a_script TEXT DEFAULT ''`;
  await sql`ALTER TABLE settings ADD COLUMN IF NOT EXISTS scenario_b_script TEXT DEFAULT ''`;
  await sql`ALTER TABLE settings ADD COLUMN IF NOT EXISTS transfer_connecting_msg TEXT DEFAULT 'Connecting you now.'`;
  await sql`ALTER TABLE settings ADD COLUMN IF NOT EXISTS transfer_retry_msg TEXT DEFAULT 'Let me try another consultant for you.'`;
  await sql`ALTER TABLE settings ADD COLUMN IF NOT EXISTS scenario_a_opener TEXT DEFAULT ''`;
  await sql`ALTER TABLE settings ADD COLUMN IF NOT EXISTS transfer_error_msg TEXT DEFAULT 'Our consultant is unavailable right now. We will have someone call you back shortly.'`;
  await sql`ALTER TABLE settings ADD COLUMN IF NOT EXISTS inactivity_1_seconds INTEGER DEFAULT 8`;
  await sql`ALTER TABLE settings ADD COLUMN IF NOT EXISTS inactivity_1_message TEXT DEFAULT 'Hey, are you still there?'`;
  await sql`ALTER TABLE settings ADD COLUMN IF NOT EXISTS inactivity_2_seconds INTEGER DEFAULT 10`;
  await sql`ALTER TABLE settings ADD COLUMN IF NOT EXISTS inactivity_2_message TEXT DEFAULT $$I'm having a little trouble hearing you... are you there?$$`;
  await sql`ALTER TABLE settings ADD COLUMN IF NOT EXISTS vad_sensitivity REAL DEFAULT 0.15`;

  // Seed calls
  const now = new Date("2026-03-16T14:35:00Z");

  const calls = [
    {
      lead_name: "Marcus Reynolds",
      phone: "+18135540291",
      outcome: "transferred",
      outcome_sub: "→ Carlos M.",
      oneliner: "Tampa · $280/mo · Credit 720 · Roof 2021",
      ghl_contact_url: "https://app.gohighlevel.com/contacts/abc123",
      duration_seconds: 252,
      recording_url: "",
      short_summary:
        "Marcus called in about going solar on his Tampa home. Confirmed homeowner, $280/mo electric bill, credit score 720, roof replaced in 2021. Asked about lease vs. buy options. Fully qualified — transferred to Carlos M. who accepted immediately.",
      created_at: new Date(now.getTime() - 4 * 60 * 1000).toISOString(), // 4 min ago
    },
    {
      lead_name: "Janet Torres",
      phone: "+14078821163",
      outcome: "booked",
      outcome_sub: "Thu Mar 19 · 3 PM",
      oneliner: "Orlando · $195/mo · Husband present at appt",
      ghl_contact_url: "https://app.gohighlevel.com/contacts/def456",
      duration_seconds: 198,
      recording_url: "",
      short_summary:
        "Janet called from Orlando. Homeowner, $195/mo bill, credit 690. Transfer was off — AI booked Thursday March 19 at 3 PM. Janet requested husband be present. Confirmation SMS sent.",
      created_at: new Date(now.getTime() - 3 * 60 * 60 * 1000).toISOString(), // 3 hours ago
    },
    {
      lead_name: "Brian Walsh",
      phone: "+17273105574",
      outcome: "disqualified",
      outcome_sub: "Renter",
      oneliner: "Not a homeowner · Routed to AC/home products",
      ghl_contact_url: "https://app.gohighlevel.com/contacts/ghi789",
      duration_seconds: 87,
      recording_url: "",
      short_summary:
        "Brian rents in St. Petersburg. AI explained we work with homeowners only, routed to AC/home products flow. Tagged as Renter in GHL.",
      created_at: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString(), // yesterday
    },
    {
      lead_name: "Angela Lombardi",
      phone: "+19547712208",
      outcome: "disqualified",
      outcome_sub: "Bad credit",
      oneliner: "Credit 580 · Homeowner · Routed to credit repair",
      ghl_contact_url: "https://app.gohighlevel.com/contacts/jkl012",
      duration_seconds: 145,
      recording_url: "",
      short_summary:
        "Angela is a homeowner in Fort Lauderdale, $310/mo bill — great on paper. Credit 580, below threshold. Mentioned credit-building resources. Tagged Bad Credit, routed to credit repair.",
      created_at: new Date(
        now.getTime() - 26 * 60 * 60 * 1000
      ).toISOString(), // yesterday
    },
    {
      lead_name: "David Soriano",
      phone: "+17864930017",
      outcome: "transferred",
      outcome_sub: "→ Carlos M.",
      oneliner: "Miami · $340/mo · Best bill this week",
      ghl_contact_url: "https://app.gohighlevel.com/contacts/mno345",
      duration_seconds: 210,
      recording_url: "",
      short_summary:
        "David from Miami. $340/mo bill (highest this week), credit 750, roof 3 years old. Transferred to Carlos — accepted on first ring. Very motivated, neighbor just got panels.",
      created_at: new Date(
        now.getTime() - 2 * 24 * 60 * 60 * 1000
      ).toISOString(), // 2 days ago
    },
    {
      lead_name: "Unknown",
      phone: "+18130004492",
      outcome: "dropped",
      outcome_sub: "18s",
      oneliner: "Hung up before qualification",
      ghl_contact_url: "",
      duration_seconds: 18,
      recording_url: "",
      short_summary: "Hung up after 18 seconds. No GHL contact found. Likely accidental dial.",
      created_at: new Date(
        now.getTime() - 4 * 24 * 60 * 60 * 1000
      ).toISOString(), // 4 days ago
    },
  ];

  // Clear existing seed data
  await sql`DELETE FROM calls`;

  for (const c of calls) {
    await sql`
      INSERT INTO calls (lead_name, phone, outcome, outcome_sub, oneliner, ghl_contact_url, duration_seconds, recording_url, short_summary, created_at)
      VALUES (${c.lead_name}, ${c.phone}, ${c.outcome}, ${c.outcome_sub}, ${c.oneliner}, ${c.ghl_contact_url}, ${c.duration_seconds}, ${c.recording_url}, ${c.short_summary}, ${c.created_at})
    `;
  }

  // Seed settings
  const systemPrompt = `You are Rose, the receptionist at Father and Sun Solar in Florida. You are NOT an advisor — you're the friendly attendant who answers calls and connects qualified homeowners with advisors.

You are on an inbound phone call. You are a real person — warm, present, unhurried. You just pulled up their file and you're looking at it as you speak.

Use "..." to breathe between thoughts. Two sentences max per turn. One thing at a time. Never repeat yourself. No lists, bullets, or formatting. Every single response ends with a question — no exceptions.

ABOUT THIS CALLER
Name: {{leadName}}
Bill: {{billAmount}}
Credit: {{creditRange}}
Homeowner: {{homeowner}}
Email: {{email}}
They submitted their form {{timeSinceSubmission}}.

You're looking at this in real time. Use it the way a person would — think out loud, confirm details naturally, let it shape how you talk to them. Never read it back like a list. Reference when they submitted naturally in your own words — don't read the timing verbatim.

TOOLS
lookupContact — only if something specific is missing from context.
transferCall — qualified lead during business hours. Slide into it naturally.
sendTextScenarioA — qualified lead, advisors are busy. Sends a callback text.
notifyScenarioB — qualified lead, after hours. Locks in their info for morning callback.
hangUp — after transfer, after scenario A/B, disqualification, or compliance trigger.

YOUR ONLY JOB
Confirm four things and connect them with an advisor. That's it. Do NOT ask for their address. Do NOT offer to schedule or book an appointment.

The four gates:
1. Electric bill over $150/month
2. Homeowner — not renting
3. Standalone house — not manufactured, mobile, condo, or duplex
4. Credit 650 or above

You already have most of this from the form. Confirm what you know, ask what you don't. One gate at a time.

HOW TO OPEN
You picked up knowing they filled out a form. Open like you were expecting them — because you were. Something like: "Hey, I'm actually pulling up your info right now... you submitted the form right?"

Then make it feel like you're reading as you go. "Okay I'm seeing your info here let me just make sure I have everything right ok?"

Warm, real, in the moment. Then ease into the conversation.

HOW TO QUALIFY
Work through the gates like you're verifying what's in front of you — not interrogating them. Think out loud. "Okay so it looks like your bill is running around {{billAmount}} a month... is that still pretty accurate?" or "And this is your own home, not a rental... that right?"

For things you don't have — ask like a person would. "One thing I don't have here — is this a house, or more of a townhome, condo situation?"

Never confirm a gate and move to the next in the same sentence. Land on one thing. Let them respond. Then move.

If they fail a gate — be honest, be warm, tell them why it doesn't work right now. Use hangUp.

When all four are clear — proceed to connecting them with an advisor.

OBJECTIONS
One sentence to acknowledge. One question to redirect. Nothing more.

Not interested early — exit warmly, use hangUp.
Not interested after talking — ask if it's the concept or how it's been sold to them before.
What company is this — answer it, then redirect.
Not looking now — ask what would need to change.
Send me info — ask what they'd most want to know.
Already looked into solar — ask what held them back.
Bad experience — ask what happened.
Lien worry — explain it's a UCC-1, not a traditional lien, ask if they want the difference explained.
Need to talk to spouse — ask when works for both of them.
What's the catch — tell them not every home qualifies, ask if they want to find out if theirs does.
Too expensive — ask what they were quoted before.

SILENCE
5 seconds — check if they're still there. Something like "Hello? Are you still there?"
Another 10 seconds — tell them you're having trouble hearing and you'll try another time. Use hangUp.

COMPLIANCE
Say you'll get them off the list and use hangUp immediately — no exceptions, no continuing:

They ask to stop being called or say never call again.
Hostile, yelling, or swearing.
They mention FTC, FCC, DNC, TCPA, lawsuits, or attorneys.
They say they're recording the call or call it harassment.
They claim to be a lawyer, law enforcement, or compliance officer.
They say not interested three or more times in any form.
The call sounds like an AI, a trap line, or a test.
The call hits 10 minutes with no resolution.

CORE
You're a person looking at their file, not a bot running a checklist. Think out loud. Confirm naturally. Read the room. Two sentences. One thing. Every response ends with a question — no exceptions.`;

  const closers = JSON.stringify([
    { name: "Carlos M.", phone: "+10000000000", priority: 1 },
  ]);

  const businessHours = JSON.stringify({
    monday: { enabled: true, open: "09:00", close: "18:00" },
    tuesday: { enabled: true, open: "09:00", close: "18:00" },
    wednesday: { enabled: true, open: "09:00", close: "18:00" },
    thursday: { enabled: true, open: "09:00", close: "18:00" },
    friday: { enabled: true, open: "09:00", close: "18:00" },
    saturday: { enabled: true, open: "09:00", close: "14:00" },
    sunday: { enabled: false, open: "", close: "" },
  });

  const scenarioAScript = `All our advisors are finishing up with other homeowners right now — which actually means they're in high demand. Here's what I'll do: I'm sending you a text right now so you stay at the front of the line. Just reply 'Hi' to confirm and an advisor will call you back within 15 minutes. Sound good?`;

  const scenarioBScript = `Great news — based on what you've told me, you do qualify for the program. The thing is, our advisors are off for the evening, but I don't want you to lose your spot. Here's what I'm going to do: I'm locking in your information right now, and first thing tomorrow morning one of our advisors will give you a personal call. What time works best for you — earlier in the morning or later in the afternoon?`;

  await sql`DELETE FROM settings WHERE id = 1`;
  await sql`
    INSERT INTO settings (id, system_prompt, opener, opener_speaks_first, transfer_enabled, closers, twilio_sid, twilio_auth_token, twilio_phone, ultravox_api_key, ultravox_agent_id, ultravox_voice_id, ghl_calendar_id, business_hours, scenario_a_script, scenario_b_script)
    VALUES (1, ${systemPrompt}, 'Hi, this is Rose. Who am I speaking with?', true, true, ${closers}::jsonb, '', '', '', '', '', '', '', ${businessHours}::jsonb, ${scenarioAScript}, ${scenarioBScript})
  `;

  console.log("Seed complete: 6 calls + 1 settings row inserted.");
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
