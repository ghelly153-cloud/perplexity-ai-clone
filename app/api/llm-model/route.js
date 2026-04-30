import { NextResponse } from "next/server";
import { supabase } from "@/services/supabase";

const MODEL_MAP = {
  "llama-3.1-8b-instant": "llama-3.1-8b-instant",
  "llama-3.3-70b-versatile": "llama-3.3-70b-versatile",
  "openai/gpt-oss-120b": "openai/gpt-oss-120b",
  "openai/gpt-oss-20b": "openai/gpt-oss-20b",
};

// ✅ Groq Vision for images (free, no quota issues)
async function analyzeWithGroqVision(base64Data, mimeType, searchInput) {
  const isImage = mimeType.startsWith("image/");
  if (!isImage) return null;

  const response = await fetch(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "meta-llama/llama-4-scout-17b-16e-instruct",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `Analyze this and answer: "${searchInput}". Give detailed markdown response.`,
              },
              {
                type: "image_url",
                image_url: { url: `data:${mimeType};base64,${base64Data}` },
              },
            ],
          },
        ],
        max_tokens: 1024,
      }),
    },
  );
  const data = await response.json();
  console.log("GROQ VISION:", JSON.stringify(data).slice(0, 200));
  return data?.choices?.[0]?.message?.content || null;
}

// ✅ Gemini for PDFs (still useful if key works)
async function analyzeWithGemini(base64Data, mimeType, searchInput) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `Analyze this file and answer: "${searchInput}". Give detailed markdown response.`,
              },
              { inline_data: { mime_type: mimeType, data: base64Data } },
            ],
          },
        ],
      }),
    },
  );
  const data = await response.json();
  console.log("GEMINI RAW:", JSON.stringify(data).slice(0, 200));
  return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
}

export async function POST(req) {
  try {
    const {
      searchInput,
      searchResult,
      recordId,
      language = "English",
      mood = "",
      model = "llama-3.3-70b-versatile",
      fileContext = "",
      fileBase64 = "",
      fileMimeType = "",
    } = await req.json();

    console.log("FILE CHECK:", {
      hasBase64: !!fileBase64,
      fileMimeType,
      hasContext: !!fileContext,
    });

    if (!recordId) return NextResponse.json({ error: "Missing recordId" });

    // ✅ Image → Groq Vision (free)
    if (fileBase64 && fileMimeType?.startsWith("image/")) {
      const result = await analyzeWithGroqVision(
        fileBase64,
        fileMimeType,
        searchInput,
      );
      console.log("GROQ VISION RESULT:", result?.slice(0, 100));
      if (result) {
        await supabase
          .from("Chats")
          .update({ aiResp: result })
          .eq("id", recordId);
        return NextResponse.json({ success: true });
      }
    }

    // ✅ PDF → extract text → send to Groq
    if (fileBase64 && fileMimeType === "application/pdf") {
      try {
        const pdfParse = (await import("pdf-parse")).default;
        const buffer = Buffer.from(fileBase64, "base64");
        const pdfData = await pdfParse(buffer);
        const extractedText = pdfData.text?.slice(0, 2000) || "";
        console.log("PDF TEXT EXTRACTED:", extractedText.slice(0, 100));

        const pdfResponse = await fetch(
          "https://api.groq.com/openai/v1/chat/completions",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
            },
            body: JSON.stringify({
              model: "llama-3.3-70b-versatile",
              messages: [
                {
                  role: "user",
                  content: `User query: "${searchInput}"\n\nPDF Content:\n${extractedText}\n\nAnalyze this PDF and answer the query in detailed markdown.`,
                },
              ],
              max_tokens: 1024,
            }),
          },
        );
        const pdfResult = await pdfResponse.json();
        const pdfText = pdfResult?.choices?.[0]?.message?.content;
        if (pdfText) {
          await supabase
            .from("Chats")
            .update({ aiResp: pdfText })
            .eq("id", recordId);
          return NextResponse.json({ success: true });
        }
      } catch (e) {
        console.log("PDF parse error:", e.message);
      }
    }

    // ✅ Normal Groq flow (text/code/no file)
    const groqModel = MODEL_MAP[model] || "llama-3.3-70b-versatile";
    const context = searchResult
      ?.slice(0, 4)
      .map((item) => `${item.title}: ${(item.description || "").slice(0, 120)}`)
      .join("\n");

    const langInstruction =
      language !== "English"
        ? `IMPORTANT: Write your ENTIRE response in ${language} language only.`
        : "";
    const moodInstruction = mood ? `Write the response ${mood}.` : "";
    const fileInstruction = fileContext
      ? `\n\nUser attached a file:\n${fileContext.slice(0, 800)}\nIncorporate this into your answer.`
      : "";

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: groqModel,
          messages: [
            {
              role: "user",
              content: `${langInstruction} ${moodInstruction}\nTopic: "${searchInput}"\nContext:\n${context}${fileInstruction}\n\nWrite a detailed markdown article. Minimum 300 words.`,
            },
          ],
          max_tokens: language !== "English" ? 2048 : 900,
        }),
      },
    );

    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content || "No response";
    await supabase.from("Chats").update({ aiResp: text }).eq("id", recordId);
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
