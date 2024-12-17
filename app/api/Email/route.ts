import { EmailValidator } from "@/lib/validators/emailValidator";
import { z } from "zod";
import { Resend } from "resend";
import { NextResponse } from "next/server";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const { firstName, lastName, email, subject, message } =
      EmailValidator.parse(body);
    //   

    await resend.emails.send({
      from: "Contact Form <onboarding@resend.dev>",
      to: "Marketing@esetcoffee.com",
      subject: `Contact Form: ${subject}`,
      replyTo: email,
      text: `Message from ${firstName} ${lastName}:\n\n${message}`,
    });

    return NextResponse.json({ message: "Email sent successfully!" }, { status: 200 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    console.error("Error sending email:", error);
    return NextResponse.json(
      { error: "Internal server error. Please try again later." },
      { status: 500 }
    );
  }
}
