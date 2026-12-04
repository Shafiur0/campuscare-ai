import { NextResponse } from "next/server";
import {
  DEMO_TICKETS,
  listAllCampusTickets,
  sanitizeForPublic,
} from "@/lib/ezyform";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = (searchParams.get("email") || "").trim().toLowerCase();

  if (!email || !email.includes("@")) {
    return NextResponse.json(
      { error: "Enter the email address you used when submitting the report." },
      { status: 400 }
    );
  }

  try {
    const live = await listAllCampusTickets();
    const liveMatches = live.filter(
      (t) => t.email.trim().toLowerCase() === email
    );

    if (liveMatches.length > 0) {
      return NextResponse.json({
        email,
        source: "live",
        count: liveMatches.length,
        tickets: liveMatches.map((t) => ({
          ...sanitizeForPublic(t),
          description: t.description,
          deviceOrDetail: t.deviceOrDetail,
        })),
      });
    }

    const demoMatches = DEMO_TICKETS.filter(
      (t) => t.email.trim().toLowerCase() === email
    );
    if (demoMatches.length > 0) {
      return NextResponse.json({
        email,
        source: "demo",
        count: demoMatches.length,
        tickets: demoMatches.map((t) => ({
          ...sanitizeForPublic(t),
          description: t.description,
          deviceOrDetail: t.deviceOrDetail,
        })),
      });
    }

    return NextResponse.json({
      email,
      source: "live",
      count: 0,
      tickets: [],
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lookup failed" },
      { status: 500 }
    );
  }
}
