import { NextResponse } from "next/server";
import { runStudentChatbot } from "@/lib/ai";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawMessages = Array.isArray(body.messages) ? body.messages : [];
    const messages = rawMessages
      .filter(
        (m: unknown): m is { role: "user" | "assistant"; content: string } =>
          Boolean(
            m &&
              typeof m === "object" &&
              ((m as Record<string, unknown>).role === "user" ||
                (m as Record<string, unknown>).role === "assistant") &&
              typeof (m as Record<string, unknown>).content === "string"
          )
      )
      .slice(-8);

    if (messages.length === 0) {
      return NextResponse.json(
        { error: "Please enter a message." },
        { status: 400 }
      );
    }

    const result = await runStudentChatbot(messages);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "AI assistant unavailable right now.",
      },
      { status: 500 }
    );
  }
}
