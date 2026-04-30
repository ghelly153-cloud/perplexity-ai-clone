import { NextResponse } from "next/server";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(req) {
  try {
    const { email, subject, aiResponse } = await req.json();
    if (!email || !aiResponse)
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });

    // Clean markdown for email
    const clean = aiResponse
      .replace(/^#{1,4} (.*)/gm, "<h3>$1</h3>")
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/^\* (.*)/gm, "<li>$1</li>")
      .replace(/\n/g, "<br/>");

    await resend.emails.send({
      from: "onboarding@resend.dev", // change to your verified domain
      to: email,
      subject: subject || "Your Search Summary",
      html: `<div style="font-family:Arial;padding:24px;max-width:700px">
        <h2 style="color:#333">${subject || "Search Summary"}</h2>
        <hr/>
        <div style="font-size:14px;line-height:1.8;color:#444">${clean}</div>
        <hr/>
        <p style="font-size:11px;color:#aaa">Sent from your Perplexity Clone</p>
      </div>`,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
