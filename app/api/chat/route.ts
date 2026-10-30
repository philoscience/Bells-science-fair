import { createClient } from "@/lib/supabase-server";
import { GoogleGenAI } from "@google/genai";

const SLIDING_WINDOW_SIZE = 30;
const SYSTEM_INSTRUCTION = "You are a helpful AI assistant. Respond to the user's messages in a friendly and informative manner.";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    const { message, conversationId } = await req.json();

    if (!message) {
      return new Response(JSON.stringify({ error: "Message is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || "gemini-1.5-flash";

    if (!apiKey) {
      return new Response(JSON.stringify({ error: "API key not configured" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Create or get conversation
    let finalConversationId = conversationId;
    if (!finalConversationId) {
      const { data: newConversation, error: convError } = await supabase
        .from("conversations")
        .insert({
          user_id: user.id,
          title: message.slice(0, 50),
        })
        .select()
        .single();

      if (convError) {
        console.error("Error creating conversation:", convError);
        return new Response(JSON.stringify({ error: "Failed to create conversation" }), {
          status: 500,
          headers: { "Content-Type": "application/json" },
        });
      }
      finalConversationId = newConversation.id;
    }

    // Load last N messages from conversation (sliding window)
    const { data: historyMessages, error: historyError } = await supabase
      .from("messages")
      .select("role, content")
      .eq("conversation_id", finalConversationId)
      .order("created_at", { ascending: true })
      .limit(SLIDING_WINDOW_SIZE);

    if (historyError) {
      console.error("Error loading conversation history:", historyError);
    }

    // Build chat history for Gemini
    const chatHistory = (historyMessages || []).map((msg: any) => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.content }],
    }));

    // Add current user message
    chatHistory.push({
      role: "user",
      parts: [{ text: message }],
    });

    // Call Gemini API with history
    const ai = new GoogleGenAI({ apiKey });
    const chat = ai.chats.create({
      model: model,
      history: chatHistory.slice(0, -1),
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      },
    });

    const response = await chat.sendMessage(message);
    const text = response.text;

    // Save user message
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
    }

    // Save assistant message
    const { error: assistantMsgError } = await supabase
      .from("messages")
      .insert({
        conversation_id: finalConversationId,
        user_id: user.id,
        role: "assistant",
        content: text,
      });

    if (assistantMsgError) {
      console.error("Error saving assistant message:", assistantMsgError);
    }

    return new Response(JSON.stringify({ response: text, conversationId: finalConversationId }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Chat API error:", error);
    return new Response(
      JSON.stringify({ error: "Failed to process message" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
