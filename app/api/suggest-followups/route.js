import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const { searchInput, model = "llama-3.3-70b-versatile" } = await req.json();
    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: "user",
              content: `Given the topic "${searchInput}", return exactly 3 DIFFERENT but related follow-up search queries that explore NEW angles. Return ONLY a JSON array: ["query1","query2","query3"]`,
            },
          ],
          max_tokens: 200,
        }),
      },
    );
    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content
      ?.replace(/```json|```/g, "")
      .trim();
    return NextResponse.json(JSON.parse(text));
  } catch (err) {
    return NextResponse.json([]);
  }
}
