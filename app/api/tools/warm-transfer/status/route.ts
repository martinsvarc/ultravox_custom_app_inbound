import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  // Twilio hits this after the <Dial> completes (answered, no-answer, busy, failed)
  const formData = await req.text();
  const params = new URLSearchParams(formData);
  const dialCallStatus = params.get("DialCallStatus") || "";

  console.log("warmTransfer status callback:", dialCallStatus);

  if (dialCallStatus === "completed") {
    // Closer answered and call finished naturally — just hang up
    return new NextResponse(
      '<?xml version="1.0" encoding="UTF-8"?><Response><Hangup/></Response>',
      { headers: { "Content-Type": "text/xml" } }
    );
  }

  // Closer didn't answer — let the caller know
  return new NextResponse(
    '<?xml version="1.0" encoding="UTF-8"?><Response><Say>Our consultant is not available right now. We will call you back shortly.</Say><Hangup/></Response>',
    { headers: { "Content-Type": "text/xml" } }
  );
}
