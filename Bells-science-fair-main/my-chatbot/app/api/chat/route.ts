
import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";

export async function POST(request: Request) {
  try {
    // Check whether the user is signed in.
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getClaims();

    if (error || !data?.claims) {
      return NextResponse.json(
        { error: "Please log in to use the chatbot." },
        { status: 401 }
      );
    }

    // Read the message sent by the website.
    const body = await request.json();
    const message = body.message;

    if (typeof message !== "string" || !message.trim()) {
      return NextResponse.json(
        { error: "Please enter a message." },
        { status: 400 }
      );
    }

    if (message.length > 4000) {
      return NextResponse.json(
        { error: "Your message is too long." },
        { status: 400 }
      );
    }

    // Keep the Gemini API key on the server.
    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL;

    if (!apiKey || !model) {
      return NextResponse.json(
        { error: "Gemini configuration is missing." },
        { status: 500 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model,
      contents: message,
    });

    return NextResponse.json({
      reply: response.text ?? "I couldn't generate a response.",
    });
  } catch (error) {
    console.error("Chat route error:", error);

    return NextResponse.json(
      { error: "The chatbot couldn't respond. Please try again." },
      { status: 500 }
    );
  }
}
