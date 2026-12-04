import { NextResponse } from "next/server";
import { isStaffAuthenticated } from "@/lib/admin-auth";
import { createTicketRefillLink } from "@/lib/ezyform";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isStaffAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const formId = typeof body.formId === "string" ? body.formId : "";
  const recipientEmail =
    typeof body.recipientEmail === "string" ? body.recipientEmail.trim() : "";
  const message =
    typeof body.message === "string" ? body.message.trim() : "";

  if (!formId || !recipientEmail) {
    return NextResponse.json(
      { error: "Missing formId or recipientEmail" },
      { status: 400 }
    );
  }

  try {
    const result = await createTicketRefillLink(formId, id, {
      recipientEmail,
      message: message || "Your CampusCare AI ticket status has been updated.",
      expiresInHours: 168,
    });
    return NextResponse.json({
      sent: true,
      recipientEmail,
      url: result.url,
      emailSent: result.emailSent,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to send email via EzyForm",
      },
      { status: 500 }
    );
  }
}
