import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");

interface Closer {
  name: string;
  phone: string;
  priority: number;
}

export async function POST(req: NextRequest) {
  const formData = await req.text();
  const params = new URLSearchParams(formData);
  const dialCallStatus = params.get("DialCallStatus") || "";

  console.log("warmTransfer status callback — DialCallStatus:", dialCallStatus);

  if (dialCallStatus === "completed") {
    // Closer answered and finished — done
    return new NextResponse(
      '<?xml version="1.0" encoding="UTF-8"?><Response><Hangup/></Response>',
      { headers: { "Content-Type": "text/xml" } }
    );
  }

  // Closer didn't pick up — spin up a new Ultravox session in booking-only mode
  console.log("warmTransfer: closer unavailable, falling back to booking");

  try {
    const sql = getDb();
    const rows = await sql`SELECT * FROM settings WHERE id = 1`;
    if (rows.length === 0) throw new Error("No settings");

    const s = rows[0];
    const apiKey = s.ultravox_api_key || "";
    const closers = (s.closers || []) as Closer[];
    const nextCloser = closers.sort((a: Closer, b: Closer) => a.priority - b.priority)[1]; // try #2 closer if exists

    // If there's a second closer, try them instead
    if (nextCloser && dialCallStatus === "no-answer") {
      console.log("warmTransfer: trying next closer:", nextCloser.name);
      const twimlPhone = s.twilio_phone || "";
      const callerIdAttr = twimlPhone ? ` callerId="${twimlPhone}"` : "";
      return new NextResponse(
        `<?xml version="1.0" encoding="UTF-8"?><Response><Say>Let me try another consultant for you.</Say><Dial${callerIdAttr} timeout="15" action="${APP_URL}/api/tools/warm-transfer/status"><Number>${nextCloser.phone}</Number></Dial></Response>`,
        { headers: { "Content-Type": "text/xml" } }
      );
    }

    // No more closers — fall back to a booking-only Ultravox session
    const bookingPrompt = `${s.system_prompt || "You are a scheduling assistant for Father and Sun Solar."}

IMPORTANT: The caller was just on hold while we tried to connect them with a consultant, but no one was available. Acknowledge this warmly and immediately offer to book an appointment instead. Do NOT attempt to re-qualify them — they are already qualified. Your only job now is to book a time that works for them using the bookAppointment tool.`;

    const selectedTools = [
      {
        temporaryTool: {
          modelToolName: "bookAppointment",
          description: "Book a solar consultation appointment. Before calling this tool you MUST have confirmed both a time AND the lead's home address. Ask for the address if you don't have it.",
          dynamicParameters: [
            {
              name: "time",
              location: "PARAMETER_LOCATION_BODY",
              schema: {
                type: "string",
                description: "The appointment time, e.g. 'tomorrow 2 pm'",
              },
              required: true,
            },
            {
              name: "address",
              location: "PARAMETER_LOCATION_BODY",
              schema: {
                type: "string",
                description: "The lead's full home address, e.g. '123 Main St, Tampa, FL 33601'",
              },
              required: true,
            },
          ],
          staticParameters: [
            {
              name: "calendarId",
              location: "PARAMETER_LOCATION_BODY",
              value: s.ghl_calendar_id || "",
            },
          ],
          http: {
            baseUrlPattern: "https://n8n.fatherandsun.solar/webhook/book-appointment",
            httpMethod: "POST",
          },
        },
      },
      { toolName: "hangUp" },
    ];

    const uvRes = await fetch("https://api.ultravox.ai/api/calls", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": apiKey,
      },
      body: JSON.stringify({
        systemPrompt: bookingPrompt,
        model: "fixie-ai/ultravox-v0.7",
        voice: s.ultravox_voice_id || undefined,
        medium: { twilio: {} },
        firstSpeakerSettings: {
          agent: { text: "I'm sorry, our consultant isn't available right now. Let me get you scheduled instead — what time works best for you?" },
        },
        selectedTools,
      }),
    });

    if (!uvRes.ok) {
      const err = await uvRes.text();
      console.error("Fallback Ultravox call failed:", err);
      throw new Error("Ultravox fallback failed");
    }

    const uvData = await uvRes.json();
    const joinUrl = uvData.joinUrl;

    return new NextResponse(
      `<?xml version="1.0" encoding="UTF-8"?><Response><Connect><Stream url="${joinUrl}" /></Connect></Response>`,
      { headers: { "Content-Type": "text/xml" } }
    );

  } catch (err) {
    console.error("Transfer fallback error:", err);
    return new NextResponse(
      '<?xml version="1.0" encoding="UTF-8"?><Response><Say>Our consultant is unavailable right now. We will have someone call you back shortly.</Say><Hangup/></Response>',
      { headers: { "Content-Type": "text/xml" } }
    );
  }
}
