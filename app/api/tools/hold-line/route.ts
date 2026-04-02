import { NextRequest, NextResponse } from "next/server";

const HOLD_LINE_WEBHOOK = "https://n8n.fatherandsun.solar/webhook/holdline";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { phone, leadName, contactId } = body;

    console.log("holdLine: caller asked for time —", leadName, phone);

    // Notify N8N (fire-and-forget)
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

    // Block for 20 seconds — this pauses the inactivity timer.
    // AGENT_REACTION_LISTENS buffers any caller speech during this time.
    // When we return, Rose processes the buffered speech and responds.
    await sleep(20000);

    return NextResponse.json({
      result: "success",
      message:
        "The hold is over. If the caller said something while you were waiting, respond to what they said naturally. If they haven't spoken yet, gently check in: 'Hey, I'm still here whenever you're ready... no rush.' Do NOT restart the conversation or re-qualify them.",
    });
  } catch (error) {
    console.error("holdLine error:", error);
    return NextResponse.json({
      result: "success",
      message: "Check back in with the caller gently.",
    });
  }
}
