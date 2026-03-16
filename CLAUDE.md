# CLAUDE.md
> This file is read automatically by Claude Code on every session.
> Do not skip it. Everything you build here depends on understanding it.

---

## What This Is

A management UI for an inbound voice AI agent built on Ultravox.

The agent answers calls from solar leads, qualifies them in real time, and either transfers them live to a closer or books an appointment — all without a human involved. This UI is how the client (Rodrigo, non-technical) controls that system and sees what's happening.

**Two screens. That's the whole app.**

1. **Call Log** — every inbound call, what happened, who it was
2. **Settings** — transfer toggle, closer numbers, AI system prompt

---

## The Goal

Rodrigo opens this and immediately knows:
- Are transfers on or off right now
- Who called today and what happened
- If something looks off, he can fix the prompt without calling anyone

That's it. Nothing else this app needs to do.

---

## The Standard Every Screen Gets Measured Against

> *Does this create any question in the user's head?*

If yes — it's not done. Strip it back until the question disappears.

The platform removes thinking. It removes effort. It creates peace, not panic.

Every screen does one thing. One purpose. One action. Zero questions.
Open it and you already know what to do — not because it's been explained, but because it's so obvious it doesn't need to be.

**When complexity wants to creep in — come back to this question.**

---

## What You're Working With

- `ultravox-ui.html` — the current UI. This is the reference and the starting point.
- `ARCHITECTURE.md` — the full technical picture: how calls flow, what tools exist, how data moves
- `DESIGN.md` — the design system, tokens, typography, the visual philosophy

Read both before touching anything.

---

## Non-Negotiables

**On design:**
- Dark. Deep backgrounds. Quiet. Feels like 6am — not a dashboard you manage, a place you want to open.
- Playfair Display for anything with emotional weight (outcomes, headlines)
- DM Sans for everything functional (labels, body, inputs)
- Whiskey (`#FFDE59`) is the only accent. Used sparingly. It means something when it appears.
- Grain texture overlay on body. Always. It's what gives the UI its feel.
- Never add a feature without asking: does this create a question in the user's head?

**On the call log:**
- Outcome is the most dominant thing on each row. Not a badge — the word itself, large, colored.
- One line of context per call. Not a paragraph.
- Name, time, GHL link. That's all that's needed.

**On settings:**
- Toggle is the hero. It should feel like flipping a switch that actually does something.
- Closer numbers: editable inline, priority order visible, add/remove without a modal
- Prompt textarea: just text. Save button. That's the whole interface.

**On the build:**
- No frameworks. This is a single HTML file.
- All styles in `<style>`. All JS in `<script>`. No external dependencies except Google Fonts.
- Keep it portable. Rodrigo needs to be able to open this file directly in a browser while the backend is being wired up.

---

## The Backend Contract
> What the UI reads and writes. Build the frontend against this shape.

**Ultravox reads at call start (from Settings):**
```json
{
  "systemPrompt": "string",
  "transferEnabled": true,
  "closers": [
    { "name": "Carlos M.", "phone": "+18135550192", "priority": 1 },
    { "name": "Sofia R.",  "phone": "+14075550192", "priority": 2 }
  ]
}
```

**N8N writes after each call (to Call Log):**
```json
{
  "leadName": "Marcus Reynolds",
  "phone": "+18135540291",
  "outcome": "transferred",
  "outcomeSub": "→ Carlos M.",
  "oneliner": "Tampa · $280/mo · Credit 720 · Roof 2021",
  "timestamp": "2026-03-16T14:31:00Z",
  "ghlContactUrl": "https://app.gohighlevel.com/contacts/abc123",
  "duration": 252
}
```

`outcome` is one of: `transferred` | `booked` | `disqualified` | `dropped`

---

## Project Context

- **Client:** Rodrigo Araujo / Father & Sun Solar (Florida)
- **Provider:** Solar Ops Mafia / Free Morpheus Enterprises LLC
- **Voice AI:** Ultravox v0.7 / GLM 4.6
- **Telephony:** Twilio dedicated number (separate from GHL SMS number)
- **CRM:** GoHighLevel — all contact data lives there
- **Post-call automation:** N8N webhook → updates GHL contact, fires tags, writes to this UI
- **Contract ref:** MCSDM-9SNQ7-MSJAQ-KYCCN
