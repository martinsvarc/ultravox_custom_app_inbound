import { getDb } from "@/lib/db";
import { CallLog } from "./call-log";

export const dynamic = "force-dynamic";

interface CallRow {
  id: number;
  lead_name: string;
  phone: string;
  outcome: string;
  outcome_sub: string;
  oneliner: string;
  ghl_contact_url: string;
  duration_seconds: number;
  recording_url: string;
  short_summary: string;
  created_at: string;
}

export default async function CallLogPage() {
  let rows: CallRow[] = [];
  try {
    const sql = getDb();
    rows = (await sql`
      SELECT * FROM calls ORDER BY created_at DESC
    `) as CallRow[];
  } catch {
    // DB not configured yet — render with empty data
  }

  return <CallLog calls={rows} />;
}
