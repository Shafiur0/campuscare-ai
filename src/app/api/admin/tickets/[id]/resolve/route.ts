import { NextResponse } from "next/server";
import { isStaffAuthenticated } from "@/lib/admin-auth";
import { toggleTicketResolved } from "@/lib/ezyform";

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
    const result = await toggleTicketResolved(formId, id);
    return NextResponse.json({ id, resolved: result.resolved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to toggle status" },
      { status: 500 }
    );
  }
}
