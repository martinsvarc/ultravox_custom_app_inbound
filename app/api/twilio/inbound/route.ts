import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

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

    // Template variables — lookupContact tool will populate these mid-call
    // We only fill what we know at call start (phone number)
    const templateVars: Record<string, string> = {
      leadName: "",
      leadPhone: callerPhone,
      billAmount: "",
      creditRange: "",
      homeowner: "",
      email: "",
      timeSinceSubmission: "",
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
            "Look up information about the lead calling based on their phone number. Call this at the start of every conversation.",
          dynamicParameters: [
            {
              name: "phone",
              location: "PARAMETER_LOCATION_BODY",
              schema: {
                type: "string",
                description: "The caller's phone number",
              },
              required: true,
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
        firstSpeakerSettings: { agent: {} },
        recordingEnabled: true,
        selectedTools,
        metadata: {
          contactId: "unknown",
          leadPhone: callerPhone,
          leadName: "",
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
