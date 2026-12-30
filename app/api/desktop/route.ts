
import { NextResponse } from "next/server";

const allowedApps = [
  "notepad",
  "calculator",
  "explorer",
  "chrome",
  "vscode",
];

const allowedLocations = [
  "this-pc",
  "downloads",
  "documents",
  "desktop",
  "pictures",
];

export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");

    const allowedOrigins = [
      "http://localhost:3000",
      "http://localhost:3001",
    ];

    if (!origin || !allowedOrigins.includes(origin)) {
      return NextResponse.json(
        { success: false, error: "Origin not allowed." },
        { status: 403 }
      );
    }

    const body = await request.json();

    let endpoint: string;
    let payload: Record<string, string>;

    if (typeof body.app === "string") {
      if (!allowedApps.includes(body.app)) {
        return NextResponse.json(
          { success: false, error: "App is not allowed." },
          { status: 400 }
        );
      }

      endpoint = "open-app";
      payload = { app: body.app };

    } else if (typeof body.location === "string") {
      const location = body.location.toLowerCase();

      if (
        !allowedLocations.includes(location) &&
        !/^[A-Za-z]:$/.test(location)
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "Location is not allowed.",
          },
          { status: 400 }
        );
      }

      endpoint = "open-location";
      payload = { location };
    } else if (typeof body.youtubeQuery === "string") {
      const query = body.youtubeQuery.trim();

      if (!query || query.length > 200) {
        return NextResponse.json(
          { success: false, error: "Invalid YouTube search." },
          { status: 400 }
        );
      }

      endpoint = "youtube";
      payload = { query };

    } else if (typeof body.youtubeAction === "string") {
      const allowedActions = [
        "play",
        "pause",
        "resume",
        "next",
        "previous",
        "volume-up",
        "volume-down"
      ];

      if (!allowedActions.includes(body.youtubeAction)) {
        return NextResponse.json(
          { success: false, error: "Invalid YouTube action." },
          { status: 400 }
        );
      }

      endpoint = "youtube-control";
      payload = {
        action: body.youtubeAction,
      };  
    } else if (typeof body.url === "string") {
      let parsedUrl: URL;

      try {
        parsedUrl = new URL(body.url);
      } catch {
        return NextResponse.json(
          { success: false, error: "Invalid URL." },
          { status: 400 }
        );
      }

      if (
        !["http:", "https:"].includes(parsedUrl.protocol) ||
        body.url.length > 2000
      ) {
        return NextResponse.json(
          { success: false, error: "Only HTTP/HTTPS URLs are allowed." },
          { status: 400 }
        );
      }

      endpoint = "open-url";
      payload = { url: parsedUrl.href };

    } else {
      return NextResponse.json(
        { 
        success: false, 
        error: "Provide an app, location, or URL." },
        { status: 400 }
      );
    }

    const response = await fetch(
      `http://127.0.0.1:3210/${endpoint}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        cache: "no-store",
      }
    );

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });

  } catch (error) {
    console.error("Desktop API error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Desktop Agent is not responding.",
      },
      { status: 503 }
    );
  }
}
