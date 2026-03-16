import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { contactId, preferredTime, leadName, leadPhone } = body;
    const GHL_API_KEY = process.env.GHL_API_KEY || "";

    // Get calendar ID from settings
    const sql = getDb();
    const settings = await sql`SELECT ghl_calendar_id FROM settings WHERE id = 1`;
    const calendarId = settings[0]?.ghl_calendar_id;

    if (!calendarId || !GHL_API_KEY) {
      return NextResponse.json({
        message:
          "Appointment booking is temporarily unavailable. Please let the lead know we will call them back to schedule.",
      });
    }

    // Parse preferred time
    const startTime = new Date(preferredTime).toISOString();

    const res = await fetch(
      "https://services.leadconnectorhq.com/calendars/events/appointments",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${GHL_API_KEY}`,
          "Content-Type": "application/json",
          Version: "2021-04-15",
        },
        body: JSON.stringify({
          calendarId,
          contactId,
          startTime,
          title: "Solar Consultation",
          appointmentStatus: "confirmed",
          address: "",
          ignoreDateRange: false,
          toNotify: true,
        }),
      }
    );

    if (!res.ok) {
      const err = await res.text();
      console.error("GHL appointment error:", err);
      return NextResponse.json({
        message:
          "There was an issue booking the appointment. Please let the lead know we will call them back to schedule.",
      });
    }

    // Format the date nicely for the AI to read back
    const apptDate = new Date(preferredTime);
    const dateStr = apptDate.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
    const timeStr = apptDate.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });

    return NextResponse.json({
      message: `Appointment booked for ${dateStr} at ${timeStr}. Confirmation sent to ${leadName} at ${leadPhone}. Let the lead know their consultation is confirmed.`,
    });
  } catch (error) {
    console.error("Book appointment error:", error);
    return NextResponse.json({
      message:
        "There was an issue booking the appointment. Please let the lead know we will call them back to schedule.",
    });
  }
}
