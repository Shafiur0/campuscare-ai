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
  if (!formId) {
    return NextResponse.json({ error: "Missing formId" }, { status: 400 });
  }

  try {
    const result = await createTicketRefillLink(formId, id);
    return NextResponse.json({ url: result.url });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Refill link failed" },
      { status: 500 }
    );
  }
}
