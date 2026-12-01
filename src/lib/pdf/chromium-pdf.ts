import fs from "fs";
import path from "path";
import type { Browser } from "puppeteer-core";

const WINDOWS_CHROME_PATHS = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  process.env.LOCALAPPDATA
    ? path.join(process.env.LOCALAPPDATA, "Google\\Chrome\\Application\\chrome.exe")
    : "",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
].filter(Boolean);

const MAC_CHROME_PATHS = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
];

const LINUX_CHROME_PATHS = [
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
];

function findLocalBrowserExecutable(candidates: string[]): string | null {
  for (const p of candidates) {
    try {
      if (p && fs.existsSync(p)) {
        return p;
      }
    } catch {
      // ignore access errors
    }
  }
  return null;
}

async function launchChromiumBrowser(): Promise<Browser> {
  const puppeteer = (await import("puppeteer-core")).default;

  const envExec =
    process.env.PUPPETEER_EXECUTABLE_PATH?.trim() ||
    process.env.CHROME_EXECUTABLE_PATH?.trim();

  if (envExec && fs.existsSync(envExec)) {
    return puppeteer.launch({
      executablePath: envExec,
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
    });
  }

  if (process.platform === "win32") {
    const localWin = findLocalBrowserExecutable(WINDOWS_CHROME_PATHS);
    if (!localWin) {
      throw new Error(
        "Chrome or Edge executable not found on Windows. Set PUPPETEER_EXECUTABLE_PATH in .env.local."
      );
    }
    return puppeteer.launch({
      executablePath: localWin,
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu"],
    });
  }

  if (process.platform === "darwin") {
    const localMac = findLocalBrowserExecutable(MAC_CHROME_PATHS);
    if (!localMac) {
      throw new Error(
        "Chrome or Edge executable not found on macOS. Set PUPPETEER_EXECUTABLE_PATH."
      );
    }
    return puppeteer.launch({
      executablePath: localMac,
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });
  }

  // Linux / Serverless (Netlify, AWS Lambda, Vercel)
  try {
    const chromium = (await import("@sparticuz/chromium")).default;
    chromium.setGraphicsMode = false;

    const localBinPath = path.join(process.cwd(), "node_modules", "@sparticuz", "chromium", "bin");
    let execPath = "";
    try {
      execPath = await chromium.executablePath();
    } catch {
      if (fs.existsSync(localBinPath)) {
        execPath = await chromium.executablePath(localBinPath);
      }
    }

    if (execPath) {
      return puppeteer.launch({
        args: await puppeteer.defaultArgs({ args: chromium.args, headless: "shell" }),
        defaultViewport: { width: 1200, height: 1600 },
        executablePath: execPath,
        headless: "shell",
      });
    }
  } catch (err) {
    console.warn("[Chromium] @sparticuz/chromium fallback check:", err);
  }

  const localLinux = findLocalBrowserExecutable(LINUX_CHROME_PATHS);
  if (localLinux) {
    return puppeteer.launch({
      executablePath: localLinux,
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
    });
  }

  throw new Error(
    "No Chromium/Chrome executable found. Ensure @sparticuz/chromium or Chrome is available."
  );
}

/**
 * Render self-contained HTML into a crisp, true-vector A4 PDF buffer via headless Chromium.
 */
export async function generatePdfBufferFromHtml(html: string): Promise<Buffer> {
  const browser = await launchChromiumBrowser();

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 2 });

    await page.setContent(html, { waitUntil: "load", timeout: 15000 });

    // Ensure webfonts (if reachable) and embedded/local images have finished decoding
    await page.evaluate(async () => {
      if ((document as any).fonts?.ready) {
        await Promise.race([
          (document as any).fonts.ready.catch(() => {}),
          new Promise<void>((r) => setTimeout(r, 2000)),
        ]);
      }
      const imgs = Array.from(document.querySelectorAll("img"));
      await Promise.all(
        imgs.map((img) =>
          img.complete
            ? img.decode?.().catch(() => {})
            : new Promise<void>((resolve) => {
                img.addEventListener("load", () => resolve(), { once: true });
                img.addEventListener("error", () => resolve(), { once: true });
              })
        )
      );
    });

    await page.emulateMediaType("print");

    const pdfBytes = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: {
        top: "8mm",
        right: "8mm",
        bottom: "8mm",
        left: "8mm",
      },
    });

    return Buffer.from(pdfBytes);
  } finally {
    await browser.close().catch(() => {});
  }
}

const assetCache = new Map<string, string>();

/**
 * Read a file from `/public` and convert it to a base64 data URI for reliable offline Chromium rendering.
 */
export function loadPublicAssetDataUri(relativePublicPath: string, mimeType: string): string {
  const cacheKey = `${relativePublicPath}::${mimeType}`;
  const cached = assetCache.get(cacheKey);
  if (cached) return cached;

  try {
    const fullPath = path.join(process.cwd(), "public", relativePublicPath.replace(/^\/+/, ""));
    if (!fs.existsSync(fullPath)) return "";
    const b64 = fs.readFileSync(fullPath).toString("base64");
    const uri = `data:${mimeType};base64,${b64}`;
    assetCache.set(cacheKey, uri);
    return uri;
  } catch {
    return "";
  }
}
