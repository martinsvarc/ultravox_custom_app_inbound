import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

const APP_URL_RAW =
  process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
const APP_URL = APP_URL_RAW.replace(/\/+$/, "");

interface Closer {
  name: string;
  phone: string;
  priority: number;
}

function populatePrompt(
  template: string,
  vars: Record<string, string>
): string {
  let result = template;
  for (const [key, value] of Object.entries(vars)) {
    result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, "g"), value);
  }
  return result;
}

function getTimeSinceSubmission(submittedAt?: string): string {
  if (!submittedAt) return "";
  const diff = Date.now() - new Date(submittedAt).getTime();
  const minutes = diff / (1000 * 60);
  if (minutes < 10) return "just submitted their form minutes ago";
  const hours = diff / (1000 * 60 * 60);
  if (hours < 24) return "submitted their form earlier today";
  const days = diff / (1000 * 60 * 60 * 24);
  if (days < 7) return "submitted their form a few days ago";
  return "submitted their form a while back";
}

interface LookupResult {
  found: boolean;
  name?: string;
  contactId?: string;
  billAmount?: string;
  creditRange?: string;
  homeowner?: boolean;
  email?: string;
  submittedAt?: string;
}

async function lookupContactBeforeCall(
  phone: string
): Promise<LookupResult | null> {
  const n8nUrl = process.env.N8N_LOOKUP_CONTACT_URL;
  if (!n8nUrl || !phone) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2000);

  try {
    const res = await fetch(n8nUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) return null;
    const data = await res.json();
    if (!data.found) return null;
    return data as LookupResult;
  } catch {
    clearTimeout(timeout);
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.text();
    const params = new URLSearchParams(formData);
    const callerPhone = params.get("From") || "";

    const sql = getDb();

    // Fetch settings
    const settingsRows = await sql`SELECT * FROM settings WHERE id = 1`;

    if (settingsRows.length === 0) {
      return new NextResponse(
        '<?xml version="1.0" encoding="UTF-8"?><Response><Say>System not configured.</Say></Response>',
        { headers: { "Content-Type": "text/xml" } }
      );
    }

    const settings = settingsRows[0];

    // Pre-call GHL lookup via N8N (2s timeout, fallback to empty strings)
    const lookup = await lookupContactBeforeCall(callerPhone);

    const contactId = lookup?.contactId || "unknown";
    const leadName = lookup?.name || "";

    // Build template vars with real data from GHL if available
    const templateVars: Record<string, string> = {
      leadName,
      leadPhone: callerPhone,
      billAmount: lookup?.billAmount || "",
      creditRange: lookup?.creditRange || "",
      homeowner:
        lookup?.homeowner !== undefined
          ? lookup.homeowner
            ? "yes"
            : "no"
          : "",
      email: lookup?.email || "",
      timeSinceSubmission: getTimeSinceSubmission(lookup?.submittedAt),
    };

    const systemPrompt = populatePrompt(
      settings.system_prompt || "",
      templateVars
    );

    // Build selectedTools
    const selectedTools: object[] = [
      {
        temporaryTool: {
          modelToolName: "lookupContact",
          description:
            "Look up information about the lead calling based on their phone number. The caller's information is already loaded in your context — only use this tool if specific data is missing or needs refreshing mid-call. Do not call it at the start of every call.",
          dynamicParameters: [],
          staticParameters: [
            {
              name: "phone",
              location: "PARAMETER_LOCATION_BODY",
              value: callerPhone,
            },
          ],
          http: {
            baseUrlPattern: `${APP_URL}/api/tools/lookup-contact`,
            httpMethod: "POST",
          },
        },
      },
      {
        temporaryTool: {
          modelToolName: "calendarAvailability",
          description:
            "Fetch available appointment slots from the calendar. Call this before offering times to the lead.",
          dynamicParameters: [
            {
              name: "calendarId",
              location: "PARAMETER_LOCATION_BODY",
              schema: {
                type: "string",
                description: "The calendar ID to check availability for",
              },
              required: true,
            },
            {
              name: "timezone",
              location: "PARAMETER_LOCATION_BODY",
              schema: {
                type: "string",
                description:
                  "The lead's timezone, e.g. America/New_York",
              },
              required: true,
            },
          ],
          http: {
            baseUrlPattern: `${APP_URL}/api/tools/calendar-availability`,
            httpMethod: "POST",
          },
        },
      },
      {
        temporaryTool: {
          modelToolName: "bookAppointment",
          description:
            "Book a solar consultation appointment for a qualified lead. Use after the lead has chosen a time slot.",
          dynamicParameters: [
            {
              name: "contactId",
              location: "PARAMETER_LOCATION_BODY",
              schema: { type: "string", description: "The GHL contact ID" },
              required: true,
            },
            {
              name: "calendarId",
              location: "PARAMETER_LOCATION_BODY",
              schema: { type: "string", description: "The calendar ID" },
              required: true,
            },
            {
              name: "slot",
              location: "PARAMETER_LOCATION_BODY",
              schema: {
                type: "string",
                description:
                  "The chosen appointment slot, e.g. 'Thursday March 19 at 3:00 PM'",
              },
              required: true,
            },
            {
              name: "leadName",
              location: "PARAMETER_LOCATION_BODY",
              schema: { type: "string", description: "The lead's full name" },
              required: true,
            },
            {
              name: "leadPhone",
              location: "PARAMETER_LOCATION_BODY",
              schema: {
                type: "string",
                description: "The lead's phone number",
              },
              required: true,
            },
          ],
          http: {
            baseUrlPattern: `${APP_URL}/api/tools/book-appointment`,
            httpMethod: "POST",
          },
        },
      },
      {
        toolName: "hangUp",
      },
    ];

    // Add warm transfer if enabled
    const closers = (settings.closers || []) as Closer[];
    if (settings.transfer_enabled && closers.length > 0) {
      selectedTools.push({
        temporaryTool: {
          modelToolName: "warmTransfer",
          description:
            "Transfer the call to a solar energy consultant. Use this when a lead is qualified and ready to speak with a closer.",
          dynamicParameters: [
            {
              name: "callSid",
              location: "PARAMETER_LOCATION_BODY",
              schema: { type: "string", description: "The Twilio call SID" },
              required: true,
            },
            {
              name: "contactId",
              location: "PARAMETER_LOCATION_BODY",
              schema: { type: "string", description: "The GHL contact ID" },
              required: true,
            },
          ],
          http: {
            baseUrlPattern: `${APP_URL}/api/tools/warm-transfer`,
            httpMethod: "POST",
          },
        },
      });
    }

    // Create Ultravox call
    const ultravoxRes = await fetch("https://api.ultravox.ai/api/calls", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": settings.ultravox_api_key || "",
      },
      body: JSON.stringify({
        systemPrompt,
        model: "fixie-ai/ultravox-v0.7",
        voice: settings.ultravox_voice_id || undefined,
        medium: { twilio: {} },
        firstSpeakerSettings: settings.opener_speaks_first !== false
          ? { agent: { text: settings.opener || "hey there" } }
          : { user: {} },
        recordingEnabled: true,
        selectedTools,
        metadata: {
          contactId,
          leadPhone: callerPhone,
          leadName,
        },
      }),
    });

    if (!ultravoxRes.ok) {
      const err = await ultravoxRes.text();
      console.error("Ultravox API error:", err);
      return new NextResponse(
        '<?xml version="1.0" encoding="UTF-8"?><Response><Say>We are experiencing technical difficulties. Please try again later.</Say></Response>',
        { headers: { "Content-Type": "text/xml" } }
      );
    }

    const ultravoxData = await ultravoxRes.json();
    const joinUrl = ultravoxData.joinUrl;

    const twiml = `<?xml version="1.0" encoding="UTF-8"?>\n<Response>\n  <Connect>\n    <Stream url="${joinUrl}" />\n  </Connect>\n</Response>`;

    return new NextResponse(twiml, {
      headers: { "Content-Type": "text/xml" },
    });
  } catch (error) {
    console.error("Twilio inbound error:", error);
    return new NextResponse(
      '<?xml version="1.0" encoding="UTF-8"?><Response><Say>An error occurred. Please try again later.</Say></Response>',
      { headers: { "Content-Type": "text/xml" } }
    );
  }
}
