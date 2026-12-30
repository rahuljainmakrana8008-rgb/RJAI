
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const apiKey = process.env.SEARCHAPI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "SearchApi key missing. Check .env.local." },
        { status: 500 }
      );
    }

    const body = await request.json();
    const query = body.query;

    if (typeof query !== "string" || !query.trim()) {
      return NextResponse.json(
        { error: "Please enter a search query." },
        { status: 400 }
      );
    }

    const params = new URLSearchParams({
      engine: "google",
      q: query.trim(),
      gl: "in",
      hl: "en",
    });

    const response = await fetch(
      `https://www.searchapi.io/api/v1/search?${params.toString()}`,
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          Accept: "application/json",
        },
        cache: "no-store",
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("SearchApi error:", data);

      return NextResponse.json(
        { error: "Google search failed. Please try again." },
        { status: response.status }
      );
    }

    const results = (data.organic_results || [])
      .slice(0, 7)
      .map((item: any) => ({
        title: item.title || "",
        link: item.link || "",
        snippet: item.snippet || "",
      }));

    return NextResponse.json({
      success: true,
      query,
      results,
    });
  } catch (error) {
    console.error("Search route error:", error);

    return NextResponse.json(
      { error: "RJAI search service is unavailable." },
      { status: 500 }
    );
  }
}

