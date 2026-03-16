import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import twilio from "twilio";

interface Closer {
  name: string;
  phone: string;
  priority: number;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { callSid } = body;

    const sql = getDb();
    const settings = await sql`
      SELECT twilio_sid, twilio_auth_token, closers FROM settings WHERE id = 1
    `;

    if (settings.length === 0) {
      return NextResponse.json({
        message: "Transfer configuration not found. Book an appointment instead.",
      });
    }

    const { twilio_sid, twilio_auth_token, closers } = settings[0];

    if (!twilio_sid || !twilio_auth_token || !callSid) {
      return NextResponse.json({
        message:
          "Transfer is not available right now. Please book an appointment instead.",
      });
    }

    const client = twilio(twilio_sid, twilio_auth_token);
    const sortedClosers = ((closers || []) as Closer[]).sort(
      (a, b) => a.priority - b.priority
    );

    if (sortedClosers.length === 0) {
      return NextResponse.json({
        message:
          "No closers available. Please book an appointment instead.",
      });
    }

    // Try first closer — Twilio will handle the connection
    const closer = sortedClosers[0];

    await client.calls(callSid).update({
      twiml: `<Response><Dial>${closer.phone}</Dial></Response>`,
    });

    return NextResponse.json({
      message: `Transferring now to ${closer.name}. Please hold while I connect you.`,
    });
  } catch (error) {
    console.error("Warm transfer error:", error);
    return NextResponse.json({
      message:
        "Transfer failed. Please book an appointment instead.",
    });
  }
}
