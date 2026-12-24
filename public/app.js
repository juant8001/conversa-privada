(() => {
  'use strict';

  // Keep --app-height (used by .screen instead of a plain vh/dvh unit) in
  // sync with the REAL visible viewport via the Visual Viewport API.
  // vh/dvh alone are not reliable once the on-screen keyboard opens - on
  // iOS especially, the layout viewport those units are based on doesn't
  // reliably shrink with the keyboard, so a box sized purely with CSS
  // units can stay taller than what's actually visible above the
  // keyboard, and the part that gets pushed off-screen reads as a white
  // gap. window.visualViewport tracks the actual visible area instead,
  // keyboard included, in every browser that supports it (Safari 13+,
  // Chrome 61+); older browsers just keep the 100dvh CSS fallback.
  function setAppHeight() {
    const h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    document.documentElement.style.setProperty('--app-height', `${h}px`);
  }
  setAppHeight();
  if (!window.visualViewport) {
    window.addEventListener('resize', setAppHeight);
  }
  // The visualViewport 'resize' listener that also keeps the conversation
  // glued to the bottom across a keyboard open/close is registered further
  // down, once #messages and isNearBottom() exist (see "keyboard-aware
  // scroll" below) - it needs to read the OLD layout before setAppHeight
  // touches it, so it owns the setAppHeight() call for that listener too.
  // updateMediaMaxWidth (defined further down, near syncViewportHeight) is
  // also re-run from there on a visualViewport resize; this plain listener
  // is just the fallback for whenever that doesn't fire (unlike setAppHeight
  // above, kept unconditional since a plain window resize on desktop isn't
  // guaranteed to also fire visualViewport's).
  window.addEventListener('resize', updateMediaMaxWidth);

  const roomPath = location.pathname.replace(/\/$/, ''); // e.g. /c/<slug>
  const api = (p) => `${roomPath}${p}`;

  const loginScreen = document.getElementById('login-screen');
  const chatScreen = document.getElementById('chat-screen');
  const noticeScreen = document.getElementById('notice-screen');
  const nameScreen = document.getElementById('name-screen');
  const nameForm = document.getElementById('name-form');
  const nameScreenInput = document.getElementById('name-screen-input');
  const loginForm = document.getElementById('login-form');
  const codeInput = document.getElementById('code-input');
  const codeRevealBtn = document.getElementById('code-reveal-btn');
  const loginError = document.getElementById('login-error');
  const messagesEl = document.getElementById('messages');
  const composer = document.getElementById('composer');
  const nameInput = document.getElementById('name-input');
  const textInput = document.getElementById('text-input');
  const fileInput = document.getElementById('file-input');
  const cameraInput = document.getElementById('camera-input');
  const plusBtn = document.getElementById('plus-btn');
  const plusMenu = document.getElementById('plus-menu');
  const plusMenuBackdrop = document.getElementById('plus-menu-backdrop');
  const cameraBtn = document.getElementById('camera-btn');
  const textInputWrap = document.getElementById('text-input-wrap');
  const recordCancelBtn = document.getElementById('record-cancel-btn');
  const recordBar = document.getElementById('record-bar');
  const recordTimerEl = document.getElementById('record-timer');
  const cameraMenu = document.getElementById('camera-menu');
  const cameraMenuBackdrop = document.getElementById('camera-menu-backdrop');
  const cameraMenuCameraBtn = document.getElementById('camera-menu-camera');
  const cameraMenuGalleryBtn = document.getElementById('camera-menu-gallery');
  const cameraMenuOnceBtn = document.getElementById('camera-menu-once');
  const exportBtn = document.getElementById('export-btn');
  const clearBtn = document.getElementById('clear-btn');
  const logoutBtn = document.getElementById('logout-btn');
  const uploadProgress = document.getElementById('upload-progress');
  const lightbox = document.getElementById('lightbox');
  const lightboxContent = document.getElementById('lightbox-content');
  const lightboxClose = document.getElementById('lightbox-close');
  const ephemeralViewer = document.getElementById('ephemeral-viewer');
  const ephemeralViewerStage = document.getElementById('ephemeral-viewer-stage');
  const ephemeralViewerCount = document.getElementById('ephemeral-viewer-count');
  const ephemeralViewerClose = document.getElementById('ephemeral-viewer-close');
  const mediaBtn = document.getElementById('media-btn');
  const mediaPanel = document.getElementById('media-panel');
  const mediaBack = document.getElementById('media-back');
  const mediaScroll = document.getElementById('media-scroll');
  const mediaGrid = document.getElementById('media-grid');
  const priveGrid = document.getElementById('prive-grid');
  const mediaSentinel = document.getElementById('media-sentinel');
  const mediaLoading = document.getElementById('media-loading');
  const mediaEmpty = document.getElementById('media-empty');
  const mediaCount = document.getElementById('media-count');
  const confirmOverlay = document.getElementById('confirm-overlay');
  const confirmText = document.getElementById('confirm-text');
  const confirmCancel = document.getElementById('confirm-cancel');
  const confirmOk = document.getElementById('confirm-ok');
  const loveOverlay = document.getElementById('love-overlay');
  const loveList = document.getElementById('love-list');
  const loveClose = document.getElementById('love-close');
  const konamiHeart = document.getElementById('konami-heart');
  const loadingState = document.getElementById('loading-state');
  const loadingOlderEl = document.getElementById('loading-older');
  const emptyState = document.getElementById('empty-state');
  const toastEl = document.getElementById('toast');
  const presenceDotEl = document.querySelector('.chat-header .dot');
  const presenceBtn = document.getElementById('presence-btn');
  const presenceTextEl = document.getElementById('presence-text');
  const presenceOverlay = document.getElementById('presence-overlay');
  const presenceListEl = document.getElementById('presence-list');
  const presenceCloseBtn = document.getElementById('presence-close');
  const editHistoryOverlay = document.getElementById('edit-history-overlay');
  const editHistoryList = document.getElementById('edit-history-list');
  const editHistoryClose = document.getElementById('edit-history-close');
  const backupOverlay = document.getElementById('backup-overlay');
  const backupBody = document.getElementById('backup-body');
  const backupClose = document.getElementById('backup-close');
  const replyBar = document.getElementById('reply-bar');
  const replyBarThumb = document.getElementById('reply-bar-thumb');
  const replyBarSender = document.getElementById('reply-bar-sender');
  const replyBarSnippet = document.getElementById('reply-bar-snippet');
  const replyBarCancel = document.getElementById('reply-bar-cancel');
  // Se a miniatura falhar ao carregar (ex: mídia original apagada), some
  // sem mais - mesma tolerância a falha do preview de link.
  replyBarThumb.addEventListener('error', () => replyBarThumb.classList.add('hidden'));
  const scrollBottomBtn = document.getElementById('scroll-bottom-btn');
  const msgMenu = document.getElementById('msg-menu');
  const msgMenuBackdrop = document.getElementById('msg-menu-backdrop');
  const msgMenuGotoBtn = document.getElementById('msg-menu-goto');
  const msgMenuReplyBtn = document.getElementById('msg-menu-reply');
  const msgMenuEditBtn = document.getElementById('msg-menu-edit');
  const msgMenuCopyBtn = document.getElementById('msg-menu-copy');
  const msgMenuSelectBtn = document.getElementById('msg-menu-select');
  const msgMenuDelBtn = document.getElementById('msg-menu-delete');
  const msgMenuReactions = document.getElementById('msg-menu-reactions');
  const msgMenuStarBtn = document.getElementById('msg-menu-star');
  const msgMenuStarLabel = document.getElementById('msg-menu-star-label');
  const msgMenuPriveBtn = document.getElementById('msg-menu-prive');
  const msgMenuPriveLabel = document.getElementById('msg-menu-prive-label');
  const msgMenuStickerBtn = document.getElementById('msg-menu-sticker');
  const msgMenuStickerLabel = document.getElementById('msg-menu-sticker-label');
  const msgMenuRemoveBtn = document.getElementById('msg-menu-remove');
  const reactionPicksEl = document.getElementById('reaction-picks');
  const reactionMoreBtn = document.getElementById('reaction-more');

  // Atalhos de reação: os 6 emojis da barra do menu de contexto. Cada pessoa
  // escolhe os seus (folha de emojis → "Editar atalhos"); o servidor guarda
  // por nome (POST /api/prefs) pra valer em todos os aparelhos, e o
  // localStorage é só um espelho pra barra já abrir certa antes do /api/boot
  // responder. Padrão em sincronia com DEFAULT_QUICK_REACTIONS em server.js.
  const DEFAULT_QUICK_REACTIONS = ['❤️', '👍', '😂', '😮', '😢', '🔥'];
  const QUICK_REACTIONS_KEY = 'private-chat:quick-reactions';

  // Um emoji só (um grafema), nunca texto - mesma regra que o servidor aplica
  // em /react e /prefs (ver isSingleEmoji em server.js).
  //
  // As regex com \p{...} são montadas com new RegExp dentro de um try, e não
  // escritas como literais: um navegador antigo que não conheça alguma dessas
  // propriedades Unicode recusaria o ARQUIVO INTEIRO na hora de interpretar
  // (erro de sintaxe) e o chat não abriria. Assim, no pior caso, cai numa
  // versão mais simples da mesma checagem.
  function safeRegExp(source, flags, fallback) {
    try {
      return new RegExp(source, flags);
    } catch (e) {
      return fallback;
    }
  }
  const EMOJI_RE = safeRegExp(
    '^(?:\\p{Extended_Pictographic}|\\p{Regional_Indicator}{2}|[#*0-9]\\uFE0F?\\u20E3)'
      + '(?:\\uFE0F|\\u200D|\\p{Extended_Pictographic}|\\p{Emoji_Modifier}|[\\u{E0020}-\\u{E007F}])*$',
    'u',
    // Sem suporte: qualquer coisa curta que não tenha letra, número ou
    // espaço comum. O servidor valida de verdade de qualquer jeito.
    /^[^\sA-Za-z0-9<>&"']{1,16}$/,
  );
  const graphemeSegmenter = (window.Intl && Intl.Segmenter)
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : null;
  function graphemes(str) {
    if (graphemeSegmenter) return Array.from(graphemeSegmenter.segment(str), (g) => g.segment);
    return Array.from(str);
  }
  function isSingleEmoji(value) {
    return typeof value === 'string' && !!value && value.length <= 32
      && EMOJI_RE.test(value) && graphemes(value).length === 1;
  }

  function validQuickReactions(list) {
    return Array.isArray(list) && list.length === DEFAULT_QUICK_REACTIONS.length
      && list.every(isSingleEmoji) && new Set(list).size === list.length;
  }
  function loadLocalQuickReactions() {
    try {
      const parsed = JSON.parse(localStorage.getItem(QUICK_REACTIONS_KEY) || 'null');
      if (validQuickReactions(parsed)) return parsed;
    } catch (e) { /* cai no padrão */ }
    return DEFAULT_QUICK_REACTIONS.slice();
  }
  let quickReactions = loadLocalQuickReactions();

  // The access code field is masked via -webkit-text-security instead of
  // type="password" (see style.css for why: it's the one lever left
  // against Safari's AutoFill/Keychain suggestion bar). That property only
  // exists in WebKit/Blink though - Firefox implements neither it nor the
  // standards-track text-security - so anywhere else it would silently do
  // nothing and leave the code fully visible while being typed. Feature-
  // detect and fall all the way back to a real type="password" field
  // rather than ever leaving type="text" unmasked.
  const supportsCodeMask = !!(window.CSS && CSS.supports &&
    (CSS.supports('-webkit-text-security', 'disc') || CSS.supports('text-security', 'disc')));
  let codeRevealed = false;
  function setCodeRevealed(revealed) {
    codeRevealed = revealed;
    if (supportsCodeMask) {
      codeInput.style.webkitTextSecurity = revealed ? 'none' : 'disc';
    } else {
      codeInput.type = revealed ? 'text' : 'password';
    }
    codeRevealBtn.classList.toggle('is-revealed', revealed);
    codeRevealBtn.title = revealed ? 'Ocultar código' : 'Mostrar código';
    codeRevealBtn.setAttribute('aria-label', codeRevealBtn.title);
  }
  if (!supportsCodeMask) codeInput.removeAttribute('data-mask');
  setCodeRevealed(false);
  codeRevealBtn.addEventListener('click', () => {
    setCodeRevealed(!codeRevealed);
    codeInput.focus();
  });

  // Dismiss the keyboard on a tap anywhere in the conversation background,
  // same as every native chat app - without this the only way to close the
  // keyboard is to tap something that happens to blur the input, which
  // isn't anywhere obvious. Ignored when the tap is on an actual bubble/
  // button/link inside the list, so replying, opening media, etc. still
  // work normally.
  messagesEl.addEventListener('click', (e) => {
    if (e.target.closest('.msg-row, button, a')) return;
    if (document.activeElement && document.activeElement !== document.body) {
      document.activeElement.blur();
    }
  });

  // Deterministic per-name color so the same sender always reads as the
  // same color across the whole conversation (avatar, name label, quotes).
  const NAME_COLORS = ['#e2896a', '#6fb98f', '#7aa8d9', '#d9a441', '#c47fd0', '#5ec2c2', '#d97a94', '#9fb85c', '#8f96e0', '#e0a85e'];
  function nameColor(name) {
    const str = String(name || '');
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
    }
    return NAME_COLORS[hash % NAME_COLORS.length];
  }

  // GIF enviado antes da marca `gif` existir só tem o mimeType pra dizer.
  function isGifMessage(m) {
    return m.type === 'image' && (!!m.gif || m.mimeType === 'image/gif');
  }

  function snippetFor(m) {
    if (m.deleted) return `Mensagem apagada por ${m.deletedBy || m.sender}`;
    if (m.type === 'text') return m.text.length > 140 ? `${m.text.slice(0, 140)}...` : m.text;
    if (m.prive) return m.type === 'video' ? '🥵 Vídeo privê' : '🥵 Foto privê';
    if (isGifMessage(m)) return 'GIF';
    const labels = { image: '📷 Foto', video: '🎥 Vídeo', audio: '🎤 Áudio', file: '📄 Arquivo', sticker: 'Figurinha' };
    return labels[m.type] || 'Arquivo';
  }

  let replyingTo = null;
  let editingMsg = null; // { id, text } enquanto edita uma mensagem (v54)
  // Mesma regra do buildMediaTile (aba Mídia): prefere thumbId, cai pro
  // mediaId só pra foto (nunca vídeo - um <img> num .mp4 cru baixa o
  // arquivo inteiro e não decodifica nada), e nunca pra ephemeral (que já
  // chega sem thumbId/mediaId, sanitizado pelo servidor).
  function replyThumbId(m) {
    if (m.ephemeral) return undefined;
    if (m.type === 'image') return m.thumbId || m.mediaId;
    if (m.type === 'video') return m.thumbId;
    if (m.type === 'sticker') return m.mediaId;
    return undefined;
  }
  function setReplyingTo(m) {
    if (editingMsg) clearEditing();
    replyingTo = { id: m.id, sender: m.sender, snippet: snippetFor(m) };
    replyBarSender.textContent = m.sender;
    replyBarSender.style.color = nameColor(m.sender);
    replyBarSnippet.replaceChildren();
    renderRich(replyBarSnippet, replyingTo.snippet, { links: false });
    const thumbId = m.prive ? undefined : replyThumbId(m);
    if (thumbId) {
      replyBarThumb.src = api(`/api/media/${thumbId}`);
      replyBarThumb.classList.remove('hidden');
    } else {
      replyBarThumb.classList.add('hidden');
      replyBarThumb.removeAttribute('src');
    }
    replyBar.classList.remove('hidden');
    // scroll-bottom-btn's offset accounts for this so it floats above the
    // reply bar instead of on top of it (see .scroll-bottom-btn in style.css).
    // O thumb tem tamanho fixo no CSS, então isso é seguro antes dele carregar.
    document.documentElement.style.setProperty('--reply-bar-h', `${replyBar.offsetHeight}px`);
    textInput.focus();
  }
  function clearReplyingTo() {
    replyingTo = null;
    // A barra está mostrando "Editando mensagem": não é dela que se trata.
    if (editingMsg) return;
    replyBar.classList.add('hidden');
    replyBarThumb.classList.add('hidden');
    replyBarThumb.removeAttribute('src');
    document.documentElement.style.setProperty('--reply-bar-h', '0px');
  }
  replyBarCancel.addEventListener('click', () => (editingMsg ? clearEditing() : clearReplyingTo()));

  // opts.smooth (padrão true) existe pro salto de longe: animar a rolagem por
  // cima de centenas de linhas recém-renderizadas fica lento e sacudido, então
  // jumpToMessage pede 'auto' e cai direto no lugar.
  function scrollToMessage(id, opts) {
    const row = messagesEl.querySelector(`[data-id="${id}"]`);
    if (!row) {
      toast('Mensagem original nao esta mais visivel.');
      return;
    }
    const smooth = !opts || opts.smooth !== false;
    row.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'center' });
    const bubble = row.querySelector('.bubble');
    if (bubble) {
      bubble.classList.add('flash-highlight');
      setTimeout(() => bubble.classList.remove('flash-highlight'), 1100);
    }
  }

  // "Ir para a mensagem". Diferente do scrollToMessage, que só olha o DOM e
  // desiste com um toast, este busca no servidor quando a mensagem está fora do
  // lote carregado - o caso normal vindo da aba Mídia, onde a grade mostra
  // meses de foto mas o chat só carregou as PAGE_SIZE mais novas.
  //
  // O ?from= devolve tudo daquela mensagem até a MAIS NOVA (ver a rota em
  // server.js): loadedMessages continua sendo um sufixo terminando na última
  // mensagem, que é o que o append do SSE, o loadOlderMessages e o botão "ir
  // pro fim" assumem. Uma janela centrada no alvo quebraria os três.
  async function jumpToMessage(id) {
    if (messagesEl.querySelector(`[data-id="${id}"]`)) {
      scrollToMessage(id);
      return;
    }
    let messages, hasMore;
    try {
      const res = await fetch(api(`/api/messages?from=${encodeURIComponent(id)}`));
      if (!res.ok) throw new Error('jump failed');
      ({ messages, hasMore } = await res.json());
    } catch (e) {
      toast('Mensagem original nao esta mais visivel.');
      return;
    }
    if (!messages || !messages.length) {
      toast('Mensagem original nao esta mais visivel.');
      return;
    }
    // Mesmo par de guardas de loadMessages: silencia a paginação por scroll
    // durante o re-render (o scrollTop baixo pós-salto dispararia
    // loadOlderMessages na hora) e a libera alguns frames depois.
    messagesReady = false;
    loadedMessages = messages.slice();
    hasMoreOlder = !!hasMore;
    // clearRenderedRows + render do zero, e não rerenderLoadedMessages: aquele
    // ancora na primeira linha visível pra PRESERVAR a posição de leitura, que
    // é exatamente o oposto do que um salto quer. Uma resposta em andamento na
    // barra do composer é deixada em paz de propósito - saltar e responder são
    // ações independentes.
    clearRenderedRows();
    loadedMessages.forEach(renderMessage);
    scrollToMessage(id, { smooth: false });
    updateEmptyState();
    updateScrollBtn();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      // Mídia antiga sem width/height salvos reflui depois do primeiro paint e
      // empurra o alvo; re-ancora uma vez com o layout já assentado.
      scrollToMessage(id, { smooth: false });
      updateScrollBtn();
      messagesReady = true;
    }));
  }

  let toastTimer = null;
  function toast(message, ms) {
    toastEl.textContent = message;
    toastEl.classList.remove('hidden');
    // force reflow so the transition replays if called twice in a row
    void toastEl.offsetWidth;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
      setTimeout(() => toastEl.classList.add('hidden'), 250);
    }, ms || 3200);
  }

  // ---------------------------------------------------------------------
  // Presença (v54)
  //
  // Antes, "online" era só "tem uma conexão aberta" - e uma conexão fica
  // aberta com a aba em segundo plano, a tela bloqueada ou o celular no
  // bolso (e às vezes, pelo túnel, nem fecha quando a pessoa sai). Agora
  // cada aba diz ao servidor em que estado está (ver lib/presence.js):
  //   active - aba na tela e alguém mexendo nela        -> online
  //   idle   - aba na tela, mas parada há uns minutos     -> ausente
  //   hidden - segundo plano / tela bloqueada / fechando -> não conta
  // e bate a cada PRESENCE_BEAT_MS enquanto está na tela. Aba que para de
  // bater cai sozinha no servidor. PRESENCE_CID identifica esta aba (o
  // mesmo id vai no SSE e nas batidas).
  // ---------------------------------------------------------------------
  let announcedPresenceOnEntry = false;
  let presenceSnap = { online: [], people: [] };
  const PRESENCE_CID = (() => {
    try {
      const a = new Uint8Array(9);
      window.crypto.getRandomValues(a);
      return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
    } catch (e) {
      return `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    }
  })();
  const PRESENCE_BEAT_MS = 20000;
  const PRESENCE_IDLE_MS = 3 * 60 * 1000;     // na tela, sem ninguém mexer
  const PRESENCE_BLUR_IDLE_MS = 60 * 1000;    // janela sem foco (computador)
  let lastInteraction = Date.now();
  let lastSentPresence = '';
  let lastBeatAt = 0;
  let presenceTimer = null;
  let presenceActive = false;

  function deviceLabel() {
    const ua = navigator.userAgent || '';
    if (/iPhone/.test(ua)) return 'iPhone';
    if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iPad';
    if (/Android/.test(ua)) return 'Android';
    if (/Macintosh|Mac OS X/.test(ua)) return 'Mac';
    if (/Windows/.test(ua)) return 'Windows';
    if (/Linux/.test(ua)) return 'Linux';
    return 'navegador';
  }
  const DEVICE_LABEL = deviceLabel();

  function currentPresenceState() {
    if (document.visibilityState !== 'visible') return 'hidden';
    const quiet = Date.now() - lastInteraction;
    if (quiet > PRESENCE_IDLE_MS) return 'idle';
    let focused = true;
    try { focused = document.hasFocus(); } catch (e) { /* segue */ }
    if (!focused && quiet > PRESENCE_BLUR_IDLE_MS) return 'idle';
    return 'active';
  }

  // v56: a presença usa o nome CONFIRMADO (o que ficou salvo), não o que
  // está escrito no campo naquele instante. Antes, enquanto alguém editava o
  // nome, as batidas levavam "J", "Ju", "Jua"... e cada pedaço virava uma
  // pessoa na lista de quem está aqui.
  function presenceName() {
    let saved = '';
    try { saved = (localStorage.getItem(NAME_KEY) || '').trim(); } catch (e) { /* segue */ }
    return saved || myName();
  }

  function beatPresence() {
    if (!presenceActive) return;
    const name = presenceName();
    if (!name) return;
    const state = currentPresenceState();
    lastSentPresence = `${name}|${state}`;
    lastBeatAt = Date.now();
    fetch(api('/api/presence'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cid: PRESENCE_CID, name, state, device: DEVICE_LABEL }),
      keepalive: true,
    })
      .then((r) => {
        if (r.status === 401) sessionGone();
        return r.ok ? r.json() : null;
      })
      .then((d) => {
        if (d && d.presence) applyPresence(d.presence);
        // Existe mensagem que esta tela não tem: a conexão ao vivo perdeu algo.
        if (d && d.lastId && !renderedIds.has(d.lastId)) syncMessages();
      })
      .catch(() => {});
  }

  // Saindo/escondendo a página: sendBeacon chega mesmo com a aba sendo
  // fechada ou congelada pelo iOS.
  function beatPresenceOnExit() {
    if (!presenceActive || !presenceName()) return;
    lastSentPresence = `${presenceName()}|hidden`;
    const body = JSON.stringify({ cid: PRESENCE_CID, name: presenceName(), state: 'hidden', device: DEVICE_LABEL });
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(api('/api/presence'), new Blob([body], { type: 'text/plain' }))) return;
    } catch (e) { /* cai no fetch */ }
    fetch(api('/api/presence'), {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true,
    }).catch(() => {});
  }

  function checkPresenceChange() {
    if (!presenceActive || !presenceName()) return;
    const sig = `${presenceName()}|${currentPresenceState()}`;
    if (sig !== lastSentPresence) beatPresence();
  }

  function startPresence() {
    presenceActive = true;
    lastInteraction = Date.now();
    clearInterval(presenceTimer);
    // Um relógio só: a cada 5s vê se o estado mudou (ficou ausente, por
    // exemplo) e, com a aba na tela, bate de novo a cada PRESENCE_BEAT_MS.
    presenceTimer = setInterval(() => {
      if (document.visibilityState === 'visible' && Date.now() - lastBeatAt >= PRESENCE_BEAT_MS) beatPresence();
      else checkPresenceChange();
      checkStreamAlive();
    }, 5000);
    beatPresence();
  }

  function stopPresence() {
    if (presenceActive) beatPresenceOnExit();
    presenceActive = false;
    clearInterval(presenceTimer);
  }

  function noteInteraction() {
    const wasActive = currentPresenceState() === 'active';
    lastInteraction = Date.now();
    if (!wasActive) checkPresenceChange();
  }
  ['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach((t) => {
    document.addEventListener(t, noteInteraction, { passive: true, capture: true });
  });
  let lastMoveNote = 0;
  const throttledInteraction = () => {
    const now = Date.now();
    if (now - lastMoveNote < 4000) return;
    lastMoveNote = now;
    noteInteraction();
  };
  document.addEventListener('mousemove', throttledInteraction, { passive: true });
  document.addEventListener('scroll', throttledInteraction, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') lastInteraction = Date.now();
    if (document.visibilityState === 'hidden') beatPresenceOnExit();
    else checkPresenceChange();
  });
  window.addEventListener('focus', () => { lastInteraction = Date.now(); checkPresenceChange(); });
  window.addEventListener('pagehide', beatPresenceOnExit);
  window.addEventListener('pageshow', () => {
    if (!presenceActive) return;
    lastInteraction = Date.now();
    beatPresence();
  });

  const PRESENCE_RANK = { online: 3, away: 2, offline: 1 };

  function presenceOthers(snap) {
    return ((snap && snap.people) || []).filter((p) => p && p.name && !sameName(p.name, myName()));
  }

  function fmtAgo(ts) {
    const diff = Date.now() - ts;
    if (diff < 60000) return 'há menos de 1 min';
    const min = Math.round(diff / 60000);
    if (min < 60) return `há ${min} min`;
    const hhmm = fmtTime(ts);
    if (dateKey(ts) === dateKey(Date.now())) return `hoje às ${hhmm}`;
    const y = new Date();
    y.setDate(y.getDate() - 1);
    if (dateKey(ts) === dateKey(y.getTime())) return `ontem às ${hhmm}`;
    const d = new Date(ts);
    return `${d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '')} às ${hhmm}`;
  }

  function personStatusText(p) {
    if (p.state === 'online') return 'online agora';
    if (p.state === 'away') return p.lastSeen ? `ausente · parado ${fmtAgo(p.lastSeen)}` : 'ausente';
    return p.lastSeen ? `visto por último ${fmtAgo(p.lastSeen)}` : 'offline';
  }

  // Versão curta pro texto do cabeçalho: no iPhone 16 normal (mais estreito
  // que o Plus/Pro Max) "Teo · ausente · parado hoje às 14:32" não cabe do
  // lado dos ícones e cortava no meio. A versão completa continua no "Quem
  // está aqui" (tem mais espaço) e no title (tooltip) do botão.
  function fmtAgoShort(ts) {
    const diff = Date.now() - ts;
    if (diff < 60000) return 'agora';
    const min = Math.round(diff / 60000);
    if (min < 60) return `há ${min}min`;
    const hhmm = fmtTime(ts);
    if (dateKey(ts) === dateKey(Date.now())) return hhmm;
    const y = new Date();
    y.setDate(y.getDate() - 1);
    if (dateKey(ts) === dateKey(y.getTime())) return `ontem ${hhmm}`;
    const d = new Date(ts);
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');
  }

  function personStatusTextShort(p) {
    if (p.state === 'online') return 'online';
    if (p.state === 'away') return p.lastSeen ? `ausente ${fmtAgoShort(p.lastSeen)}` : 'ausente';
    return p.lastSeen ? `visto ${fmtAgoShort(p.lastSeen)}` : 'offline';
  }

  function applyPresence(snap) {
    if (!snap) return;
    if (!Array.isArray(snap.people)) {
      // formato antigo ({ online: [...] }) - por segurança durante o deploy
      const online = Array.isArray(snap.online) ? snap.online : [];
      snap = { online, people: online.map((n) => ({ name: n, state: 'online', devices: [], lastSeen: null })) };
    }
    presenceSnap = snap;
    renderPresenceHeader();
    if (presenceOverlay && !presenceOverlay.classList.contains('hidden')) renderPresencePanel();
  }

  function renderPresenceHeader() {
    const others = presenceOthers(presenceSnap)
      .sort((a, b) => (PRESENCE_RANK[b.state] - PRESENCE_RANK[a.state]) || ((b.lastSeen || 0) - (a.lastSeen || 0)));
    const top = others[0];
    const state = top ? top.state : 'offline';
    if (presenceDotEl) {
      presenceDotEl.classList.toggle('offline', state === 'offline');
      presenceDotEl.classList.toggle('away', state === 'away');
    }
    const shortText = top ? `${top.name} · ${personStatusTextShort(top)}` : 'ninguém por aqui';
    const fullText = top ? `${top.name} · ${personStatusText(top)}` : 'ninguém mais por aqui ainda';
    if (presenceTextEl) {
      if (top && isGaChampion(top.name)) {
        presenceTextEl.replaceChildren(document.createTextNode(top.name), makeTrophyBadge(), document.createTextNode(` · ${personStatusTextShort(top)}`));
      } else {
        presenceTextEl.textContent = shortText;
      }
      presenceTextEl.dataset.state = state;
    }
    if (presenceBtn) presenceBtn.title = `${fullText} — toque pra ver quem está aqui`;
  }
  setInterval(() => {
    renderPresenceHeader();
    if (presenceOverlay && !presenceOverlay.classList.contains('hidden')) renderPresencePanel();
  }, 30000);

  function updateEmptyState() {
    const isEmpty = renderedIds.size === 0 && !outbox.length;
    emptyState.classList.toggle('hidden', !isEmpty || !loadingState.classList.contains('hidden'));
  }

  function askConfirm(text, okLabel) {
    return new Promise((resolve) => {
      confirmText.textContent = text;
      confirmOk.textContent = okLabel || 'Continuar';
      confirmOverlay.classList.remove('hidden');

      const cleanup = (result) => {
        confirmOverlay.classList.add('hidden');
        confirmCancel.removeEventListener('click', onCancel);
        confirmOk.removeEventListener('click', onOk);
        resolve(result);
      };
      const onCancel = () => cleanup(false);
      const onOk = () => cleanup(true);
      confirmCancel.addEventListener('click', onCancel);
      confirmOk.addEventListener('click', onOk);
    });
  }

  // ---------------------------------------------------------------------
  // Menu de contexto (Responder / Copiar / Apagar / Ir para a mensagem)
  //
  // Antes cada balão carregava dois botõezinhos fixos embaixo dele - o jeito
  // mais rápido de um chat na web parecer página, não app. Agora as mesmas
  // ações vivem num menuzinho flutuante, aberto pelo gesto nativo de cada
  // plataforma:
  //   - mouse/desktop: clique direito (evento 'contextmenu');
  //   - toque:         toque longo (~480ms).
  // Os dois abrem exatamente o mesmo #msg-menu, a partir de DOIS lugares:
  //   - modo 'chat':  um balão na conversa. O id sai do dataset.id da
  //     .msg-row e o objeto completo vem de loadedMessages. Mostra reações,
  //     Responder, Copiar (só texto) e Apagar.
  //   - modo 'media': um tile da aba Mídia. O id sai do dataset.id do próprio
  //     tile - e é só o id que importa aqui, porque a única ação é Ir para a
  //     mensagem, que não precisa do objeto (a mensagem quase nunca está em
  //     loadedMessages: a grade cobre meses e o chat carrega só as PAGE_SIZE
  //     mais novas).
  // showMenu() é o miolo comum: posiciona e registra os dismissers. Quem abre
  // só decide quais itens aparecem.
  // ---------------------------------------------------------------------
  const LONG_PRESS_MS = 480;
  const LONG_PRESS_MOVE_TOL = 10; // px de folga antes de virar "isso é scroll"

  let activeMenuMsgId = null;
  let activeMenuMode = 'chat';      // 'chat' | 'media' | 'library'
  let activeMenuScrollEl = null;    // qual scroller fecha o menu ao rolar

  function onMenuKey(e) {
    if (e.key === 'Escape') closeMessageMenu();
  }

  function openMessageMenu(id, at) {
    const m = loadedMessages.find((x) => x.id === id);
    if (!m || m.deleted || m.type === 'system') return;
    // Re-disparo em cima do mesmo balão (alguns Android disparam 'contextmenu'
    // E o nosso timer de toque longo quase juntos): não reposiciona, ignora.
    if (activeMenuMsgId === id) return;

    // "Copiar" e "Selecionar texto" só fazem sentido em texto.
    const isSelectableText = m.type === 'text' && !!m.text;
    msgMenuCopyBtn.classList.toggle('hidden', !isSelectableText);
    msgMenuSelectBtn.classList.toggle('hidden', !isSelectableText);
    msgMenuGotoBtn.classList.add('hidden');   // já estamos na conversa
    msgMenuReplyBtn.classList.remove('hidden');
    // Editar: só texto, só quem mandou (o servidor confere de novo).
    msgMenuEditBtn.classList.toggle('hidden', !(isSelectableText && sameName(m.sender, myName())));
    msgMenuDelBtn.classList.remove('hidden');
    msgMenuReactions.classList.remove('hidden');
    msgMenuRemoveBtn.classList.add('hidden'); // só existe no menu da bandeja

    // Favoritar: qualquer mensagem viva, menos visualização única (que não
    // pode ganhar um atalho permanente - o servidor recusa também).
    msgMenuStarBtn.classList.toggle('hidden', !!m.ephemeral);
    msgMenuStarLabel.textContent = isStarredByMe(m) ? 'Desfavoritar' : 'Favoritar';
    showPriveItem(m);

    // Guardar na coleção: foto vira figurinha, GIF vai pros GIFs salvos, e
    // figurinha recebida que não está (mais) na coleção pode voltar pra ela.
    const stickerAction = collectActionFor(m);
    msgMenuStickerBtn.classList.toggle('hidden', !stickerAction);
    if (stickerAction) msgMenuStickerLabel.textContent = stickerAction.label;

    // Barra de reação: os atalhos desta pessoa, com destaque no emoji com
    // que EU já reagi (se reagi). Fica visível pra qualquer mensagem não
    // apagada - openMessageMenu já saiu acima em m.deleted.
    const myReaction = (m.reactions || []).find((r) => sameName(r.sender, myName()));
    renderReactionPicks(myReaction && myReaction.emoji);

    showMenu(id, 'chat', at, messagesEl);
  }

  // Menu de um tile da aba Mídia: Ir para a mensagem, Favoritar e (v65)
  // Apagar - com a mesma confirmação do chat. Copiar não faz sentido aqui.
  function openMediaTileMenu(item, at) {
    if (!item) return;
    if (activeMenuMsgId === item.id) return;

    msgMenuGotoBtn.classList.remove('hidden');
    msgMenuReplyBtn.classList.add('hidden');
    msgMenuEditBtn.classList.add('hidden');
    msgMenuCopyBtn.classList.add('hidden');
    msgMenuSelectBtn.classList.add('hidden');
    msgMenuDelBtn.classList.remove('hidden');
    msgMenuReactions.classList.add('hidden');
    msgMenuStarBtn.classList.remove('hidden');
    msgMenuStarLabel.textContent = isStarredByMe(item) ? 'Desfavoritar' : 'Favoritar';
    showPriveItem(item);
    msgMenuStickerBtn.classList.add('hidden');
    msgMenuRemoveBtn.classList.add('hidden');

    showMenu(item.id, 'media', at, mediaScroll);
  }

  // Menu de um item da bandeja (figurinha ou GIF salvo): só "Remover da
  // coleção". O id aqui é o do item da coleção, não de uma mensagem.
  function openLibraryMenu(id, at, scrollEl) {
    if (!id || activeMenuMsgId === id) return;
    msgMenuGotoBtn.classList.add('hidden');
    msgMenuReplyBtn.classList.add('hidden');
    msgMenuEditBtn.classList.add('hidden');
    msgMenuCopyBtn.classList.add('hidden');
    msgMenuSelectBtn.classList.add('hidden');
    msgMenuDelBtn.classList.add('hidden');
    msgMenuReactions.classList.add('hidden');
    msgMenuStarBtn.classList.add('hidden');
    msgMenuPriveBtn.classList.add('hidden');
    msgMenuStickerBtn.classList.add('hidden');
    msgMenuRemoveBtn.classList.remove('hidden');

    showMenu(id, 'library', at, scrollEl);
  }

  // Miolo comum aos dois modos: posiciona o cartão dentro da viewport visível
  // e registra os dismissers. scrollEl é o container cuja rolagem fecha o menu
  // (a lista de mensagens ou a grade de mídia).
  function showMenu(id, mode, at, scrollEl) {
    closeMessageMenu();
    activeMenuMsgId = id;
    activeMenuMode = mode;
    activeMenuScrollEl = scrollEl;

    // Mostra antes de medir (offsetWidth/Height só valem com o elemento no
    // fluxo). A leitura de offsetWidth logo abaixo também força um reflow, o
    // que faz a transição de entrada (.is-in) animar de verdade.
    msgMenuBackdrop.classList.remove('hidden');
    msgMenu.classList.remove('hidden');

    const mw = msgMenu.offsetWidth;
    const mh = msgMenu.offsetHeight;
    const vv = window.visualViewport;
    const vw = (vv && vv.width) || window.innerWidth;
    const vh = (vv && vv.height) || window.innerHeight;
    const offX = vv ? vv.offsetLeft : 0;
    const offY = vv ? vv.offsetTop : 0;
    const pad = 8;

    // Ponto de origem: coords do clique (clique direito) ou o topo-esquerdo
    // logo abaixo do balão (toque longo).
    let x = at.point ? at.point.x : at.rect.left;
    let y = at.point ? at.point.y : at.rect.bottom + 4;

    // Estourou embaixo → abre pra cima (acima do balão, se veio de rect).
    if (y + mh + pad > offY + vh) {
      y = at.rect ? at.rect.top - mh - 4 : y - mh;
    }
    // Trava nas bordas da viewport visível (teclado/curva incluídos).
    x = Math.max(offX + pad, Math.min(x, offX + vw - mw - pad));
    y = Math.max(offY + pad, Math.min(y, offY + vh - mh - pad));

    msgMenu.style.left = `${x}px`;
    msgMenu.style.top = `${y}px`;
    msgMenu.classList.add('is-in');

    document.addEventListener('keydown', onMenuKey);
    scrollEl.addEventListener('scroll', closeMessageMenu, { passive: true });
    window.addEventListener('resize', closeMessageMenu);
    if (vv) vv.addEventListener('resize', closeMessageMenu);
  }

  function closeMessageMenu() {
    if (activeMenuMsgId === null) return;
    activeMenuMsgId = null;
    msgMenu.classList.add('hidden');
    msgMenu.classList.remove('is-in');
    msgMenuBackdrop.classList.add('hidden');
    document.removeEventListener('keydown', onMenuKey);
    if (activeMenuScrollEl) activeMenuScrollEl.removeEventListener('scroll', closeMessageMenu);
    activeMenuScrollEl = null;
    window.removeEventListener('resize', closeMessageMenu);
    if (window.visualViewport) window.visualViewport.removeEventListener('resize', closeMessageMenu);
  }

  msgMenuBackdrop.addEventListener('click', closeMessageMenu);
  // Um segundo clique direito (agora sobre o backdrop) fecha em vez de reabrir
  // o menu nativo do navegador.
  msgMenuBackdrop.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    closeMessageMenu();
  });
  // Clique direito em cima do próprio menu não abre o menu nativo do browser.
  msgMenu.addEventListener('contextmenu', (e) => e.preventDefault());

  msgMenuGotoBtn.addEventListener('click', () => {
    const id = activeMenuMsgId;
    closeMessageMenu();
    closeMediaPanel();
    if (id) jumpToMessage(id);
  });
  msgMenuReplyBtn.addEventListener('click', () => {
    const m = loadedMessages.find((x) => x.id === activeMenuMsgId);
    closeMessageMenu();
    if (m) setReplyingTo(m);
  });
  msgMenuEditBtn.addEventListener('click', () => {
    const m = loadedMessages.find((x) => x.id === activeMenuMsgId);
    closeMessageMenu();
    if (m && m.type === 'text' && !m.deleted) setEditing(m);
  });
  // navigator.clipboard só existe em contexto seguro (https, ou http em
  // localhost) - testando pelo IP da rede local (npm run start:lan) a
  // página é http "de verdade" pro browser, então a API some e cai sempre
  // no fallback abaixo. document.execCommand('copy') é obsoleto mas
  // funciona em http comum: seleciona o texto de um textarea fora da tela
  // e pede pro navegador copiar a seleção atual.
  function legacyCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.left = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length); // iOS ignora .select() sozinho
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_) { /* segue pro toast de falha */ }
    document.body.removeChild(ta);
    return ok;
  }

  msgMenuCopyBtn.addEventListener('click', () => {
    const m = loadedMessages.find((x) => x.id === activeMenuMsgId);
    closeMessageMenu();
    if (!m || !m.text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(m.text)
        .then(() => toast('Mensagem copiada.'))
        .catch(() => {
          toast(legacyCopy(m.text) ? 'Mensagem copiada.' : 'Não foi possível copiar.');
        });
      return;
    }
    toast(legacyCopy(m.text) ? 'Mensagem copiada.' : 'Cópia não suportada neste navegador.');
  });

  // "Selecionar texto": em toque, o próprio toque longo já é tomado pelo
  // nosso menu (ver a regra @media (pointer: coarse) em .bubble no CSS), e
  // não dá pra "emprestar" pro navegador uma seleção nativa já em
  // andamento - o gesto de arrastar os alças de seleção do sistema só
  // começa a partir de um toque longo cru, sem nosso timer no meio. Por
  // isso este item não seleciona nada sozinho: ele desarma nosso gesto
  // NESSE balão (attachMenuGestures passa a ignorá-lo, ver resolve() logo
  // abaixo) e liga user-select nele via .text-select-armed, então o
  // PRÓXIMO toque longo ali vira um toque longo nativo de verdade.
  let armedBubbleEl = null;
  function disarmSelectableBubble() {
    if (!armedBubbleEl) return;
    armedBubbleEl.classList.remove('text-select-armed');
    armedBubbleEl = null;
    document.removeEventListener('pointerdown', onOutsideArmedPointerdown, true);
    document.removeEventListener('keydown', onArmedKey);
  }
  function onOutsideArmedPointerdown(e) {
    if (armedBubbleEl && !armedBubbleEl.contains(e.target)) disarmSelectableBubble();
  }
  function onArmedKey(e) {
    if (e.key === 'Escape') disarmSelectableBubble();
  }
  msgMenuSelectBtn.addEventListener('click', () => {
    const id = activeMenuMsgId;
    closeMessageMenu();
    disarmSelectableBubble();
    const bubble = id && messagesEl.querySelector(`.msg-row[data-id="${id}"] .bubble`);
    if (!bubble) return;
    armedBubbleEl = bubble;
    bubble.classList.add('text-select-armed');
    document.addEventListener('pointerdown', onOutsideArmedPointerdown, true);
    document.addEventListener('keydown', onArmedKey);
  });

  msgMenuDelBtn.addEventListener('click', () => {
    const id = activeMenuMsgId;
    closeMessageMenu();           // fecha antes: askConfirm assume a tela
    if (id) handleDeleteClick(id);
  });

  msgMenuStarBtn.addEventListener('click', () => {
    const id = activeMenuMsgId;
    closeMessageMenu();
    if (id) toggleStar(id);
  });
  msgMenuPriveBtn.addEventListener('click', () => {
    const id = activeMenuMsgId;
    closeMessageMenu();
    if (id) togglePrive(id);
  });
  msgMenuStickerBtn.addEventListener('click', () => {
    const m = loadedMessages.find((x) => x.id === activeMenuMsgId);
    closeMessageMenu();
    if (m) collectFromMessage(m);
  });
  msgMenuRemoveBtn.addEventListener('click', () => {
    const id = activeMenuMsgId;
    closeMessageMenu();
    if (id) removeLibraryItem(id);
  });

  // (Re)desenha os atalhos da barra de reação. `mine` é o emoji com que eu
  // já reagi nesta mensagem, se houver.
  function renderReactionPicks(mine) {
    reactionPicksEl.replaceChildren();
    for (const emoji of quickReactions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `reaction-pick${emoji === mine ? ' is-mine' : ''}`;
      btn.dataset.emoji = emoji;
      btn.setAttribute('aria-label', `Reagir com ${emoji}`);
      btn.textContent = emoji;
      reactionPicksEl.appendChild(btn);
    }
  }
  renderReactionPicks();
  reactionPicksEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.reaction-pick');
    if (!btn) return;
    const id = activeMenuMsgId;
    closeMessageMenu();
    if (id) sendReaction(id, btn.dataset.emoji);
  });
  reactionMoreBtn.addEventListener('click', () => {
    const id = activeMenuMsgId;
    closeMessageMenu();
    if (id) openEmojiSheet(id);
  });

  // ---- os dois gatilhos ----
  // Clique direito (desktop) e toque longo (~480ms) abrem o mesmo menu. A
  // mecânica é idêntica no chat e na grade de mídia - só muda o que conta como
  // alvo - então mora aqui uma vez só: duplicar as regras de tolerância de
  // movimento, cancelamento e supressão do click fantasma é o caminho mais
  // curto pras duas versões divergirem no primeiro ajuste de iOS.
  //
  // `resolve(e)` devolve { el, id } pro alvo sob o evento, ou null se aquele
  // ponto não é um alvo válido. `open(id, at)` abre o menu do modo certo.
  // Safari no iOS nunca implementou a Vibration API, então navigator.vibrate
  // não faz nada lá - sem feedback tátil nesse caso.
  function triggerHaptic() {
    try {
      if (navigator.vibrate) navigator.vibrate(8);
    } catch (_) { /* ignora - vibrate pode ser bloqueado por permissions policy */ }
  }

  function attachMenuGestures(rootEl, scrollEl, resolve, open) {
    let lpTimer = null;
    let lpStartX = 0;
    let lpStartY = 0;
    let suppressClickUntil = 0;

    function cancelLongPress() {
      if (lpTimer !== null) {
        clearTimeout(lpTimer);
        lpTimer = null;
      }
    }

    rootEl.addEventListener('contextmenu', (e) => {
      const hit = resolve(e);
      if (!hit) return;
      e.preventDefault();
      cancelLongPress();
      open(hit.id, { point: { x: e.clientX, y: e.clientY } });
    });

    // Timer que dispara sozinho se o dedo ficar ~480ms parado sobre o alvo.
    // Cancela em movimento > tolerância, pointerup/cancel e scroll. Ao
    // disparar: vibra de leve, abre o menu ancorado no alvo e "engole" o click
    // sintético seguinte.
    rootEl.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;        // ignora botão direito/meio
      const hit = resolve(e);
      if (!hit) return;
      lpStartX = e.clientX;
      lpStartY = e.clientY;
      cancelLongPress();
      lpTimer = setTimeout(() => {
        lpTimer = null;
        triggerHaptic();
        suppressClickUntil = Date.now() + 700;
        open(hit.id, {
          rect: hit.el.getBoundingClientRect(),
          point: { x: lpStartX, y: lpStartY },
        });
      }, LONG_PRESS_MS);
    }, { passive: true });

    rootEl.addEventListener('pointermove', (e) => {
      if (lpTimer === null) return;
      if (Math.abs(e.clientX - lpStartX) > LONG_PRESS_MOVE_TOL ||
          Math.abs(e.clientY - lpStartY) > LONG_PRESS_MOVE_TOL) {
        cancelLongPress();
      }
    }, { passive: true });

    rootEl.addEventListener('pointerup', cancelLongPress, { passive: true });
    rootEl.addEventListener('pointercancel', cancelLongPress, { passive: true });
    scrollEl.addEventListener('scroll', cancelLongPress, { passive: true });

    // Captura: roda ANTES dos handlers de click do alvo - no chat o img
    // (lightbox), o file-bubble (window.open), o ephemeral
    // (openEphemeralMessage) e o blur-de-fundo em #messages; na grade o
    // openLightbox do tile. Se o click é o fantasma logo depois de um toque
    // longo, mata ele aqui.
    rootEl.addEventListener('click', (e) => {
      if (Date.now() < suppressClickUntil && resolve(e)) {
        e.stopPropagation();
        e.preventDefault();
      }
    }, true);
  }

  attachMenuGestures(messagesEl, messagesEl, (e) => {
    const bubble = e.target.closest('.bubble');
    if (!bubble || bubble.classList.contains('deleted')) return null;
    // Balão armado por "Selecionar texto": esse toque longo é do navegador,
    // não nosso - ver msgMenuSelectBtn acima.
    if (bubble.classList.contains('text-select-armed')) return null;
    // Controles nativos de áudio/vídeo precisam do gesto pra eles.
    if (e.type === 'pointerdown' && e.target.closest('audio, video')) return null;
    const row = bubble.closest('.msg-row');
    if (!row) return null;
    return { el: bubble, id: row.dataset.id };
  }, openMessageMenu);

  attachMenuGestures(mediaGrid, mediaScroll, (e) => {
    const tile = e.target.closest('.media-tile');
    return tile ? { el: tile, id: tile.dataset.id } : null;
  }, (id, at) => openMediaTileMenu(mediaItems.find((it) => it.id === id), at));
  attachMenuGestures(priveGrid, mediaScroll, (e) => {
    const tile = e.target.closest('.media-tile');
    return tile ? { el: tile, id: tile.dataset.id } : null;
  }, (id, at) => openMediaTileMenu(priveItems.find((it) => it.id === id), at));

  // Secret "você me ama?" counter. Typing (and sending) a variant of that
  // question doesn't post a real message - it's intercepted client-side
  // and instead reveals, only to whoever typed it, how many times each
  // person has said some variant of "eu te amo", EVER (a lifetime tally,
  // not just what's currently on screen). Purely local: never touches the
  // server, never shows up in export or on the other person's screen
  // unless they trigger it too.
  //
  // Persisted in localStorage (LOVE_STATS_KEY) rather than recomputed live
  // from messageLog like it originally was - the live version looked
  // correct but silently reset to zero every time the underlying messages
  // went away (deleting a single "eu te amo" message, or "Limpar
  // conversa" wiping the whole history), because it was just re-counting
  // whatever text messages happened to still be rendered. countedIds
  // remembers which message ids already contributed to the tally so the
  // same message is never double-counted across page reloads (every
  // reload re-renders full history from the server) while still letting
  // the count survive that message being deleted later.
  function stripAccents(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
  }
  function normalizeLoveText(s) {
    return stripAccents(s).toLowerCase().replace(/[!?.,]+$/g, '').trim();
  }

  const LOVE_TRIGGERS = ['voce me ama', 'vc me ama'];
  const LOVE_PHRASES = [
    'eu te amo', 'te amo', 'amo voce', 'amo vc',
    'i love you', 'love you',
    'te quiero', 'te quiero mucho',
    "je t'aime",
    'ti amo',
  ];

  function isLoveTrigger(text) {
    return LOVE_TRIGGERS.includes(normalizeLoveText(text));
  }

  const LOVE_STATS_KEY = 'private-chat:love-stats';
  function loadLoveStats() {
    try {
      const parsed = JSON.parse(localStorage.getItem(LOVE_STATS_KEY) || 'null');
      return {
        counts: (parsed && typeof parsed.counts === 'object' && parsed.counts) || {},
        countedIds: (parsed && typeof parsed.countedIds === 'object' && parsed.countedIds) || {},
      };
    } catch {
      return { counts: {}, countedIds: {} };
    }
  }
  const loveStats = loadLoveStats();
  function saveLoveStats() {
    try {
      localStorage.setItem(LOVE_STATS_KEY, JSON.stringify(loveStats));
    } catch {
      // Best-effort only (private/full storage) - the in-memory tally for
      // this page load still works, it just won't survive a reload.
    }
  }

  // Called once per rendered text message (see renderMessage) - counts it
  // into the lifetime tally the first time this exact message id is ever
  // seen, then never again, so later deleting that message (individually
  // or via "Limpar conversa") can't make the tally go back down.
  function recordLoveMessageIfNeeded(id, sender, text) {
    if (!text || loveStats.countedIds[id]) return;
    const n = normalizeLoveText(text);
    if (!LOVE_PHRASES.some((phrase) => n.includes(phrase))) return;
    loveStats.countedIds[id] = true;
    loveStats.counts[sender] = (loveStats.counts[sender] || 0) + 1;
    saveLoveStats();
  }

  function countLoveMessages() {
    return new Map(Object.entries(loveStats.counts));
  }

  function showLoveCounter() {
    const counts = countLoveMessages();
    loveList.replaceChildren();
    if (counts.size === 0) {
      const row = document.createElement('div');
      row.className = 'love-row love-empty';
      row.textContent = 'Ninguém falou isso ainda por aqui...';
      loveList.appendChild(row);
    } else {
      // Stable order: whoever has said it more comes first.
      [...counts.entries()].sort((a, b) => b[1] - a[1]).forEach(([sender, count]) => {
        const row = document.createElement('div');
        row.className = 'love-row';
        const nameEl = document.createElement('span');
        nameEl.className = 'love-name';
        nameEl.style.color = nameColor(sender);
        nameEl.textContent = sender;
        const countEl = document.createElement('span');
        countEl.className = 'love-count';
        countEl.textContent = `${count}x`;
        row.appendChild(nameEl);
        row.appendChild(countEl);
        loveList.appendChild(row);
      });
    }
    loveOverlay.classList.remove('hidden');
  }

  loveClose.addEventListener('click', () => loveOverlay.classList.add('hidden'));

  // Secret touch "Konami code" - and see also isKonamiEmojiTrigger()
  // further below for a second, easier-to-land way in (typing the emoji
  // version into the composer), both leading to the same showKonamiHeart().
  // Real hardware volume buttons never reach a website's JS (the OS eats
  // them before the browser sees anything), so "volume up"/"volume down"
  // are stood in for by a genuine double-tap
  // right at the very top/bottom edge of the screen - fast enough (within
  // KONAMI_DOUBLE_TAP_MS) to be distinct from the plain single "top"/
  // "bottom" taps earlier in the sequence, which land in a wider band just
  // inside those edges. Full sequence: top, top, bottom, bottom, left,
  // right, left, right, (double-tap top edge), (double-tap bottom edge),
  // center. On completion, a heart shows for a few seconds - nothing is
  // sent to the server, nothing shows up for the other person unless they
  // do it too on their own screen.
  const KONAMI_SEQUENCE = ['top', 'top', 'bottom', 'bottom', 'left', 'right', 'left', 'right', 'volume-up', 'volume-down', 'center'];
  const KONAMI_EDGE_BAND = 0.06; // outermost sliver reserved for the volume double-taps
  const KONAMI_OUTER_BAND = 0.25; // top/bottom/left/right zones, just inside the edge sliver
  const KONAMI_CENTER_MIN = 0.35;
  const KONAMI_CENTER_MAX = 0.65;
  const KONAMI_DOUBLE_TAP_MS = 450;
  const KONAMI_STEP_TIMEOUT_MS = 2500;
  const KONAMI_HEART_MS = 3000;

  let konamiProgress = 0;
  let konamiLastStepAt = 0;
  let konamiPendingEdge = null; // 'top' | 'bottom' | null - awaiting the 2nd tap of a double-tap
  let konamiPendingEdgeAt = 0;
  let konamiHeartTimer = null;

  function konamiZoneFor(xPct, yPct) {
    if (yPct < KONAMI_EDGE_BAND) return 'edge-top';
    if (yPct > 1 - KONAMI_EDGE_BAND) return 'edge-bottom';
    if (xPct >= KONAMI_CENTER_MIN && xPct <= KONAMI_CENTER_MAX && yPct >= KONAMI_CENTER_MIN && yPct <= KONAMI_CENTER_MAX) return 'center';
    if (yPct < KONAMI_OUTER_BAND) return 'top';
    if (yPct > 1 - KONAMI_OUTER_BAND) return 'bottom';
    if (xPct < KONAMI_OUTER_BAND) return 'left';
    if (xPct > 1 - KONAMI_OUTER_BAND) return 'right';
    return null; // dead zone - doesn't match any step, ignored
  }

  function showKonamiHeart() {
    if (!konamiHeart) return;
    clearTimeout(konamiHeartTimer);
    konamiHeart.classList.remove('hidden');
    konamiHeartTimer = setTimeout(() => konamiHeart.classList.add('hidden'), KONAMI_HEART_MS);
  }

  function konamiHandleToken(token, now) {
    if (konamiProgress > 0 && now - konamiLastStepAt > KONAMI_STEP_TIMEOUT_MS) {
      konamiProgress = 0;
    }
    if (token === KONAMI_SEQUENCE[konamiProgress]) {
      konamiProgress += 1;
      konamiLastStepAt = now;
      if (konamiProgress === KONAMI_SEQUENCE.length) {
        konamiProgress = 0;
        showKonamiHeart();
      }
    } else if (token === KONAMI_SEQUENCE[0]) {
      // Wrong step, but this tap could be the start of a fresh attempt.
      konamiProgress = 1;
      konamiLastStepAt = now;
    } else {
      konamiProgress = 0;
    }
  }

  // Second way in: the classic Konami code typed as emoji into the
  // composer (⬆️⬆️⬇️⬇️⬅️➡️⬅️➡️🅱️🅰️🕹️), commas/spaces optional between
  // them - same "secret, local-only" treatment as the touch version and
  // the love counter: intercepted before it ever becomes a real message,
  // never sent to the server, never seen by the other person unless they
  // type it themselves on their own screen.
  const KONAMI_EMOJI_SEQUENCE = '⬆️⬆️⬇️⬇️⬅️➡️⬅️➡️🅱️🅰️🕹️';
  function normalizeKonamiEmojiText(s) {
    return String(s || '').replace(/[,\s]+/g, '');
  }
  function isKonamiEmojiTrigger(text) {
    return normalizeKonamiEmojiText(text) === KONAMI_EMOJI_SEQUENCE;
  }

  // Passive: never preventDefault/stopPropagation, so this can never
  // interfere with normal taps, scrolling, typing, or button presses -
  // it just watches where every tap lands, everywhere in the app.
  window.addEventListener('pointerdown', (evt) => {
    if (typeof evt.clientX !== 'number' || typeof evt.clientY !== 'number') return;
    if (!window.innerWidth || !window.innerHeight) return;
    const xPct = evt.clientX / window.innerWidth;
    const yPct = evt.clientY / window.innerHeight;
    const zone = konamiZoneFor(xPct, yPct);
    if (!zone) return;
    const now = Date.now();

    if (zone === 'edge-top' || zone === 'edge-bottom') {
      const edge = zone === 'edge-top' ? 'top' : 'bottom';
      if (konamiPendingEdge === edge && now - konamiPendingEdgeAt <= KONAMI_DOUBLE_TAP_MS) {
        konamiPendingEdge = null;
        konamiHandleToken(edge === 'top' ? 'volume-up' : 'volume-down', now);
      } else {
        konamiPendingEdge = edge;
        konamiPendingEdgeAt = now;
      }
      return;
    }
    konamiPendingEdge = null;
    konamiHandleToken(zone, now);
  }, { passive: true });

  // Só limpa o DOM das mensagens e o estado forward-only de renderização
  // (agrupamento, divisórias de data). NÃO mexe em loadedMessages nem na barra
  // de resposta - é o que rerenderLoadedMessages usa antes de redesenhar a
  // lista inteira a partir de loadedMessages.
  function clearRenderedRows() {
    messagesEl.querySelectorAll('.msg-row, .date-divider').forEach((el) => el.remove());
    renderedIds = new Set();
    lastRow = null;
    lastSender = null;
    lastTs = null;
    lastDateKey = null;
  }

  function resetMessagesView() {
    clearRenderedRows();
    loadedMessages = [];
    hasMoreOlder = false;
    clearReplyingTo();
    closeMessageMenu();
    updateEmptyState();
    updateScrollBtn();
  }

  const NAME_KEY = 'private-chat:my-name';
  nameInput.value = localStorage.getItem(NAME_KEY) || '';
  // Trocar de nome muda a identidade do lado do cliente, e a identidade é o
  // que decide de que lado cada bolha fica (ver `mine` em renderMessage), então
  // renomear tem que redesenhar a lista - senão as bolhas antigas ficariam do
  // lado errado até o próximo carregamento.
  nameInput.addEventListener('change', () => {
    const name = nameInput.value.trim();
    const previous = localStorage.getItem(NAME_KEY) || '';
    localStorage.setItem(NAME_KEY, name);
    if (name !== previous) {
      // Presença: o nome novo vale a partir de agora (o antigo some sozinho).
      if (name) beatPresence();
      rerenderLoadedMessages();
      // Atalhos de reação e favoritas são por nome.
      loadBoot();
      resetFavPanel();
    }
  });

  let renderedIds = new Set();
  let es = null;

  // ---- nada se perde (v69) ----
  // streamSeenAt: último sinal de vida da conexão ao vivo (o servidor manda um
  // "ping" a cada 15s). streamSeq: conta os eventos de mensagem recebidos, pra
  // syncMessages saber se a resposta dele já nasceu velha.
  const STREAM_STALE_MS = 40000;
  const SYNC_LIMIT = 100;
  let streamSeenAt = 0;
  let streamSeq = 0;
  let streamFails = 0;
  let streamRetryTimer = null;
  let syncJob = null;
  let syncAgain = false;
  let initialLoading = false;
  let sessionCheck = null;

  // Mensagens escritas que o servidor ainda não confirmou. Ficam na tela até a
  // confirmação e em sessionStorage (só as pendentes, só nesta aba), pra
  // sobreviver a um reload.
  const OUTBOX_KEY = 'private-chat:outbox';
  let outbox = (() => {
    try {
      const list = JSON.parse(sessionStorage.getItem(OUTBOX_KEY) || '[]');
      return (Array.isArray(list) ? list : [])
        .filter((i) => i && i.cid && i.text && i.sender)
        .map((i) => ({ ...i, state: 'sending', tries: 0 }));
    } catch (e) {
      return [];
    }
  })();
  let outboxBusy = false;
  let outboxWake = null;
  const outboxEl = document.createElement('div');
  outboxEl.id = 'outbox';
  outboxEl.className = 'outbox';
  messagesEl.appendChild(outboxEl);
  let failedUploads = [];
  const uploadFailedEl = document.createElement('div');
  uploadFailedEl.id = 'upload-failed';
  uploadFailedEl.className = 'upload-failed hidden';
  composer.before(uploadFailedEl);

  // Paginação "mais recentes primeiro": na abertura só as PAGE_SIZE mensagens
  // mais novas descem do servidor; lotes anteriores são buscados conforme a
  // pessoa rola pra cima (loadOlderMessages). loadedMessages é a lista
  // autoritativa em ordem ascendente do que já foi carregado - ao paginar pra
  // trás re-renderizamos tudo a partir dela (o agrupamento/data-divider é um
  // passo forward-only, prepender no DOM quebraria o estado). Mensagens novas
  // continuam só dando append normal, sem re-render.
  const PAGE_SIZE = 50;
  let loadedMessages = [];
  let hasMoreOlder = false;
  let loadingOlder = false;
  // Fica false durante a janela barulhenta da carga inicial (render + scroll
  // pra base + imagens assentando) pra não disparar paginação pra trás sem a
  // pessoa ter rolado. Volta a true poucos frames depois.
  let messagesReady = false;

  // Tracks the previously-rendered row/sender/time so consecutive messages
  // from the same author can be visually grouped (tighter spacing, avatar/
  // name shown once) instead of
  // each rendering as a fully separate message like before. lastTs also
  // gates grouping on a time gap (see renderMessage) and lastDateKey drives
  // the day-divider rows.
  let lastRow = null;
  let lastSender = null;
  let lastTs = null;
  let lastDateKey = null;

  // Consecutive messages from the same sender stop being visually grouped
  // once more than this much time has passed between them, even though they're
  // still the same sender on the same side - matches how WhatsApp breaks a run
  // after a gap instead of grouping messages sent hours apart under one shared
  // timestamp.
  const GROUP_GAP_MS = 5 * 60 * 1000;

  // Bubble timestamps are HH:mm only - the date lives in the divider rows
  // instead (see fmtDateDivider/dateKey below), matching how WhatsApp
  // doesn't repeat the full date on every single message.
  function fmtTime(ts) {
    return new Date(ts).toLocaleString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  function dateKey(ts) {
    const d = new Date(ts);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  }

  function fmtDateDivider(ts) {
    const d = new Date(ts);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    if (dateKey(ts) === dateKey(today.getTime())) return 'Hoje';
    if (dateKey(ts) === dateKey(yesterday.getTime())) return 'Ontem';
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: d.getFullYear() === today.getFullYear() ? undefined : 'numeric' });
  }

  function myName() {
    return (nameInput.value || '').trim();
  }

  // A pessoa pode digitar o nome com capitalização diferente entre
  // sessões/dispositivos ("Ana" num, "ana" noutro) - a comparação de
  // identidade precisa ignorar isso.
  function sameName(a, b) {
    return !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
  }

  // v63: mensagem mandada numa "hora igual" (15:15, 20:20, 00:00...) - hora
  // e minuto iguais no relógio de quem está olhando - ganha brilho no texto.
  function isHoraIgual(ts) {
    if (!ts) return false;
    const d = new Date(ts);
    return d.getHours() === d.getMinutes();
  }

  // v63: troféu ao lado do nome de quem ganhou a aposta do The Game Awards
  // (mais pontos na enquete; empate = os dois). gaChampions mora aqui em
  // cima porque renderMessage usa antes do bloco da enquete existir;
  // a lista é preenchida por updateGaChampions() quando o /api/game-awards
  // responde. Estatueta própria (não é o troféu oficial do evento).
  let gaChampions = [];
  function isGaChampion(name) {
    return !!name && gaChampions.includes(name.trim().toLowerCase());
  }
  // v65: a estatueta é a imagem que o Juan mandou (public/trofeu-tga.png,
  // fundo transparente, 67x120). Troque o ?v= se trocar a imagem.
  const TROPHY_SRC = 'trofeu-tga.png?v=65';
  function makeTrophyBadge() {
    const b = document.createElement('span');
    b.className = 'ga-trophy';
    b.title = 'Ganhou a aposta do The Game Awards 2026';
    b.setAttribute('role', 'img');
    b.setAttribute('aria-label', 'troféu do The Game Awards');
    const img = document.createElement('img');
    img.src = TROPHY_SRC;
    img.alt = '';
    img.width = 67;
    img.height = 120;
    img.decoding = 'async';
    img.draggable = false;
    b.appendChild(img);
    return b;
  }
  // v63: "Fulano viu essa foto 4x". photoViewsCache guarda a última lista
  // conhecida de cada mensagem (vale pra foto aberta pela aba Mídia, que pode
  // não estar no lote carregado da conversa).
  const photoViewsCache = new Map();
  function isCountablePhotoMsg(m) {
    return !!m && m.type === 'image' && !m.deleted && !m.ephemeral && !m.gif && m.mimeType !== 'image/gif';
  }
  function photoViewsText(sender, views) {
    return (views || [])
      .filter((v) => v && v.count > 0 && !sameName(v.name, sender))
      .map((v) => `${sameName(v.name, myName()) ? 'Você' : v.name} viu essa foto ${v.count}x`)
      .join(' · ');
  }
  function buildPhotoViews(m) {
    const text = photoViewsText(m.sender, m.photoViews);
    if (!text) return null;
    const el = document.createElement('div');
    el.className = 'photo-views';
    el.textContent = `👁 ${text}`;
    return el;
  }

  function setTrophy(el, name) {
    if (!el) return;
    const has = el.querySelector(':scope > .ga-trophy');
    const want = isGaChampion(name);
    if (want && !has) el.appendChild(makeTrophyBadge());
    else if (!want && has) has.remove();
  }

  async function handleDeleteClick(id) {
    if (!myName()) {
      focusNameInput();
      return;
    }
    const ok = await askConfirm('Apagar esta mensagem para os dois? Vai ficar marcado que você apagou.', 'Apagar');
    if (!ok) return;
    try {
      const res = await fetch(api(`/api/messages/${id}/delete`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requesterName: myName() }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast(data.message || 'Nao foi possivel apagar essa mensagem.');
      }
      // UI update happens via the SSE "message-deleted" broadcast (same
      // pattern as sending a message), so nothing else to do here.
    } catch (err) {
      // network hiccup — the message just stays as-is
    }
  }

  // WhatsApp-style: the time sits inside the bubble itself, not on a
  // separate line below it. For text (and file/audio) bubbles it floats
  // bottom-right so the text wraps around it; for photo/video it's a small
  // pill overlaid on the media itself (see .msg-time-overlay in style.css).
  function makeTimeEl(ts, overlay) {
    const el = document.createElement('span');
    el.className = overlay ? 'msg-time msg-time-overlay' : 'msg-time';
    el.textContent = fmtTime(ts);
    el.dataset.t = el.textContent;
    return el;
  }

  // Matches a URL inside a text message. Deliberately excludes ) . , ! ? ; :
  // from the "core" match so trailing sentence punctuation right after a
  // link ("veja https://exemplo.com." or "(https://exemplo.com)") doesn't
  // get swallowed into the href - see stripTrailingPunctuation below,
  // which hands anything like that back to be rendered as plain text.
  const URL_RE = /(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+\.[a-z]{2,}[^\s<>"']*)/gi;

  function stripTrailingPunctuation(raw) {
    let trail = '';
    while (raw.length) {
      const last = raw[raw.length - 1];
      if (last === ')') {
        const opens = (raw.match(/\(/g) || []).length;
        const closes = (raw.match(/\)/g) || []).length;
        // Only strip the trailing ) if it's unbalanced (more closes than
        // opens) - a Wikipedia-style URL ending in "_(disambiguation)"
        // should keep its own closing paren.
        if (closes > opens) {
          trail = last + trail;
          raw = raw.slice(0, -1);
          continue;
        }
        break;
      }
      // *_~` entram por causa da formatação (renderRich, logo abaixo): em
      // "*veja https://exemplo.com*" o asterisco fecha o negrito, não faz
      // parte do link. Mesma lista de stripTrailingPunctuationServer.
      if ('.,!?;:*_~`'.includes(last)) {
        trail = last + trail;
        raw = raw.slice(0, -1);
        continue;
      }
      break;
    }
    return { raw, trail };
  }

  function makeLink(raw) {
    const a = document.createElement('a');
    a.className = 'msg-link';
    a.href = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    a.textContent = raw;
    a.target = '_blank';
    a.rel = 'noopener noreferrer nofollow';
    // Don't let a tap-to-open-link also trigger the bubble's own click
    // handling (reply-quote scrolling etc. elsewhere uses bubble clicks).
    a.addEventListener('click', (e) => e.stopPropagation());
    return a;
  }

  // Onde estão os links dentro do texto: pares [início, fim) já sem a
  // pontuação final.
  function findUrlRanges(text) {
    const ranges = [];
    URL_RE.lastIndex = 0;
    let match;
    while ((match = URL_RE.exec(text))) {
      const { raw } = stripTrailingPunctuation(match[0]);
      if (raw) ranges.push([match.index, match.index + raw.length]);
    }
    return ranges;
  }

  // ---------------------------------------------------------------------
  // Formatação de texto estilo WhatsApp
  //
  //   *negrito*  ou  **negrito**
  //   _itálico_
  //   ~riscado~  ou  ~~riscado~~
  //   `código`   e   ```bloco de código```
  //
  // A mensagem continua sendo guardada e copiada como texto puro, com os
  // marcadores - a formatação existe só na hora de desenhar o balão. Tudo é
  // montado com nós de DOM (createElement/createTextNode), nunca innerHTML:
  // exatamente tão seguro quanto o textContent que isto substitui.
  //
  // Regras (as mesmas do WhatsApp, pra não formatar o que não era pra ser):
  //  - o marcador de abertura não pode vir colado depois de letra/número
  //    ("2*3*4", "nome_do_arquivo" ficam como estão) e tem que ser seguido
  //    de algo que não seja espaço;
  //  - o de fechamento tem que vir colado no fim do trecho e não pode ser
  //    seguido de letra/número;
  //  - o trecho precisa ter pelo menos uma letra ou número ("*-*", "^_^"
  //    continuam sendo carinhas);
  //  - não atravessa quebra de linha (só o bloco de ``` atravessa);
  //  - marcador dentro de um link nunca conta (URLs vivem cheias de _ e ~).
  // Os duplos vêm antes dos simples na lista pra "**a**" não virar um
  // negrito de "*a*" com asterisco sobrando.
  // ---------------------------------------------------------------------
  const FORMAT_MARKERS = [
    { mark: '```', tag: 'code', cls: 'msg-code msg-code-block', literal: true, multiline: true },
    { mark: '`', tag: 'code', cls: 'msg-code', literal: true },
    { mark: '**', tag: 'strong' },
    { mark: '~~', tag: 's' },
    { mark: '*', tag: 'strong' },
    { mark: '~', tag: 's' },
    { mark: '_', tag: 'em' },
  ];
  const FORMAT_MARKER_CHARS = '`*~_';
  // Letra ou número em qualquer alfabeto (ver safeRegExp lá em cima pro
  // porquê de não ser um literal); o reserva cobre o latim com acentos.
  const WORD_CHAR_RE = safeRegExp('[\\p{L}\\p{N}]', 'u', /[0-9A-Za-z\u00C0-\u024F]/);
  const HAS_WORD_CHAR_RE = WORD_CHAR_RE;
  const MAX_FORMAT_DEPTH = 4;

  // Desenha `text` dentro de `container` com formatação e (por padrão)
  // links clicáveis. opts.links === false deixa os links como texto - usado
  // nas citações/prévias, onde o clique já tem outro significado.
  function renderRich(container, text, opts) {
    text = String(text == null ? '' : text);
    const urlRanges = (!opts || opts.links !== false) ? findUrlRanges(text) : [];
    const inUrl = (i) => {
      for (const r of urlRanges) {
        if (i >= r[0] && i < r[1]) return true;
      }
      return false;
    };

    // Trecho sem formatação: texto puro, com os links que caírem dentro dele.
    // Um link nunca é cortado ao meio por um marcador (marcador dentro de
    // link é ignorado), mas o Math.max/min segura qualquer caso de borda.
    function emitPlain(parent, from, to) {
      let pos = from;
      for (const [a, b] of urlRanges) {
        if (b <= pos || a >= to) continue;
        const start = Math.max(a, pos);
        const end = Math.min(b, to);
        if (start > pos) parent.appendChild(document.createTextNode(text.slice(pos, start)));
        parent.appendChild(makeLink(text.slice(start, end)));
        pos = end;
      }
      if (pos < to) parent.appendChild(document.createTextNode(text.slice(pos, to)));
    }

    // Tem um par abre/fecha válido começando exatamente em `i`?
    function matchAt(i, to) {
      if (inUrl(i)) return null;
      for (const m of FORMAT_MARKERS) {
        if (!text.startsWith(m.mark, i)) continue;
        const len = m.mark.length;
        const innerStart = i + len;
        if (innerStart >= to) continue;
        const first = text[innerStart];
        // "**" que não fechou como duplo não vira um simples vazio.
        if (len === 1 && first === m.mark) continue;
        if (!m.literal && (/\s/.test(first) || WORD_CHAR_RE.test(text[i - 1] || ''))) continue;

        let limit = to;
        if (!m.multiline) {
          const nl = text.indexOf('\n', innerStart);
          if (nl !== -1 && nl < limit) limit = nl;
        }
        let j = innerStart + 1;
        let close = -1;
        while ((j = text.indexOf(m.mark, j)) !== -1 && j + len <= limit) {
          // Marcador simples colado em outro igual ("**") não fecha nada:
          // é pedaço de um duplo que está aninhado aqui dentro.
          const doubled = len === 1 && (text[j - 1] === m.mark || text[j + 1] === m.mark);
          if (m.literal
              || (!doubled && !inUrl(j) && !/\s/.test(text[j - 1]) && !WORD_CHAR_RE.test(text[j + len] || ''))) {
            close = j;
            break;
          }
          j += 1;
        }
        if (close === -1) continue;
        if (!m.literal && !HAS_WORD_CHAR_RE.test(text.slice(innerStart, close))) continue;
        return { m, innerStart, innerEnd: close, end: close + len };
      }
      return null;
    }

    function walk(parent, from, to, depth) {
      let plainStart = from;
      let i = from;
      while (i < to) {
        // Atalho: a esmagadora maioria dos caracteres não é marcador.
        const hit = FORMAT_MARKER_CHARS.includes(text[i]) && depth < MAX_FORMAT_DEPTH
          ? matchAt(i, to)
          : null;
        if (!hit) {
          i += 1;
          continue;
        }
        emitPlain(parent, plainStart, i);
        const el = document.createElement(hit.m.tag);
        if (hit.m.cls) el.className = hit.m.cls;
        if (hit.m.literal) {
          // Código é literal: nada lá dentro vira formatação nem link. O
          // bloco de ``` descarta a quebra de linha colada nos marcadores.
          let inner = text.slice(hit.innerStart, hit.innerEnd);
          if (hit.m.multiline) inner = inner.replace(/^\n/, '').replace(/\n$/, '');
          el.textContent = inner;
        } else {
          walk(el, hit.innerStart, hit.innerEnd, depth + 1);
        }
        parent.appendChild(el);
        i = hit.end;
        plainStart = i;
      }
      emitPlain(parent, plainStart, to);
    }

    walk(container, 0, text.length, 0);
  }

  // Compact Open Graph preview card for the first link in a message (see
  // scheduleLinkPreview in server.js). Everything here is set via
  // textContent/attributes, never innerHTML - title/description come from
  // a third-party page's <meta> tags and must be treated the same as any
  // other untrusted text. -webkit-line-clamp in the CSS caps how tall the
  // title/description can get; the image itself is capped by
  // .link-preview-img's max-height - between the two, nothing here can
  // grow the bubble past what a normal photo message already can.
  function buildLinkPreviewCard(preview) {
    const card = document.createElement('a');
    card.className = 'link-preview-card';
    card.href = preview.url;
    card.target = '_blank';
    card.rel = 'noopener noreferrer nofollow';
    card.addEventListener('click', (e) => e.stopPropagation());

    if (preview.image) {
      const img = document.createElement('img');
      img.className = 'link-preview-img';
      img.src = preview.image;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.alt = '';
      // A broken/unreachable preview image shouldn't leave an empty-alt
      // broken-image icon sitting in the middle of the chat - just drop it.
      img.addEventListener('error', () => img.remove());
      card.appendChild(img);
    }

    const body = document.createElement('span');
    body.className = 'link-preview-body';
    let site;
    try {
      site = preview.siteName || new URL(preview.url).hostname;
    } catch (e) {
      site = preview.siteName || '';
    }
    if (site) {
      const siteEl = document.createElement('span');
      siteEl.className = 'link-preview-site';
      siteEl.textContent = site;
      body.appendChild(siteEl);
    }
    if (preview.title) {
      const titleEl = document.createElement('span');
      titleEl.className = 'link-preview-title';
      titleEl.textContent = preview.title;
      body.appendChild(titleEl);
    }
    if (preview.description) {
      const descEl = document.createElement('span');
      descEl.className = 'link-preview-desc';
      descEl.textContent = preview.description;
      body.appendChild(descEl);
    }
    card.appendChild(body);
    return card;
  }

  // A preview finished resolving after its message was already rendered
  // (see the "message-updated" SSE listener in connectStream) - patch it
  // into the already-on-screen bubble instead of re-rendering anything.
  function applyLinkPreview(id, linkPreview) {
    if (!linkPreview) return;
    const row = messagesEl.querySelector(`[data-id="${id}"]`);
    const bubble = row && row.querySelector('.bubble');
    if (!bubble || bubble.querySelector('.link-preview-card')) return;
    const wasNearBottom = isNearBottom();
    // Card entra ACIMA do texto, estilo WhatsApp (ver buildBubbleContent).
    const textEl = bubble.querySelector('.bubble-text');
    bubble.insertBefore(buildLinkPreviewCard(linkPreview), textEl);
    if (wasNearBottom) scrollToBottom();
  }

  // ---------------------------------------------------------------------
  // Reações (qualquer emoji)
  //
  // Uma reação por pessoa por mensagem, com toggle: reagir com o mesmo
  // emoji remove, com outro troca. A escolha sai dos atalhos no topo do
  // #msg-menu, da folha de emojis (o "+" ao lado deles) ou de um toque no
  // próprio chip embaixo do balão. A UI
  // atualiza pelo SSE "message-reacted" (igual a apagar/enviar), não pela
  // resposta do fetch. A identidade é myName(), o mesmo critério de lado
  // da bolha e do requesterName usado em apagar/visualização única.
  // ---------------------------------------------------------------------
  async function sendReaction(id, emoji) {
    if (!isSingleEmoji(emoji)) return;
    if (!myName()) {
      focusNameInput();
      return;
    }
    try {
      const res = await fetch(api(`/api/messages/${id}/react`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requesterName: myName(), emoji }),
      });
      if (!res.ok) toast('Não foi possível reagir a essa mensagem.');
    } catch (err) {
      // hiccup de rede — a reação simplesmente não vai
    }
  }

  // Agrega o array m.reactions ([{ sender, emoji, ts }]) por emoji,
  // preservando a ordem da 1ª aparição, e devolve o <div.msg-reactions>
  // com um chip por emoji. Tocar um chip alterna aquela reação (re-toque
  // no meu próprio emoji remove, igual ao WhatsApp).
  function buildReactions(m) {
    const wrap = document.createElement('div');
    wrap.className = 'msg-reactions';
    const order = [];
    const byEmoji = new Map();
    for (const r of m.reactions || []) {
      if (!byEmoji.has(r.emoji)) {
        byEmoji.set(r.emoji, { count: 0, mine: false });
        order.push(r.emoji);
      }
      const agg = byEmoji.get(r.emoji);
      agg.count += 1;
      if (sameName(r.sender, myName())) agg.mine = true;
    }
    for (const emoji of order) {
      const agg = byEmoji.get(emoji);
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `reaction-chip${agg.mine ? ' mine' : ''}`;
      chip.textContent = emoji;
      if (agg.count > 1) {
        const count = document.createElement('span');
        count.className = 'reaction-count';
        count.textContent = agg.count;
        chip.appendChild(count);
      }
      chip.addEventListener('click', () => sendReaction(m.id, emoji));
      wrap.appendChild(chip);
    }
    return wrap;
  }

  // Alguém reagiu (ou desfez) enquanto a bolha já estava na tela (SSE
  // "message-reacted"): troca o <div.msg-reactions> em vez de re-renderizar
  // a mensagem inteira. Mesma ideia de applyLinkPreview.
  function applyReactions(id, reactions) {
    const row = messagesEl.querySelector(`[data-id="${id}"]`);
    if (!row) return;
    const body = row.querySelector('.msg-body');
    if (!body) return;
    const existing = body.querySelector('.msg-reactions');
    if (existing) existing.remove();
    if (reactions && reactions.length) {
      const wasNearBottom = isNearBottom();
      const m = loadedMessages.find((x) => x.id === id) || { id, reactions };
      const pvEl = body.querySelector(':scope > .photo-views');
      const rEl = buildReactions({ ...m, reactions });
      if (pvEl) body.insertBefore(rEl, pvEl);
      else body.appendChild(rEl);
      if (wasNearBottom) scrollToBottom();
    }
  }

  const STICKER_BUBBLE_PX = 150; // lado máximo da figurinha na conversa (ver .sticker-img)

  function buildBubbleContent(bubble, m) {
    if (isPrive(m)) {
      buildPriveChip(bubble, m);
    } else if (m.type === 'text') {
      // Card de preview ACIMA do texto (estilo WhatsApp). Já vem resolvido
      // no histórico (ver /api/messages); um preview ainda em voo chega
      // depois pelo SSE "message-updated" (applyLinkPreview).
      if (m.linkPreview) {
        bubble.appendChild(buildLinkPreviewCard(m.linkPreview));
      }
      // append (not bubble.textContent=) so we don't wipe out a reply-quote
      // block that may already have been appended before this call.
      const textEl = document.createElement('span');
      textEl.className = 'bubble-text';
      renderRich(textEl, m.text);
      bubble.appendChild(textEl);
      if (isHoraIgual(m.ts)) bubble.classList.add('is-hora-igual');
      // A hora é absoluta no canto do balão (ver .msg-time); a ordem no DOM
      // não muda onde ela aparece, mas deixamos por último por clareza.
      const timeEl = makeTimeEl(m.ts);
      if (m.editedAt) addEditedTag(timeEl, m.id);
      bubble.appendChild(timeEl);
    } else if (m.type === 'image') {
      const wrap = document.createElement('span');
      wrap.className = 'bubble-media-wrap';
      const img = document.createElement('img');
      img.src = api(`/api/media/${m.mediaId}`);
      img.loading = 'lazy';
      img.decoding = 'async';
      // Reserves the right box on first paint (browsers derive an intrinsic
      // aspect-ratio from width/height attrs even under responsive CSS) so
      // the bubble doesn't grow/shift once the real file finishes loading -
      // see readMediaMeta, captured client-side before upload.
      if (m.width && m.height) {
        img.width = m.width;
        img.height = m.height;
        // Belt-and-suspenders alongside the width/height attributes above:
        // an explicit aspect-ratio doesn't depend on the browser's own
        // attribute->aspect-ratio UA-stylesheet mapping, which is a newer,
        // lower-priority mechanism that's more prone to timing differences
        // between an early layout pass and the one after the file decodes.
        // Must stay paired with width:auto;height:auto in .bubble img (style
        // .css) - forcing explicit width/height there instead would squash
        // the image, see that rule's own comment.
        img.style.aspectRatio = `${m.width} / ${m.height}`;
        // None of the above actually reserves space by itself: .bubble has
        // no width of its own (it hugs its content), and a replaced element
        // sized only via aspect-ratio contributes ~0 to that shrink-to-fit
        // measurement until naturalWidth/naturalHeight are known - a real
        // Chromium/WebKit gap, confirmed by instrumenting a real page load.
        // The whole bubble collapses to just its padding for the window
        // between "message rendered" and "enough bytes downloaded to read
        // the image header", which is exactly the "loads tiny then pops to
        // size" bug this is fixing. reserveMediaBox sets an explicit pixel
        // width/height up front (same contain math the browser applies
        // post-load) so the ancestor's fit-content pass always has a
        // definite number to work with, load state or not.
        reserveMediaBox(img, m.width, m.height);
        img.addEventListener('load', () => fixMediaRatio(img, img.naturalWidth, img.naturalHeight), { once: true });
      }
      img.dataset.zoom = '1';
      img.addEventListener('click', () => openLightbox('image', img.src, isCountablePhotoMsg(m) ? { id: m.id, sender: m.sender } : null));
      wrap.appendChild(img);
      if (isGifMessage(m)) {
        const badge = document.createElement('span');
        badge.className = 'gif-badge';
        badge.textContent = 'GIF';
        wrap.appendChild(badge);
      }
      wrap.appendChild(makeTimeEl(m.ts, true));
      bubble.appendChild(wrap);
    } else if (m.type === 'sticker') {
      // Figurinha: sem balão em volta (como no WhatsApp), a não ser que seja
      // resposta a alguma mensagem - aí a citação precisa do balão pra morar.
      if (!m.replyTo) bubble.classList.add('sticker-bubble');
      const wrap = document.createElement('span');
      wrap.className = 'sticker-wrap';
      const img = document.createElement('img');
      img.className = 'sticker-img';
      img.src = api(`/api/media/${m.mediaId}`);
      img.alt = 'Figurinha';
      img.decoding = 'async';
      img.draggable = false;
      // Mesmo motivo do reserveMediaBox das fotos: caixa definida desde o
      // primeiro paint, pra lista não pular quando o arquivo chega.
      if (m.width && m.height) {
        const scale = Math.min(1, STICKER_BUBBLE_PX / Math.max(m.width, m.height));
        img.style.width = `${Math.max(1, Math.round(m.width * scale))}px`;
        img.style.height = `${Math.max(1, Math.round(m.height * scale))}px`;
      }
      wrap.appendChild(img);
      wrap.appendChild(makeTimeEl(m.ts, true));
      bubble.appendChild(wrap);
    } else if (m.type === 'video') {
      const wrap = document.createElement('span');
      wrap.className = 'bubble-media-wrap';
      const vid = document.createElement('video');
      vid.src = api(`/api/media/${m.mediaId}`);
      vid.controls = true;
      vid.preload = 'metadata';
      // Sem poster, o balão fica em branco até o navegador conseguir os
      // metadados do vídeo - e como /api/media não tem suporte a Range,
      // "metadados" pode significar baixar o arquivo inteiro (1-12MB) antes
      // de mostrar qualquer coisa. m.thumbId já existe (mesma miniatura da
      // aba Mídia, ~20-60KB) e resolve isso na hora. Vídeo antigo sem
      // thumbId cai de volta no comportamento de sempre.
      if (m.thumbId) {
        vid.poster = api(`/api/media/${m.thumbId}`);
      }
      if (m.width && m.height) {
        vid.width = m.width;
        vid.height = m.height;
        // See the matching comments in the image branch above.
        vid.style.aspectRatio = `${m.width} / ${m.height}`;
        reserveMediaBox(vid, m.width, m.height);
        vid.addEventListener('loadedmetadata', () => fixMediaRatio(vid, vid.videoWidth, vid.videoHeight), { once: true });
      }
      wrap.appendChild(vid);
      wrap.appendChild(makeTimeEl(m.ts, true));
      wrap.appendChild(makeMediaMenuBtn(m.id, 'on-video'));
      bubble.appendChild(wrap);
    } else if (m.type === 'audio') {
      const audio = document.createElement('audio');
      audio.src = api(`/api/media/${m.mediaId}`);
      audio.controls = true;
      bubble.appendChild(audio);
      bubble.appendChild(makeTimeEl(m.ts));
      bubble.appendChild(makeMediaMenuBtn(m.id, 'on-audio'));
    } else {
      bubble.classList.add('file-bubble');
      bubble.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><path d="M8 3.5h6.5L18.5 8v11.5a1.5 1.5 0 0 1-1.5 1.5H8a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 8 3.5Z"/><path d="M14 3.5V8h4.5"/></svg>';
      const label = document.createElement('span');
      label.textContent = m.filename || 'arquivo';
      bubble.appendChild(label);
      bubble.appendChild(makeTimeEl(m.ts));
      bubble.addEventListener('click', () => {
        window.open(api(`/api/media/${m.mediaId}`), '_blank');
      });
    }
  }

  // v56: vídeo e áudio ocupam o balão inteiro com os controles nativos, e o
  // toque longo neles é do player (senão não dava pra arrastar a barra) -
  // então não havia como abrir o menu (Responder, Reagir, Favoritar...)
  // num vídeo pelo celular. Este botãozinho no canto abre o mesmo menu.
  function makeMediaMenuBtn(id, variant) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `media-menu-btn ${variant || ''}`.trim();
    // v65: era uma setinha de "responder", e ninguém achava o Apagar ali.
    // Três pontinhos = "mais opções" (responder, reagir, favoritar, apagar).
    btn.setAttribute('aria-label', 'Mais opções: responder, reagir, apagar');
    btn.title = 'Mais opções: responder, reagir, apagar';
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2.1"/><circle cx="12" cy="12" r="2.1"/><circle cx="19" cy="12" r="2.1"/></svg>';
    btn.addEventListener('pointerdown', (e) => e.stopPropagation());
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const bubble = btn.closest('.bubble');
      openMessageMenu(id, { rect: (bubble || btn).getBoundingClientRect() });
    });
    return btn;
  }

  // "Visualização única": a locked placeholder instead of the real photo/
  // video, matching what the server actually sends (no mediaId at all
  // until someone opens it - see sanitizeMessage in server.js). The
  // sender's own copy is never interactive (only the recipient can open a
  // view-once message, enforced server-side too), matching how every real
  // view-once messaging feature works.
  function buildEphemeralLockedContent(bubble, m, isSender) {
    bubble.classList.add('ephemeral-locked');
    const icon = document.createElement('span');
    icon.className = 'ephemeral-icon';
    icon.innerHTML = m.type === 'video'
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5 21 7.5v9L16 13.5"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.6" fill="currentColor" stroke="none"/><path d="M5 17.5l4.5-5 3.5 3.5 2-2.2L20 17.5"/></svg>';
    bubble.appendChild(icon);

    const label = document.createElement('span');
    label.className = 'ephemeral-label';
    label.textContent = isSender ? (m.viewedAt ? 'Aberto' : 'Visualização única enviada') : 'Toque para ver';
    bubble.appendChild(label);
    bubble.appendChild(makeTimeEl(m.ts));

    if (!isSender) {
      bubble.classList.add('is-interactive');
      bubble.addEventListener('click', () => openEphemeralMessage(m.id, bubble));
    }
  }

  async function openEphemeralMessage(id, bubble) {
    if (bubble.classList.contains('is-opening') || !bubble.classList.contains('ephemeral-locked')) return;
    bubble.classList.add('is-opening');
    const label = bubble.querySelector('.ephemeral-label');
    if (label) label.textContent = 'Abrindo...';
    try {
      const res = await fetch(api(`/api/messages/${id}/view`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requesterName: myName() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.message) {
        if (res.status === 410) {
          applyDeletedPlaceholder(id, true);
        } else {
          toast(data.message || 'Não foi possível abrir essa mídia.');
          bubble.classList.remove('is-opening');
          if (label) label.textContent = 'Toque para ver';
        }
        return;
      }
      openEphemeralViewer(bubble, data.message);
    } catch (err) {
      toast('Erro de conexão ao abrir a mídia.');
      bubble.classList.remove('is-opening');
      if (label) label.textContent = 'Toque para ver';
    }
  }

  // Visualização única em tela cheia (v59). O servidor acabou de revelar o
  // mediaId na resposta do POST .../view: a mídia abre no #ephemeral-viewer,
  // por cima de tudo, e nunca dentro do balão. O balão só vira "Vendo...".
  // Quem manda sumir de verdade continua sendo o servidor (message-deleted,
  // que passa por applyDeletedPlaceholder e fecha o visualizador).
  // Sem prazo desde a v67: foto e vídeo ficam enquanto estiverem abertos e
  // somem quando a pessoa PARA de ver - fechou (X/Esc), trocou de app ou de
  // aba, bloqueou a tela, saiu da página. O vídeo pode ser visto de novo até lá.
  let ephemeralView = null; // { id, finish, cleanup } enquanto aberto

  // Sem toque, o celular apaga a tela em ~30s, e isso contaria como "parou de
  // ver". Segura a tela acesa enquanto a mídia está aberta, onde o navegador
  // deixa. Devolve a função que solta.
  function keepScreenOn() {
    let lock = null;
    let done = false;
    if (navigator.wakeLock && navigator.wakeLock.request) {
      navigator.wakeLock.request('screen').then((l) => {
        if (done) l.release().catch(() => {});
        else lock = l;
      }).catch(() => {});
    }
    return () => {
      done = true;
      if (lock) lock.release().catch(() => {});
    };
  }

  function openEphemeralViewer(bubble, m) {
    closeEphemeralViewer();
    bubble.classList.remove('is-interactive', 'is-opening');
    const label = bubble.querySelector('.ephemeral-label');
    if (label) label.textContent = 'Vendo...';
    // Teclado do celular aberto cobriria metade da tela cheia.
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();

    const isVideo = m.type === 'video';
    const el = document.createElement(isVideo ? 'video' : 'img');
    el.className = 'ephemeral-viewer-media';
    if (isVideo) {
      el.controls = true;
      el.preload = 'auto';
      el.playsInline = true;
    } else {
      el.alt = 'Foto de visualização única';
      el.draggable = false;
    }
    const ready = () => ephemeralViewer.classList.remove('is-loading');
    el.addEventListener(isVideo ? 'loadeddata' : 'load', ready, { once: true });
    el.addEventListener('error', ready, { once: true });

    const onHidden = () => { if (document.visibilityState === 'hidden') view.finish(); };
    const stopWake = keepScreenOn();
    let beat = null;
    const view = {
      id: m.id,
      // Parou de ver: avisa o servidor e some já.
      finish() {
        if (ephemeralView !== view) return;
        closeEphemeralViewer();
        finishEphemeralView(m.id);
      },
      cleanup() {
        clearInterval(beat);
        stopWake();
        window.removeEventListener('pagehide', view.finish);
        document.removeEventListener('visibilitychange', onHidden);
      },
    };
    ephemeralView = view;
    ephemeralViewerCount.textContent = 'some ao fechar';
    window.addEventListener('pagehide', view.finish);
    document.addEventListener('visibilitychange', onHidden);
    // Sinal de vida pro servidor não achar que o aparelho sumiu. Falha de rede
    // não fecha nada: o que já carregou continua na tela.
    beat = setInterval(() => {
      fetch(api(`/api/messages/${m.id}/view-alive`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requesterName: myName() }),
      }).catch(() => {});
    }, 15000);

    ephemeralViewer.classList.toggle('is-video', isVideo);
    ephemeralViewer.classList.add('is-loading');
    ephemeralViewer.classList.remove('hidden');
    ephemeralViewerStage.replaceChildren(el);
    ephemeralZoom.reset();
    el.src = api(`/api/media/${m.mediaId}`);
    ephemeralViewerClose.focus({ preventScroll: true });
    if (isVideo) el.play().catch(() => {});
  }

  // Só fecha a tela (não avisa o servidor - quem faz isso é o finish()).
  function closeEphemeralViewer() {
    if (!ephemeralView) return;
    ephemeralView.cleanup();
    ephemeralView = null;
    const vid = ephemeralViewerStage.querySelector('video');
    if (vid) {
      // Sem isto o Safari pode seguir tocando o som depois de sair do DOM.
      vid.pause();
      vid.removeAttribute('src');
      vid.load();
    }
    ephemeralViewerStage.replaceChildren();
    ephemeralViewer.classList.add('hidden');
  }

  ephemeralViewerClose.addEventListener('click', () => { if (ephemeralView) ephemeralView.finish(); });

  // Foto de visualização única também amplia (v61), no mesmo zoom do lightbox.
  const ephemeralZoom = makeZoomer(ephemeralViewerStage, () => ephemeralViewerStage.querySelector('img.ephemeral-viewer-media'), {});

  // Citação da mensagem respondida (fora do renderMessage desde a v66, pra dar
  // pra redesenhar só ela quando a original entra ou sai do privê).
  function buildReplyQuote(m) {
    const quote = document.createElement('div');
    quote.className = 'reply-quote';
    quote.style.borderColor = nameColor(m.replyTo.sender);
    if (m.replyTo.prive) {
      quote.appendChild(makePriveThumb());
    } else if (m.replyTo.thumbId) {
      const qThumb = document.createElement('img');
      qThumb.className = 'reply-quote-thumb';
      qThumb.alt = '';
      // Diferente do IntersectionObserver da aba Mídia: aqui toda
      // mensagem carregada renderiza a citação de cara, então o
      // loading="lazy" nativo evita uma rajada de /api/media num
      // histórico longo (jumpToMessage, rerenderLoadedMessages).
      qThumb.loading = 'lazy';
      qThumb.src = api(`/api/media/${m.replyTo.thumbId}`);
      // Mídia original apagada depois da resposta -> 404 silencioso,
      // só some a miniatura.
      qThumb.addEventListener('error', () => qThumb.remove());
      quote.appendChild(qThumb);
    }
    const qText = document.createElement('div');
    qText.className = 'reply-quote-text';
    const qSender = document.createElement('div');
    qSender.className = 'reply-quote-sender';
    qSender.style.color = nameColor(m.replyTo.sender);
    qSender.textContent = m.replyTo.sender;
    const qSnippet = document.createElement('div');
    qSnippet.className = 'reply-quote-snippet';
    renderRich(qSnippet, m.replyTo.snippet, { links: false });
    qText.appendChild(qSender);
    qText.appendChild(qSnippet);
    quote.appendChild(qText);
    // jumpToMessage e não scrollToMessage: antes, clicar numa citação de
    // mensagem fora do lote carregado só dava o toast de "nao esta mais
    // visivel". Com o ?from= no lugar, o salto funciona de verdade.
    quote.addEventListener('click', () => jumpToMessage(m.replyTo.id));
    return quote;
  }

  function renderMessage(m, opts) {
    if (renderedIds.has(m.id)) return;
    renderedIds.add(m.id);
    if (m.type === 'text' && !m.deleted && m.text) {
      recordLoveMessageIfNeeded(m.id, m.sender, m.text);
    }
    const animate = !!(opts && opts.animate);

    // A new calendar day since the last rendered message → insert a
    // centered date pill and start a fresh group, same as WhatsApp never
    // groups across a day boundary even if it's the same sender.
    const thisDateKey = dateKey(m.ts);
    if (thisDateKey !== lastDateKey) {
      const divider = document.createElement('div');
      divider.className = 'date-divider';
      divider.textContent = fmtDateDivider(m.ts);
      messagesEl.appendChild(divider);
      lastDateKey = thisDateKey;
      lastSender = null;
    }

    // Cartão de "Atualização do sistema" (changelog, v54): centralizado, sem
    // balão, sem menu, e quebra o agrupamento de mensagens.
    if (m.type === 'system') {
      messagesEl.appendChild(buildSystemRow(m, animate));
      lastRow = null;
      lastSender = null;
      lastTs = null;
      updateEmptyState();
      return;
    }

    const color = nameColor(m.sender);
    // Lado da bolha = quem está olhando a tela, como em qualquer mensageiro:
    // o que EU mandei vai pra direita, o resto pra esquerda. A identidade é o
    // nome de exibição comparado sem diferenciar maiúsculas/minúsculas
    // (sameName), o mesmo critério que o servidor usa pra "visualização
    // única" (server.js) e que a presença usa em otherPeopleOnline - uma
    // noção só de identidade no app inteiro. Por isso myName() não pode
    // estar vazio: showChat() exige o nome antes de renderizar qualquer
    // mensagem, e renomear re-renderiza a lista.
    const mine = sameName(m.sender, myName());
    // Same author as the message right before this one, sent within the
    // grouping window → render as part of the same visual group instead of
    // a brand-new block.
    const grouped = sameName(lastSender, m.sender) && lastTs !== null && (m.ts - lastTs) < GROUP_GAP_MS;

    const row = document.createElement('div');
    row.className = `msg-row ${mine ? 'me' : 'them'}${grouped ? ' grouped' : ''}${animate ? ' msg-enter' : ''}`;
    row.dataset.id = m.id;
    // Estrelinha ao lado da hora nas mensagens que EU favoritei (CSS).
    if (!m.deleted && isStarredByMe(m)) row.classList.add('is-starred');
    if (!m.deleted && m.editedAt) row.classList.add('is-edited');

    // Esta mensagem se agrupa com a anterior → a bolha de cima deixa de ser a
    // última do grupo e perde o canto "apontado" (ver .has-follower no CSS).
    if (grouped && lastRow) lastRow.classList.add('has-follower');

    const line = document.createElement('div');
    line.className = 'msg-line';

    if (!mine) {
      if (grouped) {
        // Keep the same left indentation as the group's first message
        // without repeating the avatar on every bubble.
        const spacer = document.createElement('div');
        spacer.className = 'avatar-spacer';
        line.appendChild(spacer);
      } else {
        const avatar = document.createElement('div');
        avatar.className = 'avatar';
        avatar.style.background = color;
        avatar.textContent = (m.sender || '?').trim().charAt(0).toUpperCase();
        line.appendChild(avatar);
      }
    }

    const body = document.createElement('div');
    body.className = 'msg-body';

    if (!grouped) {
      const senderEl = document.createElement('div');
      senderEl.className = 'msg-sender';
      senderEl.textContent = m.sender;
      senderEl.dataset.name = m.sender || '';
      setTrophy(senderEl, m.sender);
      senderEl.style.color = color;
      body.appendChild(senderEl);
    }

    const bubble = document.createElement('div');
    bubble.className = 'bubble';

    if (m.deleted) {
      bubble.classList.add('deleted');
      const label = document.createElement('span');
      label.className = 'bubble-text';
      label.textContent = m.expiredEphemeral ? 'mídia expirada' : `mensagem apagada por ${m.deletedBy || m.sender}`;
      bubble.appendChild(label);
      bubble.appendChild(makeTimeEl(m.ts));
    } else if (m.ephemeral) {
      // Escrito por extenso, e não reaproveitando o `mine` acima, de
      // propósito: hoje as duas expressões são a mesma coisa, mas `mine` é o
      // lado VISUAL da bolha e isto aqui é uma permissão. Se o critério de
      // lado mudar de novo, quem pode abrir mídia de visualização única tem
      // que continuar preso à identidade real - sameName(m.sender, myName())
      // - ou alguém veria a própria foto enviada como um "toque para ver"
      // clicável e levaria um 403 sem explicação do servidor, que já recusa
      // isso (ver server.js).
      buildEphemeralLockedContent(bubble, m, sameName(m.sender, myName()));
    } else {
      if (m.replyTo) bubble.appendChild(buildReplyQuote(m));
      buildBubbleContent(bubble, m);
    }
    body.appendChild(bubble);

    // Chips de reação colados embaixo do balão (fora do .bubble, no
    // .msg-body - não mexem no .msg-time). rerenderLoadedMessages redesenha
    // por aqui, então nada se perde ao paginar pra trás / trocar de nome.
    if (!m.deleted && m.reactions && m.reactions.length) {
      body.appendChild(buildReactions(m));
    }
    if (isCountablePhotoMsg(m)) {
      const pv = buildPhotoViews(m);
      if (pv) body.appendChild(pv);
    }

    // As ações da mensagem (Responder / Copiar / Apagar) não vivem mais como
    // botões fixos embaixo do balão - agora saem no #msg-menu, aberto por
    // clique direito (desktop) ou toque longo (touch). Ver a seção "menu de
    // contexto da mensagem" mais acima.

    line.appendChild(body);
    row.appendChild(line);

    // Cada mensagem carrega o seu próprio horário (HH:mm), mesmo dentro de um
    // grupo de mensagens seguidas do mesmo remetente - antes só a última do
    // grupo mantinha o timestamp visível.

    messagesEl.appendChild(row);
    lastRow = row;
    lastSender = m.sender;
    lastTs = m.ts;
    updateEmptyState();
  }

  function applyDeletedPlaceholder(id, expiredEphemeral, deletedBy) {
    // Expirou (ou apagaram) com a mídia aberta em tela cheia: fecha junto.
    if (ephemeralView && ephemeralView.id === id) closeEphemeralViewer();
    const row = messagesEl.querySelector(`[data-id="${id}"]`);
    if (!row) return;
    // Se o menu de contexto estava aberto pra esta mensagem quando a exclusão
    // chegou pelo SSE, fecha - não faz sentido "Responder/Copiar/Apagar" um
    // balão que virou "mensagem apagada".
    if (activeMenuMsgId === id) closeMessageMenu();
    // Mensagem apagada não carrega mais reação nem estrela (o servidor
    // limpa as duas) - tira da tela também, senão ficavam penduradas embaixo
    // do "mensagem apagada" até o próximo re-render.
    row.classList.remove('is-starred');
    const chips = row.querySelector('.msg-reactions');
    if (chips) chips.remove();
    const bubble = row.querySelector('.bubble');
    if (bubble) {
      // Grab whatever time text is already showing (works whether this
      // bubble was a normal message, a still-locked view-once placeholder,
      // or already mid-reveal with a live countdown) before wiping it, so
      // the placeholder still carries a timestamp like every other bubble.
      const existingTime = bubble.querySelector('.msg-time');
      const tsText = existingTime ? (existingTime.dataset.t || existingTime.textContent) : '';
      row.classList.remove('is-edited');
      bubble.className = 'bubble deleted';
      bubble.replaceChildren();
      const label = document.createElement('span');
      label.className = 'bubble-text';
      // Either person can delete either message now (see server.js), so
      // this always names who actually did it, not just "pelo autor".
      label.textContent = expiredEphemeral ? 'mídia expirada' : `mensagem apagada por ${deletedBy}`;
      bubble.appendChild(label);
      if (tsText) {
        const timeEl = document.createElement('span');
        timeEl.className = 'msg-time';
        timeEl.textContent = tsText;
        bubble.appendChild(timeEl);
      }
    }
  }

  // ---- zoom de foto (v61) ----
  //
  // O iPhone ignora o maximum-scale=1 do viewport, então a pinça numa foto
  // dava zoom na PÁGINA inteira - e com o lightbox/visualizador sendo
  // position:fixed, o Safari desenhava a foto em pedaços ("se partia").
  // Agora o zoom da página fica desligado (gesturestart, lá embaixo) e a
  // foto tem zoom próprio: pinça, dois toques (2,5x no ponto tocado / volta),
  // arrastar quando ampliada e rodinha/trackpad no Mac. Transform 2D (sem
  // translate3d) e will-change só durante o gesto: parado, o Safari redesenha
  // a foto na escala final, nítida.
  function makeZoomer(stage, getImg, opts) {
    const MAX = 6;
    const st = { s: 1, x: 0, y: 0 };
    const pts = new Map();
    let pinch = null;
    let pan = null;
    let lastTap = 0;
    let tapTimer = null;

    const img = () => getImg();
    const rel = (e) => {
      const r = stage.getBoundingClientRect();
      return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
    };
    // Tamanho da foto desenhada (object-fit: contain) na escala 1.
    function box() {
      const r = stage.getBoundingClientRect();
      const el = img();
      const nw = (el && el.naturalWidth) || r.width || 1;
      const nh = (el && el.naturalHeight) || r.height || 1;
      const k = Math.min(r.width / nw, r.height / nh) || 1;
      return { W: r.width, H: r.height, cw: nw * k, ch: nh * k };
    }
    function clamp() {
      const { W, H, cw, ch } = box();
      const mx = Math.max(0, (cw * st.s - W) / 2);
      const my = Math.max(0, (ch * st.s - H) / 2);
      st.x = Math.min(mx, Math.max(-mx, st.x));
      st.y = Math.min(my, Math.max(-my, st.y));
    }
    function apply() {
      const el = img();
      if (!el) return;
      const idle = st.s <= 1.001 && Math.abs(st.x) < 0.5 && Math.abs(st.y) < 0.5;
      el.style.transform = idle ? '' : `translate(${st.x.toFixed(2)}px, ${st.y.toFixed(2)}px) scale(${st.s.toFixed(4)})`;
      stage.classList.toggle('is-zoomed', !idle);
    }
    // Zoom mantendo parado o ponto (px, py), relativo ao centro do palco.
    function zoomAt(ns, px, py) {
      ns = Math.min(MAX, Math.max(0.85, ns));
      const k = ns / st.s;
      st.x = px - (px - st.x) * k;
      st.y = py - (py - st.y) * k;
      st.s = ns;
    }
    function animateTo(s, x, y) {
      const el = img();
      if (el) el.classList.add('zoom-anim');
      st.s = s; st.x = x; st.y = y;
      clamp();
      apply();
      setTimeout(() => { const e2 = img(); if (e2) e2.classList.remove('zoom-anim'); }, 230);
    }
    function settle() {
      if (st.s < 1.02) animateTo(1, 0, 0);
      else { clamp(); apply(); }
    }
    function insideContent(p) {
      const { cw, ch } = box();
      return Math.abs(p.x - st.x) <= (cw * st.s) / 2 && Math.abs(p.y - st.y) <= (ch * st.s) / 2;
    }
    const two = () => { const v = [...pts.values()]; return [v[0], v[1]]; };

    stage.addEventListener('pointerdown', (e) => {
      if (!img()) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.target.closest && e.target.closest('button')) return;
      try { stage.setPointerCapture(e.pointerId); } catch (_) { /* ok */ }
      pts.set(e.pointerId, rel(e));
      const el = img();
      if (el) el.classList.remove('zoom-anim');
      if (pts.size >= 2) {
        const [a, b] = two();
        pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
        pan = null;
        stage.classList.add('is-gesturing');
      } else {
        const p = rel(e);
        pan = { sx: p.x, sy: p.y, lx: p.x, ly: p.y, moved: false, t: Date.now() };
      }
    });
    stage.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return;
      const p = rel(e);
      pts.set(e.pointerId, p);
      if (pinch && pts.size >= 2) {
        const [a, b] = two();
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        st.x += mid.x - pinch.mid.x;
        st.y += mid.y - pinch.mid.y;
        if (pinch.dist > 0) zoomAt(st.s * (dist / pinch.dist), mid.x, mid.y);
        pinch = { dist, mid };
        if (st.s >= 1) clamp();
        apply();
      } else if (pan) {
        if (!pan.moved && Math.hypot(p.x - pan.sx, p.y - pan.sy) > 6) {
          pan.moved = true;
          if (st.s > 1.001) stage.classList.add('is-gesturing');
        }
        if (pan.moved && st.s > 1.001) {
          st.x += p.x - pan.lx;
          st.y += p.y - pan.ly;
          clamp();
          apply();
        }
        pan.lx = p.x;
        pan.ly = p.y;
      }
    });
    function onUp(e) {
      if (!pts.has(e.pointerId)) return;
      const tap = pan && pts.size === 1 && !pan.moved && Date.now() - pan.t < 350 && e.type === 'pointerup' ? rel(e) : null;
      pts.delete(e.pointerId);
      if (pinch) {
        if (pts.size >= 2) return;
        pinch = null;
        // O dedo que sobrou continua arrastando, sem pular.
        if (pts.size === 1) {
          const q = [...pts.values()][0];
          pan = { sx: q.x, sy: q.y, lx: q.x, ly: q.y, moved: true, t: 0 };
        } else pan = null;
        stage.classList.remove('is-gesturing');
        settle();
        return;
      }
      if (pts.size) return;
      pan = null;
      stage.classList.remove('is-gesturing');
      if (!tap) return;
      const now = Date.now();
      if (now - lastTap < 300) {
        lastTap = 0;
        clearTimeout(tapTimer);
        if (st.s > 1.01) animateTo(1, 0, 0);
        else animateTo(2.5, tap.x - tap.x * 2.5, tap.y - tap.y * 2.5);
      } else {
        lastTap = now;
        const zoomed = st.s > 1.01;
        const inside = insideContent(tap);
        tapTimer = setTimeout(() => { if (opts && opts.onTap) opts.onTap({ inside, zoomed }); }, 300);
      }
    }
    stage.addEventListener('pointerup', onUp);
    stage.addEventListener('pointercancel', onUp);
    stage.addEventListener('wheel', (e) => {
      if (!img()) return;
      e.preventDefault();
      const el = img();
      if (el) el.classList.remove('zoom-anim');
      const p = rel(e);
      // Pinça no trackpad do Mac chega como wheel com ctrlKey e delta menor.
      const k = e.ctrlKey ? 0.012 : 0.0025;
      zoomAt(st.s * Math.exp(-e.deltaY * k), p.x, p.y);
      if (st.s < 1) { st.s = 1; st.x = 0; st.y = 0; }
      clamp();
      apply();
    }, { passive: false });
    stage.addEventListener('dblclick', (e) => e.preventDefault());
    window.addEventListener('resize', () => { if (st.s > 1) { clamp(); apply(); } });

    return {
      reset() {
        pts.clear(); pinch = null; pan = null; lastTap = 0; clearTimeout(tapTimer);
        st.s = 1; st.x = 0; st.y = 0;
        stage.classList.remove('is-zoomed', 'is-gesturing');
        const el = img();
        if (el) { el.classList.remove('zoom-anim'); el.style.transform = ''; }
      },
      state: () => ({ ...st }),
    };
  }

  const lightboxStage = document.getElementById('lightbox-stage');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxZoom = makeZoomer(lightboxStage, () => (lightbox.classList.contains('is-photo') ? lightboxImg : null), {
    // Toque fora da foto (sem zoom) fecha, como antes era o clique no fundo.
    onTap: ({ inside, zoomed }) => { if (!inside && !zoomed) closeLightbox(); },
  });

  // v63: legenda "Fulano viu essa foto Nx" no visualizador + contagem.
  let lightboxPhoto = null; // { id, sender } da foto aberta agora
  const lightboxViewsEl = document.createElement('div');
  lightboxViewsEl.id = 'lightbox-views';
  lightboxViewsEl.className = 'lightbox-views hidden';
  lightbox.appendChild(lightboxViewsEl);

  function knownPhotoViews(id) {
    const m = loadedMessages.find((x) => x.id === id);
    if (m && m.photoViews) return m.photoViews;
    return photoViewsCache.get(id) || [];
  }
  function renderLightboxViews() {
    const text = lightboxPhoto ? photoViewsText(lightboxPhoto.sender, knownPhotoViews(lightboxPhoto.id)) : '';
    lightboxViewsEl.textContent = text ? `👁 ${text}` : '';
    lightboxViewsEl.classList.toggle('hidden', !text);
  }
  function applyPhotoViews(id, photoViews) {
    photoViewsCache.set(id, photoViews || []);
    patchLoadedMessage(id, { photoViews });
    const row = messagesEl.querySelector(`.msg-row[data-id="${id}"]`);
    const body = row && row.querySelector('.msg-body');
    if (body) {
      const m = loadedMessages.find((x) => x.id === id);
      const old = body.querySelector(':scope > .photo-views');
      const fresh = m ? buildPhotoViews(m) : null;
      if (old && fresh) old.replaceWith(fresh);
      else if (old) old.remove();
      else if (fresh) body.appendChild(fresh);
    }
    if (lightboxPhoto && lightboxPhoto.id === id) renderLightboxViews();
  }
  async function countPhotoView(info) {
    if (!info || !info.id || !myName() || sameName(info.sender, myName())) return;
    try {
      const res = await fetch(api(`/api/messages/${info.id}/seen`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requesterName: myName() }),
      });
      if (!res.ok) return;
      const d = await res.json();
      if (d && Array.isArray(d.photoViews)) applyPhotoViews(info.id, d.photoViews);
    } catch (e) {
      // sem rede: essa abertura só não conta
    }
  }

  function openLightbox(kind, src, photoInfo) {
    lightboxPhoto = kind === 'image' && photoInfo && photoInfo.id ? photoInfo : null;
    renderLightboxViews();
    if (lightboxPhoto) countPhotoView(lightboxPhoto);
    lightboxZoom.reset();
    lightboxContent.innerHTML = '';
    if (kind === 'image') {
      lightbox.classList.add('is-photo');
      lightboxImg.removeAttribute('src');
      lightboxImg.src = src;
      lightboxStage.classList.remove('hidden');
    } else {
      lightbox.classList.remove('is-photo');
      lightboxStage.classList.add('hidden');
      lightboxImg.removeAttribute('src');
      const el = document.createElement('video');
      el.src = src;
      el.controls = true;
      el.playsInline = true;
      lightboxContent.appendChild(el);
    }
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    lightbox.classList.remove('hidden');
  }

  function closeLightbox() {
    lightboxPhoto = null;
    lightboxViewsEl.classList.add('hidden');
    lightbox.classList.add('hidden');
    lightboxZoom.reset();
    const vid = lightboxContent.querySelector('video');
    if (vid) { vid.pause(); vid.removeAttribute('src'); vid.load(); }
    lightboxContent.innerHTML = '';
  }

  lightboxClose.addEventListener('click', () => closeLightbox());
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox || e.target === lightboxContent) closeLightbox();
  });

  // Zoom da página desligado de vez (Safari/iOS): a foto tem o próprio. Uma
  // pinça começando numa foto do chat abre ela direto no visualizador.
  document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 2 || !lightbox.classList.contains('hidden')) return;
    const t = e.touches[0].target;
    const pic = t && t.closest ? t.closest('img[data-zoom]') : null;
    if (pic && pic.src) {
      const prow = pic.closest('.msg-row');
      const pm = prow ? loadedMessages.find((x) => x.id === prow.dataset.id) : null;
      openLightbox('image', pic.src, isCountablePhotoMsg(pm) ? { id: pm.id, sender: pm.sender } : null);
    }
  }, { passive: true });

  // ---- aba de mídia ----
  //
  // Grade de todas as fotos e vídeos da conversa. A regra que define o
  // desenho todo: a grade baixa SÓ miniaturas (~30KB), e só das que estão
  // perto da tela; o arquivo original (1-12MB) só é buscado no clique, no
  // lightbox. Sem isso, abrir a aba com 40 fotos baixaria centenas de MB.
  //
  // O painel é estado em memória, nunca URL - o api() no topo do arquivo
  // deriva o caminho da sala de location.pathname, então mexer na URL
  // quebraria todos os requests da página.

  const MEDIA_PAGE_SIZE = 120;

  let mediaItems = [];          // tudo que já foi carregado, mais novo → mais antigo
  let mediaCursor = null;       // id da última mensagem do lote (paginação)
  let mediaHasMore = true;
  let mediaLoadingPage = false;
  let mediaLoadedOnce = false;
  let mediaLastMonthKey = null; // pra não repetir o cabeçalho do mês
  let thumbObserver = null;
  let mediaPageObserver = null;

  function isMediaPanelOpen() {
    return !mediaPanel.classList.contains('hidden');
  }

  // Carrega a miniatura só quando o tile chega perto da tela. rootMargin
  // generoso (600px) pra imagem já estar pronta quando a pessoa rola até
  // ela, em vez de aparecer um quadrado cinza que preenche depois.
  function ensureThumbObserver() {
    if (thumbObserver) return thumbObserver;
    thumbObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const img = entry.target;
        thumbObserver.unobserve(img); // uma vez só: já tem src, acabou
        if (img.dataset.src) {
          img.src = img.dataset.src;
          delete img.dataset.src;
        }
      }
    }, { root: mediaScroll, rootMargin: '600px 0px' });
    return thumbObserver;
  }

  function ensureMediaPageObserver() {
    if (mediaPageObserver) return mediaPageObserver;
    mediaPageObserver = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) loadMediaPage();
    }, { root: mediaScroll, rootMargin: '400px 0px' });
    mediaPageObserver.observe(mediaSentinel);
    return mediaPageObserver;
  }

  function monthKeyOf(ts) {
    const d = new Date(ts);
    return `${d.getFullYear()}-${d.getMonth()}`;
  }

  function monthLabelOf(ts) {
    return new Date(ts).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  }

  const VIDEO_BADGE_SVG =
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5L8 5.5Z"/></svg>';

  // Mostrado no lugar da miniatura pro vídeo antigo, que não tem uma e
  // não pode ganhar sem baixar o arquivo inteiro.
  const VIDEO_PLACEHOLDER_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5 21 7.5v9L16 13.5"/></svg>';

  function buildMediaTile(item) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = `media-tile${isStarredByMe(item) ? ' is-starred' : ''}${item.prive ? ' is-prive' : ''}`;
    tile.dataset.id = item.id;
    // O tile é sempre quadrado (aspect-ratio no CSS) e a imagem é cortada
    // com object-fit: cover. Respeitar a proporção de cada mídia deixaria
    // as linhas irregulares - uma foto 4:3 do lado de um vídeo 16:9 - e é
    // por isso que toda galeria de verdade usa quadrado. Como o tamanho
    // não depende do arquivo, a grade também já nasce no lugar certo e
    // nunca reflui conforme as miniaturas chegam.

    // O que o tile carrega, em ordem de preferência:
    //   1. tem thumbId          -> a miniatura (~30KB). O caso normal.
    //   2. foto sem thumbId     -> o original. Pesado, mas renderiza, e é
    //      justamente o que alimenta o retrofit logo abaixo.
    //   3. vídeo sem thumbId    -> NADA. Um <img> apontando pra um .mp4
    //      baixa o arquivo inteiro (5MB medidos) e depois falha ao
    //      decodificar, mostrando um quadrado vazio - o desperdício exato
    //      que essa aba existe pra evitar. Fica só o placeholder com o
    //      ícone de vídeo; quem quiser ver, clica e abre no lightbox.
    const canPreview = item.thumbId || item.type === 'image';

    if (canPreview) {
      const img = document.createElement('img');
      img.decoding = 'async';
      img.alt = item.filename || (item.type === 'video' ? 'Vídeo' : 'Foto');
      // SEM src aqui: quem define é o IntersectionObserver, quando o tile
      // chega perto da tela.
      img.dataset.src = api(`/api/media/${item.thumbId || item.mediaId}`);
      img.addEventListener('load', () => {
        img.classList.add('is-loaded');
        if (!item.thumbId) queueThumbBackfill(item, img);
      });
      tile.appendChild(img);
      ensureThumbObserver().observe(img);
    } else {
      const ph = document.createElement('span');
      ph.className = 'media-tile-placeholder';
      ph.innerHTML = VIDEO_PLACEHOLDER_SVG;
      tile.appendChild(ph);
    }

    if (item.type === 'video') {
      const badge = document.createElement('span');
      badge.className = 'media-tile-badge';
      badge.innerHTML = VIDEO_BADGE_SVG;
      tile.appendChild(badge);
    }

    // O ÚNICO ponto em que o arquivo cheio é baixado.
    tile.addEventListener('click', () => {
      if (item.type !== 'video' && item.photoViews && !photoViewsCache.has(item.id)) photoViewsCache.set(item.id, item.photoViews);
      openLightbox(item.type === 'video' ? 'video' : 'image', api(`/api/media/${item.mediaId}`),
        item.type === 'video' || item.gif || item.mimeType === 'image/gif' ? null : { id: item.id, sender: item.sender });
    });

    return tile;
  }

  // Retrofit da mídia antiga: o tile carregou o original, então a imagem
  // já está decodificada aqui no cliente - desenha no canvas e manda a
  // miniatura pro servidor guardar. Uma por vez, pra não competir com o
  // resto da grade por conexão, e silencioso: se falhar, o tile só
  // continua no caminho pesado na próxima abertura.
  const thumbBackfillQueue = [];
  let thumbBackfillRunning = false;

  function queueThumbBackfill(item, img) {
    if (item.thumbId || item.type !== 'image') return; // vídeo: ver nota abaixo
    thumbBackfillQueue.push({ item, img });
    runThumbBackfill();
  }

  async function runThumbBackfill() {
    if (thumbBackfillRunning) return;
    thumbBackfillRunning = true;
    try {
      while (thumbBackfillQueue.length) {
        const { item, img } = thumbBackfillQueue.shift();
        try {
          const w = img.naturalWidth;
          const h = img.naturalHeight;
          if (!w || !h) continue;
          const blob = await drawThumb(img, w, h);
          if (!blob) continue;
          const form = new FormData();
          form.append('thumb', blob, 'thumb.jpg');
          const res = await fetch(api(`/api/media/${item.mediaId}/thumb`), {
            method: 'POST',
            body: form,
          });
          if (!res.ok) continue;
          const out = await res.json();
          if (out && out.thumbId) item.thumbId = out.thumbId;
        } catch (e) {
          // silencioso de propósito - é otimização, não funcionalidade
        }
      }
    } finally {
      thumbBackfillRunning = false;
    }
  }
  // Nota: vídeo antigo não entra no retrofit. Pegar um frame exigiria
  // baixar o arquivo inteiro num <video> escondido só pra isso, e sem
  // suporte a Range no servidor seriam megabytes por tile - o oposto do
  // objetivo. Vídeo enviado a partir de agora já sobe com miniatura.

  function appendMediaItems(items) {
    const frag = document.createDocumentFragment();
    for (const item of items) {
      const key = monthKeyOf(item.ts);
      if (key !== mediaLastMonthKey) {
        mediaLastMonthKey = key;
        const head = document.createElement('div');
        head.className = 'media-month';
        head.dataset.key = key;
        head.textContent = monthLabelOf(item.ts);
        frag.appendChild(head);
      }
      frag.appendChild(buildMediaTile(item));
    }
    mediaGrid.appendChild(frag);
    tidyMediaMonths();
  }

  // Mês em que tudo virou privê: some o cabeçalho junto (os tiles continuam na
  // grade, só escondidos pelo CSS, pra voltar pro lugar certo se desmarcar).
  function tidyMediaMonths() {
    let head = null;
    let any = false;
    const close = () => { if (head) head.classList.toggle('hidden', !any); };
    for (const el of mediaGrid.children) {
      if (el.classList.contains('media-month')) {
        close();
        head = el;
        any = false;
      } else if (!el.classList.contains('is-prive')) any = true;
    }
    close();
  }

  // ---- álbum Privê (v68) ----
  //
  // As privê saem da grade geral e moram aqui, nítidas. A lista vem inteira de
  // /api/prive (só metadados); os tiles já montados são reaproveitados, senão
  // cada mudança rebaixaria todas as miniaturas (/api/media é no-store).
  const mediaTabAll = document.getElementById('media-tab-all');
  const mediaTabPrive = document.getElementById('media-tab-prive');
  const mediaEmptyText = document.getElementById('media-empty-text');
  let mediaAlbum = 'all';      // 'all' | 'prive'
  let priveItems = [];
  let priveStale = true;       // precisa buscar de novo na próxima abertura
  let priveLoadSeq = 0;
  let priveLoaded = false;

  function renderPriveGrid() {
    const tiles = new Map([...priveGrid.querySelectorAll('.media-tile')].map((t) => [t.dataset.id, t]));
    const frag = document.createDocumentFragment();
    let last = null;
    for (const item of priveItems) {
      const key = monthKeyOf(item.ts);
      if (key !== last) {
        last = key;
        const head = document.createElement('div');
        head.className = 'media-month';
        head.textContent = monthLabelOf(item.ts);
        frag.appendChild(head);
      }
      const tile = tiles.get(item.id) || buildMediaTile(item);
      tile.classList.toggle('is-starred', isStarredByMe(item));
      frag.appendChild(tile);
    }
    priveGrid.replaceChildren(frag);
    updateMediaCount();
  }

  async function loadPriveAlbum() {
    const seq = ++priveLoadSeq;
    priveStale = false;
    if (!priveLoaded) mediaLoading.classList.remove('hidden');
    updateMediaCount();
    try {
      const res = await fetch(api('/api/prive'));
      if (!res.ok) throw new Error('prive failed');
      const data = await res.json();
      if (seq !== priveLoadSeq) return; // uma busca mais nova já saiu
      priveItems = data.items || [];
      priveLoaded = true;
    } catch (e) {
      if (seq !== priveLoadSeq) return;
      priveStale = true;
      toast('Não foi possível carregar o álbum Privê.');
    }
    if (mediaAlbum === 'prive') mediaLoading.classList.add('hidden');
    renderPriveGrid();
  }

  // Algo mudou no álbum: recarrega se ele está na tela, senão na próxima vez.
  function touchPriveAlbum() {
    priveStale = true;
    if (mediaAlbum === 'prive' && isMediaPanelOpen()) loadPriveAlbum();
  }

  function resetPriveAlbum() {
    priveItems = [];
    priveLoaded = false;
    priveLoadSeq += 1;
    priveGrid.replaceChildren();
    touchPriveAlbum();
  }

  function setMediaAlbum(album) {
    if (mediaAlbum === album) return;
    mediaAlbum = album;
    const prive = album === 'prive';
    mediaTabAll.classList.toggle('is-active', !prive);
    mediaTabPrive.classList.toggle('is-active', prive);
    mediaTabAll.setAttribute('aria-selected', String(!prive));
    mediaTabPrive.setAttribute('aria-selected', String(prive));
    mediaGrid.classList.toggle('hidden', prive);
    mediaSentinel.classList.toggle('hidden', prive); // senão a grade geral paginaria por trás
    priveGrid.classList.toggle('hidden', !prive);
    mediaLoading.classList.toggle('hidden', prive || !mediaLoadingPage);
    mediaEmptyText.replaceChildren(
      prive ? 'Nenhuma foto privê ainda.' : 'Nenhuma foto ou vídeo ainda.',
      document.createElement('br'),
      prive ? 'Segure uma foto ou vídeo e toque em “Marcar como privê”.' : 'O que vocês mandarem aparece aqui.',
    );
    mediaScroll.scrollTop = 0;
    if (prive && priveStale) loadPriveAlbum();
    updateMediaCount();
  }
  mediaTabAll.addEventListener('click', () => setMediaAlbum('all'));
  mediaTabPrive.addEventListener('click', () => setMediaAlbum('prive'));

  function updateMediaCount() {
    if (mediaAlbum === 'prive') {
      mediaCount.textContent = priveItems.length ? String(priveItems.length) : '';
      mediaEmpty.classList.toggle('hidden', priveItems.length > 0 || !priveLoaded);
      return;
    }
    const shown = mediaItems.filter((it) => !it.prive).length;
    mediaCount.textContent = shown
      ? `${shown}${mediaHasMore ? '+' : ''}`
      : '';
    mediaEmpty.classList.toggle('hidden', shown > 0 || mediaHasMore || mediaLoadingPage || !mediaLoadedOnce);
  }

  async function loadMediaPage() {
    if (mediaLoadingPage || !mediaHasMore) return;
    mediaLoadingPage = true;
    if (mediaAlbum === 'all') mediaLoading.classList.remove('hidden');
    try {
      const qs = `limit=${MEDIA_PAGE_SIZE}${mediaCursor ? `&before=${encodeURIComponent(mediaCursor)}` : ''}`;
      const res = await fetch(api(`/api/media-list?${qs}`));
      if (!res.ok) throw new Error('media list failed');
      const data = await res.json();
      const items = data.items || [];
      mediaHasMore = !!data.hasMore;
      if (items.length) {
        mediaCursor = items[items.length - 1].id;
        mediaItems = mediaItems.concat(items);
        appendMediaItems(items);
      }
      mediaLoadedOnce = true;
    } catch (e) {
      mediaHasMore = false;
      mediaLoadedOnce = true;
    } finally {
      mediaLoadingPage = false;
      if (mediaAlbum === 'all') mediaLoading.classList.add('hidden');
      updateMediaCount();
    }
    // A primeira página pode não encher a tela (ou pode ter vindo vazia
    // porque o lote só tinha texto): se o sentinela ainda está visível,
    // o observer não dispara de novo sozinho, então puxa a próxima aqui.
    if (mediaHasMore && !mediaLoadingPage && isMediaPanelOpen() && mediaAlbum === 'all'
        && mediaScroll.scrollHeight <= mediaScroll.clientHeight) {
      loadMediaPage();
    }
  }

  function resetMediaPanel() {
    if (activeMenuMode === 'media') closeMessageMenu();
    mediaGrid.innerHTML = '';
    mediaItems = [];
    mediaCursor = null;
    mediaHasMore = true;
    mediaLoadedOnce = false;
    mediaLastMonthKey = null;
    thumbBackfillQueue.length = 0;
    resetPriveAlbum();
    updateMediaCount();
    // Se a aba estava aberta na hora (conversa limpa pela outra pessoa),
    // recarrega na hora - senão ficaria uma grade vazia sem nem o aviso de
    // "nenhuma foto ainda", esperando um fechar/abrir pra se resolver.
    if (isMediaPanelOpen()) loadMediaPage();
  }

  function openMediaPanel() {
    setMediaAlbum('all'); // o álbum Privê só aparece quando alguém toca nele
    mediaPanel.classList.remove('hidden');
    ensureMediaPageObserver();
    // A grade fica montada entre aberturas de propósito: /api/media
    // responde com no-store, então destruir e recriar os <img> significaria
    // rebaixar todas as miniaturas toda vez que a aba fosse reaberta.
    if (!mediaLoadedOnce) loadMediaPage();
  }

  function closeMediaPanel() {
    mediaPanel.classList.add('hidden');
  }

  mediaBtn.addEventListener('click', openMediaPanel);
  mediaBack.addEventListener('click', closeMediaPanel);

  // Escape fecha o de cima primeiro: menu de contexto, lightbox, painel. O
  // menu já se fecha sozinho pelo onMenuKey dele; o early-return aqui é pra
  // esse Escape não fechar o painel JUNTO, no mesmo toque.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (ephemeralView) { ephemeralView.finish(); return; }
    if (camOpen) { camEscape(); return; }
    if (activeMenuMsgId !== null) return;
    if (cameraMenuCtl.isOpen() || plusMenuCtl.isOpen()) return;
    if (isEmojiSheetOpen()) {
      closeEmojiSheet();
    } else if (!lightbox.classList.contains('hidden')) {
      closeLightbox();
    } else if (isMediaPanelOpen()) {
      closeMediaPanel();
    } else if (isFavPanelOpen()) {
      closeFavPanel();
    } else if (isWaPanelOpen()) {
      closeWaPanel();
    } else if (isTrayOpen()) {
      closeTray();
    }
  });

  // Mídia nova chegando pelo SSE entra no topo da grade (que é a posição
  // mais recente), sem refazer a página inteira.
  function addMediaItemToTop(m) {
    if (!mediaLoadedOnce) return; // ainda não carregou nada; vai vir na 1ª página
    if (m.type !== 'image' && m.type !== 'video') return;
    if (m.ephemeral || m.deleted || !m.mediaId) return;
    if (mediaItems.some((it) => it.id === m.id)) return;

    const item = {
      id: m.id, type: m.type, mediaId: m.mediaId, thumbId: m.thumbId,
      width: m.width, height: m.height, sender: m.sender, ts: m.ts,
      filename: m.filename, starredBy: m.starredBy, prive: m.prive,
    };
    mediaItems.unshift(item);

    const tile = buildMediaTile(item);
    const key = monthKeyOf(item.ts);
    const firstHead = mediaGrid.querySelector('.media-month');
    // Mês diferente do primeiro cabeçalho (ou grade vazia) → cabeçalho novo
    // na frente. Mesmo mês → o tile só entra depois do cabeçalho que já existe.
    if (!firstHead || firstHead.dataset.key !== key) {
      const head = document.createElement('div');
      head.className = 'media-month';
      head.dataset.key = key;
      head.textContent = monthLabelOf(item.ts);
      mediaGrid.prepend(tile);
      mediaGrid.prepend(head);
      if (!firstHead) mediaLastMonthKey = key;
    } else {
      firstHead.after(tile);
    }
    tidyMediaMonths();
    updateMediaCount();
  }

  function removeMediaItem(id) {
    if (priveItems.some((it) => it.id === id)) {
      if (activeMenuMsgId === id) closeMessageMenu();
      priveItems = priveItems.filter((it) => it.id !== id);
      renderPriveGrid();
    }
    const i = mediaItems.findIndex((it) => it.id === id);
    if (i === -1) return;
    // Menu aberto em cima do tile que a outra pessoa acabou de apagar: fecha
    // antes de tirar o tile do DOM (mesma guarda de applyDeletedPlaceholder).
    if (activeMenuMsgId === id) closeMessageMenu();
    mediaItems.splice(i, 1);
    const tile = mediaGrid.querySelector(`.media-tile[data-id="${id}"]`);
    if (tile) tile.remove();
    tidyMediaMonths();
    updateMediaCount();
  }

  function scrollToBottom() {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  // Media (img/video/audio) inside newly rendered bubbles loads asynchronously,
  // so the container's real height isn't known right after the synchronous
  // render. Nudge the scroll position down again as things settle so we
  // reliably land on the very last message instead of stopping wherever the
  // layout happened to be at that instant.
  // opts.pin: cola a base de forma mais teimosa por ~0,8s (ou até a pessoa
  // tocar/rolar), ignorando o isNearBottom(). Usado só na carga inicial - aí
  // a pessoa quer a última mensagem, e mídia antiga sem width/height salvos
  // reflui depois do render e empurra a base pra longe justo quando o
  // isNearBottom() passa a dar false, deixando a abertura "quase no fim".
  function scrollToBottomWhenReady(opts) {
    const pin = !!(opts && opts.pin);
    scrollToBottom();
    requestAnimationFrame(() => {
      scrollToBottom();
      requestAnimationFrame(scrollToBottom);
    });
    if (pin) {
      let cancelled = false;
      const cancel = () => {
        cancelled = true;
        messagesEl.removeEventListener('wheel', cancel);
        messagesEl.removeEventListener('touchstart', cancel);
        messagesEl.removeEventListener('keydown', cancel);
      };
      messagesEl.addEventListener('wheel', cancel, { once: true, passive: true });
      messagesEl.addEventListener('touchstart', cancel, { once: true, passive: true });
      messagesEl.addEventListener('keydown', cancel, { once: true });
      const start = Date.now();
      const tick = () => {
        if (cancelled) return;
        scrollToBottom();
        if (Date.now() - start < 800) setTimeout(tick, 55);
        else cancel();
      };
      setTimeout(tick, 55);
    }
    // Media that already has width/height reserved (see readMediaMeta/
    // renderMessage) doesn't reflow when it finishes loading, so most of
    // these listeners now simply never fire in practice. They're still
    // useful as a fallback for older messages sent before this feature
    // existed (no stored dimensions) and for a handful of edge cases (a
    // slow/odd decode). What changed: instead of one hard, instant
    // scrollTop=scrollHeight PER media element - which is what produced the
    // flicker/"snaps to the top and back" effect when several photos/videos
    // finished loading close together - every load now just requests a
    // single batched correction on the next frame, and that correction only
    // actually moves the scroll position if we were still following the
    // bottom at that moment (isNearBottom()), so it never yanks someone who
    // has since scrolled up to read something else.
    let correctionQueued = false;
    function queueScrollCorrection() {
      if (correctionQueued) return;
      correctionQueued = true;
      requestAnimationFrame(() => {
        correctionQueued = false;
        if (isNearBottom()) scrollToBottom();
      });
    }
    messagesEl.querySelectorAll('img, video, audio').forEach((el) => {
      const ready = el.tagName === 'IMG' ? el.complete : el.readyState >= 1;
      if (ready) return;
      const evt = el.tagName === 'IMG' ? 'load' : 'loadedmetadata';
      el.addEventListener(evt, queueScrollCorrection, { once: true });
      el.addEventListener('error', queueScrollCorrection, { once: true });
    });
    // The media-load listeners above fire later (once images decode), so
    // give the floating button a beat to re-check before settling.
    setTimeout(updateScrollBtn, 400);
  }

  function isNearBottom() {
    return messagesEl.scrollHeight - messagesEl.scrollTop - messagesEl.clientHeight < 80;
  }

  // Floating "go to last messages" button: a manual fallback for whenever
  // the automatic scroll doesn't land exactly at the bottom (slow network,
  // a browser that fires load events late, etc.) or for whenever someone
  // has scrolled up to read older messages on purpose.
  function updateScrollBtn() {
    scrollBottomBtn.classList.toggle('hidden', isNearBottom());
  }
  messagesEl.addEventListener('scroll', updateScrollBtn);
  // Rolou pra cima, perto do topo, e ainda há histórico → puxa o lote anterior.
  // Só depois que a carga inicial assentou (messagesReady) e desde que a pessoa
  // NÃO esteja colada na base - a abertura sempre termina colada na base, e a
  // reflow do spinner/imagens durante o primeiro paint não deve disparar isso.
  messagesEl.addEventListener('scroll', () => {
    if (!messagesReady || loadingOlder || !hasMoreOlder) return;
    if (isNearBottom()) return;
    if (messagesEl.scrollTop < 300) loadOlderMessages();
  });
  scrollBottomBtn.addEventListener('click', () => {
    messagesEl.scrollTo({ top: messagesEl.scrollHeight, behavior: 'smooth' });
  });

  // Keyboard-aware scroll: --app-height (set by setAppHeight, top of file)
  // shrinks .screen/.messages the instant the on-screen keyboard opens, but
  // #messages' scrollTop doesn't move on its own - the same scrollTop now
  // sits farther from the (smaller) bottom, so the message someone was
  // reading can end up hidden behind the keyboard. This listener owns
  // setAppHeight() for the resize case specifically so it can check
  // isNearBottom() against the PRE-resize layout, then re-clamp scroll
  // afterwards if that check said "yes, keep following the bottom".
  // It also guards against iOS occasionally nudging the whole page (not
  // just the visual viewport) when a field gets focus - since every
  // scrollable area here is meant to be #messages, never the document.
  function syncViewportHeight() {
    const stickToBottom = isNearBottom();
    setAppHeight();
    updateMediaMaxWidth();
    requestAnimationFrame(() => {
      if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0);
      if (stickToBottom) messagesEl.scrollTop = messagesEl.scrollHeight;
    });
  }

  // Percentage max-width on .bubble img/.bubble-media-wrap can't resolve
  // reliably (the ancestor chain down to .msg-body never has a definite
  // width of its own - see the comment above .bubble img in style.css).
  // Mirror .msg-row's own 78% cap (style.css ~line 386) as an absolute px
  // value instead, kept live via --media-max-w so every bubble picks it up
  // automatically, including ones already rendered.
  function updateMediaMaxWidth() {
    const cs = getComputedStyle(messagesEl);
    const padL = parseFloat(cs.paddingLeft) || 0;
    const padR = parseFloat(cs.paddingRight) || 0;
    const rowW = (messagesEl.clientWidth - padL - padR) * 0.78; // keep in sync with .msg-row's max-width:78%
    // Just avatar(26)+.msg-line gap(8), shared conservatively for both sides -
    // NOT .bubble's own padding too: media bubbles render edge-to-edge now
    // (see .bubble-media-wrap in style.css), so there's no padding of theirs
    // left to reserve room for.
    const reserve = 34;
    const maxW = Math.max(120, Math.floor(rowW - reserve));
    messagesEl.style.setProperty('--media-max-w', `${maxW}px`);
    // reserveMediaBox's placeholder box (see its own comment) was computed
    // against whatever --media-max-w was at render time - refresh it for
    // anything still waiting on its real size, so a keyboard open/close
    // mid-download doesn't leave the placeholder sized for the old
    // viewport. Loaded media doesn't need this: it's already back to plain
    // CSS sizing, which already tracks --media-max-w live on its own.
    messagesEl.querySelectorAll('.bubble img, .bubble video').forEach((el) => {
      const loaded = el.tagName === 'IMG' ? el.complete : el.readyState >= 1;
      if (loaded) return;
      const w = parseInt(el.getAttribute('width'), 10);
      const h = parseInt(el.getAttribute('height'), 10);
      if (w && h) reserveMediaBox(el, w, h);
    });
  }

  const MEDIA_MAX_H = 320; // keep in sync with .bubble img/video's max-height in style.css

  // See the call sites in buildBubbleContent for why this exists: .bubble
  // has no width of its own (it hugs its content), and a replaced element
  // sized only via CSS aspect-ratio contributes ~0 to that shrink-to-fit
  // measurement until the browser actually knows the file's real
  // dimensions - so without this, the whole bubble collapses to just its
  // padding until the image/video has downloaded enough to report a
  // natural size. Sets an explicit width/height up front, using the exact
  // same contain-within-max-width/max-height math the browser itself
  // applies once loaded (mirrors CSS2.1 10.4's replaced-element sizing:
  // clamp to max-width first, then re-clamp to max-height from there),
  // so there's never a mismatch to visibly snap into once it does.
  // Released back to width:auto/height:auto (+ aspect-ratio, + the real
  // natural size the browser now has) the moment the file actually loads,
  // so live resizing via --media-max-w keeps working exactly as before
  // this existed.
  // Mídia que chegou com largura/altura erradas (fotos do cofre medidas sem
  // a rotação do EXIF: foto em pé com caixa deitada, ou o contrário). Quando
  // o arquivo carrega, o navegador sabe o tamanho real já girado - se a
  // proporção não bate com a que veio na mensagem, vale a real.
  function fixMediaRatio(el, nw, nh) {
    if (!nw || !nh) return;
    const aw = parseInt(el.getAttribute('width'), 10);
    const ah = parseInt(el.getAttribute('height'), 10);
    if (aw && ah && Math.abs(nw / nh - aw / ah) / (aw / ah) < 0.02) return;
    el.width = nw;
    el.height = nh;
    el.style.aspectRatio = `${nw} / ${nh}`;
  }

  function reserveMediaBox(el, width, height) {
    const cs = getComputedStyle(messagesEl);
    const maxW = parseFloat(cs.getPropertyValue('--media-max-w')) || 260;
    let w = width;
    let h = height;
    if (w > maxW) { h = h * (maxW / w); w = maxW; }
    if (h > MEDIA_MAX_H) { w = w * (MEDIA_MAX_H / h); h = MEDIA_MAX_H; }
    el.style.width = `${Math.round(w)}px`;
    el.style.height = `${Math.round(h)}px`;
    const release = () => { el.style.width = ''; el.style.height = ''; };
    el.addEventListener(el.tagName === 'VIDEO' ? 'loadedmetadata' : 'load', release, { once: true });
    el.addEventListener('error', release, { once: true });
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncViewportHeight);
    // iOS also fires 'scroll' on visualViewport (not just 'resize') when
    // the keyboard shifts the layout viewport on focus - same fix applies.
    window.visualViewport.addEventListener('scroll', () => {
      if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0);
    });
  }
  // Belt-and-suspenders for the rotation case: visualViewport's own resize
  // usually covers it, but Safari has historically fired it a beat late on
  // orientationchange, so re-check shortly after too - reusing the same
  // stick-to-bottom + scroll-drift logic, not just the raw height, since a
  // rotation with the keyboard already open is the shortest viewport this
  // app ever renders at and needs the same protection.
  window.addEventListener('orientationchange', () => setTimeout(syncViewportHeight, 60));

  async function loadMessages() {
    initialLoading = true;
    messagesReady = false;
    loadingState.classList.remove('hidden');
    emptyState.classList.add('hidden');
    try {
      const res = await fetch(api(`/api/messages?limit=${PAGE_SIZE}`));
      if (res.status === 401) sessionGone();
      if (!res.ok) return;
      const { messages, hasMore } = await res.json();
      resetMessagesView();
      loadedMessages = messages.slice();
      hasMoreOlder = !!hasMore;
      messages.forEach(renderMessage);
      scrollToBottomWhenReady({ pin: true });
      updateScrollBtn();
      // Libera a paginação por scroll só depois que o layout inicial assentou.
      requestAnimationFrame(() => requestAnimationFrame(() => { messagesReady = true; }));
    } finally {
      initialLoading = false;
      loadingState.classList.add('hidden');
      updateEmptyState();
    }
  }

  // Primeira .msg-row pelo menos parcialmente visível - a âncora usada pra
  // manter a posição de leitura estável quando a lista é re-renderizada.
  function firstVisibleRow() {
    const top = messagesEl.getBoundingClientRect().top;
    const rows = messagesEl.querySelectorAll('.msg-row');
    for (const r of rows) {
      if (r.getBoundingClientRect().bottom > top + 1) return r;
    }
    return rows[rows.length - 1] || null;
  }

  // Redesenha a lista inteira a partir de loadedMessages (ver comentário na
  // declaração de loadedMessages) preservando a posição de leitura: ancora na
  // primeira mensagem visível, mede onde ela está na viewport antes, e depois
  // do re-render corrige o scroll pra ela voltar exatamente pro mesmo lugar -
  // robusto mesmo se o conteúdo sofrer reflow. Usado ao paginar pra trás e ao
  // trocar de nome (que muda de que lado cada bolha fica).
  function rerenderLoadedMessages() {
    const anchor = firstVisibleRow();
    const anchorId = anchor && anchor.dataset.id;
    const anchorTop = anchor ? anchor.getBoundingClientRect().top : 0;

    clearRenderedRows();
    loadedMessages.forEach(renderMessage);

    const newAnchor = anchorId
      ? messagesEl.querySelector(`.msg-row[data-id="${anchorId}"]`)
      : null;
    // Assinala o scroll em absoluto (zera → mede a âncora nessa base → posiciona)
    // em vez de "+=", pra não depender de onde o navegador deixou o scrollTop
    // depois do teardown/re-render nem do scroll-anchoring dele.
    const reanchor = () => {
      if (!newAnchor) return;
      messagesEl.scrollTop = 0;
      messagesEl.scrollTop = newAnchor.getBoundingClientRect().top - anchorTop;
    };
    reanchor();
    updateScrollBtn();
    updateEmptyState();
    if (!newAnchor) return;

    // Every row just got recreated, so all their media elements are fresh
    // <img>/<video> nodes that haven't loaded/decoded yet - anything the
    // reanchor() above just lined up against can still reflow as each one
    // settles (most visibly for legacy messages with no stored width/height
    // to reserve space with). Same load/error + rAF-batched-correction
    // pattern as scrollToBottomWhenReady's queueScrollCorrection, but
    // re-running THIS anchor correction instead of scrolling to bottom -
    // and cancelled the moment the person actually scrolls/touches/types,
    // so it never fights someone reading.
    let cancelled = false;
    const cancel = () => {
      cancelled = true;
      messagesEl.removeEventListener('wheel', cancel);
      messagesEl.removeEventListener('touchstart', cancel);
      messagesEl.removeEventListener('keydown', cancel);
    };
    messagesEl.addEventListener('wheel', cancel, { once: true, passive: true });
    messagesEl.addEventListener('touchstart', cancel, { once: true, passive: true });
    messagesEl.addEventListener('keydown', cancel, { once: true });

    let correctionQueued = false;
    function queueReanchor() {
      if (cancelled || correctionQueued) return;
      correctionQueued = true;
      requestAnimationFrame(() => {
        correctionQueued = false;
        if (!cancelled) reanchor();
      });
    }
    messagesEl.querySelectorAll('img, video, audio').forEach((el) => {
      const ready = el.tagName === 'IMG' ? el.complete : el.readyState >= 1;
      if (ready) return;
      const evt = el.tagName === 'IMG' ? 'load' : 'loadedmetadata';
      el.addEventListener(evt, queueReanchor, { once: true });
      el.addEventListener('error', queueReanchor, { once: true });
    });
    setTimeout(cancel, 800); // matches scrollToBottomWhenReady's own settle window
  }

  // Busca o lote imediatamente anterior ao que já está carregado e redesenha a
  // lista com ele na frente.
  async function loadOlderMessages() {
    if (loadingOlder || !hasMoreOlder || !loadedMessages.length) return;
    loadingOlder = true;
    loadingOlderEl.classList.remove('hidden');
    let older, hasMore;
    try {
      const before = loadedMessages[0].id;
      const res = await fetch(api(`/api/messages?limit=${PAGE_SIZE}&before=${encodeURIComponent(before)}`));
      if (!res.ok) return;
      ({ messages: older, hasMore } = await res.json());
    } finally {
      loadingOlderEl.classList.add('hidden');
      loadingOlder = false;
    }
    if (!older || !older.length) {
      hasMoreOlder = false;
      return;
    }
    // A âncora é medida dentro de rerenderLoadedMessages, antes de ele mexer
    // no DOM - o array já ter crescido aqui em cima não interfere.
    loadedMessages = older.concat(loadedMessages);
    hasMoreOlder = !!hasMore;
    rerenderLoadedMessages();
  }

  // Aplica uma alteração ao item correspondente em loadedMessages (a lista
  // autoritativa), pra que um re-render disparado por loadOlderMessages não
  // reverta patches que só tinham sido aplicados no DOM (apagada, preview de
  // link, visualização única aberta).
  function patchLoadedMessage(id, patch) {
    const m = loadedMessages.find((x) => x.id === id);
    if (m) Object.assign(m, patch);
  }

  // reconnect: refaz só a conexão, sem repetir o aviso de "já está online"
  // nem contar como a pessoa ter mexido na tela.
  function connectStream(reconnect) {
    if (es) es.close();
    clearTimeout(streamRetryTimer);
    if (!reconnect) announcedPresenceOnEntry = false;
    const presenceQs = `cid=${PRESENCE_CID}&device=${encodeURIComponent(DEVICE_LABEL)}&state=${currentPresenceState()}`;
    const src = new EventSource(api(`/api/stream?name=${encodeURIComponent(presenceName())}&${presenceQs}`));
    es = src;
    streamSeenAt = Date.now();
    const on = (name, fn) => src.addEventListener(name, (evt) => {
      if (es !== src) return;
      streamSeenAt = Date.now();
      if (name.startsWith('message') || name === 'cleared') streamSeq += 1;
      fn(evt);
    });
    if (!presenceActive) startPresence();
    // (Re)conectou: manda o estado de agora e busca o que passou enquanto a
    // conexão estava fora - o servidor não repete os eventos perdidos.
    on('open', () => {
      streamFails = 0;
      beatPresence();
      syncMessages();
      flushOutbox();
    });
    on('ping', () => {});
    // Snapshot sent once, right when this tab connects: who was ALREADY in
    // the room before I joined. This - and only this - is what triggers the
    // entry toast; later joins/leaves just update the header dot silently.
    on('presence-init', (evt) => {
      applyPresence(JSON.parse(evt.data));
      const others = presenceOthers(presenceSnap).filter((p) => p.state === 'online');
      if (others.length && !announcedPresenceOnEntry) {
        toast(`${others[0].name} já está online agora.`);
      }
      announcedPresenceOnEntry = true;
    });
    on('presence', (evt) => {
      applyPresence(JSON.parse(evt.data));
    });
    on('message-edited', (evt) => {
      const { id, text, editedAt, edits } = JSON.parse(evt.data);
      patchLoadedMessage(id, { text, editedAt, edits, linkPreview: undefined });
      applyEdit(id, text);
      if (editHistoryOpenId === id) renderEditHistory(id);
    });
    on('message-updated', (evt) => {
      const { id, linkPreview } = JSON.parse(evt.data);
      patchLoadedMessage(id, { linkPreview });
      applyLinkPreview(id, linkPreview);
    });
    on('message-reacted', (evt) => {
      const { id, reactions } = JSON.parse(evt.data);
      patchLoadedMessage(id, { reactions });
      applyReactions(id, reactions);
    });
    on('message-starred', (evt) => {
      const { id, starredBy } = JSON.parse(evt.data);
      patchLoadedMessage(id, { starredBy });
      applyStar(id, starredBy);
    });
    on('message-prive', (evt) => {
      const { id, prive } = JSON.parse(evt.data);
      applyPrive(id, prive || undefined);
    });
    on('message-photo-viewed', (evt) => {
      const { id, photoViews } = JSON.parse(evt.data);
      applyPhotoViews(id, photoViews);
    });
    // v63: o outro desenhou o coração - toca aqui também (se a tela estiver
    // aberta; aba escondida não tem quem veja).
    on('heart-fx', (evt) => {
      const d = JSON.parse(evt.data);
      if (!heartEnabled || !d || sameName(d.by, myName()) || document.visibilityState !== 'visible') return;
      playHeartFx();
      toast(`${d.by} desenhou um coração 💗`);
    });
    on('heart-changed', (evt) => {
      try {
        const d = JSON.parse(evt.data);
        if (heartEnabled) applyHeartConfig({ photo: d.photo || null });
      } catch (e) { /* ignora */ }
    });
    on('stickers-changed', () => {
      refreshLibrary();
    });
    on('game-awards-changed', () => {
      loadGameAwards();
    });
    on('typing', (evt) => {
      const { name } = JSON.parse(evt.data);
      if (name && !sameName(name, myName())) showTyping(name);
    });
    on('message', (evt) => receiveMessage(JSON.parse(evt.data), { animate: true }));
    on('cleared', () => {
      closeEphemeralViewer();
      resetMessagesView();
      resetMediaPanel();
      resetFavPanel();
    });
    on('message-deleted', (evt) => {
      const { id, expiredEphemeral, deletedBy } = JSON.parse(evt.data);
      patchLoadedMessage(id, {
        deleted: true, deletedBy, expiredEphemeral: !!expiredEphemeral, starredBy: undefined, reactions: undefined,
      });
      applyDeletedPlaceholder(id, expiredEphemeral, deletedBy);
      removeMediaItem(id);
      removeFavItem(id);
    });
    // The other person opened a view-once photo/video I sent - just a
    // label update (locked → "Aberto"); the media itself never reaches
    // this client, only whoever actually called .../view gets it.
    on('message-viewed', (evt) => {
      const { id, viewedAt } = JSON.parse(evt.data);
      applyViewed(id, viewedAt || Date.now());
    });
    // Queda de rede: o navegador tenta de novo sozinho. Resposta de erro (502
    // do túnel, 401 depois de um reinício): ele DESISTE de vez, e aí é com a
    // gente - era isso que deixava a conversa parada até recarregar.
    src.onerror = () => {
      if (es === src && src.readyState === EventSource.CLOSED) scheduleStreamRetry();
    };
  }

  function scheduleStreamRetry() {
    clearTimeout(streamRetryTimer);
    const wait = Math.min(15000, 1000 * 2 ** Math.min(streamFails, 4));
    streamFails += 1;
    streamRetryTimer = setTimeout(async () => {
      if (!presenceActive || (await sessionGone()) || !presenceActive) return;
      connectStream(true);
    }, wait);
  }

  // Conexão "aberta" mas sem nenhum sinal há tempo demais (o iPhone congela a
  // aba e, quando volta, ela não percebe que a conexão morreu).
  function checkStreamAlive() {
    if (!presenceActive || document.visibilityState !== 'visible') return;
    if (Date.now() - streamSeenAt > STREAM_STALE_MS) connectStream(true);
  }

  // Voltou pra tela ou a internet voltou: não espera o relógio.
  function resumeChat() {
    if (!presenceActive || document.visibilityState !== 'visible') return;
    if (!es || es.readyState !== EventSource.OPEN || Date.now() - streamSeenAt > 20000) connectStream(true);
    syncMessages();
    flushOutbox();
  }
  document.addEventListener('visibilitychange', resumeChat);
  window.addEventListener('pageshow', resumeChat);
  window.addEventListener('online', resumeChat);

  // Um 401 só vira "entre de novo" depois de confirmado em /api/me. Devolve
  // true se a sessão acabou mesmo (o servidor reiniciou: as sessões só existem
  // na memória dele).
  function sessionGone() {
    if (!sessionCheck) {
      sessionCheck = (async () => {
        try {
          const res = await fetch(api('/api/me'));
          if (!res.ok) return false;
          const { authenticated } = await res.json();
          if (authenticated) return false;
          if (presenceActive) onSessionLost();
          return true;
        } catch (e) {
          return false;
        } finally {
          sessionCheck = null;
        }
      })();
    }
    return sessionCheck;
  }

  function onSessionLost() {
    if (es) es.close();
    es = null;
    clearTimeout(streamRetryTimer);
    showLogin();
    loginError.textContent = outbox.length
      ? 'O chat reiniciou. Entre de novo: o que você escreveu está guardado e vai assim que entrar.'
      : 'O chat reiniciou. Entre de novo pra continuar.';
  }

  // Única porta de entrada de mensagem nova na tela: conexão ao vivo, resposta
  // do próprio envio e syncMessages passam por aqui. Devolve true se era nova.
  function receiveMessage(m, opts) {
    if (!m || !m.id) return false;
    const wasPending = !!m.clientId && dropOutbox(m.clientId);
    // A mesma mensagem chega por mais de um caminho: a lista autoritativa não
    // pode ganhar ela duas vezes.
    if (renderedIds.has(m.id)) return false;
    const mine = sameName(m.sender, myName());
    // Only auto-follow to the new message if the person was already at (or
    // very near) the bottom - otherwise this would yank them away from older
    // messages they're reading. A message they just sent is the exception.
    const wasNearBottom = isNearBottom();
    loadedMessages.push(m);
    renderMessage(m, { animate: !!(opts && opts.animate) && !wasPending });
    addMediaItemToTop(m);
    if (!mine) {
      hideTyping();
      noteUnread();
    }
    if (wasNearBottom || mine) scrollToBottomWhenReady();
    else updateScrollBtn();
    return true;
  }

  // Resposta de um envio meu: mostra na hora, sem depender da conexão ao vivo.
  // prevId = a mensagem logo antes da minha; se ela não está na tela, perdi algo.
  function acceptSent(data) {
    if (data && data.message) receiveMessage(data.message, { animate: true });
    if (!data || !data.message || (data.prevId && !renderedIds.has(data.prevId))) syncMessages();
  }

  // Compara o fim da conversa no servidor com o que está na tela e acerta a
  // diferença: mensagem que faltou, edição, exclusão, reação... Um pedido por
  // vez; chamado no meio de outro, roda mais uma vez no final.
  function syncMessages() {
    if (syncJob) {
      syncAgain = true;
      return syncJob;
    }
    syncJob = (async () => {
      try {
        for (let round = 0; round < 3; round++) {
          syncAgain = false;
          if (!presenceActive || initialLoading) return;
          await syncOnce();
          if (!syncAgain) return;
        }
      } catch (e) {
        // sem rede: a próxima reconexão ou batida de presença tenta de novo
      } finally {
        syncJob = null;
      }
    })();
    return syncJob;
  }

  async function syncOnce() {
    const seq = streamSeq;
    const res = await fetch(api(`/api/messages?limit=${SYNC_LIMIT}`));
    if (res.status === 401) sessionGone();
    if (!res.ok) return;
    let { messages, hasMore } = await res.json();
    const last = loadedMessages[loadedMessages.length - 1];
    if (last && !messages.some((m) => m.id === last.id)) {
      // Ficou mais de SYNC_LIMIT mensagens pra trás: pega tudo desde a última.
      const tail = await fetch(api(`/api/messages?from=${encodeURIComponent(last.id)}`));
      if (tail.status === 404) {
        await loadMessages(); // a conversa foi limpa nesse meio-tempo
        return;
      }
      if (!tail.ok) return;
      ({ messages, hasMore } = await tail.json());
    }
    mergeFromServer(messages, hasMore, streamSeq === seq);
  }

  // `fresh` = nenhum evento chegou durante a busca. Se chegou, o que a tela tem
  // pode ser mais novo que esta resposta: só entram mensagens que faltam, e o
  // resto fica pra próxima volta.
  function mergeFromServer(server, hasMore, fresh) {
    if (!fresh) syncAgain = true;
    if (!loadedMessages.length) {
      if (!server.length) return;
      hasMoreOlder = !!hasMore;
      server.forEach((m) => receiveMessage(m));
      scrollToBottomWhenReady({ pin: true });
      messagesReady = true;
      return;
    }
    const inServer = new Map(server.map((m, i) => [m.id, i]));
    const at = loadedMessages.findIndex((m) => inServer.has(m.id));
    if (at === -1) {
      syncAgain = true;
      return;
    }
    const known = new Map(loadedMessages.map((m) => [m.id, m]));
    // Mais antigas que o começo da tela não interessam (é papel da paginação).
    const recent = at === 0 ? server.slice(inServer.get(loadedMessages[0].id)) : server;
    const missing = recent.filter((m) => !known.has(m.id));
    if (fresh) {
      recent.forEach((m) => {
        if (known.has(m.id)) applyServerState(known.get(m.id), m);
      });
    }
    if (!missing.length) return;

    // Caso comum: tudo que falta vem depois do que já está na tela.
    const lastKnown = recent.reduce((acc, m, i) => (known.has(m.id) ? i : acc), -1);
    const liveOnly = loadedMessages.slice(at).some((m) => !inServer.has(m.id));
    if (!liveOnly && recent.indexOf(missing[0]) > lastKnown) {
      missing.forEach((m) => receiveMessage(m, { animate: missing.length <= 3 }));
      return;
    }
    // Faltou uma no meio: remonta a lista na ordem do servidor.
    const nearBottom = isNearBottom();
    const extras = loadedMessages.slice(at).filter((m) => !inServer.has(m.id));
    loadedMessages = loadedMessages.slice(0, at)
      .concat(recent.map((m) => known.get(m.id) || m), extras);
    missing.forEach((m) => {
      if (m.clientId) dropOutbox(m.clientId);
      addMediaItemToTop(m);
      if (!sameName(m.sender, myName())) noteUnread();
    });
    rerenderLoadedMessages();
    if (nearBottom) scrollToBottomWhenReady();
  }

  function applyViewed(id, viewedAt) {
    patchLoadedMessage(id, { viewedAt });
    const row = messagesEl.querySelector(`[data-id="${id}"]`);
    const label = row && row.querySelector('.ephemeral-locked .ephemeral-label');
    if (label) label.textContent = 'Aberto';
  }

  // Mudanças numa mensagem que já está na tela - os mesmos acertos que os
  // eventos da conexão ao vivo fazem, só onde houver diferença.
  function applyServerState(old, m) {
    const norm = (v) => (v == null || (Array.isArray(v) && !v.length) ? '' : JSON.stringify(v));
    const changed = (k) => norm(old[k]) !== norm(m[k]);
    const id = m.id;
    if (m.deleted) {
      if (old.deleted) return;
      patchLoadedMessage(id, {
        deleted: true, deletedBy: m.deletedBy, expiredEphemeral: !!m.expiredEphemeral, starredBy: undefined, reactions: undefined,
      });
      applyDeletedPlaceholder(id, m.expiredEphemeral, m.deletedBy || m.sender);
      removeMediaItem(id);
      removeFavItem(id);
      return;
    }
    if (old.deleted) return;
    if (changed('editedAt')) {
      patchLoadedMessage(id, { text: m.text, editedAt: m.editedAt, edits: m.edits, linkPreview: undefined });
      applyEdit(id, m.text);
    }
    if (changed('linkPreview') && m.linkPreview) {
      patchLoadedMessage(id, { linkPreview: m.linkPreview });
      applyLinkPreview(id, m.linkPreview);
    }
    if (changed('reactions')) {
      patchLoadedMessage(id, { reactions: m.reactions });
      applyReactions(id, m.reactions);
    }
    if (changed('starredBy')) {
      patchLoadedMessage(id, { starredBy: m.starredBy });
      applyStar(id, m.starredBy);
    }
    if (!!old.prive !== !!m.prive) applyPrive(id, m.prive || undefined);
    if (changed('photoViews')) applyPhotoViews(id, m.photoViews);
    if (m.viewedAt && !old.viewedAt) applyViewed(id, m.viewedAt);
  }

  // ---- fila de envio de texto ----
  function newClientId() {
    const b = new Uint8Array(12);
    crypto.getRandomValues(b);
    return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  }

  function saveOutbox() {
    try {
      if (outbox.length) {
        sessionStorage.setItem(OUTBOX_KEY, JSON.stringify(outbox.map(({ cid, sender, text, replyToId, ts }) => ({ cid, sender, text, replyToId, ts }))));
      } else {
        sessionStorage.removeItem(OUTBOX_KEY);
      }
    } catch (e) { /* sem espaço/privado: segue só em memória */ }
  }

  function dropOutbox(cid) {
    const n = outbox.length;
    outbox = outbox.filter((i) => i.cid !== cid);
    if (outbox.length === n) return false;
    saveOutbox();
    renderOutbox();
    return true;
  }

  function renderOutbox() {
    outboxEl.replaceChildren(...outbox.map((item) => {
      const row = document.createElement('div');
      row.className = `outbox-row is-${item.state}`;
      row.dataset.cid = item.cid;
      const bubble = document.createElement('div');
      bubble.className = 'bubble outbox-bubble';
      const textEl = document.createElement('span');
      textEl.className = 'bubble-text';
      renderRich(textEl, item.text);
      bubble.append(textEl, makeTimeEl(item.ts));
      row.appendChild(bubble);
      if (item.state !== 'sending') {
        const status = document.createElement('div');
        status.className = 'outbox-status';
        const label = document.createElement('span');
        label.textContent = item.state === 'failed' ? 'Não foi enviada.' : 'Ainda não foi. Tentando de novo…';
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.className = 'retry';
        retry.textContent = 'Tentar agora';
        retry.addEventListener('click', () => {
          item.state = 'sending';
          renderOutbox();
          flushOutbox();
        });
        const discard = document.createElement('button');
        discard.type = 'button';
        discard.textContent = 'Descartar';
        discard.addEventListener('click', () => {
          dropOutbox(item.cid);
          updateEmptyState();
        });
        status.append(label, retry, discard);
        row.appendChild(status);
      }
      return row;
    }));
  }

  function queueText(sender, text, replyToId) {
    outbox.push({ cid: newClientId(), sender, text, replyToId, ts: Date.now(), state: 'sending', tries: 0 });
    saveOutbox();
    renderOutbox();
    updateEmptyState();
    scrollToBottomWhenReady();
    flushOutbox();
  }

  // Uma por vez, na ordem em que foram escritas. Falha de rede ou do servidor
  // não desiste: espera um pouco (ou um resumeChat) e tenta de novo com o
  // mesmo clientId.
  async function flushOutbox() {
    if (outboxBusy) {
      if (outboxWake) outboxWake();
      return;
    }
    outboxBusy = true;
    try {
      while (presenceActive) {
        const item = outbox.find((i) => i.state !== 'failed');
        if (!item) break;
        const result = await postText(item);
        if (result === 'done') continue;
        item.state = result === 'refused' ? 'failed' : 'waiting';
        renderOutbox();
        if (isNearBottom()) scrollToBottom();
        if (result !== 'retry') continue; // sessão caiu: presenceActive já é false
        item.tries += 1;
        await new Promise((resolve) => {
          const go = () => {
            clearTimeout(timer);
            outboxWake = null;
            resolve();
          };
          const timer = setTimeout(go, Math.min(15000, 1500 * 2 ** Math.min(item.tries - 1, 4)));
          outboxWake = go;
        });
      }
    } finally {
      outboxBusy = false;
    }
  }

  async function postText(item) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 20000);
    try {
      const res = await fetch(api('/api/messages'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender: item.sender, text: item.text, replyToId: item.replyToId, clientId: item.cid }),
        signal: ctl.signal,
      });
      if (res.ok) {
        const data = await res.json();
        acceptSent(data);
        dropOutbox(item.cid);
        return 'done';
      }
      if (res.status === 401) return (await sessionGone()) ? 'session' : 'retry';
      return res.status === 400 || res.status === 413 ? 'refused' : 'retry';
    } catch (e) {
      return 'retry';
    } finally {
      clearTimeout(timer);
    }
  }

  // ---- envio de arquivo ----
  // Três tentativas; se não der, o arquivo fica guardado (só em memória) com o
  // botão "Tentar de novo".
  // Arquivo grande (job.file, v70) vai antes em pedaços: o túnel recusa pedido
  // com mais de 100 MB. Depois o form só leva o uploadId no lugar do arquivo.
  const BIG_FILE_BYTES = 20 * 1024 * 1024;

  async function postMedia(job, onProgress) {
    const { form, file } = job;
    let restarts = 0;
    for (let attempt = 0; ; attempt++) {
      let status = 0;
      if (file) {
        const up = await uploadParts(job, onProgress || (() => {}));
        if (!up.id) return up.result;
        form.set('uploadId', up.id);
      }
      try {
        const res = await fetch(api('/api/media'), { method: 'POST', body: form });
        status = res.status;
        if (res.ok) {
          acceptSent(await res.json());
          return 'done';
        }
      } catch (e) {
        status = 0; // rede
      }
      if (status === 401 && (await sessionGone())) return 'session';
      if (status === 413) return 'too_large';
      // O servidor reiniciou e perdeu os pedaços: recomeça, sem gastar tentativa.
      if (status === 404 && file && restarts++ < 2) { attempt -= 1; continue; }
      if (status === 400 || attempt >= 2) return 'failed';
      await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
    }
  }

  // Manda o que falta do arquivo e devolve { id }, ou { result } se não deu.
  // Cada pedaço que entra zera a contagem de falhas, então uma internet ruim
  // só atrasa. "Tentar de novo" continua de onde parou (mesmo clientId).
  async function uploadParts(job, onProgress) {
    const { form, file } = job;
    let up = null;
    let misses = 0;
    const stopWake = keepScreenOn(); // tela apagada pausa o envio no iPhone
    const call = async (path, opts, ms) => {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), ms);
      try {
        const res = await fetch(api(path), { ...opts, signal: ctl.signal });
        return { status: res.status, body: await res.json().catch(() => ({})) };
      } catch (e) {
        return { status: 0, body: {} };
      } finally {
        clearTimeout(timer);
      }
    };
    try {
      for (;;) {
        let r;
        if (!up) {
          r = await call('/api/uploads', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ clientId: form.get('clientId'), name: file.name, type: file.type, size: file.size }),
          }, 20000);
          if (r.status === 200) {
            up = { ...r.body, have: new Set(r.body.have) };
          } else if (r.status === 413) {
            job.maxMb = r.body.maxMb;
            return { result: 'too_large' };
          } else if (r.status === 507) return { result: 'disk_full' };
          else if (r.status === 400) return { result: 'failed' };
        } else {
          let n = 0;
          while (up.have.has(n)) n += 1;
          if (n >= up.count) return { id: up.id };
          const from = n * up.partBytes;
          r = await call(`/api/uploads/${up.id}/${n}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/octet-stream' },
            body: file.slice(from, from + up.partBytes),
          }, 180000);
          if (r.status === 200) up.have.add(n);
          else if (r.status === 404) up = null;
        }
        if (r.status === 200) {
          misses = 0;
          onProgress(up.have.size / up.count);
          continue;
        }
        if (r.status === 401 && (await sessionGone())) return { result: 'session' };
        misses += 1;
        if (misses > 6) return { result: 'failed' };
        await new Promise((done) => setTimeout(done, Math.min(15000, 1000 * 2 ** (misses - 1))));
      }
    } finally {
      stopWake();
    }
  }

  function uploadRefusedText(job, result) {
    const name = (job.file && job.file.name) || 'Esse arquivo';
    if (result === 'disk_full') return `Não coube: o Mac está sem espaço pra guardar ${name}.`;
    const max = job.maxMb ? ` O máximo é ${job.maxMb >= 1024 ? `${Math.round(job.maxMb / 102.4) / 10} GB`.replace('.', ',') : `${job.maxMb} MB`}.` : '';
    return `${name} é grande demais pra mandar por aqui.${max}`;
  }

  function showUploadPercent(label) {
    // Na frente, pra um nome de arquivo comprido não empurrar a porcentagem pra fora.
    return (part) => { uploadProgress.textContent = part >= 1 ? 'Guardando...' : `${Math.floor(part * 100)}% · ${label}`; };
  }

  function renderFailedUploads() {
    // A faixa encolhe a lista: quem estava no fim continua no fim.
    if (isNearBottom()) requestAnimationFrame(scrollToBottom);
    uploadFailedEl.replaceChildren();
    uploadFailedEl.classList.toggle('hidden', !failedUploads.length);
    if (!failedUploads.length) return;
    const n = failedUploads.length;
    const label = document.createElement('span');
    label.textContent = n === 1 ? '1 arquivo não foi enviado.' : `${n} arquivos não foram enviados.`;
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'retry';
    retry.textContent = 'Tentar de novo';
    retry.addEventListener('click', retryFailedUploads);
    const discard = document.createElement('button');
    discard.type = 'button';
    discard.textContent = 'Descartar';
    discard.addEventListener('click', () => {
      failedUploads = [];
      renderFailedUploads();
    });
    uploadFailedEl.append(label, retry, discard);
  }

  async function retryFailedUploads() {
    const list = failedUploads;
    failedUploads = [];
    renderFailedUploads();
    for (let i = 0; i < list.length; i++) {
      const label = list.length > 1 ? `Enviando ${i + 1} de ${list.length}...` : 'Enviando de novo...';
      uploadProgress.textContent = label;
      uploadProgress.classList.remove('hidden');
      const result = await postMedia(list[i], showUploadPercent(label));
      if (result === 'too_large') toast(uploadRefusedText(list[i], result), 6000);
      else if (result !== 'done') failedUploads.push(list[i]);
    }
    uploadProgress.classList.add('hidden');
    renderFailedUploads();
  }

  renderOutbox();


  async function checkAuth() {
    const res = await fetch(api('/api/me'));
    const { authenticated, hermes } = await res.json();
    if (authenticated) showChat();
    else if (hermes) showHermesOnly();
    else showLogin();
  }

  function showLogin() {
    stopPresence();
    loginScreen.classList.remove('hidden');
    chatScreen.classList.add('hidden');
    noticeScreen.classList.add('hidden');
    nameScreen.classList.add('hidden');
    // O painel de mídia é fixed e vive fora das .screen, então sair não o
    // esconde sozinho. Zerar também descarta os metadados que ficaram em
    // memória da sessão anterior.
    closeMediaPanel();
    resetMediaPanel();
    closeFavPanel();
    resetFavPanel();
    closeTray();
    closeEmojiSheet();
    codeInput.focus();
  }

  // Só o aviso fixo: sem mensagens, sem SSE, sem nenhuma chamada à API.
  function showNotice() {
    loginScreen.classList.add('hidden');
    chatScreen.classList.add('hidden');
    noticeScreen.classList.remove('hidden');
    nameScreen.classList.add('hidden');
    closeMediaPanel();
  }

  // Sem nome não dá pra saber o que é "meu", e é isso que decide o lado das
  // bolhas - então o nome vem antes de qualquer mensagem ser renderizada.
  // Único ponto de entrada do chat (checkAuth e o login passam por aqui).
  async function showChat() {
    if (!myName()) {
      showNamePrompt();
      return;
    }
    await enterChat();
  }

  function showNamePrompt() {
    loginScreen.classList.add('hidden');
    chatScreen.classList.add('hidden');
    noticeScreen.classList.add('hidden');
    nameScreen.classList.remove('hidden');
    nameScreenInput.value = localStorage.getItem(NAME_KEY) || '';
    nameScreenInput.focus();
  }

  nameForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = nameScreenInput.value.trim();
    if (!name) {
      nameScreenInput.focus();
      return;
    }
    localStorage.setItem(NAME_KEY, name);
    // O campo do compositor continua sendo a fonte que myName() lê.
    nameInput.value = name;
    nameScreen.classList.add('hidden');
    await enterChat();
  });

  async function enterChat() {
    loginScreen.classList.add('hidden');
    nameScreen.classList.add('hidden');
    chatScreen.classList.remove('hidden');
    // #chat-screen is display:none até aqui, então a chamada de
    // syncTextInputUI() lá embaixo (que roda no carregamento do script, com
    // a tela ainda escondida) mediu scrollHeight 0 e deixou o textarea com
    // height:0px preso no inline style. Recalcula agora que o layout é real.
    autoResizeTextInput();
    // Same reasoning: #messages has no real clientWidth until the screen is
    // actually visible, so this can only run now, before the first render.
    updateMediaMaxWidth();
    // Atalhos de reação, coleção de figurinhas/GIFs e recursos opcionais do
    // servidor. Não segura a primeira pintura: as mensagens vêm em paralelo.
    loadBoot();
    loadGameAwards();
    try {
      await loadMessages();
    } catch (e) { /* sem rede agora: syncMessages completa quando conectar */ }
    if (chatScreen.classList.contains('hidden')) return; // sessão caiu na carga
    connectStream();
    flushOutbox();
    textInput.focus();
  }

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.textContent = '';
    const code = codeInput.value;
    if (!code) return;
    try {
      const res = await fetch(api('/api/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (res.ok && data.ok && data.hermes) {
        codeInput.value = '';
        showHermesOnly();
      } else if (res.ok && data.ok && data.notice) {
        codeInput.value = '';
        showNotice();
      } else if (res.ok && data.ok) {
        codeInput.value = '';
        showChat();
      } else {
        loginError.textContent = data.message || 'Codigo incorreto.';
      }
    } catch (err) {
      loginError.textContent = 'Erro de conexao.';
    }
  });

  // ===== Portal secreto "Hermes" =====
  // A senha é digitada no composer e interceptada ANTES de virar mensagem
  // (igual ao contador de "te amo" e ao Konami): nunca é enviada pro outro
  // lado nem salva no histórico. Abre uma tela cheia temática que conversa
  // DE VERDADE com o Hermes Agent local via POST /api/hermes (o servidor
  // roda `hermes --oneshot` só com o toolset "memory" - sem terminal,
  // browser ou redes sociais). Tudo aqui é efêmero: vive só em memória,
  // nada é persistido nem transmitido.
  // O gatilho em si não mora mais no código: fica no .env do servidor
  // (HERMES_TRIGGER) e o /api/boot entrega só um hash com sal. Aqui a gente
  // compara o hash do que foi digitado - então nem quem lê este arquivo (ele
  // é público e servido antes do login) descobre a frase. Sem a variável no
  // servidor, ou fora de https/localhost (crypto.subtle não existe), o
  // portal simplesmente não abre.
  let hermesCfg = null;
  const hermesPortal = document.getElementById('hermes-portal');
  const hermesLog = document.getElementById('hermes-log');
  const hermesStatusEl = document.getElementById('hermes-status');
  const hermesComposer = document.getElementById('hermes-composer');
  const hermesInput = document.getElementById('hermes-input');
  const hermesExitBtn = document.getElementById('hermes-exit');
  let hermesHistory = [];
  let hermesBusy = false;
  let hermesOpen = false;
  let hermesOpenTimer = null;

  async function isHermesTrigger(text) {
    if (!hermesCfg || !hermesCfg.hash || text.length > 200) return false;
    if (!window.crypto || !window.crypto.subtle || !window.TextEncoder) return false;
    try {
      const bytes = new TextEncoder().encode(`${hermesCfg.salt}:${text}`);
      const digest = await window.crypto.subtle.digest('SHA-256', bytes);
      const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
      return hex === hermesCfg.hash;
    } catch (e) {
      return false;
    }
  }

  function setHermesStatus(txt, state) {
    if (hermesStatusEl) hermesStatusEl.textContent = txt;
    if (hermesPortal) hermesPortal.dataset.state = state || '';
  }

  function appendHermesBubble(role, text) {
    const row = document.createElement('div');
    row.className = `hermes-msg hermes-${role}`;
    const bubble = document.createElement('div');
    bubble.className = 'hermes-bubble';
    bubble.textContent = text;
    row.appendChild(bubble);
    hermesLog.appendChild(row);
    hermesLog.scrollTop = hermesLog.scrollHeight;
    return row;
  }

  function showHermesTyping() {
    const row = document.createElement('div');
    row.className = 'hermes-msg hermes-hermes';
    const bubble = document.createElement('div');
    bubble.className = 'hermes-bubble hermes-typing';
    bubble.appendChild(document.createElement('span'));
    bubble.appendChild(document.createElement('span'));
    bubble.appendChild(document.createElement('span'));
    row.appendChild(bubble);
    hermesLog.appendChild(row);
    hermesLog.scrollTop = hermesLog.scrollHeight;
    return row;
  }

  function openHermesPortal() {
    if (!hermesPortal || hermesOpen) return;
    hermesOpen = true;
    hermesHistory = [];
    hermesLog.replaceChildren();
    hermesPortal.classList.remove('hidden');
    hermesPortal.setAttribute('aria-hidden', 'false');
    setHermesStatus('estabelecendo contato…', 'connecting');
    try { hermesInput.focus(); } catch (e) {}
    // Abertura de canal só visual; depois libera a conversa.
    hermesOpenTimer = setTimeout(() => {
      if (!hermesOpen) return;
      setHermesStatus('canal aberto', 'ready');
      appendHermesBubble('sys', 'Canal com o Hermes aberto. Fale à vontade.');
    }, 1600);
  }

  function closeHermesPortal() {
    if (!hermesPortal) return;
    hermesOpen = false;
    if (hermesOpenTimer) { clearTimeout(hermesOpenTimer); hermesOpenTimer = null; }
    hermesPortal.classList.add('hidden');
    hermesPortal.setAttribute('aria-hidden', 'true');
    hermesInput.value = '';
    hermesInput.style.height = 'auto';
    hermesHistory = [];
    hermesLog.replaceChildren();
    setHermesStatus('estabelecendo contato…', '');
  }

  async function sendToHermes(text) {
    if (hermesBusy) return;
    hermesBusy = true;
    appendHermesBubble('juan', text);
    hermesHistory.push({ role: 'juan', text });
    const typingRow = showHermesTyping();
    setHermesStatus('Hermes está respondendo…', 'thinking');
    try {
      const res = await fetch(api('/api/hermes'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, history: hermesHistory.slice(-12) }),
      });
      const data = await res.json().catch(() => ({}));
      typingRow.remove();
      if (res.ok && data && data.ok && data.reply) {
        appendHermesBubble('hermes', data.reply);
        hermesHistory.push({ role: 'hermes', text: data.reply });
        setHermesStatus('canal aberto', 'ready');
      } else {
        const msg = (data && data.message) || 'Não consegui falar com o Hermes agora.';
        appendHermesBubble('sys', msg);
        setHermesStatus('sem resposta do Hermes', 'error');
      }
    } catch (err) {
      typingRow.remove();
      appendHermesBubble('sys', 'Falha de conexão com o Hermes.');
      setHermesStatus('sem conexão', 'error');
    } finally {
      hermesBusy = false;
      try { hermesInput.focus(); } catch (e) {}
    }
  }

  if (hermesComposer) {
    hermesComposer.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = hermesInput.value.trim();
      if (!text || hermesBusy) return;
      hermesInput.value = '';
      hermesInput.style.height = 'auto';
      sendToHermes(text);
    });
    hermesInput.addEventListener('input', () => {
      hermesInput.style.height = 'auto';
      hermesInput.style.height = `${hermesInput.scrollHeight}px`;
    });
    hermesInput.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;
      const touch = window.matchMedia('(pointer: coarse)').matches;
      if (touch || e.shiftKey) return;
      e.preventDefault();
      hermesComposer.requestSubmit();
    });
  }
  // Entrada direta: quem digitou o código do Hermes na tela de entrada (em
  // vez do código do chat) cai aqui. Nenhuma tela do chat é mostrada e
  // nenhuma chamada do chat é feita - a sessão desse caminho só serve pra
  // /api/hermes. Sair (X ou Esc) encerra essa sessão e volta pra entrada.
  let hermesStandalone = false;
  function showHermesOnly() {
    loginScreen.classList.add('hidden');
    chatScreen.classList.add('hidden');
    noticeScreen.classList.add('hidden');
    nameScreen.classList.add('hidden');
    closeMediaPanel();
    hermesStandalone = true;
    openHermesPortal();
  }

  async function exitHermesPortal() {
    const standalone = hermesStandalone;
    hermesStandalone = false;
    closeHermesPortal();
    if (!standalone) return;
    try {
      await fetch(api('/api/logout'), { method: 'POST' });
    } catch (e) { /* sem rede: a sessão expira sozinha */ }
    showLogin();
  }

  if (hermesExitBtn) hermesExitBtn.addEventListener('click', exitHermesPortal);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && hermesOpen) exitHermesPortal();
  });

  composer.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = textInput.value.trim();
    const sender = myName();
    if (!sender) {
      focusNameInput();
      return;
    }
    if (!text) return;
    if (editingMsg) {
      const target = editingMsg;
      clearEditing(true);
      textInput.value = '';
      syncTextInputUI();
      if (text === target.text) return;
      try {
        const res = await fetch(api(`/api/messages/${target.id}/edit`), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ requesterName: sender, text }),
        });
        if (!res.ok) {
          if (res.status === 401) sessionGone();
          const d = await res.json().catch(() => ({}));
          toast(d.message || 'Não foi possível editar a mensagem.');
        }
      } catch (err) {
        toast('Erro de conexão ao editar.');
        textInput.value = text;
        syncTextInputUI();
      }
      return;
    }
    if (isLoveTrigger(text)) {
      textInput.value = '';
      syncTextInputUI();
      showLoveCounter();
      return;
    }
    if (isKonamiEmojiTrigger(text)) {
      textInput.value = '';
      syncTextInputUI();
      showKonamiHeart();
      return;
    }
    // Limpa o campo ANTES do await do hash: um segundo Enter nesse
    // intervalo não pode mandar a mesma mensagem duas vezes.
    textInput.value = '';
    syncTextInputUI();
    if (await isHermesTrigger(text)) {
      openHermesPortal();
      return;
    }
    const replyToId = replyingTo ? replyingTo.id : undefined;
    clearReplyingTo();
    // Aparece na tela na hora e só sai da fila quando o servidor confirmar.
    queueText(sender, text, replyToId);
  });

  // Enter envia no desktop (mouse/trackpad); Shift+Enter quebra linha. No
  // toque não há gesto prático pra Shift+Enter, entao Enter sempre quebra
  // linha e o envio fica só pelo botão. isComposing/keyCode 229 evita
  // enviar no meio da composição de um IME (ex.: candidatos de japonês).
  const isTouchPrimary = window.matchMedia('(pointer: coarse)').matches;
  textInput.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;
    if (isTouchPrimary || e.shiftKey) return;
    e.preventDefault();
    composer.requestSubmit();
  });

  const sendBtn = composer.querySelector('.send-btn');
  // No iOS, tocar em qualquer botão tira o foco do textarea antes do
  // evento de submit rodar, fechando o teclado a cada envio. preventDefault
  // no mousedown evita essa troca de foco (o click/submit continua normal),
  // então o teclado só fecha quando o usuário realmente toca fora.
  sendBtn.addEventListener('mousedown', (e) => e.preventDefault());
  function updateSendBtnState() {
    sendBtn.classList.toggle('is-empty', !textInput.value.trim());
  }
  function autoResizeTextInput() {
    textInput.style.height = 'auto';
    textInput.style.height = `${textInput.scrollHeight}px`;
  }
  function syncTextInputUI() {
    updateSendBtnState();
    autoResizeTextInput();
  }
  textInput.addEventListener('input', syncTextInputUI);
  syncTextInputUI();

  // Gravar e enviar áudio - botão de enviar dobra como microfone quando o
  // campo de texto está vazio (estilo WhatsApp), reaproveitando o MESMO
  // botão/posição em vez de um segundo botão que empurraria o layout do
  // composer (esse app já sofreu bastante com deslocamento de layout, ver
  // v8/v13/v14 no histórico - não vale a pena arriscar de novo aqui).
  const micCapable = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  if (micCapable) sendBtn.classList.add('mic-capable');

  const AUDIO_MIME_CANDIDATES = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/mp4;codecs=mp4a.40.2',
    'audio/ogg;codecs=opus',
  ];
  function pickAudioMimeType() {
    if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) return '';
    for (const type of AUDIO_MIME_CANDIDATES) {
      if (MediaRecorder.isTypeSupported(type)) return type;
    }
    return '';
  }
  function extForAudioMime(mime) {
    if (mime.includes('mp4') || mime.includes('m4a')) return 'm4a';
    if (mime.includes('ogg')) return 'ogg';
    return 'webm';
  }
  function formatRecordTime(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  // Corte automático - protege contra gravação esquecida ligada e mantém
  // o arquivo dentro do MAX_UPLOAD_MB do servidor (server.js).
  const MAX_RECORD_MS = 5 * 60 * 1000;

  let mediaRecorder = null;
  let recordStream = null;
  let recordedChunks = [];
  let recordStartTs = 0;
  let recordTimerInterval = null;
  let recordCancelledFlag = false;
  let isRecording = false;

  function enterRecordingUI() {
    plusBtn.classList.add('hidden');
    cameraBtn.classList.add('hidden');
    textInputWrap.classList.add('hidden');
    recordCancelBtn.classList.remove('hidden');
    recordBar.classList.remove('hidden');
    sendBtn.classList.add('is-recording');
  }

  function exitRecordingUI() {
    plusBtn.classList.remove('hidden');
    cameraBtn.classList.remove('hidden');
    textInputWrap.classList.remove('hidden');
    recordCancelBtn.classList.add('hidden');
    recordBar.classList.add('hidden');
    sendBtn.classList.remove('is-recording');
  }

  function updateRecordTimer() {
    recordTimerEl.textContent = formatRecordTime(Date.now() - recordStartTs);
    if (Date.now() - recordStartTs >= MAX_RECORD_MS) {
      toast('Duração máxima de áudio atingida - enviando.');
      stopRecording(false);
    }
  }

  async function startRecording() {
    if (isRecording || !micCapable) return;
    const sender = myName();
    if (!sender) {
      focusNameInput();
      return;
    }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      toast('Não foi possível acessar o microfone.');
      return;
    }
    // Alguém pode ter começado a digitar (ou o gesto pode ter disparado
    // duas vezes) enquanto o getUserMedia (assíncrono, espera permissão do
    // usuário) ainda estava pendente - se já tem gravação rolando ou o
    // texto deixou de estar vazio nesse meio-tempo, descarta essa stream
    // sem nunca chegar a gravar nada.
    if (isRecording || textInput.value.trim()) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    const mimeType = pickAudioMimeType();
    try {
      mediaRecorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    } catch (err) {
      stream.getTracks().forEach((t) => t.stop());
      toast('Gravação de áudio não é suportada neste navegador.');
      return;
    }
    recordStream = stream;
    recordedChunks = [];
    recordCancelledFlag = false;
    mediaRecorder.addEventListener('dataavailable', (e) => {
      if (e.data && e.data.size > 0) recordedChunks.push(e.data);
    });
    mediaRecorder.addEventListener('stop', onRecordingStopped);
    isRecording = true;
    recordStartTs = Date.now();
    enterRecordingUI();
    updateRecordTimer();
    recordTimerInterval = setInterval(updateRecordTimer, 250);
    mediaRecorder.start();
  }

  function stopRecording(cancelled) {
    if (!isRecording || !mediaRecorder) return;
    recordCancelledFlag = cancelled;
    clearInterval(recordTimerInterval);
    recordTimerInterval = null;
    if (mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
    } else {
      onRecordingStopped();
    }
  }

  async function onRecordingStopped() {
    const cancelled = recordCancelledFlag;
    const chunks = recordedChunks;
    const mimeType = (mediaRecorder && mediaRecorder.mimeType) || (chunks[0] && chunks[0].type) || 'audio/webm';
    const elapsedMs = Date.now() - recordStartTs;
    recordedChunks = [];
    // O sistema também para a gravação sozinho (ligação, tela bloqueada), sem
    // passar pelo stopRecording: o cronômetro tem que morrer aqui.
    clearInterval(recordTimerInterval);
    recordTimerInterval = null;
    if (recordStream) {
      recordStream.getTracks().forEach((t) => t.stop());
      recordStream = null;
    }
    mediaRecorder = null;
    isRecording = false;
    exitRecordingUI();
    syncTextInputUI();
    if (cancelled || !chunks.length) return;
    if (elapsedMs < 700) {
      toast('Gravação muito curta.');
      return;
    }
    const blob = new Blob(chunks, { type: mimeType });
    const ext = extForAudioMime(mimeType);
    const file = new File([blob], `audio-${Date.now()}.${ext}`, { type: mimeType });
    await uploadFiles([file], false);
  }

  recordCancelBtn.addEventListener('click', () => stopRecording(true));

  // Intercepta o clique no botão de enviar ANTES do submit do form: se tem
  // texto, deixa o comportamento normal (submit envia a mensagem de
  // texto); se está vazio, o clique vira "começar/parar gravação" em vez
  // de submeter o form (que já é um no-op com texto vazio de qualquer
  // jeito - ver composer.addEventListener('submit', ...) acima).
  sendBtn.addEventListener('click', (e) => {
    if (isRecording) {
      e.preventDefault();
      stopRecording(false);
      return;
    }
    if (!textInput.value.trim() && micCapable) {
      e.preventDefault();
      startRecording();
    }
  });

  // Miolo comum aos dois menus flutuantes do composer (câmera e "+"):
  // posiciona acima do botão que abriu, travado nas bordas da viewport
  // visível (teclado incluído), e fecha por Escape ou clique no backdrop.
  // `onShow` existe só pra fechar o OUTRO menu - os dois nunca ficam
  // abertos ao mesmo tempo, senão iam se sobrepor.
  function makeFloatingMenu(menu, backdrop, btn, onShow) {
    let open = false;

    function onKey(e) {
      if (e.key === 'Escape') close();
    }

    // Recomputa a posição em cima do botão. Chamada de novo (não só no
    // show()) enquanto o menu está aberto porque o botão "+" mora no
    // composer, que sobe junto com --app-height quando o teclado do iOS
    // abre (ver syncViewportHeight) - sem reposicionar, o menu ficava
    // travado nas coordenadas de antes do teclado e o #name-input (o único
    // campo digitável que vive aqui) acabava escondido atrás do teclado.
    function reposition() {
      const rect = btn.getBoundingClientRect();
      const mw = menu.offsetWidth;
      const mh = menu.offsetHeight;
      const vv = window.visualViewport;
      const vw = (vv && vv.width) || window.innerWidth;
      const vh = (vv && vv.height) || window.innerHeight;
      const offX = vv ? vv.offsetLeft : 0;
      const offY = vv ? vv.offsetTop : 0;
      const pad = 8;

      let x = rect.right - mw;
      let y = rect.top - mh - 4;
      x = Math.max(offX + pad, Math.min(x, offX + vw - mw - pad));
      y = Math.max(offY + pad, Math.min(y, offY + vh - mh - pad));

      menu.style.left = `${x}px`;
      menu.style.top = `${y}px`;
    }

    function show() {
      if (open) return;
      onShow();
      open = true;
      btn.setAttribute('aria-expanded', 'true');
      backdrop.classList.remove('hidden');
      menu.classList.remove('hidden');
      reposition();
      menu.classList.add('is-in');
      document.addEventListener('keydown', onKey);
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', reposition);
        // Mesmo motivo do listener de 'scroll' em syncViewportHeight: no
        // iOS focar o #name-input às vezes dispara 'scroll' na
        // visualViewport em vez de (ou além de) 'resize'.
        window.visualViewport.addEventListener('scroll', reposition);
      }
    }

    function close() {
      if (!open) return;
      open = false;
      btn.setAttribute('aria-expanded', 'false');
      menu.classList.add('hidden');
      menu.classList.remove('is-in');
      backdrop.classList.add('hidden');
      document.removeEventListener('keydown', onKey);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', reposition);
        window.visualViewport.removeEventListener('scroll', reposition);
      }
    }

    btn.addEventListener('click', () => (open ? close() : show()));
    backdrop.addEventListener('click', close);

    return { open: show, close, isOpen: () => open };
  }

  const cameraMenuCtl = makeFloatingMenu(cameraMenu, cameraMenuBackdrop, cameraBtn, () => { plusMenuCtl.close(); setOnce(false); });
  const plusMenuCtl = makeFloatingMenu(plusMenu, plusMenuBackdrop, plusBtn, () => cameraMenuCtl.close());

  // Menu da câmera (v61): "Câmera" abre a câmera própria (#cam), "Galeria"
  // o seletor de arquivos, e o interruptor "Visualização única" vale pro que
  // for escolhido. O interruptor é zerado ao abrir o menu e depois de cada
  // uso (setOnce(false)), então nunca fica armado de um envio pro próximo.
  // pendingCameraEphemeral/pendingAttachEphemeral guardam a escolha no
  // momento do clique, porque o change dos inputs chega depois.
  let pendingCameraEphemeral = false;
  let pendingAttachEphemeral = false;
  let onceArmed = false;

  function setOnce(on) {
    onceArmed = !!on;
    cameraMenuOnceBtn.setAttribute('aria-checked', String(onceArmed));
    cameraMenuOnceBtn.classList.toggle('is-on', onceArmed);
    const camOnce = document.getElementById('cam-once');
    if (camOnce) {
      camOnce.setAttribute('aria-pressed', String(onceArmed));
      camOnce.classList.toggle('is-on', onceArmed);
      camOnce.setAttribute('aria-label', onceArmed ? 'Visualização única: ligada' : 'Visualização única: desligada');
    }
  }

  cameraMenuCameraBtn.addEventListener('click', () => {
    cameraMenuCtl.close();
    openCamera();
  });
  cameraMenuGalleryBtn.addEventListener('click', () => {
    cameraMenuCtl.close();
    pendingAttachEphemeral = onceArmed;
    setOnce(false);
    fileInput.click();
  });
  cameraMenuOnceBtn.addEventListener('click', () => setOnce(!onceArmed));

  // Foca o campo de nome pras rotas que precisam de um myName() não-vazio
  // (enviar mensagem, apagar, reagir, anexar) - o campo mora dentro do
  // menu "+" agora, então precisa abrir o menu primeiro ou o focus() não
  // teria nada visível pra mostrar.
  function focusNameInput() {
    plusMenuCtl.open();
    nameInput.focus();
  }

  // Reads the intrinsic width/height of an image or video File BEFORE it's
  // uploaded (decoding it locally via a throwaway object URL - never
  // touches the network), so the server can hand those numbers back with
  // the message and the bubble can reserve the right box from the very
  // first paint. This is what actually stops the page from jumping/
  // flickering as each photo/video finishes downloading later - without
  // it the browser has no idea how tall the bubble will be until the file
  // arrives, so every one that loads reflows everything below it.
  // Best-effort: any failure (unsupported format, slow decode) just
  // resolves with null and that one bubble falls back to the old
  // grows-once-loaded behavior instead of blocking the upload.
  //
  // O mesmo probe que já era criado só pra medir agora também é desenhado
  // num <canvas> pra gerar a miniatura que a aba "Mídia" usa na grade -
  // ver drawThumb abaixo. Resultado: { width, height, thumb } com thumb
  // podendo ser null (e aí o servidor simplesmente não guarda thumbId).
  function readMediaMeta(file) {
    return new Promise((resolve) => {
      const isImage = file.type.startsWith('image/');
      const isVideo = file.type.startsWith('video/');
      if (!isImage && !isVideo) {
        resolve(null);
        return;
      }
      const url = URL.createObjectURL(file);
      let done = false;
      const finish = (meta) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        URL.revokeObjectURL(url);
        resolve(meta);
      };
      const timer = setTimeout(() => finish(null), 8000);

      // Mede primeiro (é o que não pode falhar), depois tenta a miniatura.
      // Se o toBlob der errado, ainda entregamos width/height.
      const settle = (probe, width, height) => {
        if (!width || !height) return finish(null);
        drawThumb(probe, width, height).then((thumb) => {
          // Duração do vídeo: dá o tamanho da janela da visualização única.
          const duration = Number.isFinite(probe.duration) && probe.duration > 0 ? probe.duration : undefined;
          finish({ width, height, thumb, duration });
        });
      };

      if (isImage) {
        const probe = new Image();
        probe.onload = () => settle(probe, probe.naturalWidth, probe.naturalHeight);
        probe.onerror = () => finish(null);
        probe.src = url;
      } else {
        const probe = document.createElement('video');
        probe.preload = 'metadata';
        // muted + playsInline: sem os dois o Safari do iOS se recusa a
        // decodificar o frame fora de um gesto do usuário, e o canvas sai
        // preto (ou o seek nunca completa).
        probe.muted = true;
        probe.playsInline = true;
        probe.onloadedmetadata = async () => {
          const w = probe.videoWidth;
          const h = probe.videoHeight;
          if (!w || !h) return finish(null);
          // O Safari (desktop e iOS - mesmo motor WebKit) não decodifica
          // frame nenhum antes de dar play() pelo menos uma vez: mesmo
          // depois do seeked, o <video> não tem nada de verdade pro
          // drawImage capturar, e o canvas sai sólido preto. Confirmado
          // reproduzindo com o motor WebKit - Chromium não tem esse
          // problema. muted + playsInline (já setados acima) são o que
          // permite esse play() rodar sem gesto do usuário; play/pause é
          // silencioso e nunca chega a ser visível.
          try {
            await probe.play();
            probe.pause();
          } catch (e) {
            // play recusado - segue tentando via seek mesmo assim, o
            // timeout abaixo garante que não trava esperando pra sempre
          }
          // Frame do comecinho, mas não o 0 - muito vídeo abre com um
          // frame preto de fade-in, o que daria uma grade de quadrados
          // pretos. Meio segundo já pegou alguma coisa na maioria deles.
          const target = Math.min(0.5, (probe.duration || 1) / 2);
          let settled = false;
          const grab = () => {
            if (settled) return;
            settled = true;
            settle(probe, w, h);
          };
          probe.onseeked = grab;
          try {
            probe.currentTime = target;
          } catch (e) {
            grab(); // seek recusado: desenha o que estiver decodificado
          }
          // Se o seeked não vier (acontece em alguns codecs no iOS), não
          // fica pendurado até o timeout de 8s levar a dimensão junto.
          setTimeout(grab, 1200);
        };
        probe.onerror = () => finish(null);
        probe.src = url;
      }
    });
  }

  // Miniatura pra grade da aba "Mídia". Maior lado em THUMB_MAX_PX, JPEG -
  // 20-60KB no lugar dos 1-12MB do arquivo original, que é a diferença
  // entre a grade abrir na hora e a grade derrubar a conexão.
  const THUMB_MAX_PX = 400;

  function drawThumb(source, width, height) {
    return new Promise((resolve) => {
      try {
        const scale = Math.min(1, THUMB_MAX_PX / Math.max(width, height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
        // toBlob é assíncrono e pode chamar de volta com null; o canvas
        // também fica "tainted" (e lança) se a origem não for same-origin,
        // daí o try/catch em volta de tudo.
        canvas.toBlob((blob) => resolve(blob || null), 'image/jpeg', 0.72);
      } catch (e) {
        resolve(null);
      }
    });
  }

  // Miolo comum aos dois inputs de arquivo (galeria via fileInput, câmera
  // via cameraInput) - cada um só decide de onde vêm os File objects e se
  // esse lote é visualização única antes de chamar isto.
  async function uploadFiles(files, wantsEphemeral) {
    if (!files.length) return;
    const sender = myName();
    if (!sender) {
      focusNameInput();
      return;
    }

    if (wantsEphemeral && files.some((f) => !f.type.startsWith('image/') && !f.type.startsWith('video/'))) {
      toast('Áudio e arquivos são enviados normalmente — visualização única vale só para foto/vídeo.');
    }

    // Reply applies only to the first item of a multi-file batch - quoting
    // the same message on every one of five photos would just be noise.
    const replyToId = replyingTo ? replyingTo.id : undefined;
    clearReplyingTo();

    let failCount = 0;
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const label = files.length > 1
        ? `Enviando ${i + 1} de ${files.length}...`
        : (file.type.startsWith('audio/') ? 'Enviando áudio...' : `Enviando ${file.name}...`);
      uploadProgress.textContent = label;
      uploadProgress.classList.remove('hidden');

      const meta = await readMediaMeta(file);

      const form = new FormData();
      const job = { form, file: file.size > BIG_FILE_BYTES ? file : null };
      if (!job.file) form.append('file', file);
      form.append('sender', sender);
      form.append('clientId', newClientId());
      if (i === 0 && replyToId) form.append('replyToId', replyToId);
      if (wantsEphemeral) form.append('ephemeral', '1');
      if (meta) {
        form.append('width', String(meta.width));
        form.append('height', String(meta.height));
        if (meta.duration) form.append('duration', String(meta.duration));
        // Visualização única não ganha miniatura: uma thumb persistente
        // sobreviveria aos 10s e furaria o sentido inteiro do recurso. O
        // servidor recusa de novo por conta própria, isto aqui só evita
        // mandar os bytes à toa.
        if (meta.thumb && !wantsEphemeral) {
          form.append('thumb', meta.thumb, 'thumb.jpg');
        }
      }

      const result = await postMedia(job, showUploadPercent(label));
      if (result === 'too_large' || result === 'disk_full') {
        toast(uploadRefusedText(job, result), 6000);
      } else if (result !== 'done') {
        failedUploads.push(job);
        failCount++;
      }
    }

    uploadProgress.classList.add('hidden');
    if (failCount) renderFailedUploads();
  }

  fileInput.addEventListener('change', () => {
    const files = Array.from(fileInput.files || []);
    fileInput.value = '';
    const wantsEphemeral = pendingAttachEphemeral;
    pendingAttachEphemeral = false;
    uploadFiles(files, wantsEphemeral);
  });

  cameraInput.addEventListener('change', () => {
    const files = Array.from(cameraInput.files || []);
    cameraInput.value = '';
    const wantsEphemeral = pendingCameraEphemeral;
    pendingCameraEphemeral = false;
    uploadFiles(files, wantsEphemeral);
  });

  // =====================================================================
  // Câmera própria (v61)
  //
  // A câmera do sistema (o <input capture>) não deixa o site escolher nada:
  // o flash fica no automático do iPhone e o espelhamento da frontal segue o
  // Ajustes. Esta câmera usa getUserMedia e abre SEMPRE com o flash desligado
  // e a foto sem espelhar; os dois são botões no topo (o espelho só aparece
  // na câmera frontal, no modo Foto). A prévia mostra exatamente como a foto
  // vai sair. Depois de tirar: Refazer / Enviar. "Usar câmera do sistema"
  // continua disponível (e é pra onde vai quem não tem getUserMedia).
  //
  // Flash: traseira com lanterna (torch) acende a lanterna na hora da foto e
  // fica acesa enquanto grava vídeo; frontal usa a tela branca. Se a
  // traseira não tiver lanterna disponível no navegador, o botão some.
  // =====================================================================
  const cam = document.getElementById('cam');
  const camVideo = document.getElementById('cam-video');
  const camReview = document.getElementById('cam-review');
  const camScreenFlash = document.getElementById('cam-screen-flash');
  const camMsg = document.getElementById('cam-msg');
  const camMsgText = document.getElementById('cam-msg-text');
  const camHintEl = document.getElementById('cam-hint');
  const camTimer = document.getElementById('cam-timer');
  const camFlashBtn = document.getElementById('cam-flash');
  const camMirrorBtn = document.getElementById('cam-mirror');
  const camOnceBtn = document.getElementById('cam-once');
  const camShutter = document.getElementById('cam-shutter');
  const camSwitchBtn = document.getElementById('cam-switch');
  const camModeBtns = Array.from(cam.querySelectorAll('.cam-mode'));
  const CAM_FACING_KEY = 'private-chat:cam-facing';

  let camOpen = false;
  const CAM = {
    stream: null,
    facing: 'environment',
    actualFacing: 'environment',
    mode: 'photo',
    flash: false,
    mirror: false,
    torchCapable: false,
    multi: true,
    opening: 0,
    busy: false,
    recorder: null,
    chunks: [],
    recStart: 0,
    recTick: null,
    discardRec: false,
    review: null,
    noMic: false,
  };
  try {
    const saved = localStorage.getItem(CAM_FACING_KEY);
    if (saved === 'user' || saved === 'environment') CAM.facing = saved;
  } catch (_) { /* ok */ }

  const camSleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const camIsFront = () => CAM.actualFacing === 'user';
  function camStamp() {
    const d = new Date();
    const z = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}`;
  }

  let camHintTimer = null;
  function camHint(text, ms) {
    camHintEl.textContent = text;
    camHintEl.classList.add('show');
    clearTimeout(camHintTimer);
    camHintTimer = setTimeout(() => camHintEl.classList.remove('show'), ms || 1400);
  }

  function paintCam() {
    const photo = CAM.mode === 'photo';
    const front = camIsFront();
    const recording = !!CAM.recorder;
    cam.classList.toggle('is-review', !!CAM.review);
    cam.classList.toggle('is-recording', recording);
    cam.classList.toggle('is-video-mode', !photo);
    camModeBtns.forEach((b) => {
      const on = b.dataset.mode === CAM.mode;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });
    camVideo.classList.toggle('is-mirrored', photo && front && CAM.mirror);
    const flashAvail = photo ? (CAM.torchCapable || front) : CAM.torchCapable;
    camFlashBtn.classList.toggle('hidden', !flashAvail);
    camFlashBtn.classList.toggle('is-on', CAM.flash);
    camFlashBtn.setAttribute('aria-pressed', String(CAM.flash));
    camFlashBtn.setAttribute('aria-label', CAM.flash ? 'Flash ligado' : 'Flash desligado');
    camMirrorBtn.classList.toggle('hidden', !(photo && front));
    camMirrorBtn.classList.toggle('is-on', CAM.mirror);
    camMirrorBtn.setAttribute('aria-pressed', String(CAM.mirror));
    camMirrorBtn.setAttribute('aria-label', CAM.mirror ? 'Espelhar foto: ligado' : 'Espelhar foto: desligado');
    camSwitchBtn.classList.toggle('hidden', !CAM.multi);
    camSwitchBtn.disabled = recording;
    camShutter.setAttribute('aria-label', photo ? 'Tirar foto' : (recording ? 'Parar gravação' : 'Gravar vídeo'));
    camTimer.classList.toggle('hidden', !recording);
  }

  function setTorch(on) {
    const track = CAM.stream && CAM.stream.getVideoTracks()[0];
    if (!track || !CAM.torchCapable || !track.applyConstraints) return Promise.resolve();
    return track.applyConstraints({ advanced: [{ torch: !!on }] }).catch(() => {});
  }

  function stopCamStream() {
    if (CAM.stream) {
      CAM.stream.getTracks().forEach((t) => { t.onended = null; t.stop(); });
    }
    CAM.stream = null;
    camVideo.srcObject = null;
  }

  function camErrorText(err) {
    const name = err && err.name;
    if (name === 'NotAllowedError' || name === 'SecurityError') {
      return 'O navegador não liberou a câmera. No iPhone: toque em "aA" na barra do Safari › Ajustes do Site › Câmera › Permitir. Ou use a câmera do sistema.';
    }
    if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'Nenhuma câmera encontrada neste aparelho.';
    if (name === 'NotReadableError') return 'A câmera está ocupada por outro app. Feche o outro app e tente de novo.';
    return 'Não deu pra abrir a câmera.';
  }

  async function startCamStream() {
    const token = ++CAM.opening;
    stopCamStream();
    camMsg.classList.add('hidden');
    cam.classList.add('is-starting');
    const photo = CAM.mode === 'photo';
    const video = {
      facingMode: { ideal: CAM.facing },
      width: { ideal: photo ? 4032 : 1920 },
      height: { ideal: photo ? 3024 : 1080 },
    };
    let stream = null;
    let error = null;
    CAM.noMic = false;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video, audio: !photo });
    } catch (err) {
      error = err;
      // Vídeo: se foi o microfone que falhou, grava sem som em vez de travar.
      if (!photo) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video, audio: false });
          CAM.noMic = true;
          error = null;
        } catch (err2) { error = err2; }
      }
    }
    if (token !== CAM.opening || !camOpen) {
      if (stream) stream.getTracks().forEach((t) => t.stop());
      return;
    }
    cam.classList.remove('is-starting');
    if (!stream) {
      camMsgText.textContent = camErrorText(error);
      camMsg.classList.remove('hidden');
      return;
    }
    CAM.stream = stream;
    const track = stream.getVideoTracks()[0];
    const settings = (track && track.getSettings) ? track.getSettings() : {};
    CAM.actualFacing = settings.facingMode === 'user' || settings.facingMode === 'environment' ? settings.facingMode : CAM.facing;
    let caps = {};
    try { caps = (track && track.getCapabilities) ? track.getCapabilities() : {}; } catch (_) { caps = {}; }
    CAM.torchCapable = !!caps.torch;
    if (track) {
      track.onended = () => {
        if (camOpen && !document.hidden && !CAM.review && CAM.stream === stream) startCamStream();
      };
    }
    camVideo.srcObject = stream;
    camVideo.play().catch(() => {});
    if (CAM.noMic) camHint('Sem acesso ao microfone: o vídeo vai sem som', 2600);
    if (CAM.flash && !photo) setTorch(true);
    paintCam();
    try {
      const devs = await navigator.mediaDevices.enumerateDevices();
      const n = devs.filter((d) => d.kind === 'videoinput').length;
      CAM.multi = n !== 1;
    } catch (_) { CAM.multi = true; }
    if (token === CAM.opening) paintCam();
  }

  function openCamera() {
    if (!myName()) { focusNameInput(); return; }
    if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) || window.isSecureContext === false) {
      useSystemCamera();
      return;
    }
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    camOpen = true;
    CAM.mode = 'photo';
    CAM.flash = false;
    CAM.mirror = false;
    CAM.torchCapable = false;
    CAM.actualFacing = CAM.facing;
    setReview(null);
    setOnce(onceArmed);
    cam.classList.remove('hidden');
    paintCam();
    startCamStream();
  }

  function closeCamera() {
    if (!camOpen) return;
    camOpen = false;
    CAM.opening++;
    if (CAM.recorder) {
      CAM.discardRec = true;
      try { CAM.recorder.stop(); } catch (_) { /* ok */ }
    }
    clearInterval(CAM.recTick);
    setReview(null, true);
    stopCamStream();
    camScreenFlash.classList.remove('is-on');
    camMsg.classList.add('hidden');
    cam.classList.add('hidden');
    cam.classList.remove('is-starting');
    setOnce(false);
  }

  // Saída pra câmera nativa: leva junto a escolha de visualização única.
  function useSystemCamera() {
    pendingCameraEphemeral = onceArmed;
    closeCamera();
    setOnce(false);
    cameraInput.click();
  }

  function setReview(file, quiet) {
    if (CAM.review) URL.revokeObjectURL(CAM.review.url);
    const old = camReview.querySelector('video');
    if (old) { old.pause(); old.removeAttribute('src'); old.load(); }
    camReview.replaceChildren();
    if (!file) {
      CAM.review = null;
      if (!quiet && CAM.stream) camVideo.play().catch(() => {});
      paintCam();
      return;
    }
    const url = URL.createObjectURL(file);
    CAM.review = { file, url };
    const isVideo = file.type.startsWith('video/');
    const el = document.createElement(isVideo ? 'video' : 'img');
    el.className = 'cam-review-media';
    if (isVideo) {
      el.controls = true;
      el.playsInline = true;
      el.loop = true;
      el.autoplay = true;
    } else {
      el.alt = 'Foto tirada';
      el.draggable = false;
    }
    el.src = url;
    camReview.appendChild(el);
    if (isVideo) el.play().catch(() => {});
    camVideo.pause();
    setTorch(false);
    paintCam();
  }

  async function takePhoto() {
    if (CAM.busy || !CAM.stream || CAM.review) return;
    const w = camVideo.videoWidth;
    const h = camVideo.videoHeight;
    if (!w || !h) return;
    CAM.busy = true;
    const front = camIsFront();
    let torchOn = false;
    try {
      if (CAM.flash) {
        if (front) {
          camScreenFlash.classList.add('is-on');
          await camSleep(380);
        } else if (CAM.torchCapable) {
          await setTorch(true);
          torchOn = true;
          await camSleep(650);
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (front && CAM.mirror) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(camVideo, 0, 0, w, h);
      cam.classList.add('is-snap');
      setTimeout(() => cam.classList.remove('is-snap'), 160);
      const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.92));
      if (!blob) throw new Error('toBlob');
      if (!camOpen) return;
      setReview(new File([blob], `foto-${camStamp()}.jpg`, { type: 'image/jpeg' }));
    } catch (_) {
      camHint('Não deu pra tirar a foto. Tenta de novo.', 2200);
    } finally {
      if (torchOn) setTorch(false);
      camScreenFlash.classList.remove('is-on');
      CAM.busy = false;
    }
  }

  function pickRecorderType() {
    const list = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) return '';
    return list.find((t) => { try { return MediaRecorder.isTypeSupported(t); } catch (_) { return false; } }) || '';
  }

  function paintRecTimer() {
    const sec = Math.floor((Date.now() - CAM.recStart) / 1000);
    camTimer.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  }

  // Nome próprio de propósito: com o mesmo nome da gravação de áudio do
  // composer, esta aqui (declarada depois) tomava o lugar daquela e o botão
  // do microfone não fazia nada (v61 a v70).
  function startCamRecording() {
    if (!CAM.stream || CAM.recorder || CAM.review) return;
    if (!window.MediaRecorder) {
      camHint('Este navegador não grava vídeo aqui. Use a câmera do sistema.', 2600);
      return;
    }
    const type = pickRecorderType();
    let rec;
    try {
      rec = new MediaRecorder(CAM.stream, type ? { mimeType: type, videoBitsPerSecond: 6000000 } : undefined);
    } catch (_) {
      try { rec = new MediaRecorder(CAM.stream); } catch (e2) {
        camHint('Não deu pra gravar. Use a câmera do sistema.', 2600);
        return;
      }
    }
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      const mt = ((rec.mimeType || type || 'video/mp4').split(';')[0]) || 'video/mp4';
      const ext = mt.includes('webm') ? 'webm' : (mt.includes('quicktime') ? 'mov' : 'mp4');
      CAM.recorder = null;
      clearInterval(CAM.recTick);
      if (CAM.flash && !CAM.discardRec) setTorch(false);
      if (CAM.discardRec || !camOpen) { CAM.discardRec = false; paintCam(); return; }
      const blob = new Blob(chunks, { type: mt });
      if (!blob.size) { camHint('A gravação veio vazia. Tenta de novo.', 2200); paintCam(); return; }
      setReview(new File([blob], `video-${camStamp()}.${ext}`, { type: mt }));
    };
    rec.start(1000);
    CAM.recorder = rec;
    CAM.recStart = Date.now();
    paintRecTimer();
    clearInterval(CAM.recTick);
    CAM.recTick = setInterval(paintRecTimer, 500);
    paintCam();
  }

  function stopCamRecording() {
    if (CAM.recorder && CAM.recorder.state !== 'inactive') {
      try { CAM.recorder.stop(); } catch (_) { /* ok */ }
    }
  }

  function camEscape() {
    if (CAM.review) setReview(null);
    else closeCamera();
  }

  camShutter.addEventListener('click', () => {
    if (CAM.review) return;
    if (CAM.mode === 'photo') takePhoto();
    else if (CAM.recorder) stopCamRecording();
    else startCamRecording();
  });
  camFlashBtn.addEventListener('click', () => {
    CAM.flash = !CAM.flash;
    if (CAM.mode === 'video') setTorch(CAM.flash);
    camHint(CAM.flash ? 'Flash ligado' : 'Flash desligado');
    paintCam();
  });
  camMirrorBtn.addEventListener('click', () => {
    CAM.mirror = !CAM.mirror;
    camHint(CAM.mirror ? 'Foto espelhada' : 'Foto sem espelhar');
    paintCam();
  });
  camOnceBtn.addEventListener('click', () => {
    setOnce(!onceArmed);
    camHint(onceArmed ? 'Visualização única ligada' : 'Visualização única desligada');
  });
  camSwitchBtn.addEventListener('click', () => {
    if (CAM.recorder || CAM.review) return;
    CAM.facing = camIsFront() ? 'environment' : 'user';
    try { localStorage.setItem(CAM_FACING_KEY, CAM.facing); } catch (_) { /* ok */ }
    CAM.actualFacing = CAM.facing;
    paintCam();
    startCamStream();
  });
  camModeBtns.forEach((b) => b.addEventListener('click', () => {
    const m = b.dataset.mode;
    if (m === CAM.mode || CAM.recorder || CAM.review) return;
    setTorch(false);
    CAM.mode = m;
    paintCam();
    startCamStream();
  }));
  document.getElementById('cam-close').addEventListener('click', closeCamera);
  document.getElementById('cam-retake').addEventListener('click', () => setReview(null));
  document.getElementById('cam-send').addEventListener('click', () => {
    if (!CAM.review) return;
    const file = CAM.review.file;
    const once = onceArmed;
    closeCamera();
    uploadFiles([file], once);
  });
  document.getElementById('cam-native').addEventListener('click', useSystemCamera);
  document.getElementById('cam-msg-native').addEventListener('click', useSystemCamera);

  // App em segundo plano: o iPhone corta a câmera. Gravação em andamento vira
  // prévia; na volta, a câmera religa sozinha.
  document.addEventListener('visibilitychange', () => {
    if (!camOpen) return;
    if (document.hidden) {
      if (CAM.recorder) stopCamRecording();
      return;
    }
    const track = CAM.stream && CAM.stream.getVideoTracks()[0];
    if (!CAM.review && (!track || track.readyState === 'ended')) startCamStream();
  });

  // =====================================================================
  // Pequenos confortos: "digitando…", contador de não lidas no título,
  // colar/arrastar imagem e atalhos de formatação
  // =====================================================================
  const typingEl = document.getElementById('typing-indicator');
  let typingTimer = null;
  let lastTypingPing = 0;

  function hideTyping() {
    clearTimeout(typingTimer);
    typingTimer = null;
    typingEl.classList.add('hidden');
  }
  // O aviso some sozinho se os pings pararem (a pessoa parou de digitar ou
  // fechou a aba) e na hora que a mensagem dela chega.
  function showTyping() {
    typingEl.textContent = 'digitando…';
    typingEl.classList.remove('hidden');
    clearTimeout(typingTimer);
    typingTimer = setTimeout(hideTyping, 4500);
  }
  // No máximo um ping a cada 2,5s enquanto houver texto no campo. Não manda
  // nada do que está sendo escrito - só o nome.
  function pingTyping() {
    if (!textInput.value.trim() || !myName()) return;
    const now = Date.now();
    if (now - lastTypingPing < 2500) return;
    lastTypingPing = now;
    fetch(api('/api/typing'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: myName() }),
    }).catch(() => {});
  }
  textInput.addEventListener('input', pingTyping);

  // Mensagem chegou com a aba em segundo plano: "(2) conversa" na aba, só
  // um número - nada do conteúdo nem de quem mandou vai parar no título.
  const BASE_TITLE = document.title;
  let unreadCount = 0;
  function noteUnread() {
    if (!document.hidden) return;
    unreadCount += 1;
    document.title = `(${unreadCount}) ${BASE_TITLE}`;
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && unreadCount) {
      unreadCount = 0;
      document.title = BASE_TITLE;
    }
  });

  // Colar (Ctrl/Cmd+V) uma imagem ou GIF direto no campo de mensagem envia
  // como mídia - print de tela no computador, GIF copiado do teclado no
  // celular. Se junto veio texto de verdade (planilha, editor de texto, que
  // copiam os dois), vale o texto: quem cola texto quer texto.
  textInput.addEventListener('paste', (e) => {
    const cd = e.clipboardData;
    if (!cd) return;
    const files = Array.from(cd.files || []);
    if (!files.length) return;
    if ((cd.getData('text/plain') || '').trim()) return;
    e.preventDefault();
    uploadFiles(files, false);
  });

  // Arrastar arquivo pra dentro da conversa (desktop) envia também.
  chatScreen.addEventListener('dragover', (e) => {
    if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    chatScreen.classList.add('is-dragover');
  });
  chatScreen.addEventListener('dragleave', (e) => {
    if (e.target === chatScreen || !chatScreen.contains(e.relatedTarget)) {
      chatScreen.classList.remove('is-dragover');
    }
  });
  chatScreen.addEventListener('drop', (e) => {
    chatScreen.classList.remove('is-dragover');
    const files = Array.from((e.dataTransfer && e.dataTransfer.files) || []);
    if (!files.length) return;
    e.preventDefault();
    uploadFiles(files, false);
  });

  // Ctrl/Cmd+B, +I e +Shift+X envolvem a seleção nos marcadores de negrito,
  // itálico e riscado (ver renderRich) - o mesmo atalho de qualquer editor.
  function wrapSelection(mark) {
    const start = textInput.selectionStart;
    const end = textInput.selectionEnd;
    const selected = textInput.value.slice(start, end);
    textInput.setRangeText(`${mark}${selected}${mark}`, start, end, 'end');
    // Com seleção: mantém o trecho selecionado. Sem: cursor entre os dois.
    textInput.setSelectionRange(start + mark.length, end + mark.length);
    syncTextInputUI();
  }
  textInput.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const key = e.key.toLowerCase();
    let mark = null;
    if (key === 'b' && !e.shiftKey) mark = '*';
    else if (key === 'i' && !e.shiftKey) mark = '_';
    else if (key === 'x' && e.shiftKey) mark = '~';
    if (!mark) return;
    e.preventDefault();
    wrapSelection(mark);
  });

  // =====================================================================
  // Seletor de emoji
  //
  // Uma grade por categoria, usada em dois lugares: a aba "Emoji" da bandeja
  // (insere no campo de mensagem - útil principalmente no computador, que
  // não tem teclado de emoji à mão) e a folha de reação (reagir com qualquer
  // emoji / trocar os atalhos). Sem biblioteca: a lista é só texto.
  // =====================================================================
  const EMOJI_CATEGORIES = [
    {
      icon: '😀',
      label: 'Carinhas',
      emojis: '😀 😃 😄 😁 😆 😅 🤣 😂 🙂 🙃 😉 😊 😇 🥰 😍 🤩 😘 😗 😚 😙 😋 😛 😜 🤪 😝 🤑 🤗 🤭 🤫 🤔 🤐 🤨 😐 😑 😶 😏 😒 🙄 😬 🤥 😌 😔 😪 🤤 😴 😷 🤒 🤕 🤢 🤮 🤧 🥵 🥶 🥴 😵 🤯 🤠 🥳 😎 🤓 🧐 😕 😟 🙁 ☹️ 😮 😯 😲 😳 🥺 😦 😧 😨 😰 😥 😢 😭 😱 😖 😣 😞 😓 😩 😫 🥱 😤 😡 😠 🤬 😈 👿 💀 ☠️ 💩 🤡 👹 👺 👻 👽 👾 🤖 😺 😸 😹 😻 😼 😽 🙀 😿 😾 🙈 🙉 🙊',
    },
    {
      icon: '👍',
      label: 'Gestos e pessoas',
      emojis: '👋 🤚 🖐️ ✋ 🖖 👌 🤌 🤏 ✌️ 🤞 🤟 🤘 🤙 👈 👉 👆 🖕 👇 ☝️ 👍 👎 ✊ 👊 🤛 🤜 👏 🙌 👐 🤲 🤝 🙏 ✍️ 💅 🤳 💪 🦵 🦶 👂 👃 🧠 👀 👁️ 👅 👄 💋 👶 🧒 👦 👧 🧑 👨 👩 🧔 👴 👵 🙅 🙆 💁 🙋 🙇 🤦 🤷 💃 🕺 👯 🧘 🛀 🛌 👫 👬 👭 💏 💑 👪',
    },
    {
      icon: '❤️',
      label: 'Corações e símbolos',
      emojis: '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟 ♥️ 💌 💤 💢 💥 💫 💦 💨 🕳️ 💬 💭 🔥 ✨ ⭐ 🌟 ⚡ 🎉 🎊 💯 ✅ ❌ ❗ ❓ ⚠️ 🚫 🔞 ♻️ ➕ ➖ ✔️ 🆗 🆒 🆕 🔝 🔴 🟠 🟡 🟢 🔵 🟣 ⚫ ⚪',
    },
    {
      icon: '🐶',
      label: 'Animais e natureza',
      emojis: '🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🐔 🐧 🐦 🐤 🦆 🦉 🦇 🐺 🐴 🦄 🐝 🦋 🐌 🐞 🐜 🕷️ 🐢 🐍 🦎 🐙 🦑 🦀 🐠 🐟 🐬 🐳 🦈 🐊 🐘 🦒 🐕 🐈 🐇 🌵 🎄 🌲 🌳 🌴 🌱 🌿 ☘️ 🍀 🍂 🍁 🌷 🌹 🥀 🌺 🌸 🌼 🌻 🌞 🌝 🌚 🌙 🌈 ☀️ ⛅ ☁️ 🌧️ ⛈️ ❄️ ☃️ 🌊',
    },
    {
      icon: '🍔',
      label: 'Comida e bebida',
      emojis: '🍏 🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🥑 🍆 🥕 🌽 🌶️ 🥔 🍞 🥐 🧀 🥚 🍳 🥞 🥓 🍗 🍖 🌭 🍔 🍟 🍕 🥪 🌮 🌯 🥗 🍝 🍜 🍲 🍣 🍱 🍤 🍙 🍚 🍦 🍧 🍨 🍩 🍪 🎂 🍰 🧁 🍫 🍬 🍭 🍿 ☕ 🍵 🥤 🧃 🍺 🍻 🥂 🍷 🥃 🍸 🍹 🍾 🧉',
    },
    {
      icon: '⚽',
      label: 'Atividades e objetos',
      emojis: '⚽ 🏀 🏈 ⚾ 🎾 🏐 🎱 🏓 🏸 🥊 🏋️ 🚴 🏊 🏄 🎮 🕹️ 🎲 🧩 🎯 🎳 🎬 🎤 🎧 🎼 🎹 🥁 🎸 🎻 🎨 📷 📸 🎥 📱 💻 ⌨️ 🖥️ 📺 ⏰ ⌛ 💡 🔦 🕯️ 💸 💵 💰 💳 💎 🔧 🔨 🔑 🔒 🔓 🎁 🎈 📦 ✉️ 📌 📎 ✂️ 📝 📚 📖 🔍 💊 🩹 🧸 👑 💍 👓 🕶️ 👗 👕 👟 👠 🎒',
    },
    {
      icon: '✈️',
      label: 'Viagem e lugares',
      emojis: '🚗 🚕 🚌 🏎️ 🚓 🚑 🚒 🚚 🚜 🏍️ 🚲 ✈️ 🚀 🛸 🚁 ⛵ 🚢 🚂 🚇 ⛽ 🚦 🗺️ 🏠 🏡 🏢 🏥 🏫 ⛪ 🏖️ 🏝️ ⛰️ 🏔️ 🌋 🏕️ 🌅 🌄 🌃 🌆 🎡 🎢 🗽 🗼 🇧🇷',
    },
  ];

  const RECENT_EMOJI_KEY = 'private-chat:recent-emojis';
  const RECENT_EMOJI_MAX = 24;
  function loadRecentEmojis() {
    try {
      const parsed = JSON.parse(localStorage.getItem(RECENT_EMOJI_KEY) || '[]');
      if (Array.isArray(parsed)) return parsed.filter(isSingleEmoji).slice(0, RECENT_EMOJI_MAX);
    } catch (e) { /* começa vazio */ }
    return [];
  }
  let recentEmojis = loadRecentEmojis();
  function noteRecentEmoji(emoji) {
    recentEmojis = [emoji, ...recentEmojis.filter((x) => x !== emoji)].slice(0, RECENT_EMOJI_MAX);
    try {
      localStorage.setItem(RECENT_EMOJI_KEY, JSON.stringify(recentEmojis));
    } catch (e) { /* sem espaço: os recentes só não sobrevivem ao reload */ }
  }

  // Monta (uma vez, na primeira abertura) a grade dentro de scrollEl e as
  // abinhas de categoria dentro de catsEl. onPick(emoji) decide o que fazer
  // com o toque. opts.keepFocus: não deixa o clique roubar o foco do campo
  // de mensagem (bandeja no desktop).
  function createEmojiPicker(catsEl, scrollEl, onPick, opts) {
    let built = false;
    let recentSection = null;
    let recentGrid = null;

    function fillGrid(grid, emojis) {
      const frag = document.createDocumentFragment();
      for (const emoji of emojis) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'emoji-btn';
        btn.dataset.emoji = emoji;
        btn.textContent = emoji;
        frag.appendChild(btn);
      }
      grid.replaceChildren(frag);
    }

    function addCategory(icon, label, emojis) {
      const section = document.createElement('div');
      section.className = 'emoji-section';
      const title = document.createElement('div');
      title.className = 'emoji-section-title';
      title.textContent = label;
      const grid = document.createElement('div');
      grid.className = 'emoji-grid';
      fillGrid(grid, emojis);
      section.appendChild(title);
      section.appendChild(grid);
      scrollEl.appendChild(section);

      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'emoji-cat';
      tab.title = label;
      tab.setAttribute('aria-label', label);
      tab.textContent = icon;
      // scrollEl é position:relative (CSS), então offsetTop já é a posição
      // da seção dentro da área rolável.
      tab.addEventListener('click', () => { scrollEl.scrollTop = section.offsetTop; });
      catsEl.appendChild(tab);
      return { section, grid, tab };
    }

    function build() {
      if (built) return;
      built = true;
      const recent = addCategory('🕒', 'Recentes', []);
      recentSection = recent.section;
      recentGrid = recent.grid;
      for (const cat of EMOJI_CATEGORIES) {
        addCategory(cat.icon, cat.label, cat.emojis.split(' '));
      }
      scrollEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.emoji-btn');
        if (!btn) return;
        noteRecentEmoji(btn.dataset.emoji);
        onPick(btn.dataset.emoji);
      });
      if (opts && opts.keepFocus) {
        const keep = (e) => e.preventDefault();
        scrollEl.addEventListener('mousedown', keep);
        catsEl.addEventListener('mousedown', keep);
      }
    }

    // Chamado a cada abertura: os "Recentes" só são atualizados aqui, nunca
    // no meio do uso - a grade não pode andar embaixo do dedo.
    function open() {
      build();
      fillGrid(recentGrid, recentEmojis);
      recentSection.classList.toggle('hidden', recentEmojis.length === 0);
      catsEl.firstChild.classList.toggle('hidden', recentEmojis.length === 0);
      scrollEl.scrollTop = 0;
    }

    return { open };
  }

  // =====================================================================
  // Bandeja: Emoji / Figurinhas / GIFs
  // =====================================================================
  const tray = document.getElementById('tray');
  const trayBtn = document.getElementById('tray-btn');
  const trayTabBtns = Array.from(tray.querySelectorAll('.tray-tab'));
  const trayPanes = Array.from(tray.querySelectorAll('.tray-pane'));
  const stickerScroll = document.getElementById('sticker-scroll');
  const stickerGrid = document.getElementById('sticker-grid');
  const stickerEmpty = document.getElementById('sticker-empty');
  const stickerFileInput = document.getElementById('sticker-file-input');
  const gifScroll = document.getElementById('gif-scroll');
  const gifGrid = document.getElementById('gif-grid');
  const gifEmpty = document.getElementById('gif-empty');
  const gifSentinel = document.getElementById('gif-sentinel');
  const gifFileInput = document.getElementById('gif-file-input');
  const gifSearchForm = document.getElementById('gif-search-form');
  const gifSearchInput = document.getElementById('gif-search-input');
  const GIF_EMPTY_SAVED_TEXT = gifEmpty.textContent;
  const stickerSearchForm = document.getElementById('sticker-search-form');
  const stickerSearchInput = document.getElementById('sticker-search-input');
  const stickerLinkBtn = document.getElementById('sticker-link-btn');
  const stickerGiphyAttrib = document.getElementById('sticker-giphy-attrib');
  const stickerSentinel = document.getElementById('sticker-sentinel');
  const waImportBtn = document.getElementById('wa-import-btn');
  const STICKER_EMPTY_SAVED_TEXT = stickerEmpty.textContent;

  const TRAY_TAB_KEY = 'private-chat:tray-tab';
  const TRAY_TABS = ['emoji', 'stickers', 'gifs'];
  let trayTab = TRAY_TABS.includes(localStorage.getItem(TRAY_TAB_KEY))
    ? localStorage.getItem(TRAY_TAB_KEY)
    : 'emoji';

  function insertEmojiAtCursor(emoji) {
    // selectionStart/End sobrevivem ao blur, então isto funciona também no
    // celular, onde a bandeja fica no lugar do teclado e o campo está sem
    // foco de propósito.
    const start = textInput.selectionStart == null ? textInput.value.length : textInput.selectionStart;
    const end = textInput.selectionEnd == null ? start : textInput.selectionEnd;
    textInput.setRangeText(emoji, start, end, 'end');
    syncTextInputUI();
    pingTyping();
  }

  const trayEmojiPicker = createEmojiPicker(
    document.getElementById('tray-emoji-cats'),
    document.getElementById('tray-emoji-scroll'),
    insertEmojiAtCursor,
    { keepFocus: true },
  );

  function isTrayOpen() {
    return !tray.classList.contains('hidden');
  }

  function syncTrayHeightVar() {
    // O botão flutuante "ir pro fim" sobe junto (ver .scroll-bottom-btn).
    document.documentElement.style.setProperty('--tray-h', `${isTrayOpen() ? tray.offsetHeight : 0}px`);
  }

  function showTrayTab(tab) {
    trayTab = tab;
    try { localStorage.setItem(TRAY_TAB_KEY, tab); } catch (e) { /* ignora */ }
    trayTabBtns.forEach((b) => {
      const active = b.dataset.tab === tab;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    trayPanes.forEach((p) => p.classList.toggle('hidden', p.dataset.pane !== tab));
    if (tab === 'emoji') trayEmojiPicker.open();
    else renderLibrary();
  }

  function openTray() {
    if (isTrayOpen()) return;
    const stick = isNearBottom();
    // No celular a bandeja toma o lugar do teclado; os dois juntos não
    // deixariam sobrar conversa nenhuma na tela.
    if (isTouchPrimary) textInput.blur();
    tray.classList.remove('hidden');
    trayBtn.classList.add('is-active');
    trayBtn.setAttribute('aria-expanded', 'true');
    showTrayTab(trayTab);
    syncTrayHeightVar();
    if (stick) scrollToBottom();
  }

  function closeTray() {
    if (!isTrayOpen()) return;
    tray.classList.add('hidden');
    trayBtn.classList.remove('is-active');
    trayBtn.setAttribute('aria-expanded', 'false');
    syncTrayHeightVar();
  }

  // mousedown + preventDefault: abrir/fechar a bandeja não tira o foco (nem
  // o cursor) do campo de mensagem no desktop.
  trayBtn.addEventListener('mousedown', (e) => e.preventDefault());
  trayBtn.addEventListener('click', () => (isTrayOpen() ? closeTray() : openTray()));
  trayTabBtns.forEach((b) => {
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', () => showTrayTab(b.dataset.tab));
  });
  textInput.addEventListener('focus', () => {
    if (isTouchPrimary) closeTray();
  });
  window.addEventListener('resize', syncTrayHeightVar);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', syncTrayHeightVar);

  // ---- coleção compartilhada de figurinhas e GIFs ----
  //
  // `library` espelha data.stickers do servidor: chega no /api/boot e é
  // rebuscada quando o SSE avisa "stickers-changed" (o outro lado adicionou
  // ou removeu algo). Os tiles são guardados por id e REAPROVEITADOS a cada
  // redesenho - mover um <img> no DOM não rebaixa o arquivo, recriar sim.
  let library = [];
  let stickerMode = 'saved'; // 'saved' | 'search' (resultados do GIPHY)
  let giphyEnabled = false;
  let stickerToolsEnabled = false; // o servidor converte vídeo/GIF/link (ffmpeg)
  let waImportEnabled = false;     // o servidor lê as favoritas do WhatsApp do Mac
  const libraryTiles = new Map(); // id do item -> elemento do tile

  function libraryOf(kind) {
    return library
      .filter((s) => s.kind === kind)
      .sort((a, b) => (b.lastUsed || b.ts || 0) - (a.lastUsed || a.ts || 0));
  }

  const ADD_TILE_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  function makeAddTile(label) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'tray-add-tile';
    tile.title = label;
    tile.setAttribute('aria-label', label);
    tile.innerHTML = ADD_TILE_SVG;
    return tile;
  }
  const stickerAddTile = makeAddTile('Criar figurinha de foto, vídeo ou GIF da galeria');
  const gifAddTile = makeAddTile('Adicionar um GIF da galeria');

  function buildLibraryTile(item) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = item.kind === 'gif' ? 'gif-tile' : 'sticker-tile';
    tile.dataset.id = item.id;
    tile.dataset.kind = item.kind;
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.decoding = 'async';
    img.draggable = false;
    img.alt = item.kind === 'gif' ? 'GIF' : 'Figurinha';
    // GIF salvo mostra a miniatura parada (leve); o arquivo animado só é
    // baixado por quem recebe a mensagem. Figurinha já é pequena.
    const mediaId = item.kind === 'gif' ? (item.thumbId || item.mediaId) : item.mediaId;
    img.src = api(`/api/media/${mediaId}`);
    img.addEventListener('load', () => img.classList.add('is-loaded'));
    tile.appendChild(img);
    if (item.kind === 'gif') {
      const badge = document.createElement('span');
      badge.className = 'gif-badge';
      badge.textContent = 'GIF';
      tile.appendChild(badge);
    }
    return tile;
  }

  function renderLibraryGrid(grid, kind, addTile, emptyEl) {
    const items = libraryOf(kind);
    const wanted = new Set(items.map((s) => s.id));
    for (const [id, tile] of libraryTiles) {
      if (tile.dataset.kind === kind && !wanted.has(id)) libraryTiles.delete(id);
    }
    const nodes = [addTile];
    for (const item of items) {
      let tile = libraryTiles.get(item.id);
      if (!tile) {
        tile = buildLibraryTile(item);
        libraryTiles.set(item.id, tile);
      }
      nodes.push(tile);
    }
    grid.replaceChildren(...nodes);
    emptyEl.classList.toggle('hidden', items.length > 0);
  }

  function renderLibrary() {
    if (stickerMode === 'saved') {
      stickerEmpty.textContent = STICKER_EMPTY_SAVED_TEXT;
      renderLibraryGrid(stickerGrid, 'sticker', stickerAddTile, stickerEmpty);
    }
    if (gifMode === 'saved') {
      gifEmpty.textContent = GIF_EMPTY_SAVED_TEXT;
      renderLibraryGrid(gifGrid, 'gif', gifAddTile, gifEmpty);
    }
  }

  function mergeLibraryItem(item) {
    if (!item || !item.id) return;
    if (!library.some((s) => s.id === item.id)) library.push(item);
    renderLibrary();
  }

  async function refreshLibrary() {
    try {
      const res = await fetch(api('/api/stickers'));
      if (!res.ok) return;
      const data = await res.json();
      library = Array.isArray(data.stickers) ? data.stickers : [];
      if (typeof data.waImport === 'boolean' && data.waImport !== waImportEnabled) {
        waImportEnabled = data.waImport;
        syncStickerHeader();
      }
      renderLibrary();
    } catch (e) {
      // sem rede agora: a bandeja fica como estava
    }
  }

  // Estado que o servidor entrega logo depois do login, além das mensagens.
  async function loadBoot() {
    try {
      const res = await fetch(api(`/api/boot?name=${encodeURIComponent(myName())}`));
      if (!res.ok) return;
      const data = await res.json();
      if (validQuickReactions(data.quickReactions)) {
        quickReactions = data.quickReactions;
        saveLocalQuickReactions();
      }
      library = Array.isArray(data.stickers) ? data.stickers : [];
      giphyEnabled = !!data.giphy;
      stickerToolsEnabled = !!data.stickerTools;
      waImportEnabled = !!data.waImport;
      setVaultEnabled(!!data.vault);
      applyHeartConfig(data.heart || null);
      gifSearchForm.classList.toggle('hidden', !giphyEnabled);
      syncStickerHeader();
      hermesCfg = data.hermes || null;
      renderLibrary();
    } catch (e) {
      // sem rede: fica com o que o localStorage já tinha
    }
  }

  let librarySendBusy = false;
  async function sendLibraryItem(id) {
    const sender = myName();
    if (!sender) {
      focusNameInput();
      return;
    }
    // Toque duplo ansioso não manda a mesma figurinha duas vezes.
    if (librarySendBusy) return;
    librarySendBusy = true;
    const replyToId = replyingTo ? replyingTo.id : undefined;
    clearReplyingTo();
    try {
      const res = await fetch(api(`/api/stickers/${id}/send`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender, replyToId }),
      });
      if (res.ok) acceptSent(await res.json());
      else {
        if (res.status === 401) sessionGone();
        toast('Não foi possível enviar.');
      }
    } catch (e) {
      toast('Erro de conexão ao enviar.');
    } finally {
      setTimeout(() => { librarySendBusy = false; }, 350);
    }
  }

  async function removeLibraryItem(id) {
    try {
      const res = await fetch(api(`/api/stickers/${id}/delete`), { method: 'POST' });
      if (!res.ok) throw new Error('remove failed');
      library = library.filter((s) => s.id !== id);
      renderLibrary();
    } catch (e) {
      toast('Não foi possível remover.');
    }
  }

  async function uploadLibraryItem(kind, blob, filename, width, height, thumb) {
    const form = new FormData();
    form.append('file', blob, filename);
    form.append('kind', kind);
    form.append('sender', myName());
    if (width && height) {
      form.append('width', String(width));
      form.append('height', String(height));
    }
    if (thumb) form.append('thumb', thumb, 'thumb.jpg');
    const res = await fetch(api('/api/stickers'), { method: 'POST', body: form });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Não foi possível salvar na coleção.');
    mergeLibraryItem(data.sticker);
    return data;
  }

  function loadImageFromBlob(blob) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Imagem inválida.'));
      };
      img.src = url;
    });
  }

  // Transforma uma imagem qualquer numa figurinha: maior lado em 512px
  // (tamanho padrão de figurinha), mantendo transparência. É isso que deixa
  // a bandeja leve - uma foto de 4MB vira algo perto de 50KB.
  //  - GIF/WebP pequeno passa direto, sem redesenhar: pode ser animado, e o
  //    canvas guardaria só o primeiro quadro.
  //  - WebP quando o navegador sabe gerar; o Safari não sabe e devolve PNG
  //    (ótimo pra transparência, pesado pra foto), então foto JPEG sem
  //    transparência vira JPEG lá.
  const STICKER_MAX_PX = 512;
  const STICKER_PASSTHROUGH_BYTES = 1.5 * 1024 * 1024;

  function canvasToBlob(canvas, type, quality) {
    return new Promise((resolve) => {
      try {
        canvas.toBlob((blob) => resolve(blob || null), type, quality);
      } catch (e) {
        resolve(null);
      }
    });
  }

  async function imageToSticker(blob) {
    const img = await loadImageFromBlob(blob);
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (!w || !h) throw new Error('Imagem inválida.');
    if ((blob.type === 'image/gif' || blob.type === 'image/webp') && blob.size <= STICKER_PASSTHROUGH_BYTES) {
      return { blob, width: w, height: h, filename: blob.type === 'image/gif' ? 'figurinha.gif' : 'figurinha.webp' };
    }
    const scale = Math.min(1, STICKER_MAX_PX / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Não foi possível preparar a figurinha.');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    let out = await canvasToBlob(canvas, 'image/webp', 0.9);
    if (out && out.type !== 'image/webp' && blob.type === 'image/jpeg') {
      out = await canvasToBlob(canvas, 'image/jpeg', 0.88);
    }
    if (!out) out = await canvasToBlob(canvas, 'image/png');
    if (!out) throw new Error('Não foi possível preparar a figurinha.');
    const ext = out.type === 'image/webp' ? 'webp' : (out.type === 'image/jpeg' ? 'jpg' : 'png');
    return { blob: out, width: canvas.width, height: canvas.height, filename: `figurinha.${ext}` };
  }

  // O que vai pro servidor converter (fica animado e com o tamanho certo)
  // e o que o navegador mesmo reduz: foto comum sempre aqui (funciona até
  // sem ffmpeg no Mac); vídeo e GIF no servidor quando ele sabe converter.
  function needsServerConvert(file) {
    if (file.type.startsWith('video/')) return true;
    if (file.type === 'image/gif') return stickerToolsEnabled;
    return false;
  }

  async function convertOnServer(file) {
    const form = new FormData();
    form.append('file', file, file.name || 'arquivo');
    form.append('sender', myName());
    const res = await fetch(api('/api/stickers/convert'), { method: 'POST', body: form });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Não foi possível criar essa figurinha.');
    mergeLibraryItem(data.sticker);
    return data;
  }

  async function addStickersFromFiles(files) {
    if (!files.length) return;
    if (!myName()) {
      focusNameInput();
      return;
    }
    let ok = 0;
    let lastError = '';
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      uploadProgress.textContent = files.length > 1
        ? `Criando figurinha ${i + 1} de ${files.length}...`
        : 'Criando figurinha...';
      uploadProgress.classList.remove('hidden');
      try {
        const isVideo = file.type.startsWith('video/');
        if (!file.type.startsWith('image/') && !isVideo) throw new Error('Só foto, vídeo ou GIF vira figurinha.');
        if (isVideo && !stickerToolsEnabled) {
          throw new Error('Este servidor ainda não converte vídeo em figurinha (falta o ffmpeg no Mac).');
        }
        if (needsServerConvert(file)) {
          await convertOnServer(file);
        } else {
          const st = await imageToSticker(file);
          await uploadLibraryItem('sticker', st.blob, st.filename, st.width, st.height);
        }
        ok += 1;
      } catch (e) {
        lastError = e.message || '';
      }
    }
    uploadProgress.classList.add('hidden');
    if (ok < files.length) toast(lastError || 'Algumas figurinhas não puderam ser criadas.');
  }

  async function addGifsFromFiles(files) {
    if (!files.length) return;
    if (!myName()) {
      focusNameInput();
      return;
    }
    let ok = 0;
    let lastError = '';
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      uploadProgress.textContent = files.length > 1
        ? `Salvando GIF ${i + 1} de ${files.length}...`
        : 'Salvando GIF...';
      uploadProgress.classList.remove('hidden');
      try {
        if (file.type !== 'image/gif' && file.type !== 'image/webp') {
          throw new Error('Aqui só entra arquivo .gif (ou .webp animado).');
        }
        const meta = await readMediaMeta(file);
        await uploadLibraryItem('gif', file, file.name || 'animacao.gif',
          meta && meta.width, meta && meta.height, meta && meta.thumb);
        ok += 1;
      } catch (e) {
        lastError = e.message || '';
      }
    }
    uploadProgress.classList.add('hidden');
    if (ok < files.length) toast(lastError || 'Alguns GIFs não puderam ser salvos.');
  }

  stickerFileInput.addEventListener('change', () => {
    const files = Array.from(stickerFileInput.files || []);
    stickerFileInput.value = '';
    addStickersFromFiles(files);
  });
  gifFileInput.addEventListener('change', () => {
    const files = Array.from(gifFileInput.files || []);
    gifFileInput.value = '';
    addGifsFromFiles(files);
  });

  // O que o menu de contexto oferece pra guardar ESTA mensagem na coleção
  // (ou null se não se aplica / já está lá).
  function collectActionFor(m) {
    if (m.deleted || m.ephemeral || !m.mediaId) return null;
    const inLibrary = library.some((s) => s.mediaId === m.mediaId);
    if (m.type === 'sticker') return inLibrary ? null : { kind: 'keep', label: 'Salvar figurinha' };
    if (isGifMessage(m)) return inLibrary ? null : { kind: 'keep', label: 'Salvar nos GIFs' };
    if (m.type === 'image') return { kind: 'make', label: 'Criar figurinha' };
    return null;
  }

  async function collectFromMessage(m) {
    const action = collectActionFor(m);
    if (!action) return;
    if (!myName()) {
      focusNameInput();
      return;
    }
    try {
      if (action.kind === 'make') {
        // Foto → figurinha: baixa o original, reduz no canvas e sobe como um
        // item novo e leve.
        uploadProgress.textContent = 'Criando figurinha...';
        uploadProgress.classList.remove('hidden');
        const res = await fetch(api(`/api/media/${m.mediaId}`));
        if (!res.ok) throw new Error('Não foi possível abrir a imagem.');
        const st = await imageToSticker(await res.blob());
        const out = await uploadLibraryItem('sticker', st.blob, st.filename, st.width, st.height);
        toast(out.duplicate ? 'Essa figurinha já estava na coleção.' : 'Figurinha criada.');
      } else {
        // GIF / figurinha que já está na conversa: o servidor só passa a
        // apontar pro mesmo arquivo, nada é enviado de novo.
        const res = await fetch(api('/api/stickers/from-message'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ requesterName: myName(), messageId: m.id }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || 'Não foi possível salvar na coleção.');
        mergeLibraryItem(data.sticker);
        toast(m.type === 'sticker' ? 'Figurinha salva.' : 'GIF salvo.');
      }
    } catch (e) {
      toast(e.message || 'Não foi possível salvar na coleção.');
    } finally {
      uploadProgress.classList.add('hidden');
    }
  }

  stickerGrid.addEventListener('click', (e) => {
    const result = e.target.closest('button[data-result]');
    if (result) {
      createStickerFromGiphy(stickerResults.get(result.dataset.result));
      return;
    }
    const tile = e.target.closest('button');
    if (!tile) return;
    if (tile === stickerAddTile) stickerFileInput.click();
    else if (tile.dataset.id) sendLibraryItem(tile.dataset.id);
  });

  // ---- aba Figurinhas: busca no GIPHY, link colado e favoritas do WhatsApp ----
  //
  // Um campo só: texto comum busca figurinhas no GIPHY (fundo transparente);
  // um link (X/Twitter ou GIPHY) vira o botão "Criar". Tocar num resultado
  // da busca CRIA a figurinha na coleção (não manda) - de lá ela é mandada
  // como qualquer outra.
  let stickerQuery = '';
  let stickerNextOffset = null;
  let stickerLoading = false;
  let stickerSearchTimer = null;
  let stickerCreateBusy = false;
  const stickerResults = new Map();

  function looksLikeLink(text) {
    return /^\s*(https?:\/\/|www\.|(x|twitter|giphy)\.com\/)/i.test(text);
  }

  function syncStickerHeader() {
    const canLink = stickerToolsEnabled || giphyEnabled;
    stickerSearchForm.classList.toggle('hidden', !canLink);
    stickerSearchInput.placeholder = giphyEnabled ? 'Buscar ou colar link' : 'Colar link do X ou do GIPHY';
    stickerGiphyAttrib.classList.toggle('hidden', !giphyEnabled || looksLikeLink(stickerSearchInput.value));
    stickerLinkBtn.classList.toggle('hidden', !looksLikeLink(stickerSearchInput.value));
    waImportBtn.classList.toggle('hidden', !waImportEnabled || stickerMode !== 'saved');
  }

  function backToSavedStickers() {
    stickerMode = 'saved';
    stickerQuery = '';
    stickerResults.clear();
    renderLibrary();
    syncStickerHeader();
  }

  async function loadStickerPage() {
    if (stickerLoading || stickerMode !== 'search' || stickerNextOffset === null) return;
    stickerLoading = true;
    const query = stickerQuery;
    try {
      const res = await fetch(api(`/api/stickers/giphy-search?q=${encodeURIComponent(query)}&offset=${stickerNextOffset}`));
      const data = await res.json().catch(() => ({}));
      if (stickerMode !== 'search' || query !== stickerQuery) return;
      if (!res.ok) throw new Error(data.message || 'A busca de figurinhas falhou.');
      const frag = document.createDocumentFragment();
      for (const item of data.items || []) {
        if (stickerResults.has(item.id)) continue;
        stickerResults.set(item.id, item);
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'sticker-tile sticker-result';
        tile.dataset.result = item.id;
        tile.title = item.title ? `${item.title} (toque pra salvar)` : 'Toque pra salvar como figurinha';
        const img = document.createElement('img');
        img.loading = 'lazy';
        img.decoding = 'async';
        img.draggable = false;
        img.alt = item.title || 'Figurinha';
        img.src = api(`/api/gifs/preview?u=${encodeURIComponent(item.preview)}`);
        img.addEventListener('load', () => img.classList.add('is-loaded'));
        img.addEventListener('error', () => tile.remove());
        tile.appendChild(img);
        frag.appendChild(tile);
      }
      stickerGrid.appendChild(frag);
      stickerNextOffset = data.nextOffset == null ? null : data.nextOffset;
      if (!stickerGrid.children.length) {
        stickerEmpty.textContent = 'Nenhuma figurinha encontrada pra essa busca.';
        stickerEmpty.classList.remove('hidden');
      }
    } catch (e) {
      stickerNextOffset = null;
      if (stickerMode === 'search' && query === stickerQuery && !stickerGrid.children.length) {
        stickerEmpty.textContent = e.message || 'A busca de figurinhas falhou.';
        stickerEmpty.classList.remove('hidden');
      }
    } finally {
      stickerLoading = false;
    }
  }

  function runStickerSearch(raw) {
    const query = String(raw || '').trim();
    if (!query || looksLikeLink(query) || !giphyEnabled) {
      if (stickerMode !== 'saved') backToSavedStickers();
      return;
    }
    if (stickerMode === 'search' && query === stickerQuery) return;
    stickerMode = 'search';
    stickerQuery = query;
    stickerNextOffset = 0;
    stickerResults.clear();
    stickerGrid.replaceChildren();
    stickerEmpty.classList.add('hidden');
    waImportBtn.classList.add('hidden');
    stickerScroll.scrollTop = 0;
    loadStickerPage();
  }

  // Link (X, GIPHY) ou resultado da busca: o servidor baixa e converte.
  async function createStickerFromUrl(url, label) {
    if (!myName()) {
      focusNameInput();
      return false;
    }
    if (stickerCreateBusy) return false;
    stickerCreateBusy = true;
    stickerLinkBtn.disabled = true;
    uploadProgress.textContent = label || 'Criando figurinha...';
    uploadProgress.classList.remove('hidden');
    try {
      const res = await fetch(api('/api/stickers/from-link'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender: myName(), url }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast(data.message || 'Não foi possível criar essa figurinha.');
        return false;
      }
      mergeLibraryItem(data.sticker);
      toast(data.duplicate ? 'Essa figurinha já estava na coleção.' : 'Figurinha criada.');
      return true;
    } catch (e) {
      toast('Erro de conexão ao criar a figurinha.');
      return false;
    } finally {
      stickerCreateBusy = false;
      stickerLinkBtn.disabled = false;
      uploadProgress.classList.add('hidden');
    }
  }

  function createStickerFromGiphy(item) {
    if (!item) return;
    createStickerFromUrl(item.url, 'Salvando figurinha do GIPHY...');
  }

  stickerSearchInput.addEventListener('input', () => {
    syncStickerHeader();
    clearTimeout(stickerSearchTimer);
    const value = stickerSearchInput.value;
    if (looksLikeLink(value)) {
      if (stickerMode !== 'saved') backToSavedStickers();
      return;
    }
    stickerSearchTimer = setTimeout(() => runStickerSearch(value), 450);
  });
  stickerSearchForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearTimeout(stickerSearchTimer);
    const value = stickerSearchInput.value.trim();
    if (!looksLikeLink(value)) {
      runStickerSearch(value);
      return;
    }
    const link = /^https?:\/\//i.test(value) ? value : `https://${value}`;
    if (await createStickerFromUrl(link, 'Baixando e criando a figurinha...')) {
      stickerSearchInput.value = '';
      syncStickerHeader();
    }
  });

  new IntersectionObserver((entries) => {
    if (entries.some((en) => en.isIntersecting)) loadStickerPage();
  }, { root: stickerScroll, rootMargin: '300px 0px' }).observe(stickerSentinel);

  // Figurinhas do WhatsApp do Mac: abre uma tela com as que dá pra trazer e
  // ainda não estão na coleção, em três grupos (favoritas, as que a pessoa
  // mandou - inclusive as que criou - e as recebidas nas conversas); a
  // pessoa marca as que quer e importa. Pode
  // voltar quando quiser. As que o Mac não consegue baixar (link expirado)
  // aparecem depois que a pessoa manda a figurinha do celular pra qualquer
  // conversa - aí é tocar em Atualizar.
  const waPanel = document.getElementById('wa-panel');
  const waBack = document.getElementById('wa-back');
  const waGrid = document.getElementById('wa-grid');
  const waNote = document.getElementById('wa-note');
  const waLoading = document.getElementById('wa-loading');
  const waEmpty = document.getElementById('wa-empty');
  const waEmptyText = document.getElementById('wa-empty-text');
  const waSelectAll = document.getElementById('wa-select-all');
  const waImport = document.getElementById('wa-import');
  const waRefresh = document.getElementById('wa-refresh');
  let waItems = [];               // [{ key, group, inLibrary }] - só as que faltam na coleção
  const WA_GROUPS = [
    { id: 'fav', title: 'Favoritas' },
    { id: 'mine', title: 'Que você mandou', sub: 'inclui as que você criou' },
    { id: 'chat', title: 'Recebidas nas conversas' },
  ];
  const waSelected = new Set();   // keys marcadas
  let waLoadSeq = 0;
  let waImportBusy = false;
  let waPollTimer = null;         // enquanto o celular está mandando as que faltavam

  function isWaPanelOpen() {
    return !waPanel.classList.contains('hidden');
  }

  function waSelectable() {
    return waItems;
  }

  function syncWaFooter() {
    const n = waSelected.size;
    waImport.disabled = waImportBusy || n === 0;
    if (!waImportBusy) {
      waImport.textContent = n === 0 ? 'Escolha as figurinhas'
        : (n === 1 ? 'Importar 1 figurinha' : `Importar ${n} figurinhas`);
    }
    const selectable = waSelectable();
    waSelectAll.classList.toggle('hidden', selectable.length === 0);
    waRefresh.disabled = waImportBusy;
    waSelectAll.textContent = selectable.length && selectable.every((it) => waSelected.has(it.key))
      ? 'Nenhuma' : 'Todas';
    waGrid.querySelectorAll('.wa-section-all').forEach((btn) => {
      const items = waItems.filter((it) => it.group === btn.dataset.group);
      btn.disabled = waImportBusy;
      btn.textContent = items.length && items.every((it) => waSelected.has(it.key)) ? 'Desmarcar' : 'Marcar todas';
    });
  }

  function renderWaGrid() {
    const nodes = [];
    for (const g of WA_GROUPS) {
      const items = waItems.filter((it) => (it.group || 'fav') === g.id);
      if (!items.length) continue;
      const head = document.createElement('div');
      head.className = 'wa-section';
      const title = document.createElement('span');
      title.className = 'wa-section-title';
      title.textContent = `${g.title} (${items.length})`;
      if (g.sub) {
        const sub = document.createElement('span');
        sub.className = 'wa-section-sub';
        sub.textContent = g.sub;
        title.appendChild(sub);
      }
      const all = document.createElement('button');
      all.type = 'button';
      all.className = 'wa-section-all';
      all.dataset.group = g.id;
      head.append(title, all);
      nodes.push(head, ...items.map(waTile));
    }
    waGrid.replaceChildren(...nodes);
    syncWaFooter();
  }

  function waTile(it) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'wa-tile';
    tile.dataset.key = it.key;
    if (it.inLibrary) {
      tile.classList.add('in-library');
      tile.title = 'Já está na coleção';
      tile.disabled = true;
    } else if (waSelected.has(it.key)) {
      tile.classList.add('is-selected');
    }
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.decoding = 'async';
    img.draggable = false;
    img.alt = 'Figurinha';
    img.src = api(`/api/stickers/whatsapp-favorites/${it.key}?${waNameQuery()}`);
    tile.appendChild(img);
    return tile;
  }

  async function openWaPanel() {
    if (!myName()) {
      focusNameInput();
      return;
    }
    waPanel.classList.remove('hidden');
    waCheckStatus();
  }

  // ---- Conectar o WhatsApp de quem está usando (v51) ----
  // Cada pessoa conecta o dela e só vê as figurinhas dela; a coleção é dos
  // dois. Se o número é o do WhatsApp deste Mac, o Bot de Figurinhas manda
  // um código pra conversa "Você"; senão o chat vira um aparelho conectado
  // (código de 8 letras digitado no celular).
  const waConnect = document.getElementById('wa-connect');
  const waConnectMsg = document.getElementById('wa-connect-msg');
  const waNumberForm = document.getElementById('wa-number-form');
  const waNumber = document.getElementById('wa-number');
  const waNumberBtn = document.getElementById('wa-number-btn');
  const waCodeForm = document.getElementById('wa-code-form');
  const waCode = document.getElementById('wa-code');
  const waCodeBtn = document.getElementById('wa-code-btn');
  const waPairing = document.getElementById('wa-pairing');
  const waPairCode = document.getElementById('wa-pair-code');
  const waPairStatus = document.getElementById('wa-pair-status');
  const waPairRetry = document.getElementById('wa-pair-retry');
  const waAccount = document.getElementById('wa-account');
  const waAccountText = document.getElementById('wa-account-text');
  const waUnlink = document.getElementById('wa-unlink');
  const waLoadingText = document.getElementById('wa-loading-text');
  const waFooter = waPanel.querySelector('.wa-footer');
  let waStatusTimer = null;
  let waLastNumber = '';

  function waNameQuery() {
    return `name=${encodeURIComponent(myName())}`;
  }

  // 'loading' | 'connect' | 'list'
  function showWaView(view, loadingText) {
    const list = view === 'list';
    waConnect.classList.toggle('hidden', view !== 'connect');
    waAccount.classList.toggle('hidden', !list);
    waFooter.classList.toggle('hidden', !list);
    waRefresh.classList.toggle('hidden', !list);
    if (!list) {
      clearTimeout(waPollTimer);
      waItems = [];
      waSelected.clear();
      waGrid.replaceChildren();
      waNote.classList.add('hidden');
      waEmpty.classList.add('hidden');
      waSelectAll.classList.add('hidden');
    }
    waLoadingText.textContent = loadingText || 'lendo as figurinhas do seu WhatsApp';
    waLoading.classList.toggle('hidden', view !== 'loading');
  }

  // 'number' | 'code' | 'pairing'
  function showConnectStep(step, msg) {
    showWaView('connect');
    waNumberForm.classList.toggle('hidden', step !== 'number');
    waCodeForm.classList.toggle('hidden', step !== 'code');
    waPairing.classList.toggle('hidden', step !== 'pairing');
    waConnectMsg.textContent = msg || '';
    waConnectMsg.classList.toggle('hidden', !msg);
  }

  function showPairing(code, expired) {
    clearTimeout(waStatusTimer);
    showConnectStep('pairing');
    waPairCode.textContent = code || '';
    waPairCode.classList.toggle('is-expired', !!expired);
    waPairRetry.classList.toggle('hidden', !expired);
    waPairStatus.textContent = expired ? 'Esse código venceu. Gere outro.' : 'Esperando você digitar o código no celular…';
    if (!expired) waStatusTimer = setTimeout(() => waCheckStatus(true), 3000);
  }

  async function waCheckStatus(fromPoll) {
    clearTimeout(waStatusTimer);
    const seq = ++waLoadSeq;
    if (fromPoll !== true) showWaView('loading', 'vendo a conexão do seu WhatsApp');
    let st;
    try {
      const res = await fetch(api(`/api/whatsapp/status?${waNameQuery()}`));
      st = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(st.message || 'Não consegui ver a conexão do WhatsApp.');
    } catch (e) {
      if (seq !== waLoadSeq || !isWaPanelOpen()) return;
      if (fromPoll === true) {
        waStatusTimer = setTimeout(() => waCheckStatus(true), 4000);
        return;
      }
      showWaView('connect');
      showConnectStep('number', e.message || 'Não consegui ver a conexão do WhatsApp.');
      return;
    }
    if (seq !== waLoadSeq || !isWaPanelOpen()) return;
    if (st.linked) {
      waAccountText.textContent = st.kind === 'mac'
        ? `Seu WhatsApp: ${st.number} (o deste Mac)`
        : `Seu WhatsApp: ${st.number}`;
      if (st.state === 'connecting') {
        showWaView('loading', 'conectando no seu WhatsApp');
        waStatusTimer = setTimeout(() => waCheckStatus(true), 2000);
        return;
      }
      showWaView('list');
      loadWaFavorites();
      return;
    }
    if (st.pairing) {
      if (st.pairing.done) {
        showConnectStep('pairing');
        waPairCode.classList.add('is-expired');
        waPairRetry.classList.add('hidden');
        waPairStatus.textContent = 'Conectado! Guardando a conexão…';
        waStatusTimer = setTimeout(() => waCheckStatus(true), 1500);
        return;
      }
      showPairing(st.pairing.code, st.pairing.expired);
      return;
    }
    if (st.awaitingCode) {
      showConnectStep('code');
      return;
    }
    showConnectStep('number', st.loggedOut ? 'O WhatsApp desconectou este chat. Conecte de novo pra continuar.' : '');
  }

  waNumberForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const number = waNumber.value.trim();
    if (number.replace(/\D/g, '').length < 10) {
      showConnectStep('number', 'Digite o número com DDD.');
      waNumber.focus();
      return;
    }
    waLastNumber = number;
    clearTimeout(waStatusTimer);
    waNumberBtn.disabled = true;
    waPairRetry.disabled = true;
    waNumberBtn.textContent = 'Conectando…';
    try {
      const res = await fetch(api('/api/whatsapp/link'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender: myName(), number }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Não consegui começar a conexão.');
      if (!isWaPanelOpen()) return;
      if (data.method === 'code') {
        showConnectStep('code');
        waCode.value = '';
        waCode.focus();
      } else {
        showPairing(data.code, false);
      }
    } catch (err) {
      showConnectStep('number', err.message);
    } finally {
      waNumberBtn.disabled = false;
      waPairRetry.disabled = false;
      waNumberBtn.textContent = 'Conectar';
    }
  });

  waCodeForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = waCode.value.replace(/\D/g, '');
    if (code.length !== 6) {
      showConnectStep('code', 'O código tem 6 números.');
      waCode.focus();
      return;
    }
    waCodeBtn.disabled = true;
    try {
      const res = await fetch(api('/api/whatsapp/verify'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender: myName(), code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Não consegui confirmar.');
      toast('WhatsApp conectado.');
      waCheckStatus();
    } catch (err) {
      showConnectStep(/expirou|outro/i.test(err.message) ? 'number' : 'code', err.message);
    } finally {
      waCodeBtn.disabled = false;
    }
  });

  waConnect.querySelectorAll('.wa-other-number').forEach((btn) => btn.addEventListener('click', () => {
    clearTimeout(waStatusTimer);
    fetch(api('/api/whatsapp/cancel'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sender: myName() }),
    }).catch(() => {});
    showConnectStep('number');
    waNumber.focus();
  }));

  waPairRetry.addEventListener('click', () => {
    if (!waNumber.value.trim()) waNumber.value = waLastNumber;
    if (typeof waNumberForm.requestSubmit === 'function') waNumberForm.requestSubmit();
    else waNumberForm.dispatchEvent(new Event('submit', { cancelable: true }));
  });

  waPairCode.addEventListener('click', async () => {
    const code = waPairCode.textContent.replace(/[^A-Za-z0-9]/g, '');
    if (!code || waPairCode.classList.contains('is-expired')) return;
    try {
      await navigator.clipboard.writeText(code);
      toast('Código copiado.');
    } catch (e) { /* sem área de transferência: digita na mão */ }
  });

  waUnlink.addEventListener('click', async () => {
    if (waImportBusy) return;
    const ok = await askConfirm(
      'Desconectar o seu WhatsApp deste chat? As figurinhas que você já importou continuam na coleção.',
      'Desconectar',
    );
    if (!ok) return;
    waUnlink.disabled = true;
    try {
      const res = await fetch(api('/api/whatsapp/unlink'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender: myName() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Não consegui desconectar agora.');
      toast(data.removedFromPhone
        ? 'WhatsApp desconectado.'
        : 'Desconectado daqui. Se ainda aparecer em Dispositivos conectados no celular, toque nele e saia.', 6000);
      waCheckStatus();
    } catch (err) {
      toast(err.message);
    } finally {
      waUnlink.disabled = false;
    }
  });

  // soft: atualização automática enquanto o celular manda as que faltavam -
  // não apaga a grade nem o que já estava marcado.
  async function loadWaFavorites(soft) {
    if (waImportBusy) return;
    clearTimeout(waPollTimer);
    const isSoft = soft === true;
    if (!isSoft) {
      waItems = [];
      waSelected.clear();
      waGrid.replaceChildren();
      waNote.classList.add('hidden');
      waEmpty.classList.add('hidden');
      waLoading.classList.remove('hidden');
      syncWaFooter();
    }
    const seq = ++waLoadSeq;
    try {
      const res = await fetch(api(`/api/stickers/whatsapp-favorites?${waNameQuery()}`));
      const data = await res.json().catch(() => ({}));
      if (seq !== waLoadSeq) return;
      if (res.status === 409) {
        // Ainda não conectou (ou o WhatsApp desconectou): volta pra conexão.
        waLoading.classList.add('hidden');
        waCheckStatus();
        return;
      }
      if (!res.ok) throw new Error(data.message || 'Não consegui ler as figurinhas do seu WhatsApp.');
      const all = Array.isArray(data.items) ? data.items : [];
      const before = waItems.map((it) => it.key).join();
      waItems = all.filter((it) => !it.inLibrary);
      const changed = !isSoft || before !== waItems.map((it) => it.key).join();
      const stillThere = new Set(waItems.map((it) => it.key));
      [...waSelected].forEach((k) => { if (!stillThere.has(k)) waSelected.delete(k); });
      waEmpty.classList.add('hidden');
      const inLib = all.length - waItems.length;
      const notes = [];
      if (waItems.length) {
        notes.push(waItems.length === 1 ? '1 figurinha pra escolher.' : `${waItems.length} figurinhas pra escolher.`);
      }
      if (inLib) notes.push(inLib === 1 ? '1 já está na coleção.' : `${inLib} já estão na coleção.`);
      // Só conta as que são da pessoa (favoritas e mandadas); recebida
      // antiga que expirou não faz falta avisar.
      const groups = data.groups || {};
      const lostFav = (groups.fav && groups.fav.missing) || 0;
      const lostMine = (groups.mine && groups.mine.missing) || 0;
      const recovering = Number(data.recovering) || 0;
      const lost = Math.max(0, lostFav + lostMine - recovering);
      if (data.syncing) {
        notes.push('Ainda chegando do seu celular (a primeira vez demora um pouco) — a lista vai crescendo sozinha.');
      }
      if (recovering) {
        notes.push(`Buscando ${recovering === 1 ? '1 figurinha' : `${recovering} figurinhas`} no seu celular${data.source === 'mac' ? ' pelo Bot de Figurinhas' : ''} (uns 2 segundos cada). Elas vão aparecendo aqui sozinhas — deixe o WhatsApp do celular com internet.`);
      }
      if ((recovering || data.syncing) && isWaPanelOpen()) waPollTimer = setTimeout(() => loadWaFavorites(true), 6000);
      if (lost && !recovering && !data.syncing) {
        const parts = [];
        if (lostFav) parts.push(lostFav === 1 ? '1 favorita' : `${lostFav} favoritas`);
        if (lostMine) parts.push(lostMine === 1 ? '1 que você mandou' : `${lostMine} que você mandou`);
        notes.push(`${parts.join(' e ')} não ${lost === 1 ? 'deu' : 'deram'} pra buscar: não ${lost === 1 ? 'aparece' : 'aparecem'} em nenhuma conversa que chegou aqui (ou o celular não tem mais o arquivo). Pra trazer, mande pelo WhatsApp do celular pra qualquer conversa (o “Você” serve) e toque em Atualizar.`);
      }
      waNote.textContent = notes.join(' ');
      waNote.classList.toggle('hidden', !notes.length);
      if (!waItems.length) {
        waEmptyText.textContent = all.length
          ? 'Todas as suas figurinhas do WhatsApp já estão na coleção.'
          : (data.syncing ? 'Esperando as figurinhas chegarem do seu celular…' : 'Nenhuma figurinha do seu WhatsApp por aqui ainda.');
        waEmpty.classList.remove('hidden');
      }
      if (changed) renderWaGrid();
      else syncWaFooter();
    } catch (e) {
      if (seq !== waLoadSeq) return;
      waEmptyText.textContent = e.message || 'Não consegui ler as figurinhas do seu WhatsApp.';
      waEmpty.classList.remove('hidden');
    } finally {
      if (seq === waLoadSeq) waLoading.classList.add('hidden');
    }
  }

  function closeWaPanel() {
    if (waImportBusy) return; // não deixa a importação pela metade sem ninguém ver
    clearTimeout(waPollTimer);
    clearTimeout(waStatusTimer);
    waLoadSeq += 1;
    waPanel.classList.add('hidden');
  }

  waGrid.addEventListener('click', (e) => {
    const groupBtn = e.target.closest('.wa-section-all');
    if (groupBtn) {
      if (waImportBusy) return;
      const items = waItems.filter((it) => it.group === groupBtn.dataset.group);
      const allOn = items.every((it) => waSelected.has(it.key));
      items.forEach((it) => (allOn ? waSelected.delete(it.key) : waSelected.add(it.key)));
      waGrid.querySelectorAll('.wa-tile').forEach((t) => t.classList.toggle('is-selected', waSelected.has(t.dataset.key)));
      syncWaFooter();
      return;
    }
    const tile = e.target.closest('.wa-tile');
    if (!tile || tile.disabled || waImportBusy) return;
    const key = tile.dataset.key;
    if (waSelected.has(key)) waSelected.delete(key);
    else waSelected.add(key);
    tile.classList.toggle('is-selected', waSelected.has(key));
    syncWaFooter();
  });

  waSelectAll.addEventListener('click', () => {
    if (waImportBusy) return;
    const selectable = waSelectable();
    const all = selectable.every((it) => waSelected.has(it.key));
    waSelected.clear();
    if (!all) selectable.forEach((it) => waSelected.add(it.key));
    waGrid.querySelectorAll('.wa-tile').forEach((t) => t.classList.toggle('is-selected', waSelected.has(t.dataset.key)));
    syncWaFooter();
  });

  waImport.addEventListener('click', async () => {
    if (waImportBusy || waSelected.size === 0) return;
    const n = waSelected.size;
    const ok = await askConfirm(
      `Importar ${n === 1 ? 'a figurinha escolhida' : `as ${n} figurinhas escolhidas`} pra coleção?`,
      'Importar',
    );
    if (!ok) return;
    // Na ordem do WhatsApp (a mais recente primeiro), em lotes de 25.
    const keys = waItems.filter((it) => waSelected.has(it.key)).map((it) => it.key);
    waImportBusy = true;
    syncWaFooter();
    let added = 0;
    let missing = 0;
    let full = false;
    let error = '';
    try {
      for (let i = 0; i < keys.length; i += 25) {
        waImport.textContent = `Importando... ${Math.min(i + 25, keys.length)} de ${keys.length}`;
        const batch = keys.slice(i, i + 25);
        const res = await fetch(api('/api/stickers/import-whatsapp'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sender: myName(), keys: batch }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          error = data.message || 'Não foi possível importar agora.';
          break;
        }
        added += data.added || 0;
        missing += data.missing || 0;
        if (data.full) { full = true; break; }
      }
    } catch (e) {
      error = 'Erro de conexão durante a importação.';
    } finally {
      waImportBusy = false;
      syncWaFooter();
    }
    if (error && !added) {
      toast(error);
      return;
    }
    refreshLibrary();
    closeWaPanel();
    let msg = added === 1 ? '1 figurinha importada — já está na coleção dos dois.' : `${added} figurinhas importadas — já estão na coleção dos dois.`;
    if (missing) msg += ` ${missing} não ${missing === 1 ? 'pôde' : 'puderam'} ser lida${missing === 1 ? '' : 's'}.`;
    if (full) msg += ' A coleção encheu antes de terminar.';
    if (error) msg += ` ${error}`;
    toast(msg, 6000);
  });

  waBack.addEventListener('click', closeWaPanel);
  waRefresh.addEventListener('click', () => loadWaFavorites());
  waImportBtn.addEventListener('click', () => {
    if (isTouchPrimary) closeTray();
    openWaPanel();
  });


  // ---- Cofre (v52) ----
  // Só aparece pro dono (o servidor diz no /api/boot) e só abre com o
  // código do cofre. No Mac tudo fica cifrado; aqui a grade mostra as
  // miniaturas e cada item vira mensagem normal ao mandar.
  const vaultBtn = document.getElementById('vault-btn');
  const vaultPanel = document.getElementById('vault-panel');
  const vaultBack = document.getElementById('vault-back');
  const vaultSelectBtn = document.getElementById('vault-select');
  const vaultLockBtn = document.getElementById('vault-lock');
  const vaultGate = document.getElementById('vault-gate');
  const vaultGateText = document.getElementById('vault-gate-text');
  const vaultGateMsg = document.getElementById('vault-gate-msg');
  const vaultForm = document.getElementById('vault-form');
  const vaultCode = document.getElementById('vault-code');
  const vaultCode2 = document.getElementById('vault-code2');
  const vaultGateBtn = document.getElementById('vault-gate-btn');
  const vaultBody = document.getElementById('vault-body');
  const vaultChips = document.getElementById('vault-chips');
  const vaultNote = document.getElementById('vault-note');
  const vaultGrid = document.getElementById('vault-grid');
  const vaultSentinel = document.getElementById('vault-sentinel');
  const vaultEmpty = document.getElementById('vault-empty');
  const vaultEmptyText = document.getElementById('vault-empty-text');
  const vaultLoading = document.getElementById('vault-loading');
  const vaultFooter = document.getElementById('vault-footer');
  const vaultSendBtn = document.getElementById('vault-send');
  const vaultPreview = document.getElementById('vault-preview');
  const vaultPreviewMedia = document.getElementById('vault-preview-media');
  const vaultPreviewSend = document.getElementById('vault-preview-send');
  const vaultPreviewClose = document.getElementById('vault-preview-close');
  const vaultPreviewHeart = document.getElementById('vault-preview-heart');
  const vaultAddBtn = document.getElementById('vault-add');
  const vaultAddInput = document.getElementById('vault-add-input');
  const VAULT_KINDS = [
    { id: '', title: 'Tudo' },
    { id: 'image', title: 'Fotos' },
    { id: 'video', title: 'Vídeos' },
    { id: 'audio', title: 'Áudios' },
    { id: 'sticker', title: 'Figurinhas' },
  ];
  let vaultKind = '';
  let vaultItems = [];
  let vaultTotal = 0;
  let vaultCounts = null;
  let vaultPaging = false;
  let vaultSeq = 0;
  let vaultSelectMode = false;
  const vaultSelected = new Set();
  let vaultTimer = null;
  let vaultMode = 'unlock';
  let vaultPreviewItem = null;
  let vaultSending = false;
  let vaultLastDone = -1;

  function setVaultEnabled(on) {
    vaultBtn.classList.toggle('hidden', !on);
  }

  const vaultThumbObserver = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const img = e.target;
      vaultThumbObserver.unobserve(img);
      if (img.dataset.src) img.src = img.dataset.src;
    }
  }, { root: document.getElementById('vault-scroll'), rootMargin: '600px' });

  const vaultPageObserver = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) loadVaultItems(true);
  }, { root: document.getElementById('vault-scroll'), rootMargin: '800px' });
  vaultPageObserver.observe(vaultSentinel);

  function vaultQuery() {
    return `name=${encodeURIComponent(myName())}`;
  }

  function fmtDur(s) {
    if (!Number.isFinite(s)) return '';
    const m = Math.floor(s / 60);
    return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  }

  function showVaultGate(mode, msg) {
    vaultMode = mode;
    clearTimeout(vaultTimer);
    vaultLoading.classList.add('hidden');
    vaultBody.classList.add('hidden');
    vaultFooter.classList.add('hidden');
    vaultSelectBtn.classList.add('hidden');
    vaultLockBtn.classList.add('hidden');
    vaultAddBtn.classList.add('hidden');
    vaultGate.classList.remove('hidden');
    vaultCode.value = '';
    vaultCode2.value = '';
    const setupMode = mode === 'setup';
    vaultCode2.classList.toggle('hidden', !setupMode);
    vaultGateBtn.textContent = setupMode ? 'Criar o cofre' : 'Abrir';
    vaultGateText.textContent = setupMode
      ? 'Crie um código só seu pro cofre. Sem ele ninguém abre — nem com o código da conversa — e ele não tem como ser recuperado se você esquecer.'
      : 'Digite o código do cofre.';
    vaultGateMsg.textContent = msg || '';
    vaultGateMsg.classList.toggle('hidden', !msg);
    vaultForm.classList.toggle('hidden', mode === 'none');
    if (mode !== 'none' && !isTouchPrimary) vaultCode.focus();
  }

  async function openVault() {
    if (!myName()) {
      focusNameInput();
      return;
    }
    vaultPanel.classList.remove('hidden');
    vaultGate.classList.add('hidden');
    vaultBody.classList.add('hidden');
    vaultLoading.classList.remove('hidden');
    refreshVault();
  }

  function closeVault() {
    if (vaultSending) return;
    clearTimeout(vaultTimer);
    closeVaultPreview();
    vaultSeq += 1;
    vaultPanel.classList.add('hidden');
  }

  async function refreshVault(fromPoll) {
    clearTimeout(vaultTimer);
    let st;
    try {
      const res = await fetch(api(`/api/vault/status?${vaultQuery()}`));
      st = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(st.message || 'Não consegui abrir o cofre.');
    } catch (e) {
      if (fromPoll === true) {
        vaultTimer = setTimeout(() => refreshVault(true), 5000);
        return;
      }
      showVaultGate('none', e.message);
      return;
    }
    if (vaultPanel.classList.contains('hidden')) return;
    if (!st.exists) {
      showVaultGate(st.inbox ? 'setup' : 'none', st.inbox ? '' : 'Não tem nenhum arquivo esperando pra entrar no cofre.');
      return;
    }
    if (!st.unlocked) {
      showVaultGate('unlock');
      return;
    }
    vaultGate.classList.add('hidden');
    vaultLoading.classList.add('hidden');
    vaultBody.classList.remove('hidden');
    vaultLockBtn.classList.remove('hidden');
    vaultSelectBtn.classList.remove('hidden');
    vaultAddBtn.classList.remove('hidden');
    vaultCounts = st.counts || {};
    renderVaultChips();
    const job = st.job;
    if (job) {
      const pct = job.total ? ` — ${job.done} de ${job.total}` : '';
      vaultNote.textContent = `Guardando as mídias no cofre (${job.phase}${pct}). Elas vão aparecendo aqui; pode usar enquanto isso.`;
      vaultNote.classList.remove('hidden');
      vaultTimer = setTimeout(() => refreshVault(true), 4000);
    } else {
      vaultNote.classList.add('hidden');
    }
    const done = job ? job.done : -2;
    const total = Object.values(vaultCounts).reduce((a, b) => a + b, 0);
    if (fromPoll !== true || done !== vaultLastDone) {
      vaultLastDone = done;
      // Na atualização automática só recarrega se ainda está no topo e
      // nada foi marcado, pra não pular a grade debaixo do dedo.
      const scroller = document.getElementById('vault-scroll');
      if (fromPoll !== true || (scroller.scrollTop < 40 && !vaultSelected.size && total !== vaultTotal)) loadVaultItems(false);
    }
  }

  function renderVaultChips() {
    const total = Object.values(vaultCounts || {}).reduce((a, b) => a + b, 0);
    vaultChips.replaceChildren(...VAULT_KINDS.filter((k) => !k.id || (vaultCounts && vaultCounts[k.id])).map((k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `vault-chip${vaultKind === k.id ? ' is-on' : ''}`;
      b.dataset.kind = k.id;
      b.textContent = `${k.title} ${k.id ? vaultCounts[k.id] : total}`;
      return b;
    }));
  }

  async function loadVaultItems(more) {
    if (vaultPanel.classList.contains('hidden') || vaultBody.classList.contains('hidden')) return;
    if (more && (vaultPaging || vaultItems.length >= vaultTotal)) return;
    const seq = more ? vaultSeq : ++vaultSeq;
    vaultPaging = true;
    try {
      const offset = more ? vaultItems.length : 0;
      const kind = vaultKind ? `&kind=${vaultKind}` : '';
      const res = await fetch(api(`/api/vault/items?${vaultQuery()}${kind}&offset=${offset}&limit=120`));
      const data = await res.json().catch(() => ({}));
      if (seq !== vaultSeq) return;
      if (res.status === 401) {
        showVaultGate('unlock');
        return;
      }
      if (!res.ok) throw new Error(data.message || 'Não consegui ler o cofre.');
      const items = Array.isArray(data.items) ? data.items : [];
      vaultTotal = data.total || 0;
      if (!more) {
        vaultItems = items;
        vaultGrid.replaceChildren(...items.map(vaultTile));
      } else {
        vaultItems = vaultItems.concat(items);
        vaultGrid.append(...items.map(vaultTile));
      }
      vaultEmpty.classList.toggle('hidden', vaultItems.length > 0);
      vaultEmptyText.textContent = 'Nada por aqui ainda.';
    } catch (e) {
      if (!more) toast(e.message);
    } finally {
      if (seq === vaultSeq) vaultPaging = false;
    }
  }

  function vaultTile(it) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'media-tile';
    tile.dataset.id = it.id;
    if (vaultSelected.has(it.id)) tile.classList.add('is-selected');
    if (it.kind === 'audio') {
      const box = document.createElement('div');
      box.className = 'vault-audio';
      box.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg>';
      const label = document.createElement('span');
      label.textContent = it.name || 'áudio';
      box.appendChild(label);
      tile.appendChild(box);
      return tile;
    }
    if (it.kind === 'sticker') tile.classList.add('vault-sticker');
    if (it.kind === 'sticker' || it.thumb) {
      const img = document.createElement('img');
      img.alt = '';
      img.draggable = false;
      img.decoding = 'async';
      img.dataset.src = api(`/api/vault/thumb/${it.id}`);
      img.addEventListener('load', () => img.classList.add('is-loaded'));
      tile.appendChild(img);
      vaultThumbObserver.observe(img);
    } else {
      const ph = document.createElement('div');
      ph.className = 'media-tile-placeholder';
      ph.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3.5" y="5" width="17" height="14" rx="2"/></svg>';
      tile.appendChild(ph);
    }
    if (it.kind === 'video') {
      const badge = document.createElement('span');
      badge.className = 'media-tile-badge';
      badge.textContent = `▶ ${fmtDur(it.dur)}`.trim();
      tile.appendChild(badge);
    }
    return tile;
  }

  function syncVaultFooter() {
    vaultFooter.classList.toggle('hidden', !vaultSelectMode);
    vaultSelectBtn.textContent = vaultSelectMode ? 'Cancelar' : 'Selecionar';
    const n = vaultSelected.size;
    vaultSendBtn.disabled = vaultSending || n === 0;
    if (!vaultSending) {
      vaultSendBtn.textContent = n === 0 ? 'Escolha o que mandar'
        : (n === 1 ? 'Mandar 1 na conversa' : `Mandar ${n} na conversa`);
    }
  }

  function openVaultPreview(it) {
    vaultPreviewItem = it;
    vaultPreviewMedia.replaceChildren();
    const src = api(`/api/vault/file/${it.id}`);
    let el;
    if (it.kind === 'video') {
      el = document.createElement('video');
      el.controls = true;
      el.playsInline = true;
      el.preload = 'metadata';
      if (it.thumb) el.poster = api(`/api/vault/thumb/${it.id}`);
    } else if (it.kind === 'audio') {
      el = document.createElement('audio');
      el.controls = true;
      el.preload = 'metadata';
    } else {
      el = document.createElement('img');
      el.alt = '';
    }
    el.src = src;
    vaultPreviewMedia.appendChild(el);
    vaultPreviewHeart.classList.toggle('hidden', it.kind !== 'image' || it.mime === 'image/gif');
    vaultPreview.classList.remove('hidden');
  }

  function closeVaultPreview() {
    const media = vaultPreviewMedia.querySelector('video, audio');
    if (media) media.pause();
    vaultPreviewMedia.replaceChildren();
    vaultPreview.classList.add('hidden');
    vaultPreviewItem = null;
  }

  async function sendVault(ids) {
    if (vaultSending || !ids.length) return false;
    vaultSending = true;
    syncVaultFooter();
    let sent = 0;
    try {
      for (let i = 0; i < ids.length; i += 10) {
        if (ids.length > 1) vaultSendBtn.textContent = `Mandando... ${Math.min(i + 10, ids.length)} de ${ids.length}`;
        const res = await fetch(api('/api/vault/send'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sender: myName(), ids: ids.slice(i, i + 10) }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || 'Não consegui mandar agora.');
        sent += data.sent || 0;
      }
      toast(sent === 1 ? 'Mandado na conversa.' : `${sent} mandados na conversa.`);
      syncMessages();
      return true;
    } catch (e) {
      toast(sent ? `${sent} mandados; o resto falhou: ${e.message}` : e.message, 6000);
      return false;
    } finally {
      vaultSending = false;
      syncVaultFooter();
    }
  }

  vaultBtn.addEventListener('click', openVault);
  vaultBack.addEventListener('click', closeVault);

  vaultForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = vaultCode.value;
    if (vaultMode === 'setup') {
      if (code.length < 6) {
        showVaultGate('setup', 'Use pelo menos 6 caracteres.');
        return;
      }
      if (code !== vaultCode2.value) {
        showVaultGate('setup', 'Os dois códigos não são iguais.');
        return;
      }
    } else if (!code) return;
    vaultGateBtn.disabled = true;
    try {
      const res = await fetch(api(vaultMode === 'setup' ? '/api/vault/setup' : '/api/vault/unlock'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender: myName(), code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Não deu certo.');
      vaultCode.value = '';
      vaultCode2.value = '';
      vaultGate.classList.add('hidden');
      vaultLoading.classList.remove('hidden');
      vaultKind = '';
      refreshVault();
    } catch (err) {
      showVaultGate(vaultMode, err.message);
    } finally {
      vaultGateBtn.disabled = false;
    }
  });

  vaultLockBtn.addEventListener('click', async () => {
    closeVaultPreview();
    vaultSelectMode = false;
    vaultSelected.clear();
    syncVaultFooter();
    vaultItems = [];
    vaultGrid.replaceChildren();
    await fetch(api('/api/vault/lock'), { method: 'POST' }).catch(() => {});
    showVaultGate('unlock');
  });

  vaultSelectBtn.addEventListener('click', () => {
    if (vaultSending) return;
    vaultSelectMode = !vaultSelectMode;
    if (!vaultSelectMode) {
      vaultSelected.clear();
      vaultGrid.querySelectorAll('.media-tile.is-selected').forEach((t) => t.classList.remove('is-selected'));
    }
    syncVaultFooter();
  });

  vaultChips.addEventListener('click', (e) => {
    const chip = e.target.closest('.vault-chip');
    if (!chip || chip.dataset.kind === vaultKind) return;
    vaultKind = chip.dataset.kind;
    renderVaultChips();
    document.getElementById('vault-scroll').scrollTop = 0;
    loadVaultItems(false);
  });

  vaultGrid.addEventListener('click', (e) => {
    const tile = e.target.closest('.media-tile[data-id]');
    if (!tile) return;
    const it = vaultItems.find((x) => x.id === tile.dataset.id);
    if (!it) return;
    if (vaultSelectMode) {
      if (vaultSending) return;
      if (vaultSelected.has(it.id)) vaultSelected.delete(it.id);
      else vaultSelected.add(it.id);
      tile.classList.toggle('is-selected', vaultSelected.has(it.id));
      syncVaultFooter();
      return;
    }
    openVaultPreview(it);
  });

  vaultSendBtn.addEventListener('click', async () => {
    const ids = vaultItems.filter((it) => vaultSelected.has(it.id)).map((it) => it.id);
    if (await sendVault(ids)) {
      vaultSelected.clear();
      vaultSelectMode = false;
      vaultGrid.querySelectorAll('.media-tile.is-selected').forEach((t) => t.classList.remove('is-selected'));
      syncVaultFooter();
      closeVault();
    }
  });

  vaultPreviewClose.addEventListener('click', closeVaultPreview);
  vaultPreviewSend.addEventListener('click', async () => {
    if (!vaultPreviewItem) return;
    vaultPreviewSend.disabled = true;
    const ok = await sendVault([vaultPreviewItem.id]);
    vaultPreviewSend.disabled = false;
    if (ok) {
      closeVaultPreview();
      closeVault();
    }
  });

  // Toque longo / clique direito num item salvo: "Remover da coleção".
  attachMenuGestures(stickerGrid, stickerScroll, (e) => {
    const tile = e.target.closest('.sticker-tile[data-id]');
    return tile ? { el: tile, id: tile.dataset.id } : null;
  }, (id, at) => openLibraryMenu(id, at, stickerScroll));
  attachMenuGestures(gifGrid, gifScroll, (e) => {
    const tile = e.target.closest('.gif-tile[data-id]');
    return tile ? { el: tile, id: tile.dataset.id } : null;
  }, (id, at) => openLibraryMenu(id, at, gifScroll));

  // ---- aba GIFs: salvos + busca no GIPHY (se o servidor tiver a chave) ----
  //
  // Sem texto na busca a grade mostra os GIFs salvos; com texto, os
  // resultados. As prévias vêm por /api/gifs/preview (o servidor repassa),
  // então este navegador nunca fala com o GIPHY - e a CSP nem deixaria.
  let gifMode = 'saved'; // 'saved' | 'search'
  let gifQuery = '';
  let gifNextOffset = null;
  let gifLoading = false;
  let gifSearchTimer = null;
  let gifSendBusy = false;
  const gifResults = new Map(); // id do resultado -> dados pra enviar

  async function loadGifPage() {
    if (gifLoading || gifMode !== 'search' || gifNextOffset === null) return;
    gifLoading = true;
    const query = gifQuery;
    try {
      const res = await fetch(api(`/api/gifs/search?q=${encodeURIComponent(query)}&offset=${gifNextOffset}`));
      const data = await res.json().catch(() => ({}));
      // A pessoa já mudou a busca (ou voltou pros salvos) enquanto esta
      // página viajava: descarta.
      if (gifMode !== 'search' || query !== gifQuery) return;
      if (!res.ok) throw new Error(data.message || 'A busca de GIFs falhou.');
      const frag = document.createDocumentFragment();
      for (const item of data.items || []) {
        if (gifResults.has(item.id)) continue;
        gifResults.set(item.id, item);
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'gif-tile gif-result';
        tile.dataset.result = item.id;
        tile.title = item.title || 'GIF';
        const img = document.createElement('img');
        img.loading = 'lazy';
        img.decoding = 'async';
        img.draggable = false;
        img.alt = item.title || 'GIF';
        img.src = api(`/api/gifs/preview?u=${encodeURIComponent(item.preview)}`);
        img.addEventListener('load', () => img.classList.add('is-loaded'));
        img.addEventListener('error', () => tile.remove());
        tile.appendChild(img);
        frag.appendChild(tile);
      }
      gifGrid.appendChild(frag);
      gifNextOffset = data.nextOffset == null ? null : data.nextOffset;
      if (!gifGrid.children.length) {
        gifEmpty.textContent = 'Nenhum GIF encontrado pra essa busca.';
        gifEmpty.classList.remove('hidden');
      }
    } catch (e) {
      gifNextOffset = null;
      if (gifMode === 'search' && query === gifQuery && !gifGrid.children.length) {
        gifEmpty.textContent = e.message || 'A busca de GIFs falhou.';
        gifEmpty.classList.remove('hidden');
      }
    } finally {
      gifLoading = false;
    }
  }

  function runGifSearch(raw) {
    const query = String(raw || '').trim();
    if (!query) {
      gifMode = 'saved';
      gifQuery = '';
      gifResults.clear();
      renderLibrary();
      return;
    }
    if (gifMode === 'search' && query === gifQuery) return;
    gifMode = 'search';
    gifQuery = query;
    gifNextOffset = 0;
    gifResults.clear();
    gifGrid.replaceChildren();
    gifEmpty.classList.add('hidden');
    gifScroll.scrollTop = 0;
    loadGifPage();
  }

  gifSearchInput.addEventListener('input', () => {
    clearTimeout(gifSearchTimer);
    gifSearchTimer = setTimeout(() => runGifSearch(gifSearchInput.value), 450);
  });
  gifSearchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    clearTimeout(gifSearchTimer);
    runGifSearch(gifSearchInput.value);
  });

  new IntersectionObserver((entries) => {
    if (entries.some((en) => en.isIntersecting)) loadGifPage();
  }, { root: gifScroll, rootMargin: '300px 0px' }).observe(gifSentinel);

  async function sendGifResult(item) {
    const sender = myName();
    if (!sender) {
      focusNameInput();
      return;
    }
    if (gifSendBusy) return;
    gifSendBusy = true;
    const replyToId = replyingTo ? replyingTo.id : undefined;
    clearReplyingTo();
    uploadProgress.textContent = 'Enviando GIF...';
    uploadProgress.classList.remove('hidden');
    try {
      const res = await fetch(api('/api/gifs/send'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender, replyToId, url: item.url, width: item.width, height: item.height }),
      });
      if (res.ok) acceptSent(await res.json());
      else {
        if (res.status === 401) sessionGone();
        const data = await res.json().catch(() => ({}));
        toast(data.message || 'Não foi possível enviar esse GIF.');
      }
    } catch (e) {
      toast('Erro de conexão ao enviar o GIF.');
    } finally {
      gifSendBusy = false;
      uploadProgress.classList.add('hidden');
    }
  }

  gifGrid.addEventListener('click', (e) => {
    const tile = e.target.closest('button');
    if (!tile) return;
    if (tile === gifAddTile) gifFileInput.click();
    else if (tile.dataset.result) sendGifResult(gifResults.get(tile.dataset.result));
    else if (tile.dataset.id) sendLibraryItem(tile.dataset.id);
  });

  // =====================================================================
  // Favoritas
  //
  // Cada pessoa tem as suas (como as "mensagens com estrela" do WhatsApp):
  // favoritar não avisa nem aparece pro outro lado. O servidor guarda em
  // msg.starredBy; aqui é uma estrelinha ao lado da hora no balão e um
  // painel de tela cheia com a lista, de onde dá pra pular pra mensagem.
  // =====================================================================
  const favBtn = document.getElementById('fav-btn');
  const favPanel = document.getElementById('fav-panel');
  const favBack = document.getElementById('fav-back');
  const favList = document.getElementById('fav-list');
  const favLoading = document.getElementById('fav-loading');
  const favEmpty = document.getElementById('fav-empty');
  const favCount = document.getElementById('fav-count');

  let favItems = [];
  let favStale = true;   // precisa buscar de novo na próxima abertura
  let favLoadSeq = 0;

  function isStarredByMe(m) {
    return Array.isArray(m.starredBy) && m.starredBy.some((n) => sameName(n, myName()));
  }

  function isFavPanelOpen() {
    return !favPanel.classList.contains('hidden');
  }

  // Estrela mudou (SSE "message-starred"): acerta o balão e a lista.
  function applyStar(id, starredBy) {
    const row = messagesEl.querySelector(`.msg-row[data-id="${id}"]`);
    const mine = isStarredByMe({ starredBy });
    if (row) row.classList.toggle('is-starred', mine);
    // A mesma mensagem pode estar na grade da aba Mídia.
    const mediaItem = mediaItems.find((it) => it.id === id);
    if (mediaItem) mediaItem.starredBy = starredBy;
    const tile = mediaGrid.querySelector(`.media-tile[data-id="${id}"]`);
    if (tile) tile.classList.toggle('is-starred', mine);
    const priveItem = priveItems.find((it) => it.id === id);
    if (priveItem) {
      priveItem.starredBy = starredBy;
      renderPriveGrid();
    }
    favStale = true;
    if (isFavPanelOpen()) loadFavs();
  }

  async function toggleStar(id) {
    if (!myName()) {
      focusNameInput();
      return;
    }
    // A mensagem pode não estar no lote carregado do chat (vinda da aba
    // Mídia ou do painel de favoritas): procura o estado atual nos três.
    const m = loadedMessages.find((x) => x.id === id) || mediaItems.find((x) => x.id === id) || priveItems.find((x) => x.id === id);
    const fav = favItems.find((x) => x.id === id);
    const starred = !(m || fav ? isStarredByMe(m || fav) : false);
    try {
      const res = await fetch(api(`/api/messages/${id}/star`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requesterName: myName(), starred }),
      });
      if (!res.ok) {
        toast('Não foi possível favoritar essa mensagem.');
        return;
      }
      toast(starred ? 'Adicionada às favoritas.' : 'Removida das favoritas.');
    } catch (e) {
      toast('Erro de conexão.');
    }
  }

  function fmtFavDate(ts) {
    const d = new Date(ts);
    const sameYear = d.getFullYear() === new Date().getFullYear();
    const day = d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: sameYear ? undefined : 'numeric' });
    return `${day} · ${fmtTime(ts)}`;
  }

  function buildFavItem(m) {
    const item = document.createElement('div');
    item.className = 'fav-item';
    item.dataset.id = m.id;
    item.tabIndex = 0;
    item.setAttribute('role', 'button');

    const main = document.createElement('div');
    main.className = 'fav-main';
    const meta = document.createElement('div');
    meta.className = 'fav-meta';
    const sender = document.createElement('span');
    sender.className = 'fav-sender';
    sender.style.color = nameColor(m.sender);
    sender.textContent = m.sender;
    const when = document.createElement('span');
    when.className = 'fav-date';
    when.textContent = fmtFavDate(m.ts);
    meta.appendChild(sender);
    meta.appendChild(when);
    main.appendChild(meta);

    const body = document.createElement('div');
    body.className = 'fav-body';
    const thumbId = replyThumbId(m);
    if (m.prive) {
      body.appendChild(makePriveThumb());
    } else if (thumbId) {
      const img = document.createElement('img');
      img.className = 'fav-thumb';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.alt = '';
      img.src = api(`/api/media/${thumbId}`);
      img.addEventListener('error', () => img.remove());
      body.appendChild(img);
    }
    const text = document.createElement('div');
    text.className = 'fav-text';
    if (m.type === 'text') renderRich(text, m.text || '', { links: false });
    else if (m.type === 'file') text.textContent = `📄 ${m.filename || 'Arquivo'}`;
    else text.textContent = snippetFor(m);
    body.appendChild(text);
    main.appendChild(body);
    item.appendChild(main);

    const unstar = document.createElement('button');
    unstar.type = 'button';
    unstar.className = 'fav-unstar';
    unstar.title = 'Remover das favoritas';
    unstar.setAttribute('aria-label', 'Remover das favoritas');
    unstar.innerHTML =
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.8l-5.1 2.7 1-5.7-4.1-4 5.7-.8L12 3.8Z"/></svg>';
    item.appendChild(unstar);
    return item;
  }

  function renderFavs() {
    const frag = document.createDocumentFragment();
    for (const m of favItems) frag.appendChild(buildFavItem(m));
    favList.replaceChildren(frag);
    favCount.textContent = favItems.length ? String(favItems.length) : '';
    favEmpty.classList.toggle('hidden', favItems.length > 0 || favStale);
  }

  async function loadFavs() {
    const seq = ++favLoadSeq;
    if (!favItems.length) favLoading.classList.remove('hidden');
    favEmpty.classList.add('hidden');
    try {
      const res = await fetch(api(`/api/starred?name=${encodeURIComponent(myName())}`));
      if (!res.ok) throw new Error('starred failed');
      const data = await res.json();
      if (seq !== favLoadSeq) return; // uma busca mais nova já saiu
      favItems = data.items || [];
      favStale = false;
    } catch (e) {
      if (seq !== favLoadSeq) return;
      toast('Não foi possível carregar as favoritas.');
    } finally {
      if (seq === favLoadSeq) {
        favLoading.classList.add('hidden');
        renderFavs();
      }
    }
  }

  function removeFavItem(id) {
    const i = favItems.findIndex((x) => x.id === id);
    if (i === -1) return;
    favItems.splice(i, 1);
    renderFavs();
  }

  function resetFavPanel() {
    favItems = [];
    favStale = true;
    favLoadSeq += 1;
    favList.replaceChildren();
    favCount.textContent = '';
    favEmpty.classList.add('hidden');
    if (isFavPanelOpen()) loadFavs();
  }

  function openFavPanel() {
    favPanel.classList.remove('hidden');
    if (favStale) loadFavs();
  }

  function closeFavPanel() {
    favPanel.classList.add('hidden');
  }

  // =====================================================================
  // Privê (v66)
  //
  // Foto ou vídeo marcado fica minimizado na conversa: o balão vira só um 🥵
  // com a hora, e nada é baixado até alguém abrir. Diferente da estrela, vale
  // pros dois: qualquer um marca ou desmarca e as duas telas mudam.
  // =====================================================================
  function canBePrive(m) {
    return !!m && (m.type === 'image' || m.type === 'video') && !m.deleted && !m.ephemeral;
  }
  function isPrive(m) {
    return canBePrive(m) && !!m.prive;
  }
  function showPriveItem(m) {
    msgMenuPriveBtn.classList.toggle('hidden', !canBePrive(m));
    msgMenuPriveLabel.textContent = m.prive ? 'Tirar do privê' : 'Marcar como privê';
  }
  function makePriveThumb() {
    const el = document.createElement('span');
    el.className = 'prive-thumb';
    el.textContent = '🥵';
    return el;
  }

  function openPrive(m) {
    if (!m || !m.mediaId) return;
    openLightbox(m.type === 'video' ? 'video' : 'image', api(`/api/media/${m.mediaId}`),
      isCountablePhotoMsg(m) ? { id: m.id, sender: m.sender } : null);
  }

  function buildPriveChip(bubble, m) {
    bubble.classList.add('prive-chip');
    bubble.tabIndex = 0;
    bubble.setAttribute('role', 'button');
    bubble.setAttribute('aria-label', `${m.type === 'video' ? 'Vídeo' : 'Foto'} privê, toque pra abrir`);
    const emoji = document.createElement('span');
    emoji.className = 'prive-emoji';
    emoji.textContent = '🥵';
    bubble.appendChild(emoji);
    if (m.type === 'video') {
      const kind = document.createElement('span');
      kind.className = 'prive-kind';
      kind.innerHTML = VIDEO_BADGE_SVG;
      bubble.appendChild(kind);
    }
    bubble.appendChild(makeTimeEl(m.ts));
    // onclick/onkeydown (e não addEventListener): o mesmo balão é reaproveitado
    // quando a pessoa marca e desmarca, e assim nunca fica ouvinte sobrando.
    bubble.onclick = (e) => { if (!e.target.closest('.reply-quote')) openPrive(m); };
    bubble.onkeydown = (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      openPrive(m);
    };
  }

  // Marcou ou desmarcou (SSE "message-prive"): redesenha só o que muda, sem
  // recarregar a mídia do resto da conversa nem tirar a leitura do lugar.
  function applyPrive(id, prive) {
    patchLoadedMessage(id, { prive });
    if (activeMenuMsgId === id) closeMessageMenu();
    const nearBottom = isNearBottom();
    const anchor = firstVisibleRow();
    const anchorTop = anchor ? anchor.getBoundingClientRect().top : 0;

    const m = loadedMessages.find((x) => x.id === id);
    const bubble = messagesEl.querySelector(`.msg-row[data-id="${id}"] .bubble`);
    if (m && !m.deleted && bubble) {
      bubble.className = 'bubble';
      bubble.onclick = null;
      bubble.onkeydown = null;
      bubble.removeAttribute('tabindex');
      bubble.removeAttribute('role');
      bubble.removeAttribute('aria-label');
      bubble.replaceChildren();
      if (m.replyTo) bubble.appendChild(buildReplyQuote(m));
      buildBubbleContent(bubble, m);
    }
    for (const r of loadedMessages) {
      if (!r.replyTo || r.replyTo.id !== id) continue;
      r.replyTo.prive = prive ? true : undefined;
      const old = messagesEl.querySelector(`.msg-row[data-id="${r.id}"] .reply-quote`);
      if (old) old.replaceWith(buildReplyQuote(r));
    }
    if (nearBottom) scrollToBottomWhenReady();
    else if (anchor) messagesEl.scrollTop += anchor.getBoundingClientRect().top - anchorTop;
    if (replyingTo && replyingTo.id === id && m) setReplyingTo(m);

    const mediaItem = mediaItems.find((it) => it.id === id);
    if (mediaItem) mediaItem.prive = prive;
    const tile = mediaGrid.querySelector(`.media-tile[data-id="${id}"]`);
    if (tile) tile.classList.toggle('is-prive', !!prive);
    tidyMediaMonths();
    touchPriveAlbum();
    updateMediaCount();
    favStale = true;
    if (isFavPanelOpen()) loadFavs();
  }

  async function togglePrive(id) {
    if (!myName()) {
      focusNameInput();
      return;
    }
    const m = loadedMessages.find((x) => x.id === id) || mediaItems.find((x) => x.id === id) || priveItems.find((x) => x.id === id) || favItems.find((x) => x.id === id);
    const prive = !(m && m.prive);
    try {
      const res = await fetch(api(`/api/messages/${id}/prive`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requesterName: myName(), prive }),
      });
      if (!res.ok) {
        toast('Não foi possível mudar essa mídia.');
        return;
      }
      toast(prive ? 'Agora é privê 🥵' : 'Saiu do privê.');
    } catch (e) {
      toast('Erro de conexão.');
    }
  }

  favBtn.addEventListener('click', openFavPanel);
  favBack.addEventListener('click', closeFavPanel);
  favList.addEventListener('click', (e) => {
    const item = e.target.closest('.fav-item');
    if (!item) return;
    if (e.target.closest('.fav-unstar')) {
      toggleStar(item.dataset.id);
      return;
    }
    closeFavPanel();
    jumpToMessage(item.dataset.id);
  });
  favList.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !e.target.classList.contains('fav-item')) return;
    closeFavPanel();
    jumpToMessage(e.target.dataset.id);
  });

  // =====================================================================
  // Folha de emojis da reação + atalhos personalizáveis
  //
  // Aberta pelo "+" da barra de reações. Dois modos:
  //   - reagir: tocar num emoji reage à mensagem com ele e fecha;
  //   - "Editar atalhos": tocar num dos 6 atalhos e depois num emoji troca
  //     aquele atalho. Fica salvo no servidor por nome (e no localStorage).
  // =====================================================================
  const emojiSheet = document.getElementById('emoji-sheet');
  const emojiSheetTitle = document.getElementById('emoji-sheet-title');
  const emojiSheetEditBtn = document.getElementById('emoji-sheet-edit');
  const emojiSheetCloseBtn = document.getElementById('emoji-sheet-close');
  const quickEditEl = document.getElementById('quick-edit');
  const quickSlotsEl = document.getElementById('quick-slots');
  const quickResetBtn = document.getElementById('quick-reset');
  const emojiAnyInput = document.getElementById('emoji-any-input');

  let sheetMsgId = null;
  let sheetEditing = false;
  let sheetSlot = -1;

  function saveLocalQuickReactions() {
    try {
      localStorage.setItem(QUICK_REACTIONS_KEY, JSON.stringify(quickReactions));
    } catch (e) { /* ignora */ }
  }

  async function saveQuickReactions() {
    saveLocalQuickReactions();
    if (!myName()) return;
    try {
      const res = await fetch(api('/api/prefs'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requesterName: myName(), quickReactions }),
      });
      if (!res.ok) throw new Error('prefs failed');
    } catch (e) {
      toast('Atalhos salvos só neste aparelho (sem conexão agora).');
    }
  }

  function renderQuickSlots() {
    quickSlotsEl.replaceChildren();
    quickReactions.forEach((emoji, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `quick-slot${i === sheetSlot ? ' is-selected' : ''}`;
      btn.dataset.slot = String(i);
      btn.setAttribute('aria-label', `Atalho ${i + 1}: ${emoji}`);
      btn.textContent = emoji;
      quickSlotsEl.appendChild(btn);
    });
  }

  function setSheetEditing(editing) {
    sheetEditing = editing;
    sheetSlot = -1;
    emojiSheetTitle.textContent = editing ? 'Atalhos de reação' : 'Reagir';
    emojiSheetEditBtn.textContent = editing ? 'Concluir' : 'Editar atalhos';
    quickEditEl.classList.toggle('hidden', !editing);
    if (editing) renderQuickSlots();
  }

  function onSheetEmoji(emoji) {
    if (!isSingleEmoji(emoji)) return;
    if (!sheetEditing) {
      const id = sheetMsgId;
      closeEmojiSheet();
      if (id) sendReaction(id, emoji);
      return;
    }
    if (sheetSlot < 0) {
      toast('Toque primeiro no atalho que você quer trocar.');
      return;
    }
    // Emoji que já é outro atalho troca de lugar com este, em vez de ficar
    // repetido na barra.
    const other = quickReactions.indexOf(emoji);
    const next = quickReactions.slice();
    if (other !== -1 && other !== sheetSlot) next[other] = next[sheetSlot];
    next[sheetSlot] = emoji;
    quickReactions = next;
    sheetSlot = -1;
    renderQuickSlots();
    renderReactionPicks();
    saveQuickReactions();
  }

  const sheetEmojiPicker = createEmojiPicker(
    document.getElementById('sheet-emoji-cats'),
    document.getElementById('sheet-emoji-scroll'),
    onSheetEmoji,
  );

  function isEmojiSheetOpen() {
    return !emojiSheet.classList.contains('hidden');
  }

  function openEmojiSheet(msgId) {
    sheetMsgId = msgId;
    setSheetEditing(false);
    emojiAnyInput.value = '';
    emojiSheet.classList.remove('hidden');
    sheetEmojiPicker.open();
  }

  function closeEmojiSheet() {
    if (!isEmojiSheetOpen()) return;
    emojiSheet.classList.add('hidden');
    sheetMsgId = null;
    emojiAnyInput.blur();
  }

  emojiSheetCloseBtn.addEventListener('click', closeEmojiSheet);
  emojiSheet.addEventListener('click', (e) => {
    if (e.target === emojiSheet) closeEmojiSheet();
  });
  emojiSheetEditBtn.addEventListener('click', () => setSheetEditing(!sheetEditing));
  quickSlotsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.quick-slot');
    if (!btn) return;
    const slot = parseInt(btn.dataset.slot, 10);
    sheetSlot = sheetSlot === slot ? -1 : slot;
    renderQuickSlots();
  });
  quickResetBtn.addEventListener('click', () => {
    quickReactions = DEFAULT_QUICK_REACTIONS.slice();
    sheetSlot = -1;
    renderQuickSlots();
    renderReactionPicks();
    saveQuickReactions();
  });
  // Campo livre: o teclado de emoji do próprio aparelho alcança qualquer
  // emoji que não esteja na grade. Vale o primeiro emoji digitado.
  emojiAnyInput.addEventListener('input', () => {
    const found = graphemes(emojiAnyInput.value).find(isSingleEmoji);
    if (!found) return;
    emojiAnyInput.value = '';
    noteRecentEmoji(found);
    onSheetEmoji(found);
  });

  exportBtn.addEventListener('click', openBackupPanel);

  clearBtn.addEventListener('click', async () => {
    const step1 = await askConfirm(
      'Tem certeza que quer limpar essa conversa? Todas as mensagens, fotos, vídeos e áudios serão apagados.'
    );
    if (!step1) return;

    const step2 = await askConfirm(
      'Essa ação não pode ser desfeita: tudo será apagado permanentemente do Mac agora. Confirma mesmo?',
      'Apagar tudo'
    );
    if (!step2) return;

    try {
      const res = await fetch(api('/api/clear'), { method: 'POST' });
      if (res.ok) {
        resetMessagesView();
        resetMediaPanel();
      }
    } catch (err) {
      // ignora — a conversa simplesmente continua como estava
    }
  });

  logoutBtn.addEventListener('click', async () => {
    await fetch(api('/api/logout'), { method: 'POST' });
    if (es) es.close();
    clearTimeout(streamRetryTimer);
    outbox = [];
    saveOutbox();
    renderOutbox();
    failedUploads = [];
    renderFailedUploads();
    showLogin();
  });


  // =====================================================================
  // v54: editar mensagem, histórico, cartão do sistema, visualização única
  // de vídeo, quem está aqui, backup em partes, fotos no cofre e o coração
  // =====================================================================

  // ---- editar mensagem ----
  // Reaproveita a barra de resposta acima do campo ("Editando mensagem"): o
  // texto vai pro campo, Enter/enviar salva a edição, X ou Esc cancela.
  function setEditing(m) {
    clearReplyingTo();
    editingMsg = { id: m.id, text: m.text };
    replyBar.classList.add('is-editing');
    replyBarSender.textContent = 'Editando mensagem';
    replyBarSender.style.color = '';
    replyBarSnippet.replaceChildren();
    renderRich(replyBarSnippet, m.text, { links: false });
    replyBarThumb.classList.add('hidden');
    replyBarThumb.removeAttribute('src');
    replyBarCancel.title = 'Cancelar edição';
    replyBar.classList.remove('hidden');
    document.documentElement.style.setProperty('--reply-bar-h', `${replyBar.offsetHeight}px`);
    textInput.value = m.text;
    syncTextInputUI();
    textInput.focus();
    try {
      textInput.setSelectionRange(textInput.value.length, textInput.value.length);
    } catch (e) { /* alguns navegadores não deixam */ }
  }

  function clearEditing(keepText) {
    if (!editingMsg) return;
    editingMsg = null;
    replyBar.classList.remove('is-editing');
    replyBarCancel.title = 'Cancelar resposta';
    replyBar.classList.add('hidden');
    document.documentElement.style.setProperty('--reply-bar-h', '0px');
    if (!keepText) {
      textInput.value = '';
      syncTextInputUI();
    }
  }

  textInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && editingMsg) {
      e.preventDefault();
      e.stopPropagation();
      clearEditing();
    }
  });

  // "editada" dentro da hora do balão; tocar abre o histórico.
  function addEditedTag(timeEl, id) {
    if (timeEl.querySelector('.edited-tag')) return;
    const tag = document.createElement('button');
    tag.type = 'button';
    tag.className = 'edited-tag';
    tag.textContent = 'editada';
    tag.title = 'Ver o que foi editado';
    tag.addEventListener('click', (e) => {
      e.stopPropagation();
      openEditHistory(id);
    });
    timeEl.insertBefore(tag, timeEl.firstChild);
  }

  // Edição chegou pelo SSE: troca o texto do balão que já está na tela.
  function applyEdit(id, text) {
    const row = messagesEl.querySelector(`.msg-row[data-id="${id}"]`);
    const bubble = row && row.querySelector('.bubble');
    if (!bubble || bubble.classList.contains('deleted')) return;
    row.classList.add('is-edited');
    const card = bubble.querySelector('.link-preview-card');
    if (card) card.remove();
    const textEl = bubble.querySelector(':scope > .bubble-text');
    if (textEl) {
      textEl.replaceChildren();
      renderRich(textEl, text);
    }
    const timeEl = bubble.querySelector(':scope > .msg-time');
    if (timeEl) addEditedTag(timeEl, id);
  }

  // ---- histórico de edição ----
  let editHistoryOpenId = null;

  function openEditHistory(id) {
    if (!loadedMessages.find((x) => x.id === id)) return;
    editHistoryOpenId = id;
    renderEditHistory(id);
    editHistoryOverlay.classList.remove('hidden');
  }

  function closeEditHistory() {
    editHistoryOpenId = null;
    editHistoryOverlay.classList.add('hidden');
    editHistoryList.replaceChildren();
  }

  function renderEditHistory(id) {
    const m = loadedMessages.find((x) => x.id === id);
    if (!m || m.deleted) {
      closeEditHistory();
      return;
    }
    const versions = (m.edits || []).map((v) => ({ text: v.text, ts: v.ts }));
    versions.push({ text: m.text, ts: m.editedAt || m.ts });
    editHistoryList.replaceChildren();
    versions.forEach((v, i) => {
      const last = i === versions.length - 1;
      const item = document.createElement('div');
      item.className = `edit-version${last ? ' is-current' : ''}`;
      const head = document.createElement('div');
      head.className = 'edit-version-head';
      const label = document.createElement('span');
      label.className = 'edit-version-label';
      if (i === 0) label.textContent = 'Original';
      else if (last) label.textContent = versions.length > 2 ? `Atual (edição ${i})` : 'Atual';
      else label.textContent = `Edição ${i}`;
      const when = document.createElement('span');
      when.textContent = `${fmtDateDivider(v.ts)} · ${fmtTime(v.ts)}`;
      head.append(label, when);
      const body = document.createElement('div');
      body.className = 'edit-version-text';
      if (i === 0) body.textContent = v.text;
      else renderDiff(body, versions[i - 1].text, v.text);
      item.append(head, body);
      editHistoryList.appendChild(item);
    });
  }

  // Diferença por palavra (LCS) entre duas versões. Texto enorme demais pra
  // comparar rápido: mostra só a versão nova.
  function diffTokens(a, b) {
    const A = String(a).split(/(\s+)/).filter(Boolean);
    const B = String(b).split(/(\s+)/).filter(Boolean);
    const n = A.length;
    const m = B.length;
    if (n * m > 4000000) return null;
    const w = m + 1;
    const dp = new Uint32Array((n + 1) * w);
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        dp[i * w + j] = A[i] === B[j] ? dp[(i + 1) * w + j + 1] + 1 : Math.max(dp[(i + 1) * w + j], dp[i * w + j + 1]);
      }
    }
    const out = [];
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (A[i] === B[j]) { out.push(['=', A[i]]); i++; j++; }
      else if (dp[(i + 1) * w + j] >= dp[i * w + j + 1]) { out.push(['-', A[i]]); i++; }
      else { out.push(['+', B[j]]); j++; }
    }
    while (i < n) out.push(['-', A[i++]]);
    while (j < m) out.push(['+', B[j++]]);
    return out;
  }

  function renderDiff(el, prev, cur) {
    const ops = diffTokens(prev, cur);
    if (!ops) {
      el.textContent = cur;
      return;
    }
    // Junta pedaços seguidos do mesmo tipo; espaço solto entre dois trechos
    // mudados não ganha marcação própria.
    const merged = [];
    for (const [op, tok] of ops) {
      const lastOp = merged[merged.length - 1];
      if (lastOp && lastOp[0] === op) lastOp[1] += tok;
      else merged.push([op, tok]);
    }
    for (const [op, tok] of merged) {
      if (op === '=' || !tok.trim()) {
        if (op !== '-') el.appendChild(document.createTextNode(tok));
        continue;
      }
      const mark = document.createElement(op === '-' ? 'del' : 'ins');
      mark.className = op === '-' ? 'diff-del' : 'diff-add';
      mark.textContent = tok;
      el.appendChild(mark);
    }
  }

  editHistoryClose.addEventListener('click', closeEditHistory);
  editHistoryOverlay.addEventListener('click', (e) => {
    if (e.target === editHistoryOverlay) closeEditHistory();
  });

  // ---- cartão "Atualização do sistema" (changelog) ----
  function buildSystemRow(m, animate) {
    const row = document.createElement('div');
    row.className = `msg-row system-row${animate ? ' msg-enter' : ''}`;
    row.dataset.id = m.id;
    const card = document.createElement('div');
    card.className = 'system-card';
    const head = document.createElement('div');
    head.className = 'system-card-head';
    const badge = document.createElement('span');
    const isAwards = m.kind === 'game-awards';
    badge.textContent = isAwards ? '🏆 Apuração' : '✨ Atualização do sistema';
    const ver = document.createElement('span');
    ver.className = 'system-card-version';
    ver.textContent = m.version || '';
    head.append(badge, ver);
    card.appendChild(head);
    if (m.title) {
      const title = document.createElement('div');
      title.className = 'system-card-title';
      title.textContent = m.title;
      card.appendChild(title);
    }
    if (Array.isArray(m.items) && m.items.length) {
      const ul = document.createElement('ul');
      ul.className = 'system-card-items';
      for (const t of m.items) {
        const li = document.createElement('li');
        li.textContent = t;
        ul.appendChild(li);
      }
      card.appendChild(ul);
    }
    if (isAwards) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'system-card-btn';
      btn.textContent = 'Ver todos os vencedores';
      btn.addEventListener('click', () => openGaPanel());
      card.appendChild(btn);
    }
    const foot = document.createElement('div');
    foot.className = 'system-card-foot';
    foot.textContent = fmtTime(m.ts);
    card.appendChild(foot);
    row.appendChild(card);
    return row;
  }

  // ---- visualização única: terminou de ver ----
  function finishEphemeralView(id) {
    const body = JSON.stringify({ requesterName: myName() });
    let sent = false;
    try {
      sent = !!(navigator.sendBeacon && navigator.sendBeacon(api(`/api/messages/${id}/view-done`), new Blob([body], { type: 'text/plain' })));
    } catch (e) { /* cai no fetch */ }
    if (!sent) {
      fetch(api(`/api/messages/${id}/view-done`), {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true,
      }).catch(() => {});
    }
    patchLoadedMessage(id, { deleted: true, expiredEphemeral: true });
    applyDeletedPlaceholder(id, true);
  }

  // ---- quem está aqui ----
  const DEVICE_STATE_LABEL = { online: 'com a conversa na tela', away: 'conversa aberta, parada', hidden: 'em segundo plano' };

  function renderPresencePanel() {
    presenceListEl.replaceChildren();
    const me = myName();
    const people = (presenceSnap.people || []).slice();
    if (!people.some((p) => sameName(p.name, me))) {
      people.push({ name: me, state: 'online', lastSeen: null, devices: [{ id: PRESENCE_CID, device: DEVICE_LABEL, state: 'online' }] });
    }
    // Os outros primeiro (mais ativo em cima), você por último.
    people.sort((a, b) => {
      const am = sameName(a.name, me) ? 1 : 0;
      const bm = sameName(b.name, me) ? 1 : 0;
      if (am !== bm) return am - bm;
      return (PRESENCE_RANK[b.state] - PRESENCE_RANK[a.state]) || ((b.lastSeen || 0) - (a.lastSeen || 0));
    });
    for (const p of people) {
      const isMe = sameName(p.name, me);
      const row = document.createElement('div');
      row.className = 'presence-person';
      const av = document.createElement('div');
      av.className = 'presence-avatar';
      av.style.background = nameColor(p.name);
      av.textContent = (p.name || '?').trim().charAt(0).toUpperCase();
      const dot = document.createElement('span');
      dot.className = `dot${p.state === 'offline' ? ' offline' : ''}${p.state === 'away' ? ' away' : ''}`;
      av.appendChild(dot);
      const info = document.createElement('div');
      info.className = 'presence-info';
      const name = document.createElement('div');
      name.className = 'presence-name';
      name.textContent = p.name;
      setTrophy(name, p.name);
      if (isMe) {
        const you = document.createElement('span');
        you.className = 'presence-you';
        you.textContent = ' (você)';
        name.appendChild(you);
      }
      const st = document.createElement('div');
      st.className = 'presence-status';
      st.dataset.state = p.state;
      st.textContent = personStatusText(p);
      info.append(name, st);
      const devices = (p.devices || []);
      if (devices.length) {
        const ul = document.createElement('ul');
        ul.className = 'presence-devices';
        for (const d of devices) {
          const li = document.createElement('li');
          li.dataset.state = d.state;
          li.textContent = `${d.device}${d.id === PRESENCE_CID ? ' (este aparelho)' : ''} — ${DEVICE_STATE_LABEL[d.state] || d.state}`;
          ul.appendChild(li);
        }
        info.appendChild(ul);
      }
      row.append(av, info);
      // v56: quem não está aqui agora pode sair da lista (nome digitado
      // errado, gente que não volta mais). Se a pessoa entrar de novo, ela
      // reaparece sozinha.
      if (!isMe && p.state === 'offline' && !devices.length) {
        const rm = document.createElement('button');
        rm.type = 'button';
        rm.className = 'presence-forget';
        rm.title = `Tirar ${p.name} da lista`;
        rm.setAttribute('aria-label', `Tirar ${p.name} da lista`);
        rm.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
        rm.addEventListener('click', () => forgetPresencePerson(p.name, row));
        row.appendChild(rm);
      }
      presenceListEl.appendChild(row);
    }
    const hint = document.createElement('p');
    hint.className = 'presence-hint';
    hint.textContent = 'Online = com a conversa aberta na tela. Ausente = conversa aberta, mas sem mexer há alguns minutos. App em segundo plano ou tela bloqueada não conta como online.';
    presenceListEl.appendChild(hint);
  }

  async function forgetPresencePerson(name, row) {
    row.classList.add('is-leaving');
    try {
      const r = await fetch(api('/api/presence/forget'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      const d = await r.json().catch(() => null);
      if (d && d.presence) applyPresence(d.presence);
      if (r.status === 409) toast(`${name} está aqui agora, não dá pra tirar.`);
      else if (!r.ok) throw new Error('falhou');
      else renderPresencePanel();
    } catch (e) {
      row.classList.remove('is-leaving');
      toast('Não consegui tirar da lista agora.');
    }
  }

  function closePresencePanel() {
    presenceOverlay.classList.add('hidden');
  }
  presenceBtn.addEventListener('click', () => {
    renderPresencePanel();
    presenceOverlay.classList.remove('hidden');
    beatPresence();
  });
  presenceCloseBtn.addEventListener('click', closePresencePanel);
  presenceOverlay.addEventListener('click', (e) => {
    if (e.target === presenceOverlay) closePresencePanel();
  });

  // ---- backup ----
  function fmtBytes(n) {
    if (!n) return '0 MB';
    if (n >= 1024 ** 3) return `${(n / 1024 ** 3).toFixed(1).replace('.', ',')} GB`;
    if (n >= 1024 ** 2) return `${Math.max(1, Math.round(n / 1024 ** 2))} MB`;
    return `${Math.max(1, Math.round(n / 1024))} KB`;
  }

  function fmtMonthRange(from, to) {
    if (!from) return 'figurinhas e GIFs da coleção';
    const f = (ts) => new Date(ts).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }).replace(/\./g, '');
    const a = f(from);
    const b = f(to || from);
    return a === b ? a : `${a} – ${b}`;
  }

  function downloadBackup(query) {
    const a = document.createElement('a');
    a.href = api(`/api/export${query}`);
    a.download = '';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function backupOption(title, sub, query) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'backup-option';
    const t = document.createElement('strong');
    t.textContent = title;
    const s = document.createElement('span');
    s.textContent = sub;
    btn.append(t, s);
    btn.addEventListener('click', () => {
      downloadBackup(query);
      btn.classList.add('is-started');
      s.textContent = 'Download começou — acompanhe nos downloads do navegador.';
    });
    return btn;
  }

  async function openBackupPanel() {
    backupBody.replaceChildren();
    const loading = document.createElement('p');
    loading.className = 'backup-lead';
    loading.textContent = 'Calculando o tamanho do backup…';
    backupBody.appendChild(loading);
    backupOverlay.classList.remove('hidden');
    let plan;
    try {
      const r = await fetch(api('/api/export/plan'));
      plan = await r.json();
      if (!r.ok) throw new Error('plan');
    } catch (e) {
      loading.textContent = 'Não consegui calcular o backup agora. Tente de novo em instantes.';
      return;
    }
    backupBody.replaceChildren();
    const lead = document.createElement('p');
    lead.className = 'backup-lead';
    lead.textContent = `${plan.messages} mensagens · ${plan.files} arquivos de mídia · ${fmtBytes(plan.bytes)} no total.`;
    const list = document.createElement('div');
    list.className = 'backup-options';
    list.appendChild(backupOption('Só as mensagens', 'O texto da conversa (.txt e .json) — baixa na hora.', '?only=text'));
    const parts = plan.parts || [];
    if (parts.length > 1) {
      const h = document.createElement('p');
      h.className = 'backup-heading';
      h.textContent = 'Em partes — melhor pelo celular';
      list.appendChild(h);
      for (const pt of parts) {
        list.appendChild(backupOption(
          `Parte ${pt.part} de ${parts.length}`,
          `${fmtMonthRange(pt.from, pt.to)} · ${pt.files} arquivos · ${fmtBytes(pt.bytes)}`,
          `?part=${pt.part}`,
        ));
      }
      const h2 = document.createElement('p');
      h2.className = 'backup-heading';
      h2.textContent = 'De uma vez';
      list.appendChild(h2);
    }
    list.appendChild(backupOption(
      parts.length > 1 ? 'Tudo num arquivo só' : 'Backup completo',
      `${fmtBytes(plan.bytes)}${parts.length > 1 ? ' · melhor pelo computador' : ''}`,
      '',
    ));
    const note = document.createElement('p');
    note.className = 'backup-note';
    note.textContent = 'Cada parte é um .zip completo: a conversa em texto + as fotos, vídeos e áudios daquele período. Mídia de visualização única nunca entra no backup.';
    backupBody.append(lead, list, note);
  }
  backupClose.addEventListener('click', () => backupOverlay.classList.add('hidden'));
  backupOverlay.addEventListener('click', (e) => {
    if (e.target === backupOverlay) backupOverlay.classList.add('hidden');
  });

  // Esc fecha as folhas novas (antes da cadeia de Escape do resto da tela).
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    for (const ov of [heartEditorEl, editHistoryOverlay, presenceOverlay, backupOverlay]) {
      if (ov && !ov.classList.contains('hidden')) {
        e.stopImmediatePropagation();
        if (ov === editHistoryOverlay) closeEditHistory();
        else if (ov === heartEditorEl) closeHeartEditor();
        else ov.classList.add('hidden');
        return;
      }
    }
  }, true);

  // ---- cofre: adicionar fotos/vídeos do aparelho ----
  // O túnel (Cloudflare) recusa pedido muito grande, então manda em lotes.
  const VAULT_UPLOAD_BATCH_BYTES = 80 * 1024 * 1024;
  let vaultUploading = false;

  async function uploadToVault(files) {
    if (!files.length || vaultUploading) return;
    const tooBig = files.filter((f) => f.size > VAULT_UPLOAD_BATCH_BYTES);
    const okFiles = files.filter((f) => f.size <= VAULT_UPLOAD_BATCH_BYTES);
    const batches = [];
    let cur = [];
    let curBytes = 0;
    for (const f of okFiles) {
      if (cur.length && (curBytes + f.size > VAULT_UPLOAD_BATCH_BYTES || cur.length >= 10)) {
        batches.push(cur);
        cur = [];
        curBytes = 0;
      }
      cur.push(f);
      curBytes += f.size;
    }
    if (cur.length) batches.push(cur);
    vaultUploading = true;
    vaultAddBtn.disabled = true;
    let added = 0;
    let dup = 0;
    let failed = tooBig.length;
    let done = 0;
    try {
      for (const batch of batches) {
        vaultAddBtn.textContent = `Guardando ${Math.min(done + batch.length, okFiles.length)}/${okFiles.length}`;
        const form = new FormData();
        form.append('name', myName());
        for (const f of batch) form.append('files', f, f.name || 'foto.jpg');
        try {
          const r = await fetch(api('/api/vault/upload'), { method: 'POST', body: form });
          const d = await r.json().catch(() => ({}));
          if (!r.ok) {
            failed += batch.length;
            if (r.status === 401) {
              toast(d.message || 'O cofre trancou. Abra de novo e tente outra vez.');
              break;
            }
          } else {
            added += d.added || 0;
            dup += d.duplicates || 0;
            failed += (d.failed || []).length;
          }
        } catch (e) {
          failed += batch.length;
        }
        done += batch.length;
      }
    } finally {
      vaultUploading = false;
      vaultAddBtn.disabled = false;
      vaultAddBtn.textContent = 'Adicionar';
    }
    const parts = [];
    if (added) parts.push(added === 1 ? '1 guardada no cofre' : `${added} guardadas no cofre`);
    if (dup) parts.push(dup === 1 ? '1 já estava lá' : `${dup} já estavam lá`);
    if (failed) parts.push(failed === 1 ? '1 não deu' : `${failed} não deram`);
    if (tooBig.length) parts.push('arquivo acima de 80 MB não passa pelo túnel');
    toast(parts.join(' · ') || 'Nada foi guardado.', 5000);
    if (added) refreshVault();
  }

  vaultAddBtn.addEventListener('click', () => vaultAddInput.click());
  vaultAddInput.addEventListener('change', () => {
    const files = Array.from(vaultAddInput.files || []);
    vaultAddInput.value = '';
    uploadToVault(files);
  });

  // =====================================================================
  // Coração desenhado a dedo (só do dono do cofre)
  //
  // O dono do cofre escolhe uma foto do cofre e enquadra dentro do coração.
  // Qualquer um dos dois que desenhar um coração com o dedo (ou o mouse) por
  // cima da conversa vê uma animação rápida (~3s) com essa foto dentro, só
  // na própria tela. Trocar a foto chega pro outro na hora (heart-changed).
  // =====================================================================
  const HEART_PATH = 'M50 86 C 22 66 3 50 3 29 C 3 14 14 3 28 3 C 38 3 46 9 50 18 C 54 9 62 3 72 3 C 86 3 97 14 97 29 C 97 50 78 66 50 86 Z';
  const HEART_FX_MS = 3000;
  const heartEditorEl = document.getElementById('heart-editor');
  const heartStage = document.getElementById('heart-stage');
  const heartStageImg = document.getElementById('heart-stage-img');
  const heartZoom = document.getElementById('heart-zoom');
  const heartCenterBtn = document.getElementById('heart-center');
  const heartTestBtn = document.getElementById('heart-test');
  const heartRemoveBtn = document.getElementById('heart-remove');
  const heartCancelBtn = document.getElementById('heart-cancel');
  const heartSaveBtn = document.getElementById('heart-save');
  const heartFxEl = document.getElementById('heart-fx');

  let heartEnabled = false;
  let heartPhotoInfo = null; // { v, by }
  let heartPhotoUrl = null;  // blob: da foto recortada

  function applyHeartConfig(cfg) {
    heartEnabled = !!cfg;
    const info = cfg && cfg.photo;
    if (!info) {
      heartPhotoInfo = null;
      if (heartPhotoUrl) URL.revokeObjectURL(heartPhotoUrl);
      heartPhotoUrl = null;
      return;
    }
    if (heartPhotoInfo && heartPhotoInfo.v === info.v && heartPhotoUrl) return;
    heartPhotoInfo = info;
    fetchHeartPhoto();
  }

  async function fetchHeartPhoto() {
    try {
      const r = await fetch(api(`/api/heart-photo?name=${encodeURIComponent(myName())}`));
      if (!r.ok) return;
      const blob = await r.blob();
      if (heartPhotoUrl) URL.revokeObjectURL(heartPhotoUrl);
      heartPhotoUrl = URL.createObjectURL(blob);
    } catch (e) {
      // sem rede: a animação sai com o coração sem foto
    }
  }

  // v63: avisa o servidor pra animação tocar na tela do outro também.
  function shareHeartFx() {
    fetch(api('/api/heart-fx'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: myName() }),
    }).catch(() => {});
  }

  let heartFxTimer = null;
  function playHeartFx(photoUrl) {
    const url = photoUrl || heartPhotoUrl;
    clearTimeout(heartFxTimer);
    heartFxEl.replaceChildren();
    const inner = document.createElement('div');
    inner.className = 'heart-fx-inner';
    const img = url
      ? `<image href="${url}" x="0" y="0" width="100" height="90" preserveAspectRatio="xMidYMid slice" clip-path="url(#heartFxClip)"/>`
      : '';
    inner.innerHTML = `<svg class="heart-fx-svg" viewBox="0 0 100 90" aria-hidden="true">
      <defs>
        <clipPath id="heartFxClip"><path d="${HEART_PATH}"/></clipPath>
        <linearGradient id="heartFxGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#ff86b0"/><stop offset="1" stop-color="#e2456f"/>
        </linearGradient>
      </defs>
      <path d="${HEART_PATH}" fill="url(#heartFxGrad)"/>
      ${img}
      <path d="${HEART_PATH}" fill="none" stroke="#fff" stroke-width="2.4" stroke-opacity="0.92" stroke-linejoin="round"/>
    </svg>`;
    heartFxEl.appendChild(inner);
    const count = 14;
    for (let i = 0; i < count; i++) {
      const sp = document.createElement('span');
      sp.className = 'heart-particle';
      sp.textContent = '♥';
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const dist = 130 + Math.random() * 110;
      sp.style.setProperty('--dx', `${Math.round(Math.cos(ang) * dist)}px`);
      sp.style.setProperty('--dy', `${Math.round(Math.sin(ang) * dist - 30)}px`);
      sp.style.setProperty('--s', `${Math.round(12 + Math.random() * 14)}px`);
      sp.style.setProperty('--d', `${(0.15 + Math.random() * 0.35).toFixed(2)}s`);
      sp.style.setProperty('--r', `${Math.round((Math.random() - 0.5) * 60)}deg`);
      heartFxEl.appendChild(sp);
    }
    heartFxEl.classList.remove('hidden');
    try { if (navigator.vibrate) navigator.vibrate(25); } catch (e) { /* tudo bem */ }
    heartFxTimer = setTimeout(() => {
      heartFxEl.classList.add('hidden');
      heartFxEl.replaceChildren();
    }, HEART_FX_MS);
  }

  // ---- reconhecer o coração ----
  // O traço vira 64 pontos, é esticado pra caber num quadrado e comparado
  // com um coração de referência começando de qualquer ponto, nos dois
  // sentidos. Também exige tamanho mínimo e traço (quase) fechado - rolar a
  // conversa, círculo, quadrado e oito não passam.
  const HEART_N = 64;
  function heartResample(pts, n) {
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    const step = len / (n - 1);
    const out = [pts[0]];
    let acc = 0;
    let prev = pts[0];
    for (let i = 1; i < pts.length; i++) {
      const cur = pts[i];
      let d = Math.hypot(cur.x - prev.x, cur.y - prev.y);
      while (acc + d >= step && out.length < n && d > 0) {
        const t = (step - acc) / d;
        const q = { x: prev.x + t * (cur.x - prev.x), y: prev.y + t * (cur.y - prev.y) };
        out.push(q);
        prev = q;
        d = Math.hypot(cur.x - prev.x, cur.y - prev.y);
        acc = 0;
      }
      acc += d;
      prev = cur;
    }
    while (out.length < n) out.push(pts[pts.length - 1]);
    return out;
  }
  function heartNormalize(pts) {
    let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
    for (const p of pts) {
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    }
    const w = maxX - minX || 1;
    const h = maxY - minY || 1;
    return pts.map((p) => ({ x: (p.x - minX) / w, y: (p.y - minY) / h }));
  }
  const HEART_TEMPLATE = (() => {
    const raw = [];
    for (let i = 0; i < 400; i++) {
      const t = (i / 400) * Math.PI * 2;
      raw.push({
        x: 16 * Math.sin(t) ** 3,
        y: -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)),
      });
    }
    raw.push(raw[0]);
    return heartNormalize(heartResample(raw, HEART_N));
  })();
  function looksLikeHeart(points) {
    if (points.length < 12) return false;
    let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
    for (const p of points) {
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    }
    const w = maxX - minX;
    const h = maxY - minY;
    if (w < 55 || h < 55) return false;
    const ratio = w / h;
    if (ratio < 0.55 || ratio > 2.2) return false;
    const first = points[0];
    const last = points[points.length - 1];
    if (Math.hypot(first.x - last.x, first.y - last.y) / Math.hypot(w, h) > 0.3) return false;
    const path = heartNormalize(heartResample(points.concat([first]), HEART_N));
    const M = HEART_N - 1;
    let best = Infinity;
    for (const dir of [1, -1]) {
      for (let shift = 0; shift < M; shift++) {
        let sum = 0;
        for (let i = 0; i < M; i++) {
          const j = ((dir === 1 ? i : M - i) + shift + M) % M;
          sum += Math.hypot(path[i].x - HEART_TEMPLATE[j].x, path[i].y - HEART_TEMPLATE[j].y);
          if (sum / M >= best) break;
        }
        best = Math.min(best, sum / M);
      }
    }
    return best < 0.085;
  }

  // ---- capturar o traço por cima da conversa ----
  // v56 (o Teo não conseguia):
  //  - coração em DOIS traços (metade esquerda, levanta o dedo, metade
  //    direita) agora vale: um traço que não passou fica guardado ~1,2s e
  //    é testado junto com o próximo, nas quatro combinações de sentido;
  //  - no Safari do Mac, arrastar com o mouse por cima de uma foto vira o
  //    "arrastar imagem" do navegador e os eventos de ponteiro param no
  //    meio - o traço continua pelos eventos de arrastar (dragover/dragend);
  //  - coração um pouco menor também vale (55px em vez de 70px);
  //  - enquanto a pessoa desenha aparece um rastro rosa, só depois que o
  //    traço já fez curva de verdade (rolar a conversa não mostra nada).
  const heartTrack = { pts: [], t0: 0, active: false, turn: 0, inking: false };
  let heartPending = null; // { pts, t0, tEnd }
  const HEART_JOIN_MS = 1200;

  const heartInk = document.createElement('canvas');
  heartInk.className = 'heart-ink hidden';
  heartInk.setAttribute('aria-hidden', 'true');
  document.body.appendChild(heartInk);
  let heartInkCtx = null;
  let heartInkFade = null;

  function heartInkStart() {
    clearTimeout(heartInkFade);
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    heartInk.width = Math.round(window.innerWidth * dpr);
    heartInk.height = Math.round(window.innerHeight * dpr);
    heartInk.classList.remove('hidden', 'is-fading', 'is-done');
    heartInkCtx = heartInk.getContext('2d');
    if (!heartInkCtx) return;
    heartInkCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    heartInkCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    heartInkCtx.lineCap = 'round';
    heartInkCtx.lineJoin = 'round';
    heartInkCtx.lineWidth = 5;
    heartInkCtx.strokeStyle = 'rgba(255, 134, 176, 0.9)';
    heartInkCtx.shadowColor = 'rgba(255, 92, 150, 0.85)';
    heartInkCtx.shadowBlur = 12;
    // Traço da tentativa anterior (coração em dois traços) continua visível.
    if (heartPending) heartInkPath(heartPending.pts, 0);
  }
  function heartInkPath(pts, from) {
    if (!heartInkCtx || pts.length < 2) return;
    heartInkCtx.beginPath();
    const a = pts[Math.max(0, from - 1)];
    heartInkCtx.moveTo(a.x, a.y);
    for (let i = Math.max(1, from); i < pts.length; i++) heartInkCtx.lineTo(pts[i].x, pts[i].y);
    heartInkCtx.stroke();
  }
  function heartInkEnd(ok) {
    if (heartInk.classList.contains('hidden')) return;
    clearTimeout(heartInkFade);
    heartInk.classList.add(ok ? 'is-done' : 'is-fading');
    heartInkFade = setTimeout(() => {
      heartInk.classList.add('hidden');
      heartInk.classList.remove('is-fading', 'is-done');
      if (heartInkCtx) heartInkCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }, ok ? 450 : 700);
  }

  function heartStart(x, y) {
    if (!heartEnabled) return;
    if (heartPending && performance.now() - heartPending.tEnd > HEART_JOIN_MS) heartPending = null;
    heartTrack.pts = [{ x, y }];
    heartTrack.t0 = performance.now();
    heartTrack.tLast = heartTrack.t0;
    heartTrack.active = true;
    heartTrack.turn = 0;
    heartTrack.inking = false;
    if (heartPending) {
      heartTrack.inking = true;
      heartInkStart();
    }
  }
  function heartMove(x, y) {
    if (!heartTrack.active) return;
    const p = heartTrack.pts;
    const l = p[p.length - 1];
    if (Math.abs(x - l.x) + Math.abs(y - l.y) < 3) return;
    p.push({ x, y });
    heartTrack.tLast = performance.now();
    if (p.length > 800) { heartTrack.active = false; heartInkEnd(false); return; }
    // Quanto o traço já virou (curvas suaves; ida-e-volta seca não conta).
    if (p.length >= 3) {
      const b = p[p.length - 2];
      const c = p[p.length - 3];
      let d = Math.atan2(y - b.y, x - b.x) - Math.atan2(b.y - c.y, b.x - c.x);
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      if (Math.abs(d) < 2.4) heartTrack.turn += Math.abs(d);
    }
    if (!heartTrack.inking && heartTrack.turn > 3.4) {
      heartTrack.inking = true;
      heartInkStart();
      heartInkPath(p, 0);
    } else if (heartTrack.inking) {
      heartInkPath(p, p.length - 1);
    }
  }
  function heartTry(pts, t0, tEnd) {
    const dt = tEnd - t0;
    if (dt < 250 || dt > 9000) return false;
    return looksLikeHeart(pts);
  }
  function heartEnd() {
    if (!heartTrack.active) return;
    heartTrack.active = false;
    const pts = heartTrack.pts;
    // Fim = último movimento (o "soltou" pode ter chegado atrasado).
    const now = heartTrack.tLast || performance.now();
    let ok = pts.length >= 12 && now - heartTrack.t0 <= 6000 && heartTry(pts, heartTrack.t0, now);
    if (!ok && heartPending && heartTrack.t0 - heartPending.tEnd <= HEART_JOIN_MS && pts.length >= 6) {
      const a = heartPending.pts;
      const ra = a.slice().reverse();
      const rb = pts.slice().reverse();
      ok = [a.concat(pts), a.concat(rb), ra.concat(pts), ra.concat(rb)]
        .some((combo) => heartTry(combo, heartPending.t0, now));
    }
    if (ok) {
      heartPending = null;
      heartInkEnd(true);
      playHeartFx();
      shareHeartFx();
      return;
    }
    // Pode ser a primeira metade de um coração em dois traços.
    // Só guarda traço que fez curva (meio coração vira bem mais que isso);
    // rolar a conversa não fica pendurado esperando o próximo.
    heartPending = pts.length >= 6 && heartTrack.turn > 2.5 ? { pts, t0: heartTrack.t0, tEnd: now } : null;
    heartInkEnd(false);
  }
  // Começar em cima de um vídeo: os controles do player às vezes engolem o
  // "encostou" (touchstart) - aí o traço começa no primeiro movimento do
  // dedo. E se o "soltou" do mouse se perder, o primeiro movimento sem
  // botão apertado fecha o traço.
  let heartTouchSeen = false;
  messagesEl.addEventListener('touchstart', (e) => {
    heartTouchSeen = true;
    if (e.touches.length !== 1) { heartTrack.active = false; heartInkEnd(false); return; }
    heartStart(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  messagesEl.addEventListener('touchmove', (e) => {
    if (e.touches.length !== 1) { heartTrack.active = false; heartInkEnd(false); return; }
    if (!heartTrack.active && !heartTouchSeen) {
      heartTouchSeen = true;
      heartStart(e.touches[0].clientX, e.touches[0].clientY);
      return;
    }
    heartMove(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  const heartTouchEnd = (e) => {
    if (!e.touches || !e.touches.length) heartTouchSeen = false;
    heartEnd();
  };
  messagesEl.addEventListener('touchend', heartTouchEnd, { passive: true });
  messagesEl.addEventListener('touchcancel', heartTouchEnd, { passive: true });
  let heartMouseDown = false;
  messagesEl.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button === 0) { heartMouseDown = true; heartStart(e.clientX, e.clientY); }
  });
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    if (e.buttons & 1) {
      heartMove(e.clientX, e.clientY);
    } else if (heartMouseDown) {
      heartMouseDown = false;
      heartEnd();
    }
  });
  window.addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'mouse') return;
    heartMouseDown = false;
    heartEnd();
  });
  // Safari/Chrome no computador: arrastou por cima de uma foto e o navegador
  // começou a "arrastar a imagem" - os eventos de ponteiro param, os de
  // arrastar continuam (dragover traz a posição em todos os navegadores).
  document.addEventListener('dragover', (e) => {
    if (heartTrack.active && (e.clientX || e.clientY)) heartMove(e.clientX, e.clientY);
  });
  document.addEventListener('dragend', () => { if (heartTrack.active) heartEnd(); });
  document.addEventListener('drop', () => { if (heartTrack.active) heartEnd(); });

  // ---- editor: enquadrar a foto dentro do coração ----
  // Estado em pixels do palco: o centro da imagem fica deslocado (ox, oy)
  // do centro do palco; zoom 1 = a imagem cobrindo o palco inteiro.
  const HE = { itemId: null, nw: 0, nh: 0, zoom: 1, ox: 0, oy: 0, W: 0, H: 0 };
  const hePointers = new Map();
  let heGesture = null;

  function heBase() {
    return Math.max(HE.W / HE.nw, HE.H / HE.nh);
  }
  function heMeasure() {
    const r = heartStage.getBoundingClientRect();
    const rx = HE.W ? HE.ox / HE.W : 0;
    const ry = HE.H ? HE.oy / HE.H : 0;
    HE.W = r.width;
    HE.H = r.height;
    HE.ox = rx * HE.W;
    HE.oy = ry * HE.H;
  }
  function heLayout() {
    if (!HE.nw || !HE.W) return;
    const s = heBase() * HE.zoom;
    const maxX = Math.max(0, (HE.nw * s - HE.W) / 2);
    const maxY = Math.max(0, (HE.nh * s - HE.H) / 2);
    HE.ox = Math.min(maxX, Math.max(-maxX, HE.ox));
    HE.oy = Math.min(maxY, Math.max(-maxY, HE.oy));
    heartStageImg.style.width = `${HE.nw * s}px`;
    heartStageImg.style.height = `${HE.nh * s}px`;
    heartStageImg.style.transform = `translate(-50%, -50%) translate(${HE.ox}px, ${HE.oy}px)`;
    heartZoom.value = String(HE.zoom);
  }
  // Zoom mantendo parado o ponto (cx, cy), em px a partir do centro do palco.
  function heSetZoom(z, cx, cy) {
    const nz = Math.min(5, Math.max(1, z));
    const k = nz / HE.zoom;
    HE.ox = cx - (cx - HE.ox) * k;
    HE.oy = cy - (cy - HE.oy) * k;
    HE.zoom = nz;
    heLayout();
  }

  async function openHeartEditor(item) {
    HE.itemId = item.id;
    HE.nw = 0;
    HE.nh = 0;
    HE.zoom = 1;
    HE.ox = 0;
    HE.oy = 0;
    HE.W = 0;
    heartSaveBtn.disabled = true;
    heartTestBtn.disabled = true;
    heartRemoveBtn.classList.toggle('hidden', !heartPhotoInfo);
    heartStageImg.removeAttribute('style');
    heartStageImg.removeAttribute('src');
    heartEditorEl.classList.remove('hidden');
    let saved = null;
    try {
      const r = await fetch(api(`/api/heart-photo/crop?name=${encodeURIComponent(myName())}`));
      if (r.ok) {
        const d = await r.json();
        if (d.crop && d.crop.itemId === item.id) saved = d.crop;
      }
    } catch (e) { /* começa centralizado */ }
    heartStageImg.onload = () => {
      HE.nw = heartStageImg.naturalWidth;
      HE.nh = heartStageImg.naturalHeight;
      heMeasure();
      if (saved) {
        HE.zoom = Math.min(5, Math.max(1, Number(saved.zoom) || 1));
        HE.ox = (Number(saved.x) || 0) * HE.W;
        HE.oy = (Number(saved.y) || 0) * HE.H;
      }
      heLayout();
      heartSaveBtn.disabled = false;
      heartTestBtn.disabled = false;
    };
    heartStageImg.onerror = () => toast('Não consegui abrir essa foto.');
    heartStageImg.src = api(`/api/vault/file/${item.id}`);
  }

  function closeHeartEditor() {
    heartEditorEl.classList.add('hidden');
    hePointers.clear();
    heGesture = null;
    heartStageImg.removeAttribute('src');
  }

  heartStage.addEventListener('pointerdown', (e) => {
    if (!HE.nw) return;
    heartStage.setPointerCapture(e.pointerId);
    hePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    heGesture = null;
  });
  heartStage.addEventListener('pointermove', (e) => {
    if (!hePointers.has(e.pointerId)) return;
    const prev = hePointers.get(e.pointerId);
    hePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (hePointers.size === 1) {
      HE.ox += e.clientX - prev.x;
      HE.oy += e.clientY - prev.y;
      heLayout();
      return;
    }
    // Pinça: distância entre os dois dedos dá o zoom, o ponto do meio arrasta.
    const [a, b] = [...hePointers.values()];
    const r = heartStage.getBoundingClientRect();
    const mid = { x: (a.x + b.x) / 2 - (r.left + r.width / 2), y: (a.y + b.y) / 2 - (r.top + r.height / 2) };
    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    if (heGesture) {
      HE.ox += mid.x - heGesture.mid.x;
      HE.oy += mid.y - heGesture.mid.y;
      if (heGesture.dist > 0) heSetZoom(HE.zoom * (dist / heGesture.dist), mid.x, mid.y);
      else heLayout();
    }
    heGesture = { mid, dist };
  });
  const heRelease = (e) => {
    hePointers.delete(e.pointerId);
    heGesture = null;
  };
  heartStage.addEventListener('pointerup', heRelease);
  heartStage.addEventListener('pointercancel', heRelease);
  heartStage.addEventListener('wheel', (e) => {
    if (!HE.nw) return;
    e.preventDefault();
    const r = heartStage.getBoundingClientRect();
    heSetZoom(HE.zoom * Math.exp(-e.deltaY * 0.0015), e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
  }, { passive: false });
  heartZoom.addEventListener('input', () => heSetZoom(parseFloat(heartZoom.value) || 1, 0, 0));
  heartCenterBtn.addEventListener('click', () => {
    HE.zoom = 1;
    HE.ox = 0;
    HE.oy = 0;
    heLayout();
  });
  window.addEventListener('resize', () => {
    if (heartEditorEl.classList.contains('hidden') || !HE.nw) return;
    heMeasure();
    heLayout();
  });

  // Desenha o enquadramento atual num canvas do tamanho do coração (600x540).
  function heRender() {
    return new Promise((resolve) => {
      const OW = 600;
      const OH = 540;
      const canvas = document.createElement('canvas');
      canvas.width = OW;
      canvas.height = OH;
      const ctx = canvas.getContext('2d');
      const k = OW / HE.W;
      const s = heBase() * HE.zoom * k;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, OW, OH);
      ctx.drawImage(heartStageImg, OW / 2 + HE.ox * k - (HE.nw * s) / 2, OH / 2 + HE.oy * k - (HE.nh * s) / 2, HE.nw * s, HE.nh * s);
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.9);
    });
  }

  heartTestBtn.addEventListener('click', async () => {
    const blob = await heRender();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    playHeartFx(url);
    setTimeout(() => URL.revokeObjectURL(url), HEART_FX_MS + 500);
  });

  heartSaveBtn.addEventListener('click', async () => {
    if (!HE.nw) return;
    heartSaveBtn.disabled = true;
    try {
      const blob = await heRender();
      if (!blob) throw new Error('render');
      const form = new FormData();
      form.append('name', myName());
      form.append('crop', JSON.stringify({ itemId: HE.itemId, x: HE.ox / HE.W, y: HE.oy / HE.H, zoom: HE.zoom }));
      form.append('photo', blob, 'coracao.jpg');
      const r = await fetch(api('/api/heart-photo'), { method: 'POST', body: form });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.message || 'Não consegui salvar.');
      heartPhotoInfo = d.photo || null;
      if (heartPhotoUrl) URL.revokeObjectURL(heartPhotoUrl);
      heartPhotoUrl = URL.createObjectURL(blob);
      closeHeartEditor();
      closeVaultPreview();
      toast('Pronto! Desenhe um coração com o dedo na conversa. ♥', 4000);
    } catch (e) {
      toast(e.message === 'render' ? 'Não consegui preparar a foto.' : e.message);
    } finally {
      heartSaveBtn.disabled = false;
    }
  });

  heartRemoveBtn.addEventListener('click', async () => {
    const ok = await askConfirm('Tirar a foto do coração? A animação continua, só que sem foto.', 'Tirar');
    if (!ok) return;
    try {
      const r = await fetch(api('/api/heart-photo/remove'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: myName() }),
      });
      if (!r.ok) throw new Error();
      applyHeartConfig({ photo: null });
      closeHeartEditor();
      toast('Foto tirada do coração.');
    } catch (e) {
      toast('Não consegui tirar agora.');
    }
  });

  heartCancelBtn.addEventListener('click', closeHeartEditor);
  vaultPreviewHeart.addEventListener('click', () => {
    if (vaultPreviewItem) openHeartEditor(vaultPreviewItem);
  });


  // =====================================================================
  // Enquete do The Game Awards (v58)
  //
  // Cada um vota, em segredo, em quem acha que vai ganhar em cada
  // categoria. O voto do outro lado só aparece (ao lado de quem ganhou de
  // verdade) depois que o resultado oficial daquela categoria é marcado -
  // e só quem tem o papel de dono (mesma pessoa do Cofre/coração) consegue
  // marcar. Antes disso dá só pra ver QUE o outro já votou, nunca em quem
  // (servidor: gameAwardsPublic() em server.js já esconde isso). Banner
  // fora do cabeçalho de propósito - o cabeçalho já não tinha espaço
  // sobrando pros ícones + o texto de presença.
  // =====================================================================
  // v63: o banner saiu - o painel abre pelo cartão "Apuração" no chat.
  const gaPanel = document.getElementById('game-awards-panel');
  const gaBack = document.getElementById('ga-back');
  const gaScoreEl = document.getElementById('ga-score');
  const gaDeadlineEl = document.getElementById('ga-deadline');
  const gaList = document.getElementById('ga-list');

  let gaState = null;

  function isGaPanelOpen() {
    return !!gaPanel && !gaPanel.classList.contains('hidden');
  }

  async function loadGameAwards() {
    if (!myName() || !gaPanel) return;
    try {
      const res = await fetch(api(`/api/game-awards?name=${encodeURIComponent(myName())}`));
      if (!res.ok) return;
      gaState = await res.json();
      updateGaChampions();
      if (isGaPanelOpen()) renderGaPanel();
    } catch (e) {
      // sem rede: banner/painel ficam com o que já tinham
    }
  }

  function gaMyScore() {
    if (!gaState) return null;
    const mine = (gaState.score || []).find((s) => sameName(s.name, myName()));
    const other = (gaState.score || []).find((s) => !sameName(s.name, myName()));
    return { mine: mine ? mine.score : 0, other: other ? other.score : 0 };
  }

  // v63: quem ganhou a aposta (mais pontos; empate = todos do topo). Só
  // depois da votação fechar e de ter categoria decidida. Quando muda,
  // atualiza os nomes já desenhados sem redesenhar a conversa.
  function updateGaChampions() {
    let next = [];
    if (gaState && !gaState.votingOpen && gaState.decided > 0) {
      const sc = gaState.score || [];
      if (sc.length && sc[0].score > 0) {
        next = sc.filter((s) => s.score === sc[0].score).map((s) => String(s.name).trim().toLowerCase());
      }
    }
    if (next.join('|') === gaChampions.join('|')) return;
    gaChampions = next;
    document.querySelectorAll('.msg-sender[data-name]').forEach((el) => setTrophy(el, el.dataset.name));
    renderPresenceHeader();
    if (presenceOverlay && !presenceOverlay.classList.contains('hidden')) renderPresencePanel();
  }

  function gaDeadlineText() {
    if (!gaState) return '';
    if (gaState.decided > 0 && !gaState.votingOpen) return 'A votação encerrou - acompanhe os resultados abaixo.';
    if (!gaState.votingOpen) return 'A votação encerrou.';
    const d = new Date(gaState.votingDeadline);
    const day = d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' });
    return `Dá pra trocar o palpite até a cerimônia começar, dia ${day}.`;
  }

  function buildGaCategory(cat) {
    const wrap = document.createElement('div');
    wrap.className = 'ga-cat';
    wrap.dataset.id = cat.id;

    const head = document.createElement('div');
    head.className = 'ga-cat-head';
    const name = document.createElement('span');
    name.className = 'ga-cat-name';
    name.textContent = cat.name;
    head.appendChild(name);

    const winnerIdx = gaState.results ? gaState.results[cat.id] : undefined;
    const decided = typeof winnerIdx === 'number';
    if (decided) {
      const badge = document.createElement('span');
      badge.className = 'ga-decided-badge';
      badge.textContent = 'decidido';
      head.appendChild(badge);
    }
    wrap.appendChild(head);

    const revealed = gaState.revealed && gaState.revealed[cat.id];
    const myVote = gaState.myVotes ? gaState.myVotes[cat.id] : undefined;
    const otherVoted = !!(gaState.voted && gaState.voted[cat.id]);
    const votingLocked = decided || !gaState.votingOpen;

    const nomList = document.createElement('div');
    nomList.className = 'ga-nominees';
    cat.nominees.forEach((nomineeName, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ga-nominee';
      btn.dataset.idx = String(idx);
      const label = document.createElement('span');
      label.className = 'ga-nominee-label';
      label.textContent = nomineeName;
      btn.appendChild(label);

      if (decided && idx === winnerIdx) btn.classList.add('is-winner');
      if (myVote === idx) btn.classList.add('is-mine');
      if (decided && myVote === idx && idx !== winnerIdx) btn.classList.add('is-wrong');

      if (revealed) {
        const marks = Object.keys(revealed).filter((person) => revealed[person] === idx);
        if (marks.length) {
          const who = document.createElement('span');
          who.className = 'ga-nominee-who';
          who.textContent = marks.join(', ');
          btn.appendChild(who);
        }
      }

      if (votingLocked) btn.disabled = true;
      nomList.appendChild(btn);
    });
    wrap.appendChild(nomList);

    const foot = document.createElement('div');
    foot.className = 'ga-cat-foot';
    if (!decided) {
      const status = document.createElement('span');
      status.className = 'ga-cat-status';
      if (myVote !== undefined && otherVoted) status.textContent = 'os dois já votaram';
      else if (myVote !== undefined) status.textContent = 'você votou — esperando o outro';
      else if (otherVoted) status.textContent = 'o outro já votou';
      else status.textContent = gaState.votingOpen ? 'ninguém votou ainda' : 'votação encerrada';
      foot.appendChild(status);
    } else {
      foot.appendChild(document.createElement('span'));
    }
    if (gaState.canSetResults) {
      const sel = document.createElement('select');
      sel.className = 'ga-owner-select';
      const none = document.createElement('option');
      none.value = '';
      none.textContent = '— marcar vencedor —';
      sel.appendChild(none);
      cat.nominees.forEach((nomineeName, idx) => {
        const opt = document.createElement('option');
        opt.value = String(idx);
        opt.textContent = nomineeName;
        if (winnerIdx === idx) opt.selected = true;
        sel.appendChild(opt);
      });
      foot.appendChild(sel);
    }
    wrap.appendChild(foot);

    return wrap;
  }

  // v62: resumo "quem votou em quê" no topo do painel - pontos de cada um
  // (1 por acerto) e o palpite dos dois em cada categoria já decidida.
  function renderGaBoard() {
    const summary = document.getElementById('ga-summary');
    if (!summary) return;
    let board = document.getElementById('ga-board');
    const decidedCats = (gaState.categories || []).filter((c) => typeof (gaState.results || {})[c.id] === 'number');
    const score = gaState.score || [];
    if (!decidedCats.length || !score.length) {
      if (board) board.remove();
      return;
    }
    if (!board) {
      board = document.createElement('div');
      board.id = 'ga-board';
      board.className = 'ga-board';
      summary.appendChild(board);
    }
    const pts = (n) => (n === 1 ? '1 ponto' : `${n} pontos`);
    const short = (t) => String(t).split(' — ')[0];
    const medals = ['🥇', '🥈', '🥉'];
    const frag = document.createDocumentFragment();

    const rank = document.createElement('div');
    rank.className = 'ga-rank';
    let place = 0;
    score.forEach((s, i) => {
      if (i > 0 && s.score < score[i - 1].score) place = i;
      const row = document.createElement('div');
      row.className = 'ga-rank-row' + (place === 0 ? ' is-top' : '');
      const who = document.createElement('span');
      who.className = 'ga-rank-name';
      who.textContent = `${medals[place] || `${place + 1}º`} ${s.name}${sameName(s.name, myName()) ? ' (você)' : ''}`;
      const val = document.createElement('span');
      val.className = 'ga-rank-pts';
      val.textContent = pts(s.score);
      row.append(who, val);
      rank.appendChild(row);
    });
    frag.appendChild(rank);

    const h = document.createElement('div');
    h.className = 'ga-board-title';
    h.textContent = 'Quem votou em quê';
    frag.appendChild(h);

    for (const cat of decidedCats) {
      const win = gaState.results[cat.id];
      const picks = (gaState.revealed && gaState.revealed[cat.id]) || {};
      const row = document.createElement('div');
      row.className = 'ga-board-row';
      const name = document.createElement('div');
      name.className = 'ga-board-cat';
      name.textContent = cat.name;
      const winner = document.createElement('div');
      winner.className = 'ga-board-winner';
      winner.textContent = `🏆 ${short(cat.nominees[win])}`;
      const chips = document.createElement('div');
      chips.className = 'ga-board-picks';
      for (const s of score) {
        const person = Object.keys(picks).find((n) => sameName(n, s.name));
        const chip = document.createElement('span');
        const idx = person === undefined ? undefined : picks[person];
        if (idx === undefined) {
          chip.className = 'ga-pick is-none';
          chip.textContent = `${s.name}: não votou`;
        } else if (idx === win) {
          chip.className = 'ga-pick is-hit';
          chip.textContent = `✅ ${s.name}`;
        } else {
          chip.className = 'ga-pick is-miss';
          chip.textContent = `❌ ${s.name}: ${short(cat.nominees[idx])}`;
        }
        chips.appendChild(chip);
      }
      row.append(name, winner, chips);
      frag.appendChild(row);
    }
    board.replaceChildren(frag);
  }

  function renderGaPanel() {
    if (!gaState || !gaList) return;
    if (gaState.decided > 0) {
      const sc = gaMyScore();
      gaScoreEl.textContent = `Placar: você ${sc.mine} x ${sc.other} — ${gaState.decided}/${gaState.total} categorias decididas`;
    } else {
      gaScoreEl.textContent = `${gaState.total} categorias no total`;
    }
    gaDeadlineEl.textContent = gaDeadlineText();
    renderGaBoard();
    const frag = document.createDocumentFragment();
    for (const cat of gaState.categories) frag.appendChild(buildGaCategory(cat));
    gaList.replaceChildren(frag);
  }

  function openGaPanel() {
    if (!gaPanel) return;
    gaPanel.classList.remove('hidden');
    if (gaState) renderGaPanel();
    else loadGameAwards();
  }

  function closeGaPanel() {
    if (gaPanel) gaPanel.classList.add('hidden');
  }

  if (gaBack) gaBack.addEventListener('click', closeGaPanel);

  if (gaList) {
    gaList.addEventListener('click', async (e) => {
      const btn = e.target.closest('.ga-nominee');
      if (!btn || btn.disabled) return;
      if (!myName()) {
        focusNameInput();
        return;
      }
      const catEl = btn.closest('.ga-cat');
      const categoryId = catEl.dataset.id;
      const nomineeIndex = Number(btn.dataset.idx);
      const nomineeButtons = catEl.querySelectorAll('.ga-nominee');
      nomineeButtons.forEach((b) => { b.disabled = true; });
      try {
        const res = await fetch(api('/api/game-awards/vote'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ requesterName: myName(), categoryId, nomineeIndex }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          toast((data && data.message) || 'Não foi possível votar.');
          nomineeButtons.forEach((b) => { b.disabled = false; });
          return;
        }
        gaState = data.state;
        renderGaPanel();
      } catch (err) {
        toast('Erro de conexão.');
        nomineeButtons.forEach((b) => { b.disabled = false; });
      }
    });

    gaList.addEventListener('change', async (e) => {
      const sel = e.target.closest('.ga-owner-select');
      if (!sel) return;
      const catEl = sel.closest('.ga-cat');
      const categoryId = catEl.dataset.id;
      const nomineeIndex = sel.value === '' ? null : Number(sel.value);
      sel.disabled = true;
      try {
        const res = await fetch(api('/api/game-awards/result'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: myName(), categoryId, nomineeIndex }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          toast((data && data.message) || 'Não foi possível marcar o resultado.');
          sel.disabled = false;
          return;
        }
        gaState = data.state;
        renderGaPanel();
      } catch (err) {
        toast('Erro de conexão.');
        sel.disabled = false;
      }
    });
  }


  checkAuth();
})();
