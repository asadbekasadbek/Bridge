(() => {
  const captionTitle = /subtitles|captions|субтитр|untertitel|subt[ií]tulos|sous.titres|sottotitoli|legendas|altyaz|subtitr|napisy|字幕|자막|الترجمة|सबटाइटल/i;
  const settingsTitle = /^(?:settings|настройки|налаштування|sozlamalar|einstellungen|configuración|ajustes|paramètres|impostazioni|configurações|ayarlar|ustawienia|設定|设置|설정|الإعدادات|सेटिंग्स)$/i;
  const moreTitle = /^(?:more(?: actions| options)?|ещ[её]|другие действия|ще|інші дії|ko'proq(?: amallar)?|mehr(?: aktionen| optionen)?|más(?: acciones| opciones)?|plus(?: d'actions| d'options)?|altro|altre azioni|mais(?: ações| opções)?|diğer(?: işlemler| seçenekler)?|więcej(?: działań| opcji)?|その他(?:の操作)?|更多(?:操作|选项|選項)?|더보기|기타 작업|المزيد(?: من الإجراءات)?|ज़्यादा(?: कार्रवाइयां)?)$/i;
  const autoTitle = /auto.?translat|авто.?перевод|automatisch.{0,15}[üu]bersetz|traduc.{0,15}autom|tradu.{0,15}autom|traduction automatique|otomatik.{0,12}çevir|avtomatik.{0,12}tarjima|自動翻訳|自动翻译|자동 번역/i;
  const normalize = (value) => String(value || "").normalize("NFKC").toLocaleLowerCase()
    .replace(/[‘’ʻʼ`´]/g, "'").replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "")
    .replace(/\s+/g, " ").trim();
  const uiLabels = Object.fromEntries(Object.entries(globalThis.BridgeYouTubeControlLabels || {}).map(
    ([kind, labels]) => [kind, new Set(labels.map(normalize))]
  ));
  const isCaptionTitle = (label) => captionTitle.test(label) || uiLabels.captions?.has(normalize(label));
  function isTranslationMenu(label) {
    const text = normalize(label);
    return uiLabels.translate?.has(text) || autoTitle.test(text)
      || /^(?:перевести|translate|übersetzen|traducir|traduire|traduci|çevir|tarjima|翻译|翻訳|번역)$/i.test(text);
  }
  const namesCache = new Map();
  function languageNames(code, locale = document.documentElement.lang || "en") {
    const key = `${locale}:${code}`;
    if (namesCache.has(key)) return namesCache.get(key);
    const base = code.split(/[-_]/)[0];
    const names = new Set([normalize(base), normalize(code)]);
    for (const displayLocale of [locale, base, "en", "ru"]) {
      try {
        const display = new Intl.DisplayNames([displayLocale], { type: "language" });
        names.add(normalize(display.of(base)));
        names.add(normalize(display.of(code)));
      } catch { /* Unsupported interface locale; keep other exact names. */ }
    }
    if (namesCache.size >= 64) namesCache.delete(namesCache.keys().next().value);
    namesCache.set(key, names);
    return names;
  }
  function matchesLanguage(label, code, locale, translationLabels) {
    // A translated track is labelled "English >> Russian". Its destination,
    // never its source, must match the user's saved language.
    const destination = normalize(label).split(/\s*(?:>>|»|→|➜)\s*/).pop();
    const names = languageNames(code, locale);
    const officialCode = code.toLowerCase() === "zh-cn" ? "zh-hans" : code.toLowerCase();
    const playerLabel = normalize(translationLabels?.[officialCode] || translationLabels?.[officialCode.split("-")[0]]);
    // YouTube prefixes a named caption track with its language and a spaced dash.
    const language = destination.split(/\s+[-–—]\s+/, 1)[0]
      .replace(/\s*(?:\([^)]*\)|\[[^\]]*\])/g, "").trim();
    return names.has(destination) || names.has(language) || Boolean(playerLabel && (destination === playerLabel || language === playerLabel));
  }
  const translated = label => />>|»|→|➜/.test(label || "");
  const captionsUnavailable = message => Object.assign(new Error(message), { captionsUnavailable: true });
  const generated = /(?:auto[ -]?generated|создан[оы]? автоматически|автоматически создан[оы]?|\[авто\]|\(авто\)|automatisch.{0,12}generiert|generad[oa].{0,12}autom[aá]tic|g[ée]n[ée]r[ée].{0,12}automatique|자동 생성|自動生成|自动生成)/i;
  function isTargetTrack(label, target, { sourceCode = "", locale, translationLabels } = {}) {
    const differentSource = sourceCode && sourceCode.split(/[-_]/)[0] !== target.split(/[-_]/)[0];
    // A Russian ASR track belongs to Russian audio, not to the Korean track
    // the user selected. Translate the selected source instead of silently
    // switching to another audio language's automatic captions.
    if (!matchesLanguage(label, target, locale, translationLabels)) return false;
    if (differentSource && translated(label)) return matchesLanguage(normalize(label).split(/>>|»|→|➜/)[0].trim(), sourceCode, locale, translationLabels);
    const annotation = normalize(label).match(/\(([^()]+)\)$/)?.[1];
    return !differentSource || !(generated.test(label) || uiLabels.generated?.has(annotation));
  }
  const generatedPrefix = new RegExp(`^(?:\\(\\s*)?(?:${generated.source})(?:\\s*\\))?(?=\\s|>>|»|→|➜|$)`, "i");
  function isCaptionSettingsHint(text) {
    // Exact YouTube UI strings, not a blacklist of words such as "settings".
    return /^(?:для настройки нажмите на значок(?: настроек)?|click (?:here )?for settings|click (?:the )?(?:gear|settings) icon (?:for settings|to (?:adjust|change) settings))[\s⚙\ufe0f.!]*$/i.test(normalize(text));
  }
  function isTrackNotice(text, codes = [], locale) {
    let rest = normalize(text).replace(/[\u200b-\u200d\ufeff]/g, "");
    const names = [...new Set(codes.filter(Boolean).flatMap(code => [...languageNames(code, locale)]))].sort((a, b) => b.length - a.length);
    let tracks = 0, annotation = false, arrow = false;
    // The source, destination and settings hint may be separate visual lines.
    // Validate the entire block so an ordinary sentence is never stripped by
    // a partial match. Do this before the speech length limit is applied.
    while (rest && tracks < 8) {
      const name = names.find(name => rest.startsWith(name) && /^(?:\s|[([]|>>|»|→|➜|$)/.test(rest.slice(name.length)));
      if (!name) return false;
      rest = rest.slice(name.length).trim(); tracks++;
      const generatedLabel = rest.match(generatedPrefix);
      if (generatedLabel) { annotation = true; rest = rest.slice(generatedLabel[0].length).trim(); }
      if (!rest) return annotation || arrow || tracks > 1;
      if (isCaptionSettingsHint(rest)) return true;
      const separator = rest.match(/^(?:>>|»|→|➜)\s*/);
      if (separator) { arrow = true; rest = rest.slice(separator[0].length).trim(); if (!rest) return false; }
    }
    return false;
  }
  function visible(element) {
    return element && element.getClientRects().length && getComputedStyle(element).display !== "none"
      && getComputedStyle(element).visibility !== "hidden";
  }
  const menuRole = '[role="menu"]';
  const menuItemRole = '[role="menuitem"], [role="menuitemradio"]';
  const heading = 'h1, h2, h3, h4, h5, h6, [role="heading"]';
  const accessibleName = (element) => element?.getAttribute("aria-label")?.trim()
    || element?.ariaLabelledByElements?.map(label => label.textContent.trim()).join(" ") || "";
  const textLines = (element) => (element?.innerText || "").split(/[\t\n]+/).map(line => line.trim()).filter(Boolean);
  const labelOf = (row) => accessibleName(row) || textLines(row)[0] || "";
  const usable = (button) => !button.disabled && button.getAttribute("aria-disabled") !== "true" && visible(button);
  function findButton(scope, matches) {
    return Array.from(scope.querySelectorAll('button, [role="button"]')).find(button =>
      matches(button) && usable(button));
  }
  const buttonName = (button) => normalize(accessibleName(button) || button.title || button.innerText);
  const findCaptionButton = (scope) => findButton(scope, (button) => {
    if (button.matches('[aria-keyshortcuts~="c" i]')) return true;
    if (!button.hasAttribute("aria-pressed")) return false;
    const name = buttonName(button);
    return isCaptionTitle(name) || uiLabels.captionButtons?.has(name);
  });
  function findSettingsButton(scope) {
    const named = findButton(scope, (button) => {
      const name = buttonName(button);
      return uiLabels.settings?.has(name) || settingsTitle.test(name);
    });
    if (named) return named;
    const menus = Array.from(scope.querySelectorAll(':is(button, [role="button"]):is([aria-haspopup="menu"], [aria-haspopup="true"])[aria-expanded][aria-controls]'))
      .filter(usable);
    return menus.length === 1 ? menus[0] : undefined;
  }
  const findMoreButton = (scope) => findButton(scope, (button) => {
    const name = buttonName(button);
    return uiLabels.more?.has(name) || moreTitle.test(name);
  });
  // YouTube keeps the previous menu visible during its slide animation.
  const activeMenu = (scope) => Array.from(scope.querySelectorAll(menuRole)).findLast(visible);
  const rows = (menu) => menu ? Array.from(menu.querySelectorAll(menuItemRole))
    .filter(row => row.closest(menuRole) === menu && visible(row)) : [];
  function captionItem(menu) {
    const candidates = rows(menu).filter(row => row.getAttribute("role") === "menuitem" && isCaptionTitle(labelOf(row)));
    // Some locales give the captions and video description commands the same name.
    return candidates.find(row => selectedText(row)) || candidates[0];
  }
  const options = (menu) => rows(menu).filter(row => row.getAttribute("role") === "menuitemradio");
  const menuTitle = (menu) => accessibleName(menu)
    || menu?.parentElement?.querySelector(heading)?.textContent?.trim()
    || menu?.parentElement?.parentElement?.querySelector(heading)?.textContent?.trim() || "";

  function selectedText(row) {
    if (!row) return "";
    const lines = textLines(row);
    if (lines.length > 1) return lines.slice(1).join(" ");
    // Inline layout can collapse the caption label and its value onto one line.
    const walker = row.ownerDocument.createTreeWalker(row, NodeFilter.SHOW_TEXT);
    const value = [];
    let labelSeen = false;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (labelSeen) value.push(node.textContent.trim());
      else labelSeen = isCaptionTitle(node.textContent);
    }
    return value.filter(Boolean).join(" ");
  }

  async function selectShortsLanguage(player, scope, target, { signal, source, sourceLanguage }) {
    const doc = player.ownerDocument;
    const currentScope = () => player.closest(globalThis.BridgePlayerTools.shortsRenderer) || scope;
    const check = () => { if (signal.aborted || !player.isConnected) throw new DOMException("Запуск отменён", "AbortError"); };
    const currentMenu = () => activeMenu(doc);
    const captionRow = () => captionItem(currentMenu());
    const radios = () => options(currentMenu());
    const translationLabels = source?.translationLabels;
    const languageMatches = (label, code) => matchesLanguage(label, code, undefined, translationLabels);
    const accepts = label => isTargetTrack(label, target, { sourceCode: sourceLanguage === "auto" ? source?.code : sourceLanguage, translationLabels });
    const waitFor = async (read, message) => {
      const deadline = Date.now() + 4000;
      do { check(); const value = read(); if (value) return value; await new Promise((resolve) => setTimeout(resolve, 80)); } while (Date.now() < deadline);
      throw message instanceof Error ? message : new Error(message);
    };
    let ownsMenu = false;
    const close = () => {
      if (!ownsMenu) return;
      const selected = radios().find((row) => row.getAttribute("aria-checked") === "true");
      if (selected) selected.click();
      else doc.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", keyCode: 27, bubbles: true, cancelable: true, composed: true }));
      ownsMenu = false;
    };
    signal.addEventListener("abort", close, { once: true });
    try {
      const moreButton = () => waitFor(() => findMoreButton(currentScope()), "Не найдено меню субтитров Shorts. Попробуйте другое короткое видео.");
      await moreButton();
      const cc = findCaptionButton(currentScope());
      if (cc && cc.getAttribute("aria-pressed") !== "true") cc.click();
      const openRoot = async () => {
        check();
        if (!captionRow()) {
          const button = findMoreButton(currentScope()) || await moreButton();
          button.click();
          ownsMenu = true;
        }
        return waitFor(captionRow, captionsUnavailable("YouTube не предоставил меню субтитров для этого Shorts."));
      };
      const reopenRoot = async () => {
        // Shorts closes the language sheet asynchronously after a selection.
        await waitFor(() => captionRow() || !currentMenu(), "YouTube не закрыл список языков субтитров Shorts.");
        return openRoot();
      };
      let root = await openRoot();
      const initial = selectedText(root);
      let original = source?.label || initial;
      let changed = false;
      if (sourceLanguage !== "auto") {
        root.click();
        const row = await waitFor(() => radios().find((item) => !translated(labelOf(item)) && languageMatches(labelOf(item), sourceLanguage)), "В этом Shorts нет выбранной исходной дорожки субтитров.");
        original = labelOf(row); changed = row.getAttribute("aria-checked") !== "true";
        row.click(); root = await reopenRoot();
        await waitFor(() => {
          const label = selectedText(captionRow());
          return !translated(label) && languageMatches(label, sourceLanguage);
        }, "YouTube не подтвердил исходный язык субтитров Shorts.");
      }
      if (!accepts(selectedText(root))) {
        root.click();
        await waitFor(() => radios().length, "YouTube не открыл языки субтитров Shorts.");
        let destination = radios().find((row) => accepts(labelOf(row)));
        if (!destination) {
          const auto = radios().find((row) => isTranslationMenu(labelOf(row)));
          if (!auto) throw new Error("В этом Shorts нет выбранного языка и автоперевода субтитров. Исходный текст не озвучивается.");
          auto.click();
          // The previous panel can still show an ASR track in the target language.
          destination = await waitFor(() => isTranslationMenu(menuTitle(currentMenu()))
            && radios().find((row) => languageMatches(labelOf(row), target)), "В автопереводе Shorts нет выбранного языка.");
        }
        destination.click(); changed = true;
        root = await reopenRoot();
      }
      await waitFor(() => accepts(selectedText(captionRow())), "YouTube не подтвердил выбранный язык субтитров Shorts.");
      return { sourceLabel: original || "дорожка Shorts", changed, originalMode: (sourceLanguage === "auto" ? source?.code : sourceLanguage)?.split("-")[0] === target.split("-")[0] };
    } finally { close(); signal.removeEventListener("abort", close); }
  }

  async function selectLanguage(player, target, { signal, source = null, sourceLanguage = "auto", scope = player }) {
    const shorts = player.ownerDocument.location.pathname.startsWith("/shorts/");
    if (shorts && (findMoreButton(scope) || !findSettingsButton(player))) {
      return selectShortsLanguage(player, scope, target, { signal, source, sourceLanguage });
    }
    const currentMenu = () => activeMenu(player);
    const captionRow = () => captionItem(currentMenu());
    const radios = () => options(currentMenu());
    const manualSource = sourceLanguage !== "auto";
    const translationLabels = source?.translationLabels;
    const languageMatches = (label, code) => matchesLanguage(label, code, undefined, translationLabels);
    const accepts = label => isTargetTrack(label, target, { sourceCode: manualSource ? sourceLanguage : source?.code, translationLabels });
    let original = manualSource ? "" : source?.label;
    let sourceChanged = false;
    const originalMode = (manualSource ? sourceLanguage : source?.code)?.split("-")[0] === target.split("-")[0];
    const result = (label, changed) => ({ sourceLabel: original || label.split(/>>|»|→|➜/)[0].trim(), changed, originalMode });
    const check = () => { if (signal.aborted || !player.isConnected) throw new DOMException("Запуск отменён", "AbortError"); };
    async function waitFor(read, error, timeout = 3500) {
      const deadline = Date.now() + timeout;
      do {
        check();
        const result = read();
        if (result) return result;
        await new Promise((resolve) => setTimeout(resolve, 100));
      } while (Date.now() < deadline);
      throw error instanceof Error ? error : new Error(error);
    }
    const cc = await waitFor(() => findCaptionButton(player), captionsUnavailable("YouTube не предоставил субтитры для этого видео."), 5000);
    check();
    if (cc.getAttribute("aria-pressed") !== "true") cc.click();
    let ownsMenu = false;
    const closeMenu = () => {
      if (ownsMenu && currentMenu() && player.isConnected) findSettingsButton(player)?.click();
      ownsMenu = false;
    };
    signal.addEventListener("abort", closeMenu, { once: true });
    try {
      async function openRoot() {
        const gear = await waitFor(() => findSettingsButton(player), "Не найдено меню языков YouTube. Обновите страницу видео.");
        if (currentMenu()) gear.click();
        gear.click();
        ownsMenu = true;
        return waitFor(captionRow, captionsUnavailable("Не удалось открыть список субтитров YouTube. Проверьте доступность CC и язык интерфейса сайта."));
      }
      let root = await openRoot();
      if (manualSource) {
        // An explicit source selects a real caption track before the target.
        // Changing the label alone would leave YouTube translating another track.
        check(); root.click();
        const nativeSource = await waitFor(() => radios().find((row) => {
          const label = labelOf(row);
          return !translated(label) && languageMatches(label, sourceLanguage);
        }), `У этого видео нет исходной дорожки субтитров на языке «${new Intl.DisplayNames(["ru"], { type: "language" }).of(sourceLanguage.split("-")[0])}». Выберите «Автоматически» или доступную дорожку.`);
        original = labelOf(nativeSource);
        sourceChanged = nativeSource.getAttribute("aria-checked") !== "true";
        if (sourceChanged) { check(); nativeSource.click(); }
        root = await openRoot();
        await waitFor(() => {
          const selected = selectedText(captionRow());
          return !translated(selected) && languageMatches(selected, sourceLanguage);
        }, "YouTube не подтвердил выбранный исходный язык. Попробуйте «Автоматически».");
        root = captionRow();
      }
      const initial = selectedText(root);
      if (accepts(initial)) return result(initial, sourceChanged);
      check();
      root.click();
      await waitFor(() => radios().length, "YouTube не открыл языки субтитров.");
      const direct = radios().find((row) => accepts(labelOf(row)));
      let sourceLabel = labelOf(radios().find((row) => row.getAttribute("aria-checked") === "true"));
      if (direct) {
        check(); direct.click();
      } else {
        const auto = await waitFor(() => rows(currentMenu()).find((row) => isTranslationMenu(labelOf(row))),
          "Не найден пункт «Перевести» или «Автоперевод» в меню субтитров YouTube.");
        check(); auto.click();
        const destination = await waitFor(() => isTranslationMenu(menuTitle(currentMenu()))
          && radios().find((row) => languageMatches(labelOf(row), target)),
          "В автопереводе YouTube нет выбранного языка. Язык Bridge сохранён; выберите другое видео или язык.");
        check(); destination.click();
      }
      // Read the resulting selection back from YouTube before accepting text.
      await openRoot();
      await waitFor(() => accepts(selectedText(captionRow())), "YouTube не подтвердил выбранный язык перевода. Исходный текст не озвучивается; язык Bridge сохранён.");
      if (!sourceLabel || /^(off|выкл\.?|отключено)$/i.test(sourceLabel)) sourceLabel = "автоматически по дорожке YouTube";
      return result(sourceLabel, true);
    } finally {
      closeMenu();
      signal.removeEventListener("abort", closeMenu);
    }
  }
  function isLanguageChoice(row) {
    if (!row?.matches('[role="menuitemradio"]')) return false;
    const title = menuTitle(row.closest(menuRole));
    return isCaptionTitle(title) || isTranslationMenu(title);
  }
  globalThis.BridgeLanguageTools = { findSettingsButton, matchesLanguage, selectLanguage, isLanguageChoice, labelOf, isTranslationMenu, isTargetTrack, isTrackNotice, isCaptionSettingsHint };
})();
