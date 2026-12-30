
const http = require("http");
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { chromium } = require("playwright");

const PORT = 3210;
let youtubeBrowser = null;
let youtubePage = null;

async function getYouTubePage() {
  if (youtubeBrowser && youtubePage && !youtubePage.isClosed()) {
    return youtubePage;
  }

  youtubeBrowser = await chromium.launch({
    headless: false,
    args: ["--autoplay-policy=no-user-gesture-required"]
  });

  youtubePage = await youtubeBrowser.newPage();

  return youtubePage;
}
async function playYouTubeSong(query) {
  const page = await getYouTubePage();

  const searchUrl =
    "https://www.youtube.com/results?search_query=" +
    encodeURIComponent(query);

  await page.goto(searchUrl, {
    waitUntil: "domcontentloaded",
    timeout: 60000
  });

  await page.waitForSelector(
    "ytd-video-renderer a#thumbnail",
    { timeout: 30000 }
  );

  const firstVideo = page.locator(
    "ytd-video-renderer a#thumbnail"
  ).first();

  await firstVideo.click();

  await page.waitForTimeout(3000);

  return "YouTube song playback started.";
}
async function controlYouTube(action) {
  if (!youtubePage || youtubePage.isClosed()) {
    return "No YouTube song is currently open.";
  }

  if (action === "pause") {
    await youtubePage.keyboard.press("k");
    return "Song paused.";
  }

  if (action === "play" || action === "resume") {
    await youtubePage.keyboard.press("k");
    return "Song resumed.";
  }

  if (action === "next") {
    await youtubePage.keyboard.press("Shift+n");
    return "Next video requested.";
  }

  if (action === "previous") {
    await youtubePage.keyboard.press("Shift+p");
    return "Previous video requested.";
  }

  if (action === "volume-up") {
    await youtubePage.keyboard.press("ArrowUp");
    return "Volume increased.";
  }

  if (action === "volume-down") {
    await youtubePage.keyboard.press("ArrowDown");
    return "Volume decreased.";
  }

  return "Unknown YouTube control.";
}
const allowedApps = {
  notepad: "notepad.exe",
  calculator: "calc.exe",
  explorer: "explorer.exe",
  chrome: "chrome.exe",
  vscode: "code"
};

const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:3001"
];

const userFolders = {
  downloads: path.join(os.homedir(), "Downloads"),
  documents: path.join(os.homedir(), "Documents"),
  desktop: path.join(os.homedir(), "Desktop"),
  pictures: path.join(os.homedir(), "Pictures")
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json"
  });
  res.end(JSON.stringify(data));
}

function launch(executable, args = []) {
  const child = spawn(executable, args, {
    detached: true,
    stdio: "ignore",
    windowsHide: true
  });

  child.on("error", error => {
    console.error("Launch error:", error.message);
  });

  child.unref();
}

function openExplorer(target) {
  const child = spawn(
    "cmd.exe",
    ["/c", "start", "", "explorer.exe", target],
    {
      detached: true,
      stdio: "ignore",
      windowsHide: true
    }
  );

  child.on("error", error => {
    console.error("Explorer error:", error.message);
  });

  child.unref();
}

const server = http.createServer((req, res) => {
  const origin = req.headers.origin;

  if (origin && !allowedOrigins.includes(origin)) {
    return sendJson(res, 403, {
      success: false,
      error: "Origin not allowed."
    });
  }

  res.setHeader(
    "Access-Control-Allow-Origin",
    origin || "http://localhost:3000"
  );

  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.method !== "POST") {
    return sendJson(res, 405, {
      success: false,
      error: "Method not allowed."
    });
  }

  let body = "";

  req.on("data", chunk => {
    body += chunk;

    if (body.length > 4000) {
      req.destroy();
    }
  });

  req.on("end", async () => {
    try {
      const data = JSON.parse(body);

      // Open approved applications
      if (req.url === "/open-app") {
        const executable = allowedApps[data.app];

        if (!executable) {
          return sendJson(res, 400, {
            success: false,
            error: "App is not allowed."
          });
        }

        launch("cmd.exe", [
          "/c",
          "start",
          "",
          executable
        ]);

        return sendJson(res, 200, {
          success: true,
          message: `${data.app} launch requested.`
        });
      }

      // Open This PC, drives and approved folders
      if (req.url === "/open-location") {
        const location = data.location;

        if (location === "this-pc") {
          openExplorer("shell:MyComputerFolder");

          return sendJson(res, 200, {
            success: true,
            message: "This PC launch requested."
          });
        }

        if (
          typeof location === "string" &&
          Object.prototype.hasOwnProperty.call(userFolders, location)
        ) {
          const folderPath = userFolders[location];

          if (!fs.existsSync(folderPath)) {
            return sendJson(res, 404, {
              success: false,
              error: "Folder not found."
            });
          }

          openExplorer(folderPath);

          return sendJson(res, 200, {
            success: true,
            message: `${location} folder launch requested.`
          });
        }

        if (
          typeof location === "string" &&
          /^[A-Za-z]:$/.test(location)
        ) {
          const drivePath = location.toUpperCase() + "\\";

          if (!fs.existsSync(drivePath)) {
            return sendJson(res, 404, {
              success: false,
              error: "Drive not found."
            });
          }

          openExplorer(drivePath);

          return sendJson(res, 200, {
            success: true,
            message: `${drivePath} launch requested.`
          });
        }

        return sendJson(res, 400, {
          success: false,
          error: "Location is not allowed."
        });
      }
      // Search YouTube for a song
// Play a song on YouTube using Playwright
if (req.url === "/youtube") {
  if (
    typeof data.query !== "string" ||
    !data.query.trim() ||
    data.query.length > 200
  ) {
    return sendJson(res, 400, {
      success: false,
      error: "Invalid YouTube search."
    });
  }

  try {
    const message = await playYouTubeSong(data.query.trim());

    return sendJson(res, 200, {
      success: true,
      message
    });
  } catch (error) {
    console.error("YouTube playback error:", error);

    return sendJson(res, 500, {
      success: false,
      error: "YouTube playback failed."
    });
  }
}
// Control YouTube playback
if (req.url === "/youtube-control") {
  const allowedActions = [
    "play",
    "pause",
    "resume",
    "next",
    "previous",
    "volume-up",
    "volume-down"
  ];

  if (!allowedActions.includes(data.action)) {
    return sendJson(res, 400, {
      success: false,
      error: "Invalid YouTube action."
    });
  }

  try {
    const message = await controlYouTube(data.action);

    return sendJson(res, 200, {
      success: true,
      message
    });
  } catch (error) {
    console.error("YouTube control error:", error);

    return sendJson(res, 500, {
      success: false,
      error: "YouTube control failed."
    });
  }
}
      // Open approved web URLs
      if (req.url === "/open-url") {
        if (
          typeof data.url !== "string" ||
          data.url.length > 2000
        ) {
          return sendJson(res, 400, {
            success: false,
            error: "Invalid URL."
          });
        }

        let parsedUrl;

        try {
          parsedUrl = new URL(data.url);
        } catch {
          return sendJson(res, 400, {
            success: false,
            error: "Please provide a valid URL."
          });
        }

        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
          return sendJson(res, 400, {
            success: false,
            error: "Only HTTP and HTTPS URLs are allowed."
          });
        }

        launch("chrome.exe", [parsedUrl.href]);

        return sendJson(res, 200, {
          success: true,
          message: "Chrome URL launch requested."
        });
      }

      return sendJson(res, 404, {
        success: false,
        error: "Endpoint not found."
      });

    } catch (error) {
      console.error("Request error:", error);

      return sendJson(res, 400, {
        success: false,
        error: "Invalid request."
      });
    }
  });
});

server.on("error", error => {
  console.error("Desktop Agent server error:", error.message);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(
    `RJAI Desktop Agent running at http://127.0.0.1:${PORT}`
  );
});

