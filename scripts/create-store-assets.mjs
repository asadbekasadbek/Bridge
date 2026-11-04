import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { copyFile, mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { packById } from "../extension/shared/voice-pack-catalogue.js";
import { youtubeWatchDemo, youtubeShortsDemo } from "./store-player-demos.mjs";

const require = createRequire(import.meta.url);
const paths = [process.env.BRIDGE_PLAYWRIGHT_ROOT || process.cwd()];
const { chromium } = require(require.resolve("playwright", { paths }));
const sharp = require(require.resolve("sharp", { paths }));
const root = fileURLToPath(new URL("../", import.meta.url));
const assets = join(root, "distribution/chrome-web-store/assets");
const selected = process.argv.slice(2);
assert.ok(selected.every(locale => ["en", "ru"].includes(locale)), "Use en, ru, or omit arguments to capture both languages");
const locales = selected.length ? [...new Set(selected)] : ["en", "ru"];
const manifest = JSON.parse(await readFile(join(root, "extension/manifest.json"), "utf8"));
const copy = {
  en: {
    heading: "Set up your voice", target: "en-US", source: "ko-KR", video: "korean_source", pack: "en_US-john-medium",
    model: "archive/bundled-0.16/voices/catalogue/en_US-john-medium/model.onnx", config: "archive/bundled-0.16/voices/catalogue/en_US-john-medium/config.json",
    saved: "Settings saved", waiting: "Waiting for", speaking: "Reading aloud", loading: "Loading",
    demoTitle: "Bridge · interface demonstration", demoLabel: "Demo video · actual extension interface", rhythm: "LISTEN AT YOUR OWN PACE",
    less: "Less reading.", more: "More understanding.", caption: "Walk above the clouds. Discover a new landscape.",
    selectedVoice: "Available subtitles. Your chosen voice.", subtitleHeading: "Subtitles become speech", requirement: "Available text subtitles are required",
    captions: "Captions", settings: "Settings", fullscreen: "Full screen",
    library: ["Choose one voice.", "Other voices", "stay uninstalled."], catalogue: "53 packs · 49 languages",
    libraryHelp: ["Installed voices stay on your computer.", "Remove any voice you no longer need."],
    limits: ["Voice and translation are separate features.", "Language-pair support depends on your browser."],
    preferences: ["Set it up once.", "Listen your way."], preferencesHelp: ["Language, voice, speed and volume", "are saved on your computer."],
    platforms: "SUPPORTED PLATFORMS", vk: "VK Video",
  },
  ru: {
    heading: "Настроим ваш голос", target: "ru-RU", source: "en-US", video: "bridge_store_demo", pack: "ru_RU-denis-medium",
    model: "archive/bundled-0.16/voices/ru/denis.onnx", config: "archive/bundled-0.16/voices/ru/config.json",
    saved: "Настройки сохранены", waiting: "Ждём", speaking: "Озвучиваем", loading: "Загружаем",
    demoTitle: "Bridge · демонстрация интерфейса", demoLabel: "Демонстрационный ролик · настоящий интерфейс расширения", rhythm: "СЛУШАЙТЕ В СВОЁМ РИТМЕ",
    less: "Меньше чтения.", more: "Больше понимания.", caption: "Новая тропа. Новый взгляд на мир.",
    selectedVoice: "Доступные субтитры — выбранным голосом.", subtitleHeading: "Субтитры становятся голосом", requirement: "Для работы нужны доступные текстовые дорожки",
    captions: "Субтитры", settings: "Настройки", fullscreen: "Полный экран",
    library: ["Выберите голос.", "Остальные", "не скачиваются."], catalogue: "53 пакета · 49 языков",
    libraryHelp: ["Установленные голоса хранятся", "на компьютере. Ненужные можно удалить."],
    limits: ["Голос и перевод — отдельные возможности.", "Поддержка языков и пар зависит от браузера."],
    preferences: ["Настройте один раз.", "Слушайте по-своему."], preferencesHelp: ["Язык, голос, скорость и громкость", "сохраняются на компьютере."],
    platforms: "ПОДДЕРЖИВАЕМЫЕ ПЛОЩАДКИ", vk: "VK Видео",
  }
};
const png = async (bytes, path) => sharp(bytes).flatten({ background: "#f6f5f0" }).removeAlpha().png().toFile(path);
const svg = (width, height, content) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${content}</svg>`;
const bridge = (x, y, size, color = "white") => `<g transform="translate(${x} ${y}) scale(${size / 40})"><path d="M10 26V17m20 9V17M10 23c3-10 17-10 20 0M8 27h24" fill="none" stroke="${color}" stroke-width="2.7" stroke-linecap="round"/><path d="M17 26v-4m6 4v-4" fill="none" stroke="${color}" stroke-width="2.3" stroke-linecap="round"/></g>`;
const wave = (x, y, width, height, color) => `<g fill="${color}">${Array.from({ length: 21 }, (_, i) => {
  const h = height * (0.16 + 0.84 * Math.abs(Math.sin(i * 0.63) * Math.sin((i + 2) * 0.24)));
  return `<rect x="${x + i * width / 21}" y="${y - h / 2}" width="${width / 34}" height="${h}" rx="${width / 70}"/>`;
}).join("")}</g>`;
await mkdir(join(assets, "shared/source"), { recursive: true });
const small = svg(440, 280, `<rect width="440" height="280" fill="#3856f6"/><circle cx="420" cy="-60" r="230" fill="white" opacity=".06"/><path d="M-30 250Q220-130 470 250" fill="none" stroke="white" opacity=".08" stroke-width="50"/>${bridge(142, 28, 156)}<text x="220" y="222" text-anchor="middle" font-family="Arial,sans-serif" font-size="48" font-weight="700" fill="white">Bridge</text>`);
// Store promo tiles are global, so shared artwork uses the brand without a language-specific tagline.
const marquee = svg(1400, 560, `<rect width="1400" height="560" fill="#3856f6"/><path d="M670 560Q1030-180 1430 560" fill="none" stroke="white" stroke-width="80" opacity=".07"/>${bridge(56, 50, 170)}<text x="78" y="337" font-family="Arial,sans-serif" fill="white" font-size="102" font-weight="700" letter-spacing="-5">Bridge</text><g transform="translate(783 145)"><rect width="420" height="264" rx="24" fill="#233ec6"/><rect x="36" y="34" width="174" height="10" rx="5" fill="#c2ceff"/><rect x="36" y="56" width="118" height="10" rx="5" fill="#c2ceff" opacity=".5"/>${wave(40, 150, 340, 117, "white")}<path d="M36 227h348" stroke="#91a4ff" stroke-width="2"/></g>`);
for (const [name, source] of [["promo-small", small], ["promo-marquee", marquee]]) await writeFile(join(assets, "shared/source", `${name}.svg`), source);
await png(Buffer.from(small), join(assets, "shared/promo-440x280.png"));
await png(Buffer.from(marquee), join(assets, "shared/marquee-1400x560.png"));
await copyFile(join(root, "extension/icons/128.png"), join(assets, "shared/icon-128.png"));
const iconData = `data:image/svg+xml;base64,${Buffer.from(await readFile(join(root, "extension/icons/mark.svg"))).toString("base64")}`;
const fixture = await readFile(join(root, "tests/fixtures/youtube.html"), "utf8");
const shortsFixture = await readFile(join(root, "tests/fixtures/shorts.html"), "utf8");
const menuScript = fixture.slice(fixture.indexOf("<script>") + 8, fixture.lastIndexOf("</script>"));
const art = svg(1152, 596, `<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#f2b9a6"/><stop offset="1" stop-color="#e6d9be"/></linearGradient></defs><rect width="1152" height="596" fill="url(#sky)"/><circle cx="904" cy="114" r="48" fill="#fff2d0"/><path d="M0 428L222 172l143 197 114-147 265 292L960 230l192 202V596H0" fill="#849293"/><path d="M0 475L261 323l205 191 280-208 406 217V596H0" fill="#3d6264"/><path d="M0 550q310-170 586-18t566-40v104H0" fill="#21494b"/><path d="M0 596q320-160 597-55t555-14v69" fill="#163a40"/><g opacity=".45" fill="#0b2e37"><path d="M1040 198l-27 78h17l-32 78h83l-33-78h18z"/><path d="M1095 254l-30 89h18l-35 87h95l-35-87h18z"/></g>`);
const files = ["01-youtube-video", "02-youtube-shorts", "03-voice-library", "04-original-volume", "05-personal-settings"];
for (const locale of locales) {
  const t = copy[locale], output = join(assets, locale), pack = packById(t.pack);
  for (const folder of ["screenshots", "source"]) await mkdir(join(output, folder), { recursive: true });
  const demo = `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><title>${t.demoTitle}</title><style>
*{box-sizing:border-box}body{margin:0;background:#f6f5f0;color:#182238;font:16px Arial,sans-serif}header{height:76px;padding:0 64px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #deded7}.brand{display:flex;align-items:center;gap:11px;font-size:25px;letter-spacing:-1px;font-weight:700}.brand img{width:36px;height:36px}.demo-label{font-size:12px;color:#737a87}main{margin:24px 64px}.html5-video-player{height:596px;position:relative;overflow:hidden;background:#21494b}video{position:absolute;width:100%;height:100%;opacity:.01}.scene{position:absolute;inset:0;background-image:url('data:image/svg+xml;base64,${Buffer.from(art).toString("base64")}');background-size:cover}.scene::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#163a4088,transparent 65%)}.lesson{position:absolute;left:48px;top:70px;color:#fff;text-shadow:0 2px 16px #102d3155}.lesson p{font-size:12px;letter-spacing:3px;font-weight:700}.lesson h1{font-size:49px;line-height:1.08;letter-spacing:-2px;margin:20px 0;max-width:580px}.lesson span{font-size:15px;opacity:.9}.ytp-right-controls{position:absolute;bottom:0;right:16px;height:54px;display:flex;align-items:center;gap:8px;z-index:2}.player-bottom{position:absolute;bottom:0;left:0;right:0;height:90px;background:linear-gradient(transparent,#081e2bca)}.fixture-control{height:32px;border:0;background:transparent;color:#fff;font-size:20px}.ytp-caption-window-container{position:absolute;bottom:95px;width:100%;text-align:center;pointer-events:none}.ytp-caption-segment{display:inline-block;max-width:83%;padding:11px 18px;background:#102230d9;color:#fff;font-size:22px;line-height:1.4}.below{display:flex;justify-content:space-between;align-items:center;margin-top:18px}.below strong{font-size:17px;font-weight:500}.below span{font-size:12px;color:#67707b}.ytp-settings-menu{color:white}
</style></head><body><header><div class="brand"><img src="${iconData}" alt="">Bridge</div><div class="demo-label">${t.demoLabel}</div></header><main><div id="movie_player" class="html5-video-player"><video muted autoplay loop playsinline></video><div class="scene"></div><div class="lesson"><p>${t.rhythm}</p><h1>${t.less}<br>${t.more}</h1><span>${t.selectedVoice}</span></div><div class="ytp-caption-window-container" style="visibility:hidden"></div><div class="player-bottom"></div><div class="ytp-right-controls"><button class="fixture-control ytp-subtitles-button" aria-label="${t.captions}" aria-pressed="false">CC</button><button class="fixture-control" aria-label="${t.settings}">⚙</button><button class="fixture-control" aria-label="${t.fullscreen}">⛶</button></div></div><div class="below"><strong>${t.subtitleHeading}</strong><span>${t.requirement}</span></div></main><script>${menuScript.replace("document.querySelector('[aria-label=\"Настройки\"]')", `document.querySelector('[aria-label="${t.settings}"]')`)}</script></body></html>`;
  await writeFile(join(output, "source/demo.html"), demo);
  const watchDemo = youtubeWatchDemo(demo, locale, iconData);
  const shortsDemo = youtubeShortsDemo(shortsFixture, locale, iconData, art);
  await writeFile(join(output, "source/youtube-watch-demo.html"), watchDemo);
  await writeFile(join(output, "source/youtube-shorts-demo.html"), shortsDemo);
  const directory = await mkdtemp(join(tmpdir(), `bridge-store-${locale}-`));
  let context;
  try {
    context = await chromium.launchPersistentContext(join(directory, "profile"), {
      channel: "chromium", headless: true, viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1,
      args: [`--disable-extensions-except=${join(root, "extension")}`, `--load-extension=${join(root, "extension")}`, "--no-first-run", "--mute-audio"]
    });
    const errors = [], captures = [];
    context.on("page", page => page.on("pageerror", error => errors.push(error.message)));
    const worker = context.serviceWorkers()[0] || await context.waitForEvent("serviceworker");
    const id = new URL(worker.url()).host;
    const model = await readFile(join(root, t.model)), config = await readFile(join(root, t.config));
    await context.route("https://huggingface.co/**", route => {
      assert.ok(route.request().url().includes(pack.id), "Only the selected voice can be installed for capture");
      return route.fulfill({ body: route.request().url().includes(".onnx.json") ? config : model, contentType: route.request().url().includes(".json") ? "application/json" : "application/octet-stream", headers: { "Access-Control-Allow-Origin": "*" } });
    });
    const options = await context.newPage(); await options.goto(`chrome-extension://${id}/options.html`);
    await options.locator("#settings-fields:not([disabled])").waitFor();
    await options.locator("#ui-language").selectOption(locale);
    await options.getByRole("heading", { name: t.heading, exact: true }).waitFor();
    await options.locator("#language").selectOption(t.target);
    await options.locator(`[data-bridge-install-voices="${pack.id}"]`).click();
    await options.waitForFunction(name => document.querySelector("#voice").value === name, pack.voiceName, { timeout: 60000 });
    await options.locator("#source-language").selectOption(t.source);
    await options.locator("#show-subtitles").check();
    await options.locator("#voice-gender").selectOption("any");
    await options.locator("#voice").selectOption(pack.voiceName);
    await options.locator("#sample").fill(t.caption);
    await options.locator("#save").click();
    await options.waitForFunction(saved => document.querySelector("#save-status").textContent.includes(saved), t.saved);
    const visibleText = page => page.locator("body").evaluate(body => {
      const text = [], walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode, parent = node.parentElement;
        if (!parent || parent.closest("script, style, option")) continue;
        const range = document.createRange(); range.selectNodeContents(node);
        const rect = range.getBoundingClientRect(), style = getComputedStyle(parent);
        if (rect.width && rect.height && style.visibility !== "hidden") text.push(node.textContent);
      }
      for (const select of body.querySelectorAll("select")) {
        if (select.getClientRects().length) text.push(select.selectedOptions[0]?.textContent || "");
      }
      return text.join("\n");
    });
    const capture = async (page, name) => {
      const file = join(output, "source", `${name}.png`);
      assert.equal(await page.locator("[data-bridge-ui-language]").first().inputValue(), locale);
      if (locale === "en") assert.ok(!/[А-Яа-яЁё]/.test(await visibleText(page)), `English visible UI in ${name} must be localized`);
      await page.screenshot({ path: file, animations: "disabled" });
      await png(await readFile(file), join(output, "screenshots", `${name}.png`));
      captures.push({ name, uiLanguage: locale });
    };
    await options.locator("#voice-pack-controls").evaluate(el => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 74));
    await capture(options, "03-voice-library");
    if (locale === "en") assert.ok(!/[А-Яа-яЁё]/.test(await options.locator("#voice-pack-controls").innerText()), "English voice library must not contain Russian UI text");
    const libraryBytes = await options.locator("#voice-pack-controls").screenshot({ animations: "disabled" });
    await writeFile(join(output, "source/voice-library-panel.png"), libraryBytes);
    const libraryPanel = await sharp(libraryBytes).resize({ width: 440, height: 660, fit: "inside" }).flatten({ background: "white" }).removeAlpha().png().toBuffer();
    const libraryCard = svg(1280, 800, `<rect width="1280" height="800" fill="#f6f5f0"/>${bridge(49, 38, 78, "#3856f6")}<g font-family="Arial,sans-serif" fill="#182238"><text x="134" y="93" font-size="36" font-weight="700">Bridge</text>${t.library.map((line, i) => `<text x="64" y="${225 + i * 65}" font-size="53" font-weight="700" letter-spacing="-2">${line}</text>`).join("")}<text x="67" y="442" font-size="26" font-weight="700" fill="#3856f6">${t.catalogue}</text>${t.libraryHelp.map((line, i) => `<text x="67" y="${492 + i * 32}" font-size="21" fill="#5e687b">${line}</text>`).join("")}${t.limits.map((line, i) => `<text x="67" y="${667 + i * 28}" font-size="16" fill="#687385">${line}</text>`).join("")}</g><rect x="758" y="60" width="474" height="690" rx="24" fill="#e7eaff"/>`);
    await sharp(Buffer.from(libraryCard)).composite([{ input: libraryPanel, left: 775, top: 75 }]).removeAlpha().png().toFile(join(output, "screenshots/03-voice-library.png"));
    await context.route("https://www.youtube.com/**", route => {
      const url = new URL(route.request().url());
      const body = url.pathname.startsWith("/shorts/") ? shortsDemo : url.searchParams.get("v") === "bridge_youtube_demo" ? watchDemo : demo;
      return route.fulfill({ contentType: "text/html", body });
    });
    const page = await context.newPage(); await page.goto(`https://www.youtube.com/watch?v=${t.video}`);
    const wav = Buffer.alloc(44 + 16000 * 120);
    wav.write("RIFF"); wav.writeUInt32LE(wav.length - 8, 4); wav.write("WAVEfmt ", 8); wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(16000, 28);
    wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(wav.length - 44, 40);
    await page.evaluate(async url => { const v = document.querySelector("video"); v.src = url; await v.play(); }, `data:audio/wav;base64,${wav.toString("base64")}`);
    await page.locator(".bridge-youtube-toggle:not([disabled])").click();
    await page.waitForFunction(text => document.querySelector("#bridge-youtube-status").textContent.includes(text), t.waiting, { timeout: 20000 });
    await page.evaluate(text => { const span = document.createElement("span"); span.className = "ytp-caption-segment"; span.textContent = text; document.querySelector(".ytp-caption-window-container").replaceChildren(span); }, t.caption);
    await page.waitForFunction(text => document.querySelector("#bridge-youtube-status").textContent.includes(text), t.speaking, { timeout: 60000 });
    await page.screenshot({ path: join(output, "source/subtitles-to-voice-original.png"), animations: "disabled" });
    await page.locator(".bridge-language-settings").click();
    await page.locator("#bridge-language-panel").evaluate(el => { el.scrollTop = 0; });
    await page.screenshot({ path: join(output, "source/language-controls.png"), animations: "disabled" });
    await page.locator("#bridge-ducking-amount").fill("60");
    await page.locator("#bridge-language-panel").evaluate(el => { const section = el.querySelector("#bridge-voice-volume").closest(".bridge-mix-section"); el.scrollTop += section.getBoundingClientRect().top - el.getBoundingClientRect().top - 70; });
    await capture(page, "04-original-volume");
    await page.locator(".bridge-language-settings").click();
    const videoUrl = `data:audio/wav;base64,${wav.toString("base64")}`;
    const enableSpeech = async (targetPage, shorts = false) => {
      await targetPage.evaluate(async ({ url, shorts }) => { const video = document.querySelector(shorts ? '#shorts-player video' : '#movie_player video'); video.src = url; await video.play(); }, { url: videoUrl, shorts });
      await targetPage.locator(".bridge-youtube-toggle:not([disabled])").click();
      await targetPage.waitForFunction(text => document.querySelector("#bridge-youtube-status").textContent.includes(text), t.waiting, { timeout: 20000 });
      await targetPage.evaluate(({ text, shorts }) => {
        const layer = document.querySelector(shorts ? '#shorts-player .ytp-caption-window-container' : '#movie_player .ytp-caption-window-container');
        const span = document.createElement('span'); span.className = 'ytp-caption-segment'; span.textContent = text; layer.replaceChildren(span);
      }, { text: t.caption, shorts });
      await targetPage.waitForFunction(text => document.querySelector("#bridge-youtube-status").textContent.includes(text), t.speaking, { timeout: 60000 });
      assert.equal(await targetPage.locator('.bridge-youtube-toggle').getAttribute('aria-pressed'), 'true');
      assert.equal(await targetPage.evaluate(() => document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight), false, 'The full screenshot must fit the store image');
    };
    const watchPage = await context.newPage(); await watchPage.goto('https://www.youtube.com/watch?v=bridge_youtube_demo');
    await enableSpeech(watchPage);
    await capture(watchPage, "01-youtube-video");
    await watchPage.close();
    await options.locator('#source-language').selectOption('auto');
    await options.waitForFunction(async () => (await chrome.storage.local.get('bridgeSettings')).bridgeSettings.sourceLanguage === 'auto');
    const shortPage = await context.newPage(); await shortPage.goto('https://www.youtube.com/shorts/bridge_demo');
    await enableSpeech(shortPage, true);
    assert.equal(await shortPage.locator('.bridge-shorts .bridge-youtube-toggle').textContent(), '', 'Shorts use compact icon controls');
    for (const selector of ['.bridge-shorts .bridge-youtube-toggle', '.bridge-shorts .bridge-language-settings']) assert.equal(await shortPage.locator(selector).evaluate(button => { const rect = button.getBoundingClientRect(); return button.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)); }), true, 'Shorts controls remain clickable above the video');
    await capture(shortPage, "02-youtube-shorts");
    const popup = await context.newPage(); await popup.setViewportSize({ width: 380, height: 800 });
    await shortPage.bringToFront(); await popup.goto(`chrome-extension://${id}/popup.html`);
    await popup.waitForFunction(text => !document.querySelector("#summary-language").textContent.includes(text), t.loading);
    assert.equal(await popup.locator("[data-bridge-ui-language]").inputValue(), locale);
    if (locale === "en") assert.ok(!/[А-Яа-яЁё]/.test(await visibleText(popup)), "English popup visible UI must be localized");
    const popupBytes = await popup.screenshot({ animations: "disabled" });
    await writeFile(join(output, "source/popup.png"), popupBytes);
    captures.push({ name: "05-personal-settings", uiLanguage: locale });
    const panel = await sharp(popupBytes).resize({ width: 342 }).flatten({ background: "#f6f5f0" }).removeAlpha().png().toBuffer();
    const card = svg(1280, 800, `<rect width="1280" height="800" fill="#f6f5f0"/><rect x="788" y="32" width="460" height="736" rx="28" fill="#e7eaff"/>${bridge(49, 38, 78, "#3856f6")}<g font-family="Arial,sans-serif" fill="#182238"><text x="134" y="93" font-size="36" font-weight="700">Bridge</text>${t.preferences.map((line, i) => `<text x="64" y="${235 + i * 62}" font-size="52" font-weight="700" letter-spacing="-2">${line}</text>`).join("")}${t.preferencesHelp.map((line, i) => `<text x="67" y="${368 + i * 33}" font-size="22" fill="#5e687b">${line}</text>`).join("")}<text x="67" y="510" font-size="17" font-weight="700">${t.platforms}</text><text x="67" y="555" font-size="20">YouTube · TED · Vimeo · Udemy · Coursera</text><text x="67" y="589" font-size="20">${t.vk} · RUTUBE · Twitch</text><text x="67" y="701" font-size="16" fill="#687385">${t.requirement}</text></g>`);
    await sharp(Buffer.from(card)).composite([{ input: panel, left: 847, top: 40 }]).removeAlpha().png().toFile(join(output, "screenshots/05-personal-settings.png"));
    assert.deepEqual(errors, []);
    for (const name of files) { const info = await sharp(join(output, "screenshots", `${name}.png`)).metadata(); assert.equal(info.width, 1280); assert.equal(info.height, 800); assert.equal(info.hasAlpha, false); }
    for (const obsolete of ['01-subtitles-to-voice.png', '02-language-controls.png']) await rm(join(output, 'screenshots', obsolete), { force: true });
    await writeFile(join(output, "capture-report.json"), JSON.stringify({ version: manifest.version, locale, visibleEnglishUiChecked: locale === "en", browser: context.browser().version(), dimensions: "1280x800", captures, firstScreenshots: ['YouTube watch', 'YouTube Shorts'], shortsControlsClickable: true, extension: "real localized UI, real pinned voice installation and ONNX speech", sourceVideo: "locally authored demo fixtures; YouTube-like context labelled as demo", modelDownload: "pinned voice checked by the real installer; archived bytes available to the capture route", errors }, null, 2) + "\n");
    console.log(`Captured ${locale}: 5 screenshots, UI locale checked, real ${pack.id} speech.`);
  } finally { await context?.close(); await rm(directory, { recursive: true, force: true }); }
}
