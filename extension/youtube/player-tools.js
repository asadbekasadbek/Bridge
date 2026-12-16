(() => {
  const shortsRenderer = ":is(ytd-reel-video-renderer, yt-reel-video-renderer, ytd-reel-video-renderer-cow)";
  const labeledPlayer = '[tabindex][aria-label*="YouTube" i]';
  const playerSelector = `${labeledPlayer}, .html5-video-player`;
  function visible(element) {
    if (!element?.isConnected || !element.getClientRects().length) return false;
    const style = getComputedStyle(element);
    return style.display !== "none" && style.visibility !== "hidden";
  }
  function findSurface(doc = document, path = location.pathname) {
    const shorts = path.startsWith("/shorts/");
    const candidates = doc.querySelectorAll(shorts ? `${labeledPlayer}, ${shortsRenderer} .html5-video-player` : playerSelector);
    const area = (element) => {
      const box = element.getBoundingClientRect();
      return Math.max(0, Math.min(innerWidth, box.right) - Math.max(0, box.left)) * Math.max(0, Math.min(innerHeight, box.bottom) - Math.max(0, box.top));
    };
    let player = null, video = null, largest = -1;
    for (const candidate of candidates) {
      const candidateVideo = candidate.querySelector("video");
      if (!candidateVideo || !visible(candidate)) continue;
      const visibleArea = area(candidate);
      if (visibleArea > largest) { player = candidate; video = candidateVideo; largest = visibleArea; }
    }
    if (!player || (shorts && !largest)) return null;
    const scope = shorts ? player.closest(shortsRenderer) || player : player;
    // Shorts metadata is a sibling overlay above the player's stacking context
    // (the player itself has z-index: 0). Mount beside it, not inside it.
    const overlayParent = doc.fullscreenElement?.contains(player) ? doc.fullscreenElement : scope;
    const controls = shorts ? overlayParent : player.querySelector(".ytp-right-controls")
      || globalThis.BridgeLanguageTools.findSettingsButton(player)?.parentElement;
    return { player, video, controls, scope, shorts };
  }
  globalThis.BridgePlayerTools = Object.freeze({ findSurface, playerSelector, shortsRenderer });
})();
