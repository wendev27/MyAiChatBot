import { streamText } from "ai";
import { gemini } from "@/lib/gemini";

export const runtime = "edge";

export async function POST(req: Request) {
  const { messages } = await req.json();

  const result = await streamText({
    model: gemini("gemini-1.5-flash"),
    messages,
  });

  return result.toTextStreamResponse();
}
