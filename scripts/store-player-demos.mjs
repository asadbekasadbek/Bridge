// Authored demo scenes with real Bridge content scripts; no third-party video artwork.
const youtubeMark = '<svg width="32" height="23" viewBox="0 0 32 23" aria-hidden="true"><rect width="32" height="23" rx="7" fill="#f03"/><path d="m13 6 9 5.5-9 5.5z" fill="white"/></svg>';
const shortsMark = '<svg width="22" height="28" viewBox="0 0 22 28" aria-hidden="true"><path d="M17 1C20-1 24 5 20 8l-5 3 4 2c5 3 3 7 0 9l-14 6c-4 2-8-4-4-7l5-3-4-2c-4-3-2-7 1-9z" fill="#f03"/><path d="m8 9 8 5-8 5z" fill="white"/></svg>';
const words = {
  ru: {
    title:'Смотрите YouTube.', subtitle:'Слушайте перевод субтитров.', badge:'ОБЫЧНЫЕ ВИДЕО',
    shortTitle:'Озвучка работает', shortSubtitle:'и в YouTube Shorts.', shortBadge:'КОРОТКИЕ ВИДЕО',
    source:'English → Русский', demo:'Деморолик · настоящий интерфейс Bridge',
    note:'Нужны доступные субтитры. Перевод на YouTube предоставляет сам сайт.',
    steps:['Выберите язык в ⚙','Включите озвучку кнопкой ▶','Слушайте вместе с видео'],
    shortSteps:['Откройте Shorts с субтитрами','Нажмите ▶ внизу ролика','Язык и голос — рядом в ⚙'],
    shortHelp:'▶ / ❚❚ — включить и выключить озвучку', shortHelp2:'⚙ — выбрать язык и голос',
    search:'Поиск', channel:'Bridge · демонстрация', video:'Прогулка над облаками · деморолик',
    shortVideo:'Новая тропа — новый вид', shortDetail:'Переведённые субтитры звучат выбранным голосом',
    like:'Нравится', comment:'Комментарии', share:'Поделиться', subtitleText:'Слушайте перевод и продолжайте смотреть видео.',
    scene:['A new trail.','A new perspective.'],
  },
  en: {
    title:'Watch YouTube.', subtitle:'Listen to translated subtitles.', badge:'REGULAR VIDEOS',
    shortTitle:'Your voiceover.', shortSubtitle:'On YouTube Shorts, too.', shortBadge:'SHORT VIDEOS',
    source:'한국어 → English', demo:'Demo video · actual Bridge interface',
    note:'Available subtitles required. YouTube provides the subtitle translation.',
    steps:['Choose a language in ⚙','Turn on voiceover with ▶','Listen along with your video'],
    shortSteps:['Open a Short with subtitles','Press ▶ at the bottom','Choose language and voice in ⚙'],
    shortHelp:'▶ / ❚❚ — turn voiceover on or off', shortHelp2:'⚙ — choose your language and voice',
    search:'Search', channel:'Bridge · demonstration', video:'A walk above the clouds · demo video',
    shortVideo:'A new trail. A new perspective.', shortDetail:'Subtitles spoken in your chosen voice',
    like:'Like', comment:'Comments', share:'Share', subtitleText:'Listen to the subtitles and keep watching.',
    scene:['구름 위를 걷다.','새로운 풍경을 만나다.'],
  }
};
function title(locale, icon, shorts=false) {
  const w=words[locale];
  return `<div class="store-heading"><div class="store-brand"><img src="${icon}" alt="">Bridge <span>${shorts?w.shortBadge:w.badge}</span></div><h1>${shorts?w.shortTitle:w.title}<br><em>${shorts?w.shortSubtitle:w.subtitle}</em></h1><span class="store-demo">${w.demo}</span></div>`;
}
function navigation(locale, shorts=false) {
  const w=words[locale];
  return `<div class="youtube-header"><span class="youtube-logo">${youtubeMark}<b>YouTube</b></span>${shorts?`<span class="shorts-logo">${shortsMark}<b>Shorts</b></span>`:''}<span class="demo-address">youtube.com/${shorts?'shorts/':'watch?v='}bridge_demo</span><span class="youtube-search">${w.search}<span>⌕</span></span></div>`;
}
const baseCss=`
.store-heading{height:179px;padding:22px 52px 0;position:relative;background:#f6f5f0;color:#182238}
.store-brand{display:flex;align-items:center;gap:9px;font-size:21px;font-weight:700;letter-spacing:-.5px}.store-brand img{width:30px;height:30px}.store-brand>span{font-size:11px;letter-spacing:1.6px;font-weight:700;margin-left:17px;color:#60718a}
.store-heading h1{font:700 40px/1.12 Arial,sans-serif;letter-spacing:-1.4px;margin:14px 0}.store-heading h1 em{font-style:normal;color:#3856f6}.store-demo{position:absolute;right:52px;top:30px;color:#67707b;font-size:12px}
.youtube-header{height:54px;padding:0 52px;display:flex;align-items:center;gap:28px;border-top:1px solid #e3e3df;border-bottom:1px solid #e3e3df;background:#fff;color:#182238}.youtube-logo{display:flex;align-items:center;gap:5px;font-size:23px;letter-spacing:-1.4px}.youtube-logo b{font-weight:700}.shorts-logo{display:flex;align-items:center;gap:6px;font-size:19px;letter-spacing:-.5px}.demo-address{font-size:13px;color:#67707b}.youtube-search{height:30px;width:280px;margin-left:auto;border:1px solid #d6d9df;border-radius:20px;display:flex;align-items:center;justify-content:space-between;padding:0 14px;color:#8b929c;font-size:13px}.youtube-search>span{font-size:23px;color:#435269}
.store-note{position:absolute;bottom:15px;left:52px;color:#697484;font:13px Arial,sans-serif}
`;
export function youtubeWatchDemo(demo, locale, icon) {
  const w=words[locale];
  const css=baseCss+`
body{background:#f6f5f0}main{margin:16px 52px 0}.html5-video-player{height:440px}.lesson{top:48px;left:38px}.lesson h1{font-size:43px;line-height:1.14;margin:14px 0}.lesson p{font-size:11px;letter-spacing:2.5px}.lesson span{display:none}.ytp-caption-window-container{bottom:88px}.ytp-caption-segment{font-size:23px;padding:8px 15px}.below{margin-top:15px}.below strong{font-size:16px}.below span{color:#3856f6;font-size:15px;font-weight:700}.store-steps{display:flex;gap:30px;margin-top:14px;color:#58667c;font:14px Arial,sans-serif}.store-steps span{display:flex;gap:8px;align-items:center}.store-steps b{display:inline-flex;align-items:center;justify-content:center;background:#e6ebff;color:#3856f6;width:22px;height:22px;border-radius:50%;font-size:12px}
`;
  return demo.replace('</style>',css+'</style>')
    .replace('const scenario = new URL(location.href).searchParams.get("v");', `const scenario = "${locale==='en'?'korean_source':'bridge_store_demo'}";`)
    .replace(/<header>[\s\S]*?<\/header>/,title(locale,icon)+navigation(locale))
    .replace(/<div class="lesson">[\s\S]*?<\/div>/,`<div class="lesson"><p>BRIDGE · DEMO VIDEO</p><h1>${w.scene.join('<br>')}</h1></div>`)
    .replace(/<div class="below">[\s\S]*?<\/div>/,`<div class="below"><strong>${w.video}</strong><span>${w.source}</span></div><div class="store-steps">${w.steps.map((step,i)=>`<span><b>${i+1}</b>${step}</span>`).join('')}</div>`)
    .replace('</body>',`<div class="store-note">${w.note}</div></body>`);
}
export function youtubeShortsDemo(fixture, locale, icon, art) {
  const w=words[locale];
  const script=fixture.slice(fixture.indexOf('<script>')+8,fixture.lastIndexOf('</script>'));
  const scene=`data:image/svg+xml;base64,${Buffer.from(art).toString('base64')}`;
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><title>Bridge · YouTube Shorts</title><style>
*{box-sizing:border-box}body{margin:0;background:#f6f5f0;color:#182238;font:16px Arial,sans-serif}${baseCss}
.store-heading{height:179px}main{position:relative;height:520px}.shorts-info{position:absolute;left:52px;top:56px;width:600px}.shorts-info h2{font-size:30px;line-height:1.24;letter-spacing:-.8px;margin:0 0 36px;max-width:520px}.shorts-info ol{list-style:none;padding:0;margin:0;display:grid;gap:25px;counter-reset:steps}.shorts-info li{display:flex;align-items:center;gap:14px;font-size:22px;counter-increment:steps}.shorts-info li::before{content:counter(steps);background:#e4eaff;color:#3856f6;border-radius:50%;width:34px;height:34px;display:grid;place-items:center;font-size:17px;font-weight:700}.shorts-help{margin-top:40px;border-left:3px solid #3856f6;padding-left:17px;line-height:1.8;font-size:18px;color:#58667c}.shorts-help strong{color:#3856f6}
ytd-reel-video-renderer{display:block;position:absolute;right:164px;top:16px;width:282px;height:502px;background:#21494b;border-radius:14px;overflow:hidden;color:#fff}.player-container,.html5-video-player{position:absolute;inset:0}video{position:absolute;inset:0;width:100%;height:100%;opacity:.01}.short-scene{position:absolute;inset:0;background-image:linear-gradient(180deg,#0f2c3733,transparent 50%,#071e32e6),url('${scene}');background-size:cover;background-position:center;pointer-events:none}.short-episode{position:absolute;top:61px;left:20px;font-size:10px;letter-spacing:2px;color:#fff9}.short-heading{position:absolute;top:92px;left:20px;right:20px;font-size:29px;font-weight:700;line-height:1.15;letter-spacing:-.8px}.ytp-caption-window-container{position:absolute;bottom:174px;left:16px;right:16px;text-align:center;pointer-events:none}.ytp-caption-segment{display:inline;background:#0a1d2dcc;padding:3px;color:#fff;font-size:18px;line-height:1.65}ytd-shorts-player-controls{position:absolute;top:14px;left:14px;right:14px;z-index:1}#right-controls{display:flex;gap:9px;align-items:center;justify-content:flex-end}button{cursor:pointer}.native-short-button{color:#fff;border:0;background:#102c4055;border-radius:50%;height:27px;min-width:27px;font-size:16px}.short-native-play{margin-right:auto;color:white}.short-meta{position:absolute;bottom:77px;left:18px;right:15px;color:white;font-size:13px;line-height:1.5;pointer-events:none}.short-meta b{font-size:14px}.short-progress{position:absolute;bottom:0;left:12px;right:12px;height:3px;background:#ffffff55}.short-progress::before{content:'';display:block;width:37%;height:100%;background:#f03}.short-actions{position:absolute;right:82px;top:171px;display:grid;gap:19px}.short-actions span{display:grid;justify-items:center;gap:6px;font-size:10px;color:#58667c}.short-actions b{display:grid;place-items:center;width:43px;height:43px;border-radius:50%;background:#e7e8ec;color:#24334c;font-size:21px}yt-sheet-view-model{position:fixed;right:100px;top:300px;z-index:200;background:#222b3b;color:white;width:260px;padding:16px;border-radius:12px}yt-sheet-view-model[hidden]{display:none}yt-list-item-view-model{display:block;padding:12px;cursor:pointer}.ytListItemViewModelSelectionText{display:block;font-size:13px}
</style></head><body>${title(locale,icon,true)}${navigation(locale,true)}
<div id="movie_player" class="html5-video-player" style="display:none"><video></video><div class="ytp-right-controls"></div></div>
<main><aside class="shorts-info"><h2>${w.shortDetail}</h2><ol>${w.shortSteps.map(text=>`<li>${text}</li>`).join('')}</ol><div class="shorts-help"><strong>${w.shortHelp}</strong><br>${w.shortHelp2}</div></aside>
<ytd-reel-video-renderer id="active-short"><div class="player-container"><div id="shorts-player" class="html5-video-player"><video muted loop playsinline></video><div class="short-scene"></div><div class="short-episode">BRIDGE · DEMO SHORT</div><div class="short-heading">${w.scene.join('<br>')}</div><div class="ytp-caption-window-container"></div></div><ytd-shorts-player-controls><div id="right-controls"><span class="short-native-play">❚❚</span><button class="native-short-button ytmClosedCaptioningButtonButton" aria-label="${locale==='ru'?'Субтитры отключены.':'Captions off.'}" aria-pressed="false">CC</button><div id="menu-button"><button class="native-short-button" aria-label="${locale==='ru'?'Ещё':'More'}">⋮</button></div></div></ytd-shorts-player-controls></div><div class="short-meta"><b>@bridge_demo</b><br>${w.shortVideo}</div><div class="short-progress"></div></ytd-reel-video-renderer><div class="short-actions"><span><b>♥</b>${w.like}</span><span><b>▤</b>${w.comment}</span><span><b>➜</b>${w.share}</span></div></main>
<ytd-popup-container><yt-sheet-view-model hidden><yt-contextual-sheet-layout><h2></h2><yt-list-view-model role="menu"></yt-list-view-model></yt-contextual-sheet-layout></yt-sheet-view-model></ytd-popup-container><div class="store-note">${w.note}</div><script>${script}</script></body></html>`;
}
