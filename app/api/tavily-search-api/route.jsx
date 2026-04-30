import { NextResponse } from "next/server";
import { tavily } from "@tavily/core";

const client = tavily({ apiKey: process.env.TAVILY_API_KEY });

const MOCK_OFFLINE = {
  results: [
    {
      title: "Offline Mode",
      content: "Web search is disabled. AI will answer from its own knowledge.",
      url: "https://example.com",
      thumbnail: "",
    },
  ],
};

export async function POST(req) {
  try {
    const { searchInput, searchType, webOption = "on" } = await req.json();
    if (!searchInput)
      return NextResponse.json({ error: "Please pass user search query" });

    // Off mode — skip web search
    if (webOption === "off") return NextResponse.json(MOCK_OFFLINE);

    const isAcademic = webOption === "academic" || searchType === "research";
    const tavilyResult = await client.search(searchInput, {
      searchDepth: isAcademic ? "advanced" : "basic",
      maxResults: 10,
      includeImages: true,
      ...(isAcademic && { topic: "general" }),
    });

    return NextResponse.json(tavilyResult);
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
