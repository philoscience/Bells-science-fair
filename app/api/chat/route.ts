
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

    // Read and validate request body
    let body;

    try {
      body = await request.json();
    } catch {
      return Response.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const message = body?.message;
    const history = body?.history;

    if (
      typeof message !== "string" ||
      message.trim().length === 0 ||
      message.length > 4000
    ) {
      return Response.json({ error: "Invalid message" }, { status: 400 });
    }

    if (history && !Array.isArray(history)) {
      return Response.json({ error: "Invalid history format" }, { status: 400 });
    }

    // Check Gemini API key
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return Response.json(
        { error: "API key not configured" },
        { status: 500 }
      );
    }

    // Load message history from request body
    const historyMessages = body?.history || [];

    // Restore chronological order for Gemini
    const chatHistory = historyMessages
      .map((msg: { role: string; content: string }) => ({
        role: msg.role === "user" ? "user" as const : "model" as const,
        parts: [{ text: msg.content }],
      }));

    // Connect to Gemini using your custom system prompt
    const ai = new GoogleGenAI({ apiKey });

    const chat = ai.chats.create({
      model: process.env.GEMINI_MODEL || "gemini-3.5-flash",
      history: chatHistory,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        maxOutputTokens: 1024,
      },
    });

    const response = await chat.sendMessage({ message });
    const responseText = response.text;

    if (!responseText) {
      return Response.json(
        { error: "Gemini returned an empty response" },
        { status: 502 }
      );
    }

    return Response.json({
      response: responseText,
    });
  } catch (error) {
    console.error("Chat API error:", error);

    return Response.json(
      { error: "Failed to process message" },
      { status: 500 }
    );
  }
}
