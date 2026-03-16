import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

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

    // Try to fetch recording
    let recordingUrl = "";
    if (call.callId) {
      try {
        const sql = getDb();
        const settings = await sql`SELECT ultravox_api_key FROM settings WHERE id = 1`;
        const apiKey = settings[0]?.ultravox_api_key;

        if (apiKey) {
          const recRes = await fetch(
            `https://api.ultravox.ai/api/calls/${call.callId}/recording`,
            {
              headers: { "X-API-Key": apiKey },
            }
          );
          if (recRes.ok) {
            recordingUrl = `https://api.ultravox.ai/api/calls/${call.callId}/recording`;
          }
        }
      } catch {
        // Recording not available — continue
      }
    }

    // Determine outcome from metadata/endReason
    let outcome = "dropped";
    let outcomeSub = "";

    const endReason = call.endReason || "";
    const callOutcome = metadata.outcome || "";

    if (callOutcome === "transferred" || endReason === "transferred") {
      outcome = "transferred";
      outcomeSub = metadata.transferredTo
        ? `→ ${metadata.transferredTo}`
        : "→ Closer";
    } else if (callOutcome === "booked") {
      outcome = "booked";
      outcomeSub = metadata.appointmentTime || "";
    } else if (callOutcome === "disqualified") {
      outcome = "disqualified";
      outcomeSub = metadata.disqualifyReason || "";
    } else if (
      endReason === "hangup" ||
      endReason === "timeout" ||
      durationSeconds < 30
    ) {
      outcome = "dropped";
      outcomeSub = `${durationSeconds}s`;
    }

    const shortSummary = call.shortSummary || "";
    const oneliner = metadata.oneliner || shortSummary.slice(0, 80) || "";
    const ghlContactUrl =
      contactId && contactId !== "unknown"
        ? `https://app.gohighlevel.com/contacts/${contactId}`
        : "";

    const sql = getDb();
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
