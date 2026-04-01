import { getDb } from "@/lib/db";
import { SettingsClient } from "./settings-client";

export const dynamic = "force-dynamic";

interface SettingsRow {
  id: number;
  system_prompt: string;
  opener: string;
  opener_speaks_first: boolean;
  transfer_enabled: boolean;
  closers: { name: string; phone: string; priority: number }[];
  twilio_sid: string;
  twilio_auth_token: string;
  twilio_phone: string;
  ultravox_api_key: string;
  ultravox_agent_id: string;
  ultravox_voice_id: string;
  ghl_calendar_id: string;
  business_hours: Record<string, { enabled: boolean; open: string; close: string }>;
  scenario_a_script: string;
  scenario_b_script: string;
  updated_at: string;
}

function maskCred(val: string): string {
  if (!val || val.length < 4) return val ? "****" : "";
  return "****" + val.slice(-4);
}

export default async function SettingsPage() {
  let rows: SettingsRow[] = [];
  try {
    const sql = getDb();
    rows = (await sql`SELECT * FROM settings WHERE id = 1`) as SettingsRow[];
  } catch {
    // DB not configured yet
  }

  const settings = rows[0] || {
    system_prompt: "",
    opener: "hey there",
    opener_speaks_first: true,
    transfer_enabled: true,
    closers: [],
    twilio_sid: "",
    twilio_auth_token: "",
    twilio_phone: "",
    ultravox_api_key: "",
    ultravox_agent_id: "",
    ultravox_voice_id: "",
    ghl_calendar_id: "",
  };

  return (
    <SettingsClient
      initialSettings={{
        system_prompt: settings.system_prompt || "",
        opener: settings.opener || "hey there",
        opener_speaks_first: settings.opener_speaks_first !== false,
        transfer_enabled: settings.transfer_enabled,
        closers: settings.closers || [],
        twilio_sid: maskCred(settings.twilio_sid),
        twilio_auth_token: maskCred(settings.twilio_auth_token),
        twilio_phone: settings.twilio_phone || "",
        ultravox_api_key: maskCred(settings.ultravox_api_key),
        ultravox_agent_id: settings.ultravox_agent_id || "",
        ultravox_voice_id: settings.ultravox_voice_id || "",
        ghl_calendar_id: settings.ghl_calendar_id || "",
        scenario_a_script: settings.scenario_a_script || "",
        scenario_b_script: settings.scenario_b_script || "",
        business_hours: settings.business_hours || {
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
