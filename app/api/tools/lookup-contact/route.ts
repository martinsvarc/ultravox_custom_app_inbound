import { NextRequest, NextResponse } from "next/server";

interface GHLContact {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  customFields?: Array<{
    id: string;
    value: string;
    fieldKey?: string;
  }>;
  dateAdded?: string;
}

function getCustomFieldValue(contact: GHLContact, key: string): string {
  const field = contact.customFields?.find(
    (f) => f.fieldKey === key || f.id === key
  );
  return field?.value || "";
}

function getTimeSinceSubmission(dateAdded?: string): string {
  if (!dateAdded) return "";
  const diff = Date.now() - new Date(dateAdded).getTime();
  const minutes = diff / (1000 * 60);
  if (minutes < 10) return "just submitted their form minutes ago";
  const hours = diff / (1000 * 60 * 60);
  if (hours < 24) return "submitted their form earlier today";
  const days = diff / (1000 * 60 * 60 * 24);
  if (days < 7) return "submitted their form a few days ago";
  return "submitted their form a while back";
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const phone = body.phone || "";
    const GHL_API_KEY = process.env.GHL_API_KEY || "";

    if (!GHL_API_KEY || !phone) {
      return NextResponse.json({
        message:
          "No contact found for this number. Proceed with qualification questions.",
      });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);

    const res = await fetch(
      `https://services.leadconnectorhq.com/contacts/?query=${encodeURIComponent(phone)}`,
      {
        headers: {
          Authorization: `Bearer ${GHL_API_KEY}`,
          Version: "2021-07-28",
        },
        signal: controller.signal,
      }
    );
    clearTimeout(timeout);

    if (!res.ok) {
      return NextResponse.json({
        message:
          "No contact found for this number. Proceed with qualification questions.",
      });
    }

    const data = await res.json();
    const contacts = data.contacts || [];

    if (contacts.length === 0) {
      return NextResponse.json({
        message:
          "No contact found for this number. Proceed with qualification questions.",
      });
    }

    const contact = contacts[0] as GHLContact;
    const name = [contact.firstName, contact.lastName]
      .filter(Boolean)
      .join(" ");
    const bill = getCustomFieldValue(contact, "billAmount");
    const credit = getCustomFieldValue(contact, "creditRange");
    const homeowner = getCustomFieldValue(contact, "homeowner");
    const email = contact.email || "";
    const timeSince = getTimeSinceSubmission(contact.dateAdded);

    const parts = [
      `Name: ${name || "Unknown"}`,
      bill ? `Electric bill: ${bill}/mo` : null,
      credit ? `Credit range: ${credit}` : null,
      homeowner ? `Homeowner: ${homeowner}` : null,
      email ? `Email: ${email}` : null,
      timeSince ? `They ${timeSince}` : null,
    ]
      .filter(Boolean)
      .join(". ");

    return NextResponse.json({ message: parts + "." });
  } catch {
    return NextResponse.json({
      message:
        "No contact found for this number. Proceed with qualification questions.",
    });
  }
}
