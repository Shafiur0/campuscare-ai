import { NextResponse } from "next/server";
import {
  DEMO_TICKETS,
  listAllCampusTickets,
  sanitizeForPublic,
} from "@/lib/ezyform";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const demo = searchParams.get("demo") === "1";

  try {
    const live = await listAllCampusTickets();
    const tickets = demo ? DEMO_TICKETS : live;
    const openCount = tickets.filter((t) => !t.resolved).length;
    const resolvedCount = tickets.filter((t) => t.resolved).length;

    return NextResponse.json({
      source: demo ? "demo" : "live",
      liveCount: live.length,
      total: tickets.length,
      openCount,
      resolvedCount,
      resolutionRate:
        tickets.length > 0
          ? Math.round((resolvedCount / tickets.length) * 100)
          : 100,
      tickets: tickets.map(sanitizeForPublic),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to load board",
        total: 0,
        openCount: 0,
        resolvedCount: 0,
        resolutionRate: 100,
        tickets: [],
      },
      { status: 200 }
    );
  }
}
