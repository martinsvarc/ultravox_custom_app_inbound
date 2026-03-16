# ARCHITECTURE.md
> The full technical picture. How calls flow, what tools exist, how data moves.

---

## The Call Flow

```
Lead fills funnel form (Lucas's side)
    → Contact created in GHL immediately

Lead clicks "Talk Now" button on funnel
    → Dials dedicated Twilio number
    → Twilio routes to Ultravox webhook
    → Ultravox AI agent answers

--- DURING THE CALL ---

Tool: lookupContact
    → Caller phone → GHL API search
    → Returns: name, bill, credit, homeowner status, qualified field
    → If not found: AI asks qualifying questions from scratch

Qualification gate (all 4 must pass):
    1. Homeowner? → fail = Renter tag, exit warmly
    2. Credit 650+? → fail = Bad Credit tag, credit repair routing
    3. Bill $150+/mo? → fail = Low Bill tag, solar not viable
    4. Roof condition? → flag for closer if uncertain

IF qualified + transfer toggle ON:
    Tool: warmTransfer
    → AI briefs closer: name, bill, credit, roof, what they said
    → Closer accepts → lead and closer connected, AI drops
    → Closer rejects or no answer → fall through to bookAppointment

IF qualified + transfer toggle OFF (or transfer failed):
    Tool: calendarAvailability
    → Fetches open slots from GHL calendar
    → AI collects lead preference in conversation

    Tool: bookAppointment
    → Creates appointment in GHL calendar
    → AI confirms date/time back to lead on the call

IF disqualified:
    Tool: updateContact (fires immediately on disqualification)
    → Tags: Renter / Bad Credit / Low Bill / Disqualified via Voice
    → Routes to correct GHL pipeline
    → AI exits the call warmly

--- AFTER THE CALL ---

Ultravox fires call.ended webhook → N8N

N8N processes:
    → Extracts outcome, duration, transcript summary
    → Calls GHL API: update contact (tags, pipeline stage, call summary)
    → Calls UI API: POST new call record to call log
    → IF appointment booked: triggers GHL confirmation SMS workflow
```

---

## The 4 Ultravox Tools

### 1. lookupContact
**When:** Fires immediately on call connect  
**Input:** Caller phone number (from Twilio `From` param)  
**Output:** Contact object or null  
```
GET /contacts/search?phone={{callerPhone}}
Returns: { id, name, bill, creditScore, homeowner, qualified, pipelineStage }
```

### 2. warmTransfer
**When:** Lead qualifies + transfer toggle is ON  
**Input:** Closer phone list (priority order from Settings)  
**Behavior:** Tries closer #1, falls back to #2, etc. If all fail → bookAppointment  
**Type:** Warm (INVITE method) — closer hears AI briefing before accepting  
```
Built-in Ultravox warmTransfer tool
Target: read from GHL Custom Value at call creation time
```

### 3. calendarAvailability
**When:** Before bookAppointment — AI needs slots to offer  
**Input:** Calendar ID  
**Output:** Next 5 available slots  
```
GET /calendars/{calendarId}/free-slots?from=now&count=5
```

### 4. bookAppointment
**When:** Transfer path not available, or transfer toggle OFF  
**Input:** Contact ID + selected time slot  
**Output:** Appointment confirmation details  
```
POST /calendars/appointments
{ contactId, calendarId, startTime, title: "Solar Consultation" }
```

### 5. updateContact (post-call, via N8N)
**When:** Call ends — N8N webhook  
**Input:** Contact ID + outcome data  
**Writes:** Call summary, outcome tag, pipeline stage movement  
```
PATCH /contacts/{contactId}
{ tags: [...], customFields: { callSummary, lastCallOutcome }, pipelineStageId }
```

---

## Transfer Toggle Architecture

```
Rodrigo flips toggle in UI
    → PATCH request → updates GHL Custom Value: live_transfer_enabled

Twilio receives inbound call
    → Fires webhook to middleware (N8N or lightweight server)

Middleware:
    → GET GHL Custom Value: live_transfer_enabled
    → GET GHL Custom Value: closers (ordered list)
    → Builds Ultravox call payload
    → IF toggle ON:  includes warmTransfer tool + closer numbers
    → IF toggle OFF: excludes warmTransfer tool entirely
    → POST /calls to Ultravox API
    → Returns joinUrl to Twilio
```

The toggle controls tool presence at call creation. No Ultravox config changes needed ever.

---

## Concurrent Calls

Not a problem. Each inbound call fires an independent webhook. Ultravox paid plan = unlimited concurrency. 5 calls at once = 5 completely separate AI instances. The only bottleneck is closers — if all closers are busy, all qualified leads fall back to appointment booking automatically.

---

## Phone Number Setup

| Number | Purpose | Owner |
|--------|---------|-------|
| GHL Lead Connector number | All SMS (outbound AI SMS, inbound replies) | GHL / N8N |
| Dedicated Twilio number | Talk Now inbound calls only | Ultravox |

GHL Lead Connector = GHL's wrapped Twilio. No direct webhook control over it.
New clean Twilio number → imported into Ultravox → full control.
Funnel "Talk Now" button points to the Twilio number.
Zero conflict between voice and SMS.

---

## Post-Call Data Shape (N8N → UI)

```json
{
  "leadName": "string",
  "phone": "string",
  "outcome": "transferred | booked | disqualified | dropped",
  "outcomeSub": "→ Closer Name | Appt date/time | Renter | Bad credit | duration",
  "oneliner": "City · $Xmo · Credit score · Roof info · key detail",
  "timestamp": "ISO 8601",
  "ghlContactUrl": "string",
  "duration": "seconds (integer)"
}
```

---

## GHL Custom Values Used

| Key | Type | Set by | Read by |
|-----|------|--------|---------|
| `live_transfer_enabled` | boolean | UI toggle | Middleware at call start |
| `closers` | JSON array | UI settings | Middleware at call start |
| `voice_ai_prompt` | string | UI prompt editor | Ultravox agent at call start |

---

## Ultravox Call Stages

Three stages. Each has isolated instructions — more reliable behavior from GLM 4.6.

1. **Greeting** — look up contact, personalize opening, don't re-ask info GHL already has
2. **Qualification** — ask the 4 gate questions in order, handle failures gracefully
3a. **Transfer** — brief closer, warm handoff
3b. **Booking** — offer slots, confirm time, close warmly
3c. **Disqualify** — empathetic exit, no dead ends

---

## Model

Ultravox v0.7 / GLM 4.6 (default since Dec 22 2025)  
Better instruction following than Llama 3.3. No need for "you MUST" language in prompts.  
Tool calling accuracy is significantly improved.
