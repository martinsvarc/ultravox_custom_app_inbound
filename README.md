# Voice AI — Father & Sun Solar

Management UI for an inbound voice AI agent built on Ultravox. Two screens: Call Log and Settings.

## Local Setup

```bash
npm install
```

### Environment Variables

Copy `.env.local` and fill in:

```
DATABASE_URL=postgresql://...    # Neon Postgres connection string
GHL_API_KEY=...                  # GoHighLevel private API key
NEXT_PUBLIC_APP_URL=http://localhost:3000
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

## Credentials

All credentials (Twilio SID, Auth Token, Ultravox API Key, Voice ID, etc.) are managed in the Settings page of the UI. They're stored in the database — not in environment variables (except `DATABASE_URL` and `GHL_API_KEY`).

## Deployment

Deploy to Vercel:

```bash
npx vercel
```

Set environment variables in Vercel dashboard:
- `DATABASE_URL`
- `GHL_API_KEY`
- `NEXT_PUBLIC_APP_URL` (your Vercel deployment URL)
