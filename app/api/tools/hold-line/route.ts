import { NextRequest, NextResponse } from "next/server";

const HOLD_LINE_WEBHOOK = "https://n8n.fatherandsun.solar/webhook/holdline";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { phone, leadName, contactId, holdCount } = body;
    const count = Number(holdCount) || 1;

    // First call only — notify N8N
    if (count === 1) {
      console.log("holdLine: caller asked for time —", leadName, phone);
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
    }

    // Block for 4 seconds — pauses inactivity timer
    await sleep(4000);

    // After 30 loops (2 minutes), gently check in and stop the chain
    if (count >= 30) {
      console.log("holdLine: max hold reached after", count * 4, "seconds");
      return NextResponse.json({
        result: "max_reached",
        message:
          "It's been about 2 minutes. Gently check in with the caller: 'Hey, I'm still here... just wanted to make sure everything's okay. Are you ready to continue?' Do NOT call holdLine again.",
      });
    }

    return NextResponse.json({
      result: "waiting",
      holdCount: count + 1,
      message:
        "If the caller said something while you were waiting, respond to what they said and continue the conversation naturally. Do NOT call holdLine again — just talk to them. But if the caller has NOT said anything and is still quiet, call holdLine again immediately to keep waiting. Pass the holdCount value back when calling.",
    });
  } catch (error) {
    console.error("holdLine error:", error);
    return NextResponse.json({
      result: "error",
      message: "Check in with the caller gently.",
    });
  }
}
