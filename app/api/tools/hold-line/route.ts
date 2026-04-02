import { NextRequest, NextResponse } from "next/server";

const HOLD_LINE_WEBHOOK = "https://n8n.fatherandsun.solar/webhook/holdline";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { phone, leadName, contactId } = body;

    console.log("holdLine: caller asked for time —", leadName, phone);

    // Notify N8N (non-blocking — don't wait for response)
    fetch(HOLD_LINE_WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phone,
        leadName,
        contactId,
        reason: "caller_requested_hold",
        timestamp: new Date().toISOString(),
      }),
    }).catch((err) => console.error("holdLine webhook error:", err));

    // Respond immediately so Rose isn't blocked
    return NextResponse.json({
      result: "success",
      message:
        "The caller asked for a moment. Stay COMPLETELY SILENT now. Do NOT speak. Do NOT check in. Do NOT say 'take your time' again. Just wait quietly until the caller speaks to you. When they do speak, respond naturally and pick up the conversation where you left off.",
    });
  } catch (error) {
    console.error("holdLine error:", error);
    return NextResponse.json({
      result: "success",
      message: "Wait silently for the caller to speak.",
    });
  }
}
