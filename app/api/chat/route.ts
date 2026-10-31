
import { createClient } from "@/lib/supabase-server";
import { GoogleGenAI } from "@google/genai";
import { SYSTEM_PROMPT } from "@/lib/systemPrompt";

const SLIDING_WINDOW_SIZE = 30;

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
    const conversationId = body?.conversationId;

    if (
      typeof message !== "string" ||
      message.trim().length === 0 ||
      message.length > 4000
    ) {
      return Response.json({ error: "Invalid message" }, { status: 400 });
    }

    if (
      conversationId !== undefined &&
      conversationId !== null &&
      typeof conversationId !== "string"
    ) {
      return Response.json({ error: "Invalid conversation ID" }, { status: 400 });
    }

    // Check Gemini API key
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return Response.json(
        { error: "API key not configured" },
        { status: 500 }
      );
    }

    // Create or verify conversation ownership
    let finalConversationId = conversationId;

    if (!finalConversationId) {
      const { data: newConversation, error: convError } = await supabase
        .from("conversations")
        .insert({
          user_id: user.id,
          title: message.slice(0, 50),
        })
        .select("id")
        .single();

      if (convError || !newConversation) {
        console.error("Error creating conversation:", convError);
        return Response.json(
          { error: "Failed to create conversation" },
          { status: 500 }
        );
      }

      finalConversationId = newConversation.id;
    } else {
      const { data: existingConversation, error: convError } = await supabase
        .from("conversations")
        .select("id")
        .eq("id", finalConversationId)
        .eq("user_id", user.id)
        .maybeSingle();

      if (convError || !existingConversation) {
        return Response.json(
          { error: "Conversation not found" },
          { status: 404 }
        );
      }
    }

    // Load the latest 30 messages belonging to this user
    const { data: historyMessages, error: historyError } = await supabase
      .from("messages")
      .select("role, content")
      .eq("conversation_id", finalConversationId)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(SLIDING_WINDOW_SIZE);

    if (historyError) {
      console.error("Error loading conversation history:", historyError);
      return Response.json(
        { error: "Failed to load conversation history" },
        { status: 500 }
      );
    }

    // Restore chronological order for Gemini
    const chatHistory = (historyMessages || [])
      .reverse()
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

    // Save the user's message
    const { error: userMsgError } = await supabase
      .from("messages")
      .insert({
        conversation_id: finalConversationId,
        user_id: user.id,
        role: "user",
        content: message,
      });

    if (userMsgError) {
      console.error("Error saving user message:", userMsgError);
      return Response.json(
        { error: "Failed to save message" },
        { status: 500 }
      );
    }

    // Save Gemini's response
    const { error: assistantMsgError } = await supabase
      .from("messages")
      .insert({
        conversation_id: finalConversationId,
        user_id: user.id,
        role: "assistant",
        content: responseText,
      });

    if (assistantMsgError) {
      console.error("Error saving assistant message:", assistantMsgError);
      return Response.json(
        { error: "Failed to save assistant response" },
        { status: 500 }
      );
    }

    // Update conversation activity
    await supabase
      .from("conversations")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", finalConversationId)
      .eq("user_id", user.id);

    return Response.json({
      response: responseText,
      conversationId: finalConversationId,
    });
  } catch (error) {
    console.error("Chat API error:", error);

    return Response.json(
      { error: "Failed to process message" },
      { status: 500 }
    );
  }
}
