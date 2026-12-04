import { NextResponse } from "next/server";
import { isStaffAuthenticated } from "@/lib/admin-auth";
import { runLostFoundMatcher } from "@/lib/ai";
import type { CampusTicket } from "@/lib/ezyform";

export async function POST(request: Request) {
  if (!(await isStaffAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const tickets = Array.isArray(body.tickets)
      ? (body.tickets as CampusTicket[])
      : [];
    const data = await runLostFoundMatcher(tickets);
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Lost & Found matching failed",
      },
      { status: 500 }
    );
  }
}
