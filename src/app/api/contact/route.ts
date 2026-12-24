import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Contact from "@/models/Contact";
import { emailKey } from "@/lib/signup";
import { rateLimit } from "@/lib/rateLimit";
import { contactEmail } from "@/lib/emails";
import { notifyShop } from "@/lib/notify";

export async function GET() {
  try {
    await dbConnect();
    const messages = await Contact.find({}).sort({ createdAt: -1 });
    return NextResponse.json({ success: true, data: messages });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to fetch messages" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await dbConnect();

    const body = await request.json();
    const name = body.name?.trim();
    const email = body.email?.trim();
    const message = body.message?.trim();

    if (!name || !email || !message) {
      return NextResponse.json(
        { success: false, error: "All fields are required" },
        { status: 400 },
      );
    }

    if (!emailKey(email) || name.length > 100 || email.length > 100 || message.length > 2000) {
      return NextResponse.json(
        { success: false, error: "Check your email address and keep the message under 2000 characters" },
        { status: 400 },
      );
    }

    const limited = await rateLimit(request.headers, "contact", 5, 60);
    if (limited) return limited;

    const contact = await Contact.create({ name, email, message });

    await notifyShop(contactEmail(name, email, message), email); // the message is already saved

    return NextResponse.json({ success: true, data: contact }, { status: 201 });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to process message" },
      { status: 500 },
    );
  }
}
