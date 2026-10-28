import { GoogleGenAI } from "@google/genai";
import { SYSTEM_PROMPT } from "@/lib/systemPrompt";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(request: Request) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: "Invalid JSON" }, { status: 400 });
    }

    // Support both old format ({ message }) and new format ({ messages })
    let messages;
    const isOldFormat = body.message && typeof body.message === "string";
    if (isOldFormat) {
      // Old format: single message
      messages = [{ role: "user", content: body.message }];
    } else if (body.messages && Array.isArray(body.messages)) {
      // New format: messages array
      messages = body.messages;
    } else {
      return Response.json({ error: "messages must be an array" }, { status: 400 });
    }

    if (messages.length === 0) {
      return Response.json({ error: "messages cannot be empty" }, { status: 400 });
    }

    if (messages.length > 20) {
      return Response.json({ error: "messages cannot exceed 20 items" }, { status: 400 });
    }

    for (const msg of messages) {
      if (!msg.role || (msg.role !== "user" && msg.role !== "assistant")) {
        return Response.json({ error: "role must be 'user' or 'assistant'" }, { status: 400 });
      }

      if (typeof msg.content !== "string") {
        return Response.json({ error: "content must be a string" }, { status: 400 });
      }

      if (msg.content.length === 0) {
        return Response.json({ error: "content cannot be empty" }, { status: 400 });
      }

      if (msg.content.length > 4000) {
        return Response.json({ error: "content cannot exceed 4000 characters" }, { status: 400 });
      }
    }

    const contents = messages.map((msg: { role: string; content: string }) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }],
    }));

    const stream = await ai.models.generateContentStream({
      model: process.env.GEMINI_MODEL || "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        maxOutputTokens: 1024,
      },
    });

    // For old format, return JSON (non-streaming) for backward compatibility
    if (isOldFormat) {
      let fullText = "";
      for await (const chunk of stream) {
        if (chunk.text) {
          fullText += chunk.text;
        }
      }
      return Response.json({ response: fullText });
    }

    // For new format, return streaming response
    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            if (chunk.text) {
              controller.enqueue(encoder.encode(chunk.text));
            }
          }
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
      },
    });
  } catch (error) {
    console.error("Chat API error:", error);
    return Response.json({ error: "Something went wrong" }, { status: 500 });
  }
}
