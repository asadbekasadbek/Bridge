import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createSpeechFixture } from "./speech-fixture.mjs";
import { DEFAULT_SETTINGS } from "../extension/shared/preferences.js";

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve("playwright", { paths: [process.env.BRIDGE_PLAYWRIGHT_ROOT || process.cwd()] }));
const directory = await mkdtemp(join(tmpdir(), "bridge-subtitle-alert-"));
let context;
try {
  const extension = await createSpeechFixture(fileURLToPath(new URL("../extension/", import.meta.url)), join(directory, "extension"));
  context = await chromium.launchPersistentContext(join(directory, "profile"), {
    channel: "chromium", headless: true, viewport: { width: 1280, height: 850 },
    args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`, "--no-first-run", "--mute-audio"]
  });
  const errors = [];
  context.on("page", page => page.on("pageerror", error => errors.push(error.message)));
  const worker = context.serviceWorkers()[0] || await context.waitForEvent("serviceworker");
  await worker.evaluate(async settings => {
    await chrome.storage.local.set({ bridgeSettings: settings });
    globalThis.alertSpeech = [];
    chrome.tts.getVoices = callback => callback([]);
    chrome.tts.stop = () => {};
    chrome.tts.speak = (text, options, callback) => {
      globalThis.alertSpeech.push(text);
      callback(); options.onEvent({ type: "start" });
      setTimeout(() => options.onEvent({ type: "end" }), 60);
    };
  }, { ...DEFAULT_SETTINGS, voiceName: "Bridge — Денис (локальный)" });
  const watch = await readFile(new URL("../tests/fixtures/youtube.html", import.meta.url), "utf8");
  const shorts = await readFile(new URL("../tests/fixtures/shorts.html", import.meta.url), "utf8");
  await context.route("https://www.youtube.com/**", route => route.fulfill({
    contentType: "text/html", body: new URL(route.request().url()).pathname.startsWith("/shorts/") ? shorts : watch
  }));
  // A five-second looping video must still reach the caption deadline.
  const wav = Buffer.alloc(44 + 16000 * 5);
  wav.write("RIFF"); wav.writeUInt32LE(wav.length - 8, 4); wav.write("WAVEfmt ", 8); wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(16000, 28);
  wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(wav.length - 44, 40);
  const audio = `data:audio/wav;base64,${wav.toString("base64")}`;
  const page = await context.newPage();
  const alert = page.locator(".bridge-caption-alert");
  const toggle = page.locator(".bridge-youtube-toggle");
  const close = alert.locator("button");
  const start = async (path, videoSelector) => {
    await page.goto(`https://www.youtube.com${path}`);
    await toggle.waitFor();
    await page.evaluate(async ({ audio, videoSelector }) => {
      const video = document.querySelector(videoSelector);
      video.src = audio;
      await video.play();
    }, { audio, videoSelector });
    await page.locator(".bridge-youtube-toggle:not([disabled])").waitFor();
    assert.equal(await alert.isVisible(), false);
  };
  const caption = async text => page.evaluate(text => {
    const layer = document.querySelector(".ytp-caption-window-container");
    const segment = document.createElement("span");
    segment.className = "ytp-caption-segment";
    segment.textContent = text;
    layer.replaceChildren(segment);
  }, text);
  const setLocale = uiLanguage => worker.evaluate(async uiLanguage => {
    const { bridgeSettings } = await chrome.storage.local.get("bridgeSettings");
    await chrome.storage.local.set({ bridgeSettings: { ...bridgeSettings, uiLanguage } });
  }, uiLanguage);

  await start("/watch?v=missing_subtitles", "#movie_player video");
  await page.locator(".ytp-subtitles-button").evaluate(button => { button.disabled = true; });
  await toggle.click();
  await alert.waitFor({ state: "visible", timeout: 10000 });
  await alert.getByText("Субтитры пока недоступны.").waitFor();
  assert.equal(await close.getAttribute("aria-label"), "Закрыть уведомление");
  assert.equal(await page.locator("#bridge-youtube-status").isVisible(), false);
  assert.equal(await alert.evaluate(element => element.parentElement.id), "movie_player");
  await page.locator(".ytp-right-controls").evaluate(controls => { controls.style.opacity = "0"; });
  await setLocale("en");
  await alert.getByText("Subtitles are currently unavailable.").waitFor();
  await alert.getByRole("button", { name: "Close notification" }).waitFor();
  await setLocale("uz");
  await alert.getByText("Hozircha subtitrlar mavjud emas.").waitFor();
  await alert.getByRole("button", { name: "Bildirishnomani yopish" }).click();
  await alert.waitFor({ state: "hidden" });
  await page.locator(".ytp-right-controls").evaluate(controls => { controls.style.opacity = ""; });
  assert.equal(await toggle.getAttribute("aria-pressed"), "true");
  await page.waitForTimeout(8500); // Another language-selection failure must not reopen the dismissed alert.
  assert.equal(await alert.isVisible(), false);
  await setLocale("ru");
  await page.locator("#bridge-youtube-control[lang=ru]").waitFor();
  await page.waitForFunction(() => document.querySelector("#bridge-youtube-status").textContent === "YouTube не предоставил субтитры для этого видео.", undefined, { timeout: 15000 });
  await page.locator(".ytp-subtitles-button").evaluate(button => { button.disabled = false; button.click(); });
  await caption("An original caption became available.");
  await page.waitForFunction(() => document.documentElement.dataset.captionLanguage === "ru");
  await page.waitForFunction(() => document.querySelector("#bridge-youtube-status").textContent.includes("Ждём"));
  assert.equal(await alert.isVisible(), false, "Late captions restart the selection even after the retries have finished");

  await start("/watch?v=subtitles_arrive", "#movie_player video");
  await page.locator(".ytp-subtitles-button").evaluate(button => { button.disabled = true; });
  await toggle.click();
  await alert.waitFor({ state: "visible", timeout: 10000 });
  await page.locator(".ytp-subtitles-button").evaluate(button => { button.disabled = false; });
  await page.waitForFunction(() => document.documentElement.dataset.captionLanguage === "ru", undefined, { timeout: 8000 });
  await page.waitForFunction(() => document.querySelector("#bridge-youtube-status").textContent.includes("Ждём"));
  const lateCaption = "Теперь появились субтитры.";
  await caption(lateCaption);
  await alert.waitFor({ state: "hidden", timeout: 3000 });
  for (let attempt = 0; attempt < 100 && !(await worker.evaluate(() => globalThis.alertSpeech)).includes(lateCaption); attempt++) await page.waitForTimeout(30);
  assert.ok((await worker.evaluate(() => globalThis.alertSpeech)).includes(lateCaption));
  assert.equal(await toggle.getAttribute("aria-pressed"), "true");

  await start("/shorts/shorts_direct", "#shorts-player video");
  await toggle.click();
  await page.waitForFunction(() => document.documentElement.dataset.captionLanguage === "ru");
  await alert.waitFor({ state: "visible", timeout: 24000 });
  const shownAt = Date.now();
  await page.waitForTimeout(8000);
  assert.equal(await alert.isVisible(), true);
  await alert.waitFor({ state: "hidden", timeout: 4000 });
  assert.ok(Date.now() - shownAt >= 9000, "The alert should remain visible for approximately ten seconds");
  await page.waitForTimeout(1500);
  assert.equal(await alert.isVisible(), false);
  assert.equal(await toggle.getAttribute("aria-pressed"), "true");
  assert.deepEqual(errors, []);
  console.log("Subtitle alert: PASS (three UI languages, manual dismissal, recovery after retries, later captions, looping Shorts, ten-second dismissal).");
} finally {
  await context?.close();
  await rm(directory, { recursive: true, force: true });
}
