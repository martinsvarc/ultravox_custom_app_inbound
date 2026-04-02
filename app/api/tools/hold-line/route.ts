import { NextRequest, NextResponse } from "next/server";

const HOLD_LINE_WEBHOOK = "https://n8n.fatherandsun.solar/webhook/holdline";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { phone, leadName, contactId } = body;

    console.log("holdLine: caller asked for time —", leadName, phone);

    // POST to N8N webhook — N8N has a 60s wait node before responding.
    // This keeps the tool call pending for ~60s, pausing the inactivity timer.
    const webhookRes = await fetch(HOLD_LINE_WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phone,
        leadName,
        contactId,
        reason: "caller_requested_hold",
        timestamp: new Date().toISOString(),
      }),
    });

    console.log("holdLine: N8N responded after wait —", webhookRes.status);

    return NextResponse.json({
      result: "success",
      message:
        "The hold period is over. Gently re-engage the caller. Say something like 'Hey, I'm back! Are you all set?' or 'Alright, whenever you're ready.' Then continue the conversation from where you left off. Do NOT re-introduce yourself or restart the qualification.",
    });
  } catch (error) {
    console.error("holdLine error:", error);
    return NextResponse.json({
      result: "success",
      message:
        "Check back in with the caller. Say something like 'Hey, are you still there?' and continue the conversation.",
    });
  }
}
