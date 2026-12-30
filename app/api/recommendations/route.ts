
import { NextResponse } from "next/server";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const provider = body.provider;
    const messages = body.messages as ChatMessage[];

    if (provider !== "gemini" && provider !== "openai") {
      return NextResponse.json(
        { error: "Invalid AI provider." },
        { status: 400 }
      );
    }

    if (!Array.isArray(messages)) {
      return NextResponse.json(
        { error: "Valid chat history is required." },
        { status: 400 }
      );
    }

    const chatHistory = messages
      .filter(
        (m) =>
          (m.role === "user" || m.role === "assistant") &&
          typeof m.content === "string" &&
          m.content.trim()
      )
      .slice(-15)
      .map((m) => `${m.role}: ${m.content}`)
      .join("\n");

    const prompt = `
You are RJAI Smart Recommendation Engine.

Analyze this user's recent conversation and generate 4 useful, practical recommendations.

User conversation:
${chatHistory || "No conversation history available."}

Return ONLY valid JSON in this exact format:
{
  "recommendations": [
    {
      "id": 1,
      "category": "PRODUCTIVITY",
      "title": "Short recommendation title",
      "description": "Practical explanation.",
      "reason": "Why this recommendation is useful.",
      "priority": "HIGH",
      "icon": "lightbulb"
    }
  ]
}

Rules:
- Generate exactly 4 recommendations.
- Allowed priority: HIGH, MEDIUM, LOW.
- Allowed icons: lightbulb, brain, calendar, monitor, sparkles.
- Recommendations must be relevant to the conversation.
- Do not claim to have checked computer health or system metrics.
- If conversation history is limited, give useful general productivity suggestions.
- Keep descriptions concise.
- Return JSON only, without markdown.
`;

    let rawResponse = "";

    if (provider === "gemini") {
      const apiKey = process.env.GEMINI_API_KEY;
      const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

      if (!apiKey) {
        return NextResponse.json(
          { error: "Gemini API key missing." },
          { status: 500 }
        );
      }

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.4,
              responseMimeType: "application/json",
              maxOutputTokens: 2000,
            },
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error?.message || "Gemini request failed.");
      }

      rawResponse =
        data?.candidates?.[0]?.content?.parts
          ?.map((part: { text?: string }) => part.text || "")
          .join("") || "";
    }

    if (provider === "openai") {
      const apiKey = process.env.OPENAI_API_KEY;
      const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";

      if (!apiKey) {
        return NextResponse.json(
          { error: "OpenAI API key missing." },
          { status: 500 }
        );
      }

      const response = await fetch(
        "https://api.openai.com/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              {
                role: "system",
                content: "You are RJAI. Return only valid JSON.",
              },
              { role: "user", content: prompt },
            ],
            temperature: 0.4,
            response_format: { type: "json_object" },
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error?.message || "OpenAI request failed.");
      }

      rawResponse =
        data?.choices?.[0]?.message?.content || "";
    }

    const cleanedResponse = rawResponse
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();

    const result = JSON.parse(cleanedResponse);

    if (
      !Array.isArray(result.recommendations) ||
      result.recommendations.length !== 4
    ) {
      throw new Error("AI returned an invalid recommendation format.");
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Recommendation API error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not generate recommendations.",
      },
      { status: 500 }
    );
  }
}

