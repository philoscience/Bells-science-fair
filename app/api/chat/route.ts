
import { createClient } from "@/lib/supabase-server";
import { GoogleGenAI } from "@google/genai";
import { SYSTEM_PROMPT } from "@/lib/systemPrompt";

export async function POST(request: Request) {
  try {
    // Check Supabase authentication
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Read request body
    let body;

    try {
      body = await request.json();
    } catch {
      return Response.json({ error: "Invalid JSON" }, { status: 400 });
    }

    // Support both message formats
    let messages;

    if (typeof body.message === "string") {
      messages = [{ role: "user", content: body.message }];
    } else if (Array.isArray(body.messages)) {
      messages = body.messages;
    } else {
      return Response.json(
        { error: "A message or messages array is required" },
        { status: 400 }
      );
    }

    if (messages.length === 0 || messages.length > 20) {
      return Response.json(
        { error: "Messages must contain between 1 and 20 items" },
        { status: 400 }
      );
    }

    for (const msg of messages) {
      if (
        !msg ||
        !["user", "assistant"].includes(msg.role) ||
        typeof msg.content !== "string" ||
        msg.content.trim().length === 0 ||
        msg.content.length > 4000
      ) {
        return Response.json(
          { error: "Invalid message format" },
          { status: 400 }
        );
      }
    }

    // Check Gemini API key
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return Response.json(
        { error: "API key not configured" },
        { status: 500 }
      );
    }

    // Connect to Gemini
    const ai = new GoogleGenAI({ apiKey });

    const contents = messages.map(
      (msg: { role: string; content: string }) => ({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }],
      })
    );

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        maxOutputTokens: 1024,
      },
    });

    return Response.json({ response: response.text });

  } catch (error) {
    console.error("Chat API error:", error);

    return Response.json(
      { error: "Failed to process message" },
      { status: 500 }
    );
  }
}
