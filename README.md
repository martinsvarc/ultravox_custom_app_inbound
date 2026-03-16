# Voice AI — Father & Sun Solar

Management UI for an inbound voice AI agent built on Ultravox. Two screens: Call Log and Settings.

## Local Setup

```bash
npm install
```

### Environment Variables

Copy `.env.local` and fill in:

```
DATABASE_URL=postgresql://...              # Neon Postgres connection string
NEXT_PUBLIC_APP_URL=http://localhost:3000   # Your public URL (ngrok for local)
N8N_LOOKUP_CONTACT_URL=                    # N8N webhook for contact lookup
N8N_CALENDAR_AVAILABILITY_URL=             # N8N webhook for calendar slots
N8N_BOOK_APPOINTMENT_URL=                  # N8N webhook for booking
```

### Database Setup

Once `DATABASE_URL` is set, run the seed script to create tables and insert demo data:

```bash
npx tsx lib/seed.ts
```

### Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## ngrok for Local Testing

Ultravox and Twilio need to reach your tool endpoints from the public internet. Use ngrok:

```bash
ngrok http 3000
```

Then update `.env.local`:

```
NEXT_PUBLIC_APP_URL=https://your-subdomain.ngrok-free.app
```

Restart the dev server after changing this value.

## Twilio Webhook Configuration

In your Twilio console, set the webhook for your dedicated phone number:

- **URL:** `{NEXT_PUBLIC_APP_URL}/api/twilio/inbound`
- **Method:** POST
- **Content Type:** application/x-www-form-urlencoded

## Ultravox Webhook Configuration

Configure Ultravox to send `call.ended` events to:

- **URL:** `{NEXT_PUBLIC_APP_URL}/api/webhooks/ultravox`
- **Method:** POST

## N8N Webhook Contracts

Each tool route forwards to an N8N webhook and expects a specific response shape.

### Lookup Contact (`N8N_LOOKUP_CONTACT_URL`)

**Receives:**
```json
{ "phone": "+18135540291" }
```

**Returns:**
```json
{
  "found": true,
  "contactId": "abc123",
  "name": "Marcus Reynolds",
  "email": "marcus@example.com",
  "billAmount": "$280",
  "creditRange": "720",
  "homeowner": true,
  "submittedAt": "2026-03-16T14:00:00Z"
}
```

If not found, return `{ "found": false }`.

### Calendar Availability (`N8N_CALENDAR_AVAILABILITY_URL`)

**Receives:**
```json
{ "calendarId": "cal_abc123", "timezone": "America/New_York" }
```

**Returns:**
```json
{
  "slots": [
    "Thursday March 19 at 3:00 PM",
    "Friday March 20 at 10:00 AM"
  ]
}
```

### Book Appointment (`N8N_BOOK_APPOINTMENT_URL`)

**Receives:**
```json
{
  "contactId": "abc123",
  "calendarId": "cal_abc123",
  "slot": "Thursday March 19 at 3:00 PM",
  "leadName": "Marcus Reynolds",
  "leadPhone": "+18135540291"
}
```

**Returns:**
```json
{
  "success": true,
  "confirmedTime": "Thursday March 19 at 3:00 PM"
}
```

## Credentials

All credentials (Twilio SID, Auth Token, Ultravox API Key, Voice ID, etc.) are managed in the Settings page of the UI. They're stored in the database — not in environment variables (except `DATABASE_URL`).

## Deployment

Deploy to Vercel:

```bash
npx vercel
```

Set environment variables in Vercel dashboard:
- `DATABASE_URL`
- `NEXT_PUBLIC_APP_URL` (your Vercel deployment URL)
- `N8N_LOOKUP_CONTACT_URL`
- `N8N_CALENDAR_AVAILABILITY_URL`
- `N8N_BOOK_APPOINTMENT_URL`
