import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

const GHL_LOCATION_ID = "HZQNjTjTpWn8O1FXTAWu";

interface UltravoxMessage {
  role: string;
  toolName?: string;
  text?: string;
}

async function fetchCallMessages(
  callId: string,
  apiKey: string
): Promise<UltravoxMessage[]> {
  try {
    const res = await fetch(
      `https://api.ultravox.ai/api/calls/${callId}/messages`,
      { headers: { "X-API-Key": apiKey } }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data.results || data) as UltravoxMessage[];
  } catch {
    return [];
  }
}

function detectOutcome(
  messages: UltravoxMessage[],
  endReason: string,
  durationSeconds: number
): { outcome: string; outcomeSub: string } {
  // Check which tools were invoked during the call
  const toolCalls = messages.filter(
    (m) => m.role === "tool_call" || m.role === "tool_result"
  );
  const toolNames = toolCalls.map((m) => m.toolName || "").filter(Boolean);

  if (
    toolNames.includes("transferCall") ||
    toolNames.includes("warmTransfer") ||
    endReason === "transferred"
  ) {
    // Try to find who was transferred to from tool result
    const transferResult = messages.find(
      (m) => m.role === "tool_result" && (m.toolName === "transferCall" || m.toolName === "warmTransfer")
    );
    const sub = transferResult?.text
      ? (() => {
          try {
            const r = JSON.parse(transferResult.text);
            return r.closerName ? `→ ${r.closerName}` : "→ Closer";
          } catch {
            return "→ Closer";
          }
        })()
      : "→ Closer";
    return { outcome: "transferred", outcomeSub: sub };
  }

  if (toolNames.includes("bookAppointment")) {
    const bookResult = messages.find(
      (m) => m.role === "tool_result" && m.toolName === "bookAppointment"
    );
    let sub = "";
    if (bookResult?.text) {
      try {
        const r = JSON.parse(bookResult.text);
        sub = r.appointmentTime || r.time || "";
      } catch {
        // Use raw text if not JSON
        sub = bookResult.text.slice(0, 60);
      }
    }
    return { outcome: "booked", outcomeSub: sub };
  }

  // Check short summary or transcript for disqualification signals
  const agentMessages = messages
    .filter((m) => m.role === "agent" && m.text)
    .map((m) => m.text!.toLowerCase());
  const mentioned = agentMessages.join(" ");

  if (
    mentioned.includes("not a homeowner") ||
    mentioned.includes("renter") ||
    mentioned.includes("only work with homeowner")
  ) {
    return { outcome: "disqualified", outcomeSub: "Renter" };
  }
  if (
    mentioned.includes("credit") &&
    (mentioned.includes("below") ||
      mentioned.includes("not quite") ||
      mentioned.includes("building"))
  ) {
    return { outcome: "disqualified", outcomeSub: "Bad credit" };
  }

  if (durationSeconds < 30) {
    return { outcome: "dropped", outcomeSub: `${durationSeconds}s` };
  }

  return { outcome: "dropped", outcomeSub: `${durationSeconds}s` };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (body.event !== "call.ended") {
      return NextResponse.json({ ok: true });
    }

    const call = body.call || {};
    const metadata = call.metadata || {};
    const contactId = metadata.contactId || "unknown";
    const leadPhone = metadata.leadPhone || "";
    const leadName = metadata.leadName || "Unknown";

    // Calculate duration
    let durationSeconds = 0;
    if (call.created && call.ended) {
      durationSeconds = Math.round(
        (new Date(call.ended).getTime() - new Date(call.created).getTime()) /
          1000
      );
    }

    const sql = getDb();
    const settingsRows = await sql`SELECT ultravox_api_key FROM settings WHERE id = 1`;
    const apiKey = settingsRows[0]?.ultravox_api_key || "";

    // Fetch recording URL — store the proxy path, not the direct Ultravox URL
    let recordingUrl = "";
    if (call.callId && apiKey) {
      try {
        const recRes = await fetch(
          `https://api.ultravox.ai/api/calls/${call.callId}/recording`,
          { headers: { "X-API-Key": apiKey } }
        );
        if (recRes.ok) {
          recordingUrl = `/api/recording/${call.callId}`;
        }
      } catch {
        // Recording not available
      }
    }

    // Fetch call messages to determine outcome from actual tool usage
    let messages: UltravoxMessage[] = [];
    if (call.callId && apiKey) {
      messages = await fetchCallMessages(call.callId, apiKey);
    }

    const endReason = call.endReason || "";
    const { outcome, outcomeSub } = detectOutcome(
      messages,
      endReason,
      durationSeconds
    );

    const shortSummary = call.shortSummary || "";
    const oneliner = metadata.oneliner || shortSummary.slice(0, 80) || "";
    const ghlContactUrl =
      contactId && contactId !== "unknown"
        ? `https://app.gohighlevel.com/v2/location/${GHL_LOCATION_ID}/contacts/detail/${contactId}`
        : "";

    await sql`
      INSERT INTO calls (lead_name, phone, outcome, outcome_sub, oneliner, ghl_contact_url, duration_seconds, recording_url, short_summary, created_at)
      VALUES (${leadName}, ${leadPhone}, ${outcome}, ${outcomeSub}, ${oneliner}, ${ghlContactUrl}, ${durationSeconds}, ${recordingUrl}, ${shortSummary}, NOW())
    `;

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Ultravox webhook error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
