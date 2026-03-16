import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

interface Closer {
  name: string;
  phone: string;
  priority: number;
}

interface GHLContact {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  customFields?: Array<{
    id: string;
    value: string;
    fieldKey?: string;
  }>;
  dateAdded?: string;
}

function getTimeSinceSubmission(dateAdded?: string): string {
  if (!dateAdded) return "";
  const diff = Date.now() - new Date(dateAdded).getTime();
  const minutes = diff / (1000 * 60);
  if (minutes < 10) return "just submitted their form minutes ago";
  const hours = diff / (1000 * 60 * 60);
  if (hours < 24) return "submitted their form earlier today";
  const days = diff / (1000 * 60 * 60 * 24);
  if (days < 7) return "submitted their form a few days ago";
  return "submitted their form a while back";
}

function getCustomFieldValue(
  contact: GHLContact,
  key: string
): string {
  const field = contact.customFields?.find(
    (f) => f.fieldKey === key || f.id === key
  );
  return field?.value || "";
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
    const GHL_API_KEY = process.env.GHL_API_KEY || "";

    // Fetch settings and GHL contact in parallel
    const [settingsRows, contactResult] = await Promise.all([
      sql`SELECT * FROM settings WHERE id = 1`,
      (async () => {
        if (!GHL_API_KEY || !callerPhone) return null;
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 2000);
          const res = await fetch(
            `https://services.leadconnectorhq.com/contacts/?query=${encodeURIComponent(callerPhone)}`,
            {
              headers: {
                Authorization: `Bearer ${GHL_API_KEY}`,
                Version: "2021-07-28",
              },
              signal: controller.signal,
            }
          );
          clearTimeout(timeout);
          if (!res.ok) return null;
          const data = await res.json();
          const contacts = data.contacts || [];
          return contacts.length > 0 ? (contacts[0] as GHLContact) : null;
        } catch {
          return null;
        }
      })(),
    ]);

    if (settingsRows.length === 0) {
      return new NextResponse(
        '<?xml version="1.0" encoding="UTF-8"?><Response><Say>System not configured.</Say></Response>',
        { headers: { "Content-Type": "text/xml" } }
      );
    }

    const settings = settingsRows[0];
    const contact = contactResult as GHLContact | null;

    // Build template variables
    const leadName = contact
      ? [contact.firstName, contact.lastName].filter(Boolean).join(" ")
      : "";
    const timeSinceSubmission = getTimeSinceSubmission(contact?.dateAdded);

    const templateVars: Record<string, string> = {
      leadName: leadName,
      leadPhone: callerPhone,
      billAmount: contact ? getCustomFieldValue(contact, "billAmount") : "",
      creditRange: contact ? getCustomFieldValue(contact, "creditRange") : "",
      homeowner: contact ? getCustomFieldValue(contact, "homeowner") : "",
      email: contact?.email || "",
      timeSinceSubmission: timeSinceSubmission,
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
          modelToolName: "bookAppointment",
          description:
            "Book a solar consultation appointment for a qualified lead.",
          dynamicParameters: [
            {
              name: "contactId",
              location: "PARAMETER_LOCATION_BODY",
              schema: { type: "string", description: "The GHL contact ID" },
              required: true,
            },
            {
              name: "preferredTime",
              location: "PARAMETER_LOCATION_BODY",
              schema: {
                type: "string",
                description: "The preferred appointment time",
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
          contactId: contact?.id || "unknown",
          leadPhone: callerPhone,
          leadName: leadName,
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
