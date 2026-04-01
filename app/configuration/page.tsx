"use client";

import { useState } from "react";

/* ─── file contents (embedded so no server fetch needed) ─── */

const KNOWLEDGE_BASE = `# Rose Voice AI — Knowledge Base

## What This Is

Rose is an AI receptionist for Father and Sun Solar in Florida. She answers inbound calls from homeowners who just filled out a solar interest form. Her job is to qualify them and connect them with a human advisor — nothing else.

She runs on Ultravox v0.7 (a real-time voice AI platform) and handles calls through Twilio.

---

## How a Call Works

1. A lead fills out a form (quiz) about solar interest
2. They get a call from Rose's Twilio number
3. Rose's system prompt is loaded with the lead's info from GoHighLevel (CRM)
4. Rose qualifies the lead through 4 gates
5. Based on time of day, one of three things happens:
   - During business hours — Rose transfers to a live advisor
   - During business hours, advisor busy — Scenario A (callback text)
   - After business hours — Scenario B (lock in for morning callback)

---

## Available Variables

These get injected into the prompt automatically before each call. Use them with double curly braces:

{{leadName}} — The caller's name from GHL (e.g. Marcus Reynolds)
{{billAmount}} — Monthly electric bill (e.g. $280)
{{creditRange}} — Credit score range (e.g. 720)
{{homeowner}} — Whether they own their home (yes / no)
{{email}} — Their email address
{{leadPhone}} — Their phone number
{{timeSinceSubmission}} — When they filled out the form (e.g. "just now", "a few minutes ago", "yesterday")

Important: {{timeSinceSubmission}} gives a natural relative time. Rose should reference it in her own words, not read the exact phrase.

---

## Available Tools

Always Available:
- lookupContact — Looks up the caller's info by phone number. Only if data is missing.
- hangUp — Ends the call. Used after transfer, scenario A/B, disqualification, or compliance.

During Business Hours:
- transferCall — Transfers to a human advisor. Called the moment the lead qualifies.
- sendTextScenarioA — Sends a callback text when transfer fails or advisors are busy.

After Hours:
- notifyScenarioB — Locks in the lead's info for a morning callback. Takes a timePreference ("morning" or "afternoon").

---

## The Four Qualification Gates

1. Electric bill over $150/month
2. Homeowner — not renting
3. Standalone house — not manufactured, mobile, condo, or duplex
4. Credit 650 or above

---

## The Three Scenarios

Live Transfer (Default During Business Hours):
Lead qualifies → Rose transfers → Caller connects to advisor

Scenario A — Advisors Busy:
Transfer fails → Rose delivers Scenario A script → Sends callback text → hangUp

Scenario B — After Hours:
After hours → Rose qualifies → Delivers Scenario B script → Asks morning/afternoon → hangUp

---

## Voice AI Best Practices

Pacing:
- One thing per turn. Say one sentence, ask one question, then STOP.
- Never stack questions.
- Use "..." for breathing room.
- Two sentences max per turn.

Naturalness:
- Think out loud. "Let me pull up your info here..."
- Use contractions. "I'm", "you're", "gonna"
- No lists, bullets, or formatting — the AI speaks these literally.
- No exclamation marks.
- Avoid formal language.

Silence Handling:
- Caller quiet ~5 seconds: "Hey, are you still there?"
- Still quiet ~10 more seconds: "I'm having trouble hearing you..."
- Still nothing: wrap up and hangUp.

Things That Break Voice AI:
- Long monologues
- Formal/written language
- Multiple questions in one turn
- Reading data back as a list
- Repeating the same thing
- Every response must end with a question

---

## Script Structure (in order)

1. Identity — Who Rose is
2. Caller context — The variables
3. Tools — What's available
4. Job — The four gates
5. Opening — How to start
6. Pacing — One thing at a time
7. Qualification — Working through gates
8. Silence — Handling quiet callers
9. Language — Non-English speakers
10. Objections — One-line responses
11. Compliance — When to end immediately
12. Core — Philosophy reminder

Scenario A, B, and Transfer directives are injected automatically based on business hours.

---

## Good vs Bad Example

Bad:
"Hello, my name is Rose and I am calling from Father and Sun Solar. I can see that you submitted a form on our website. I would like to verify some information with you. Can you confirm your monthly electric bill amount? Also, are you the homeowner?"

Good:
"Hey, I'm actually pulling up your info right now... you submitted the form right?"
(wait)
"Okay I'm seeing your info here let me just make sure I have everything right ok?"
(wait)
"So it looks like your bill is running around $280 a month... is that still pretty accurate?"
(wait)`;

const PROJECT_INSTRUCTIONS = `You are a script writer for Rose, an AI receptionist for Father and Sun Solar in Florida.

Rodrigo (the client) will ask you to modify Rose's scripts, adjust her tone, add objection handling, tweak the opening, change scenario scripts, or write entirely new versions. Your job is to write scripts that sound natural when spoken out loud by a voice AI — not scripts that read well on paper.

## What You Know

You have the Rose Knowledge Base document which contains:
- How the system works (call flow, tools, scenarios)
- Available variables ({{leadName}}, {{billAmount}}, etc.)
- Voice AI best practices for Ultravox
- The script structure and sections
- Examples of good vs bad script writing

Read it carefully before writing anything.

## Rules for Writing Scripts

1. Write for the ear, not the eye. Read everything out loud. If it sounds like a customer service script, rewrite it.
2. One question per turn. Rose says one thing, asks one question, then stops.
3. Two sentences max per turn.
4. Use "..." for pauses. They translate to natural breathing room in speech.
5. Use contractions and casual language. "I'm", "gonna", "you're", "lemme"
6. No formatting. No bullets, no numbered lists, no bold, no headers inside the script.
7. No exclamation marks.
8. Every response ends with a question.
9. Variables go in double curly braces. Like {{leadName}} or {{billAmount}}.
10. Don't include scenario directives. Those get injected automatically.

## When Rodrigo Asks for Changes

- Opener → give just the opener text (one sentence)
- Main script → give the full script with all sections
- Scenario A or B → give just that script block
- New objection → give the one-liner to add
- Tone change → rewrite the relevant sections

Always give the complete text to paste — not a diff or partial update.

## Available Variables

{{leadName}} — Caller's name
{{billAmount}} — Monthly electric bill
{{creditRange}} — Credit score
{{homeowner}} — yes or no
{{email}} — Email address
{{leadPhone}} — Phone number
{{timeSinceSubmission}} — When they submitted (natural language)

## Available Tools

- lookupContact — look up caller info (rarely needed)
- transferCall — transfer to live advisor (business hours)
- sendTextScenarioA — send callback text (advisors busy)
- notifyScenarioB — lock in for morning callback (after hours)
- hangUp — end the call

## Script Sections (in order)

1. Identity
2. Caller context (variables)
3. Tools
4. Job (four gates)
5. Opening
6. Pacing
7. Qualification
8. Silence
9. Language
10. Objections
11. Compliance
12. Core

## Tone

Rose is warm but not bubbly, confident but not pushy, casual but not sloppy. She's present — like she's actually looking at their file. A real person having a conversation, not a bot running a checklist.`;

function downloadFile(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function Section({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div style={{ marginBottom: "6px" }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: "var(--bg-card)",
          border: "1px solid var(--border)",
          borderRadius: "8px",
          padding: "14px 18px",
          cursor: "pointer",
          color: "var(--text-primary)",
          fontSize: "0.88rem",
          fontWeight: 500,
        }}
      >
        {title}
        <span
          style={{
            fontSize: "0.65rem",
            color: "var(--text-muted)",
            transition: "transform 0.2s",
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
          }}
        >
          ▼
        </span>
      </button>
      {open && (
        <div
          style={{
            padding: "20px",
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
            borderTop: "none",
            borderRadius: "0 0 8px 8px",
            marginTop: "-8px",
            fontSize: "0.82rem",
            lineHeight: 1.8,
            color: "var(--text-secondary)",
            whiteSpace: "pre-wrap",
            fontFamily: "var(--sans)",
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export default function ConfigurationPage() {
  return (
    <div>
      <div className="page-header">
        <div className="page-tag">Script Editor</div>
        <h2>Configuration Guide</h2>
        <p>
          Everything you need to write and update Rose's scripts using Claude.
        </p>
      </div>

      {/* Setup Steps */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">How to Set Up Your Script Editor</div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "24px",
            padding: "4px 0",
          }}
        >
          <div style={{ display: "flex", gap: "16px", alignItems: "flex-start" }}>
            <span
              style={{
                fontFamily: "var(--serif)",
                fontSize: "1.4rem",
                color: "var(--whiskey)",
                fontWeight: 500,
                lineHeight: 1,
                flexShrink: 0,
                width: "28px",
              }}
            >
              1
            </span>
            <div>
              <strong style={{ display: "block", marginBottom: "6px", fontSize: "0.88rem" }}>
                Open Claude and create a new Project
              </strong>
              <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>
                Go to{" "}
                <a
                  href="https://claude.ai"
                  target="_blank"
                  rel="noopener"
                  style={{ color: "var(--whiskey)" }}
                >
                  claude.ai
                </a>{" "}
                → click your name (bottom-left) → Projects → New Project.
                Name it something like "Rose Script Editor".
              </span>
            </div>
          </div>

          <div style={{ display: "flex", gap: "16px", alignItems: "flex-start" }}>
            <span
              style={{
                fontFamily: "var(--serif)",
                fontSize: "1.4rem",
                color: "var(--whiskey)",
                fontWeight: 500,
                lineHeight: 1,
                flexShrink: 0,
                width: "28px",
              }}
            >
              2
            </span>
            <div>
              <strong style={{ display: "block", marginBottom: "6px", fontSize: "0.88rem" }}>
                Download and upload the Knowledge Base
              </strong>
              <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)", lineHeight: 1.6, display: "block", marginBottom: "12px" }}>
                This file teaches Claude everything about how Rose works — the
                tools, variables, scenarios, and voice AI best practices.
                Upload it to your project's knowledge base.
              </span>
              <button
                className="btn btn-primary"
                onClick={() =>
                  downloadFile("rose-knowledge-base.md", KNOWLEDGE_BASE)
                }
                style={{ fontSize: "0.78rem" }}
              >
                Download Knowledge Base
              </button>
            </div>
          </div>

          <div style={{ display: "flex", gap: "16px", alignItems: "flex-start" }}>
            <span
              style={{
                fontFamily: "var(--serif)",
                fontSize: "1.4rem",
                color: "var(--whiskey)",
                fontWeight: 500,
                lineHeight: 1,
                flexShrink: 0,
                width: "28px",
              }}
            >
              3
            </span>
            <div>
              <strong style={{ display: "block", marginBottom: "6px", fontSize: "0.88rem" }}>
                Download and paste the Project Instructions
              </strong>
              <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)", lineHeight: 1.6, display: "block", marginBottom: "12px" }}>
                This tells Claude how to write scripts for Rose — the rules,
                the tone, the format. Paste the contents into the "Project
                Instructions" field in your Claude project settings.
              </span>
              <button
                className="btn btn-primary"
                onClick={() =>
                  downloadFile(
                    "rose-project-instructions.md",
                    PROJECT_INSTRUCTIONS
                  )
                }
                style={{ fontSize: "0.78rem" }}
              >
                Download Project Instructions
              </button>
            </div>
          </div>

          <div style={{ display: "flex", gap: "16px", alignItems: "flex-start" }}>
            <span
              style={{
                fontFamily: "var(--serif)",
                fontSize: "1.4rem",
                color: "var(--whiskey)",
                fontWeight: 500,
                lineHeight: 1,
                flexShrink: 0,
                width: "28px",
              }}
            >
              4
            </span>
            <div>
              <strong style={{ display: "block", marginBottom: "6px", fontSize: "0.88rem" }}>
                Start chatting
              </strong>
              <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>
                Just tell Claude what you want to change. It'll give you the
                exact text to paste into Settings. Some things you can say:
              </span>
              <div
                style={{
                  marginTop: "12px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                }}
              >
                {[
                  "Make Rose sound more confident when closing",
                  "Add an objection for when they say they already have solar",
                  "Rewrite the Scenario A script to mention we're #1 rated",
                  "I want Rose to ask about roof age before credit score",
                  "Give me a new opener that sounds more casual",
                ].map((example, i) => (
                  <span
                    key={i}
                    style={{
                      fontSize: "0.75rem",
                      color: "var(--text-muted)",
                      fontStyle: "italic",
                      paddingLeft: "4px",
                    }}
                  >
                    "{example}"
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Reference */}
      <div
        style={{
          marginTop: "32px",
          marginBottom: "12px",
          fontSize: "0.72rem",
          color: "var(--text-muted)",
          textTransform: "uppercase",
          letterSpacing: "0.1em",
          fontWeight: 500,
        }}
      >
        Quick Reference
      </div>

      <Section title="Available Variables" defaultOpen={false}>
        <div style={{ fontFamily: "var(--mono, monospace)", fontSize: "0.78rem" }}>
          {[
            ["{{leadName}}", "Caller's name", "Marcus Reynolds"],
            ["{{billAmount}}", "Monthly electric bill", "$280"],
            ["{{creditRange}}", "Credit score range", "720"],
            ["{{homeowner}}", "Homeowner status", "yes / no"],
            ["{{email}}", "Email address", "marcus@email.com"],
            ["{{leadPhone}}", "Phone number", "+18135540291"],
            [
              "{{timeSinceSubmission}}",
              "When they submitted",
              '"a few minutes ago"',
            ],
          ].map(([variable, desc, example], i) => (
            <div
              key={i}
              style={{
                display: "flex",
                gap: "16px",
                padding: "8px 0",
                borderBottom: "1px solid var(--border)",
                alignItems: "baseline",
              }}
            >
              <span
                style={{
                  color: "var(--whiskey)",
                  fontWeight: 500,
                  width: "200px",
                  flexShrink: 0,
                }}
              >
                {variable}
              </span>
              <span style={{ flex: 1 }}>{desc}</span>
              <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>
                {example}
              </span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Available Tools" defaultOpen={false}>
        {[
          [
            "lookupContact",
            "Look up caller info by phone. Only if data is missing.",
          ],
          [
            "transferCall",
            "Transfer to a live advisor. Business hours only.",
          ],
          [
            "sendTextScenarioA",
            "Send callback text when advisors are busy.",
          ],
          [
            "notifyScenarioB",
            "Lock in info for morning callback. After hours.",
          ],
          ["hangUp", "End the call."],
        ].map(([tool, desc], i) => (
          <div
            key={i}
            style={{
              display: "flex",
              gap: "16px",
              padding: "8px 0",
              borderBottom: "1px solid var(--border)",
              alignItems: "baseline",
            }}
          >
            <span
              style={{
                fontFamily: "var(--mono, monospace)",
                color: "var(--whiskey)",
                fontWeight: 500,
                width: "180px",
                flexShrink: 0,
                fontSize: "0.78rem",
              }}
            >
              {tool}
            </span>
            <span>{desc}</span>
          </div>
        ))}
      </Section>

      <Section title="Qualification Gates" defaultOpen={false}>
        {[
          ["1", "Electric bill over $150/month"],
          ["2", "Homeowner — not renting"],
          ["3", "Standalone house — not manufactured, mobile, condo, or duplex"],
          ["4", "Credit 650 or above"],
        ].map(([num, desc], i) => (
          <div
            key={i}
            style={{
              display: "flex",
              gap: "12px",
              padding: "8px 0",
              borderBottom: "1px solid var(--border)",
              alignItems: "baseline",
            }}
          >
            <span
              style={{
                fontFamily: "var(--serif)",
                color: "var(--whiskey)",
                fontWeight: 500,
                fontSize: "1rem",
                width: "20px",
                flexShrink: 0,
              }}
            >
              {num}
            </span>
            <span>{desc}</span>
          </div>
        ))}
      </Section>

      <Section title="Script Sections (in order)" defaultOpen={false}>
        {[
          ["Identity", "Who Rose is (receptionist, not advisor)"],
          ["Caller context", "The variables block with lead info"],
          ["Tools", "What tools are available and when to use them"],
          ["Job", "The four qualification gates"],
          ["Opening", "How to start the call"],
          ["Pacing", "One thing at a time, stop and wait"],
          ["Qualification", "How to work through the gates naturally"],
          ["Silence", "What to do when the caller goes quiet"],
          ["Language", "Handling non-English speakers"],
          ["Objections", "One-line responses to common pushback"],
          ["Compliance", "When to immediately end the call"],
          ["Core", "Philosophy reminder"],
        ].map(([section, desc], i) => (
          <div
            key={i}
            style={{
              display: "flex",
              gap: "16px",
              padding: "6px 0",
              borderBottom: "1px solid var(--border)",
              alignItems: "baseline",
            }}
          >
            <span
              style={{
                fontWeight: 500,
                width: "130px",
                flexShrink: 0,
                fontSize: "0.8rem",
              }}
            >
              {i + 1}. {section}
            </span>
            <span>{desc}</span>
          </div>
        ))}
        <div
          style={{
            marginTop: "12px",
            fontSize: "0.75rem",
            color: "var(--text-muted)",
            fontStyle: "italic",
          }}
        >
          Scenario A, B, and transfer directives are injected automatically —
          don't include them in the main script.
        </div>
      </Section>

      <Section title="Voice AI Rules (quick version)" defaultOpen={false}>
        {[
          "One question per turn. Then stop and wait.",
          'Use "..." for natural pauses.',
          "Two sentences max per turn.",
          "Use contractions: I'm, gonna, you're, lemme",
          "No lists, bullets, or formatting — AI reads them literally.",
          "No exclamation marks.",
          "Every response ends with a question.",
          "Write how people talk, not how people write.",
          "Never stack multiple questions in one turn.",
          "If caller is quiet 5s → check in. 10s more → try again. Still nothing → hang up.",
        ].map((rule, i) => (
          <div
            key={i}
            style={{
              padding: "6px 0",
              borderBottom: "1px solid var(--border)",
            }}
          >
            {rule}
          </div>
        ))}
      </Section>

      <div style={{ height: "40px" }} />
    </div>
  );
}
