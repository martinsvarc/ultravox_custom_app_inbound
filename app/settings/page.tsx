import { getDb } from "@/lib/db";
import { SettingsClient } from "./settings-client";

export const dynamic = "force-dynamic";

function maskCred(val: string): string {
  if (!val || val.length < 4) return val ? "****" : "";
  return "****" + val.slice(-4);
}

export default async function SettingsPage() {
  let row: Record<string, unknown> | null = null;
  try {
    const sql = getDb();
    const rows = await sql`SELECT * FROM settings WHERE id = 1`;
    row = rows[0] || null;
  } catch {
    // DB not configured yet
  }

  const s = row || {};

  return (
    <SettingsClient
      initialSettings={{
        system_prompt: (s.system_prompt as string) || "",
        opener: (s.opener as string) || "hey there",
        opener_speaks_first: s.opener_speaks_first !== false,
        transfer_enabled: !!s.transfer_enabled,
        closers: (s.closers as { name: string; phone: string; priority: number }[]) || [],
        twilio_sid: maskCred((s.twilio_sid as string) || ""),
        twilio_auth_token: maskCred((s.twilio_auth_token as string) || ""),
        twilio_phone: (s.twilio_phone as string) || "",
        ultravox_api_key: maskCred((s.ultravox_api_key as string) || ""),
        ultravox_agent_id: (s.ultravox_agent_id as string) || "",
        ultravox_voice_id: (s.ultravox_voice_id as string) || "",
        ghl_calendar_id: (s.ghl_calendar_id as string) || "",
        scenario_a_script: (s.scenario_a_script as string) || "",
        scenario_b_script: (s.scenario_b_script as string) || "",
        transfer_connecting_msg: (s.transfer_connecting_msg as string) || "Connecting you now.",
        transfer_retry_msg: (s.transfer_retry_msg as string) || "Let me try another consultant for you.",
        scenario_a_opener: (s.scenario_a_opener as string) || "Hey, I'm sorry about the wait. All our advisors are finishing up with other homeowners right now — which actually means they're in high demand. Here's what I'll do...",
        transfer_error_msg: (s.transfer_error_msg as string) || "Our consultant is unavailable right now. We will have someone call you back shortly.",
        inactivity_1_seconds: (s.inactivity_1_seconds as number) ?? 8,
        inactivity_1_message: (s.inactivity_1_message as string) || "Hey, are you still there?",
        inactivity_2_seconds: (s.inactivity_2_seconds as number) ?? 10,
        inactivity_2_message: (s.inactivity_2_message as string) || "I'm having a little trouble hearing you... are you there?",
        vad_sensitivity: (s.vad_sensitivity as number) ?? 0.15,
        business_hours: (s.business_hours as Record<string, { enabled: boolean; open: string; close: string }>) || {
          monday: { enabled: true, open: "09:00", close: "18:00" },
          tuesday: { enabled: true, open: "09:00", close: "18:00" },
          wednesday: { enabled: true, open: "09:00", close: "18:00" },
          thursday: { enabled: true, open: "09:00", close: "18:00" },
          friday: { enabled: true, open: "09:00", close: "18:00" },
          saturday: { enabled: true, open: "09:00", close: "14:00" },
          sunday: { enabled: false, open: "", close: "" },
        },
      }}
    />
  );
}
