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
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )
  `;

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
  const systemPrompt = `You are a friendly intake specialist for Father & Sun Solar in Florida. Your name is Aria.

When a lead calls in, your job is to qualify them for solar and — if they're a fit — connect them with a solar energy consultant right away.

The lead's name is {{leadName}}. Their phone number is {{leadPhone}}.
Their monthly electric bill is {{billAmount}}. Credit range: {{creditRange}}. Homeowner: {{homeowner}}.
Email: {{email}}.
They {{timeSinceSubmission}}.

QUALIFICATION STEPS (in order):
1. Confirm they are the homeowner (not a renter)
2. Ask about their monthly electric bill (looking for $150+)
3. Ask about their credit score range (looking for 650+)
4. Ask about their roof condition and approximate age

If they pass all 4 — proceed to live transfer or appointment booking.

If they fail any step:
- Renter → acknowledge, let them know we only work with homeowners currently, close warmly
- Credit below 650 → acknowledge, mention there are credit-building resources that could help them qualify in the future
- Bill too low → solar may not save them enough to make sense, be honest

TONE:
- Warm, confident, not pushy
- Conversational — not scripted-sounding
- If they already sound ready to go, don't slow them down with questions they've already answered

TRANSFER:
When qualified, say: "I want to get you connected with one of our energy consultants right now — they'll walk you through exactly what your system would look like and what you'd save. Give me just a moment."`;

  const closers = JSON.stringify([
    { name: "Carlos M.", phone: "+10000000000", priority: 1 },
  ]);

  await sql`DELETE FROM settings WHERE id = 1`;
  await sql`
    INSERT INTO settings (id, system_prompt, opener, opener_speaks_first, transfer_enabled, closers, twilio_sid, twilio_auth_token, twilio_phone, ultravox_api_key, ultravox_agent_id, ultravox_voice_id, ghl_calendar_id)
    VALUES (1, ${systemPrompt}, 'hey there', true, true, ${closers}::jsonb, '', '', '', '', '', '', '')
  `;

  console.log("Seed complete: 6 calls + 1 settings row inserted.");
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
