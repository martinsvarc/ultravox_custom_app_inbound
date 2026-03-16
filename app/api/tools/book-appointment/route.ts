import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { contactId, calendarId, slot, leadName, leadPhone } = body;
    const n8nUrl = process.env.N8N_BOOK_APPOINTMENT_URL;

    if (!n8nUrl) {
      return NextResponse.json({
        message:
          "Appointment booking is temporarily unavailable. Please let the lead know we will call them back to schedule.",
      });
    }

    const res = await fetch(n8nUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contactId, calendarId, slot, leadName, leadPhone }),
    });

    if (!res.ok) {
      console.error("N8N book-appointment error:", await res.text());
      return NextResponse.json({
        message:
          "There was an issue booking the appointment. Please let the lead know we will call them back to schedule.",
      });
    }

    const data = await res.json();

    if (!data.success) {
      return NextResponse.json({
        message:
          "There was an issue booking the appointment. Please let the lead know we will call them back to schedule.",
      });
    }

    return NextResponse.json({
      message: `Done. Appointment confirmed for ${data.confirmedTime}. Let the lead know and wrap up the call.`,
    });
  } catch (error) {
    console.error("Book appointment error:", error);
    return NextResponse.json({
      message:
        "There was an issue booking the appointment. Please let the lead know we will call them back to schedule.",
    });
  }
}
