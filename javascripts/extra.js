(() => {
  const pageBase = () => {
    try {
      const config = JSON.parse(document.getElementById("__config")?.textContent || "{}");
      return config.base && config.base !== "." ? `${config.base}/` : "";
    } catch {
      return "";
    }
  };

  const playerTracks = [
    {
      title: "unfulfilled wish",
      artist: "本地音频",
      src: "audio/unfulfilled wish.ogg",
      cover: "",
      note: "已接入本地音频，暂时没有封面时会显示唱片占位。",
    },
    {
      title: "星空",
      artist: "本地音频",
      src: "audio/星空.ogg",
      cover: "",
      note: "已接入本地音频，后续可以继续补封面和曲目信息。",
    },
    {
      title: "静かな夜を",
      artist: "本地音频",
      src: "audio/静かな夜を.ogg",
      cover: "",
      note: "已接入本地音频，暂时没有封面时会显示唱片占位。",
    },
  ];

  let playerIndex = 0;
  let playerAudio = null;
  let playerUi = null;
  let playerError = "";

  const currentPlayerTrack = () => playerTracks[playerIndex] || playerTracks[0];

  const playerAssetPath = (src) => {
    if (!src || /^(?:[a-z]+:|\/|#)/i.test(src)) return src || "";
    return encodeURI(`${pageBase()}${src.replace(/^\.?\//, "")}`);
  };

  const hasPlayerSource = (track) => Boolean(track?.src);

  const formatPlayerTime = (value) => {
    if (!Number.isFinite(value) || value <= 0) return "0:00";
    const minutes = Math.floor(value / 60);
    const seconds = Math.floor(value % 60).toString().padStart(2, "0");
    return `${minutes}:${seconds}`;
  };

  const updatePlayerUi = () => {
    if (!playerUi || !playerAudio) return;
    const track = currentPlayerTrack();
    const hasSource = hasPlayerSource(track);
    const playing = hasSource && !playerAudio.paused;
    const panelOpen = playerUi.panel.classList.contains("is-open");
    const duration = Number.isFinite(playerAudio.duration) ? playerAudio.duration : 0;

    playerUi.audioButton.classList.toggle("is-active", playing);
    playerUi.audioButton.classList.toggle("is-open", panelOpen);
    playerUi.audioButton.setAttribute("aria-pressed", String(playing));
    playerUi.audioButton.setAttribute("aria-expanded", String(panelOpen));
    playerUi.panel.classList.toggle("is-playing", playing);
    playerUi.panel.classList.toggle("is-empty", !hasSource);
    playerUi.title.textContent = track?.title || "未命名曲目";
    playerUi.artist.textContent = track?.artist || "待上传音乐";
    playerUi.note.textContent = playerError
      ? `音频加载失败：${playerError}`
      : hasSource
        ? (track.note || "本地音频已就绪。")
        : (track.note || "还没有上传音频。");
    playerUi.play.textContent = playing ? "暂停" : hasSource ? "播放" : "待上传";
    playerUi.play.disabled = !hasSource || Boolean(playerError);
    playerUi.prev.disabled = playerTracks.length < 2;
    playerUi.next.disabled = playerTracks.length < 2;
    playerUi.progress.disabled = !hasSource;
    playerUi.progress.max = duration || 100;
    playerUi.progress.value = hasSource ? playerAudio.currentTime || 0 : 0;
    playerUi.current.textContent = formatPlayerTime(playerAudio.currentTime);
    playerUi.duration.textContent = formatPlayerTime(duration);
    playerUi.cover.classList.toggle("has-cover", Boolean(track?.cover));
    playerUi.cover.style.backgroundImage = track?.cover ? `url("${playerAssetPath(track.cover)}")` : "";
    playerUi.coverText.textContent = hasSource ? String(playerIndex + 1).padStart(2, "0") : "NO FILE";
  };

  const loadPlayerTrack = (index, autoplay = false) => {
    if (!playerAudio) return;
    playerIndex = (index + playerTracks.length) % playerTracks.length;
    const track = currentPlayerTrack();
    playerAudio.pause();
    playerError = "";

    if (hasPlayerSource(track)) {
      const src = playerAssetPath(track.src);
      if (!playerAudio.getAttribute("src")?.endsWith(src)) {
        playerAudio.src = src;
        try {
          playerAudio.load();
        } catch {
          updatePlayerUi();
        }
      }
      if (autoplay) {
        playerAudio.play().catch(() => updatePlayerUi());
      }
    } else {
      playerAudio.removeAttribute("src");
    }

    updatePlayerUi();
  };

  const mountHeaderActions = () => {
    const header = document.querySelector(".md-header__inner");
    if (!header || header.querySelector(".neo-actions")) return;

    const actions = document.createElement("div");
    actions.className = "neo-actions";

    const audio = document.createElement("button");
    audio.type = "button";
    audio.className = "neo-action neo-action--audio";
    audio.setAttribute("aria-label", "音乐");
    audio.setAttribute("aria-pressed", "false");

    const portfolio = document.createElement("a");
    portfolio.className = "neo-action neo-action--portfolio";
    portfolio.href = `${pageBase()}作品集.html`;
    portfolio.textContent = "作品集";

    const panel = document.createElement("div");
    panel.className = "neo-music-panel";
    panel.innerHTML = `
      <div class="neo-player-head">
        <button class="neo-player-cover" type="button" data-player-cover data-player-play aria-label="播放或暂停音乐">
          <span data-player-cover-text>NO FILE</span>
        </button>
        <div class="neo-player-title">
          <span>LOCAL PLAYER</span>
          <strong data-player-title>曲目 01</strong>
          <small data-player-artist>待上传音乐</small>
        </div>
      </div>
      <div class="neo-player-bar">
        <input data-player-progress type="range" min="0" max="100" step="0.1" value="0" disabled>
        <div class="neo-player-time"><span data-player-current>0:00</span><span data-player-duration>0:00</span></div>
      </div>
      <div class="neo-player-buttons">
        <button type="button" data-player-prev>上一首</button>
        <button type="button" data-player-play-text>待上传</button>
        <button type="button" data-player-next>下一首</button>
      </div>
      <label class="neo-player-volume">音量<input data-player-volume type="range" min="0" max="1" step="0.01" value="0.72"></label>
      <p class="neo-player-note" data-player-note></p>
    `;

    const togglePlayback = async () => {
      const track = currentPlayerTrack();
      if (!playerAudio || !hasPlayerSource(track)) {
        updatePlayerUi();
        return;
      }
      if (playerAudio.paused) {
        try {
          await playerAudio.play();
          playerError = "";
          setPanelOpen(true);
        } catch (err) {
          playerError = err?.message || "无法播放（可能是自动播放被拦截或格式不支持）";
          console.error("[player] play failed", err, playerAudio.src);
        }
      } else {
        playerAudio.pause();
      }
      updatePlayerUi();
    };

    const setPanelOpen = (open) => {
      panel.classList.toggle("is-open", open);
      panel.style.opacity = open ? "1" : "";
      panel.style.transform = open ? "translateY(0)" : "";
    };

    playerAudio = new Audio();
    playerAudio.preload = "metadata";
    playerAudio.volume = 0.72;

    playerUi = {
      audioButton: audio,
      panel,
      cover: panel.querySelector("[data-player-cover]"),
      coverText: panel.querySelector("[data-player-cover-text]"),
      title: panel.querySelector("[data-player-title]"),
      artist: panel.querySelector("[data-player-artist]"),
      note: panel.querySelector("[data-player-note]"),
      progress: panel.querySelector("[data-player-progress]"),
      current: panel.querySelector("[data-player-current]"),
      duration: panel.querySelector("[data-player-duration]"),
      play: panel.querySelector("[data-player-play-text]"),
      prev: panel.querySelector("[data-player-prev]"),
      next: panel.querySelector("[data-player-next]"),
      volume: panel.querySelector("[data-player-volume]"),
    };

    audio.addEventListener("click", (event) => {
      event.stopPropagation();
      setPanelOpen(!panel.classList.contains("is-open"));
      updatePlayerUi();
    });

    panel.querySelector("[data-player-play]").addEventListener("click", (e) => { e.stopPropagation(); togglePlayback(); });
    panel.querySelector("[data-player-play-text]").addEventListener("click", (e) => { e.stopPropagation(); togglePlayback(); });
    panel.querySelector("[data-player-prev]").addEventListener("click", (e) => {
      e.stopPropagation();
      loadPlayerTrack(playerIndex - 1, playerAudio && !playerAudio.paused);
    });
    panel.querySelector("[data-player-next]").addEventListener("click", (e) => {
      e.stopPropagation();
      loadPlayerTrack(playerIndex + 1, playerAudio && !playerAudio.paused);
    });
    panel.querySelector("[data-player-progress]").addEventListener("input", (e) => {
      e.stopPropagation();
      if (playerAudio && Number.isFinite(playerAudio.duration)) {
        playerAudio.currentTime = Number(e.target.value);
      }
    });
    panel.querySelector("[data-player-volume]").addEventListener("input", (e) => {
      e.stopPropagation();
      if (playerAudio) playerAudio.volume = Number(e.target.value);
    });
    playerAudio.addEventListener("loadedmetadata", () => {
      playerError = "";
      updatePlayerUi();
    });
    playerAudio.addEventListener("timeupdate", updatePlayerUi);
    playerAudio.addEventListener("play", updatePlayerUi);
    playerAudio.addEventListener("pause", updatePlayerUi);
    playerAudio.addEventListener("ended", () => loadPlayerTrack(playerIndex + 1, true));
    playerAudio.addEventListener("error", () => {
      const code = playerAudio.error?.code;
      const codeMap = {
        1: "加载被中止",
        2: "网络错误（检查文件路径）",
        3: "解码失败（浏览器不支持该格式）",
        4: "格式或路径不可用（多半是 404 或编码不被支持）",
      };
      playerError = codeMap[code] || "未知错误";
      console.error("[player] audio error", code, playerAudio.error, playerAudio.src);
      updatePlayerUi();
    });
    document.addEventListener("click", (event) => {
      if (!actions.contains(event.target) && playerAudio?.paused) setPanelOpen(false);
    });

    actions.append(audio, portfolio, panel);
    loadPlayerTrack(0);

    const search = header.querySelector(".md-search");
    if (search) {
      const toggle = document.getElementById("__search");
      const keepSearchInline = () => {
        if (toggle) toggle.checked = false;
        search.removeAttribute("data-md-state");
      };
      if (toggle && !toggle.dataset.searchLocked) {
        toggle.dataset.searchLocked = "true";
        toggle.addEventListener("change", () => {
          if (toggle.checked) keepSearchInline();
        });
        toggle.addEventListener("click", keepSearchInline, true);
      }
      search.addEventListener("focusin", keepSearchInline);
      search.addEventListener("input", keepSearchInline, true);
      keepSearchInline();
      search.insertAdjacentElement("afterend", actions);
      mountQuickSearch(search);
    } else {
      header.append(actions);
    }
  };

  let searchIndexPromise = null;
  const loadSearchDocs = () => {
    if (!searchIndexPromise) {
      searchIndexPromise = fetch(`${pageBase()}search/search_index.json`)
        .then((r) => (r.ok ? r.json() : { docs: [] }))
        .then((d) => (Array.isArray(d?.docs) ? d.docs : []))
        .catch(() => []);
    }
    return searchIndexPromise;
  };

  const mountQuickSearch = (search) => {
    if (!search || search.dataset.quickBound) return;
    search.dataset.quickBound = "1";
    const input = search.querySelector(".md-search__input");
    if (!input) return;
    const drop = document.createElement("div");
    drop.className = "neo-search-drop";
    drop.hidden = true;
    search.appendChild(drop);

    let activeIdx = -1;
    const close = () => { drop.hidden = true; activeIdx = -1; };
    const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

    const render = async () => {
      const q = input.value.trim().toLowerCase();
      if (!q) { close(); return; }
      const docs = await loadSearchDocs();
      if (input.value.trim().toLowerCase() !== q) return;
      const tokens = q.split(/\s+/).filter(Boolean);
      const hits = [];
      for (const d of docs) {
        const title = (d.title || "").replace(/<[^>]+>/g, "").trim();
        const text = (d.text || "").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim();
        const tl = title.toLowerCase();
        const xl = text.toLowerCase();
        if (!tokens.every((t) => tl.includes(t) || xl.includes(t))) continue;
        const score = (tl === q ? 80 : 0) + (tl.includes(q) ? 30 : 0) + (!d.location.includes("#") ? 10 : 0);
        hits.push({ d, title, text, score });
      }
      hits.sort((a, b) => b.score - a.score);
      const top = hits.slice(0, 8);
      activeIdx = -1;
      if (!top.length) {
        drop.innerHTML = `<p class="neo-search-empty">没找到「${esc(input.value.trim())}」相关的笔记</p>`;
        drop.hidden = false;
        return;
      }
      drop.replaceChildren(...top.map(({ d, title, text }) => {
        const a = document.createElement("a");
        a.className = "neo-search-hit";
        a.href = `${pageBase()}${d.location}`;
        const pos = text.toLowerCase().indexOf(tokens[0]);
        const snip = pos >= 0 ? text.slice(Math.max(0, pos - 14), pos + 54) : text.slice(0, 62);
        const loc = decodeURIComponent(d.location.split("#")[0]).replace(/\.html$/, "");
        a.innerHTML = `<span>${esc(loc)}</span><strong>${esc(title || loc)}</strong>${snip ? `<small>${esc(snip)}</small>` : ""}`;
        a.addEventListener("click", close);
        return a;
      }));
      drop.hidden = false;
    };

    input.addEventListener("focus", () => { loadSearchDocs(); if (input.value.trim()) render(); });
    input.addEventListener("input", render);
    input.addEventListener("keydown", (e) => {
      const items = Array.from(drop.querySelectorAll(".neo-search-hit"));
      if (e.key === "Escape") { close(); input.blur(); }
      else if (!drop.hidden && items.length && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
        e.preventDefault();
        activeIdx = (activeIdx + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length;
        items.forEach((el, i) => el.classList.toggle("is-active", i === activeIdx));
      } else if (!drop.hidden && e.key === "Enter" && items[activeIdx]) {
        e.preventDefault();
        items[activeIdx].click();
      }
    });
    document.addEventListener("click", (e) => { if (!search.contains(e.target)) close(); });
  };

  const setText = (root, selector, value) => {
    const node = root?.querySelector(selector);
    if (node && value) node.innerHTML = value;
  };

  const setImage = (image, item) => {
    const src = item.dataset.previewImg;
    if (!image || !src || image.getAttribute("src") === src) return;
    image.style.opacity = "0";
    window.setTimeout(() => {
      image.setAttribute("src", src);
      image.setAttribute("alt", item.dataset.previewTitle || "");
      image.style.opacity = "";
    }, 80);
  };

  const normalizeEmbeddedJson = (raw) => raw
    .replace(/([}\]])\s*，\s*(?=[{\[])/g, "$1,\n")
    .replace(/([}\]"0-9])\s*，\s*(?="(?:id|kicker|rank|role|time|title|date|desc|note|img|targetHref|accent|href|direction)"\s*:)/g, "$1,\n")
    .replace(/"((?:id|kicker|rank|role|time|title|date|desc|note|img|targetHref|accent|href|direction))"\s*：/g, "\"$1\":");

  const readJsonData = (root, selector) => {
    const source = root.querySelector(selector);
    if (!source) return [];
    const raw = (source.tagName === "TEMPLATE"
      ? (source.content?.textContent ?? source.innerHTML ?? "")
      : (source.textContent ?? "")).trim();
    if (!raw) return [];
    try {
      const data = JSON.parse(raw);
      root.removeAttribute("data-source-error");
      return Array.isArray(data) ? data : [];
    } catch (error) {
      const normalized = normalizeEmbeddedJson(raw);
      if (normalized !== raw) {
        try {
          const data = JSON.parse(normalized);
          root.removeAttribute("data-source-error");
          console.warn("Drawing notes data used normalized JSON punctuation", error);
          return Array.isArray(data) ? data : [];
        } catch (normalizedError) {
          console.warn("Drawing notes normalized data parse failed", normalizedError);
        }
      }
      root.dataset.sourceError = "数据解析失败，请检查作品集 JSON 标点";
      console.warn("Drawing notes data parse failed", error);
      return [];
    }
  };

  const dataCache = new Map();
  const getCachedJsonData = (root, selector, cacheKey) => {
    const fresh = readJsonData(root, selector);
    if (fresh.length) {
      dataCache.set(cacheKey, fresh);
      return fresh;
    }
    return dataCache.get(cacheKey) || [];
  };

  const applyCourseDataset = (link, item) => {
    link.dataset.previewKicker = item.kicker || "COURSE / SLOT";
    link.dataset.previewTitle = item.title || "未命名课程";
    link.dataset.previewDirection = item.direction || "待补充";
    link.dataset.previewDesc = item.desc || "";
    link.dataset.previewNote = item.note || "";
    link.dataset.previewImg = item.img || "";
  };

  const applyPortfolioDataset = (link, item) => {
    link.dataset.targetHref = item.targetHref || item.img || "#";
    link.dataset.previewKicker = item.kicker || "PORTFOLIO";
    link.dataset.previewRank = item.rank || "RANK";
    link.dataset.previewRole = item.role || "作品档案";
    link.dataset.previewTime = item.time || "未知时长";
    link.dataset.previewTitle = item.title || "未命名作品";
    link.dataset.previewDate = item.date || "待补充";
    link.dataset.previewDesc = item.desc || "";
    link.dataset.previewNote = item.note || "";
    link.dataset.previewImg = item.img || "";
    link.dataset.previewAccent = item.accent || "#47e8ff";
  };

  const makeImage = (src, alt = "") => {
    const image = document.createElement("img");
    image.src = src;
    image.alt = alt;
    return image;
  };

  const renderDataError = (roster, message) => {
    if (!roster || !message) return;
    const warning = document.createElement("div");
    warning.className = "data-load-error";
    warning.textContent = message;
    roster.replaceChildren(warning);
    roster.dataset.dataSig = "error";
  };

  const renderCourseData = () => {
    document.querySelectorAll(".course-showcase").forEach((root) => {
      const items = getCachedJsonData(root, ".course-data", "course");
      const roster = root.querySelector(".course-roster");
      if (!roster) return;
      if (!items.length) {
        renderDataError(roster, root.dataset.sourceError);
        return;
      }
      if (roster.children.length === items.length && roster.dataset.dataSig === String(items.length)) return;

      roster.replaceChildren(...items.map((item, index) => {
        const link = document.createElement("a");
        link.href = item.href || "#";
        link.classList.toggle("is-active", index === 0);
        applyCourseDataset(link, item);
        const pending = /待补充/.test(item.direction || "");
        link.classList.toggle("is-pending", pending);
        link.dataset.previewPending = pending ? "1" : "";
        link.append(makeImage(item.img || "", item.title || ""));

        const label = document.createElement("span");
        const title = document.createElement("strong");
        const direction = document.createElement("small");
        title.textContent = item.title || "未命名课程";
        direction.textContent = item.direction || "待补充";
        label.append(title, direction);
        link.append(label);
        return link;
      }));
      roster.dataset.dataSig = String(items.length);
    });
  };

  const renderPortfolioData = () => {
    document.querySelectorAll(".portfolio-showcase").forEach((root) => {
      const items = getCachedJsonData(root, ".portfolio-data", "portfolio");
      const roster = root.querySelector(".portfolio-roster");
      if (!roster) return;
      if (!items.length) {
        renderDataError(roster, root.dataset.sourceError);
        return;
      }
      if (roster.children.length === items.length && roster.dataset.dataSig === String(items.length)) return;

      roster.replaceChildren(...items.map((item, index) => {
        const link = document.createElement("a");
        link.href = `#${item.id || `portfolio-${String(index + 1).padStart(2, "0")}`}`;
        link.classList.toggle("is-active", index === 0);
        link.style.setProperty("--portfolio-accent", item.accent || "#47e8ff");
        applyPortfolioDataset(link, item);
        
        const shot = document.createElement("div");
        shot.className = "portfolio-shot";
        shot.append(makeImage(item.img || "", item.title || ""));
        link.append(shot);

        const number = document.createElement("span");
        number.textContent = String(index + 1).padStart(2, "0");
        link.append(number);
        return link;
      }));
      roster.dataset.dataSig = String(items.length);
    });
  };

  const mountDataSections = () => {
    renderCourseData();
    renderPortfolioData();
  };

  const bindPreviewSwitcher = (root, linkSelector, targetSelector, update, options = {}) => {
    if (!root || root.dataset.previewReady === "true") return;

    const activateOnHover = options.activateOnHover !== false;
    const activateOnFocus = options.activateOnFocus !== false;
    const links = Array.from(root.querySelectorAll(linkSelector));
    const target = root.querySelector(targetSelector);
    if (!links.length || !target) return;

    const activate = (item) => {
      links.forEach((link) => link.classList.toggle("is-active", link === item));
      target.setAttribute("href", item.dataset.targetHref || item.getAttribute("href") || "#");
      update(root, target, item);
    };

    const activateFromEvent = (event) => {
      const item = event.target?.closest?.(linkSelector);
      if (item && root.contains(item)) activate(item);
    };

    links.forEach((link) => {
      if (activateOnHover) link.addEventListener("mouseenter", () => activate(link));
      if (activateOnFocus) link.addEventListener("focus", () => activate(link));
      link.addEventListener("click", (event) => {
        if (link.getAttribute("href")?.startsWith("#")) {
          event.preventDefault();
          activate(link);
        }
      });
    });

    if (activateOnHover) {
      root.addEventListener("pointerover", activateFromEvent);
      root.addEventListener("mouseover", activateFromEvent);
    }
    if (activateOnFocus) root.addEventListener("focusin", activateFromEvent);

    root.dataset.previewReady = "true";
  };

    const openPortfolioLightbox = (card) => {
    const src = card.getAttribute("href") || card.querySelector(".portfolio-art img")?.src;
    if (!src || src === "#") return;
    document.querySelectorAll(".pf-lightbox").forEach((el) => el.remove());
    const box = document.createElement("div");
    box.className = "pf-lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "作品大图预览");
    const title = card.querySelector("h3")?.textContent || "";
    box.innerHTML = `<img alt=""><span>${title} · 点击任意处关闭</span>`;
    box.querySelector("img").src = src;
    const close = () => { box.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    box.addEventListener("click", close);
    document.addEventListener("keydown", onKey);
    document.body.appendChild(box);
  };

  if (!window.__pfKeysBound) {
    window.__pfKeysBound = true;
    document.addEventListener("keydown", (e) => {
      if (e.target.matches?.("input, textarea") || document.querySelector(".pf-lightbox")) return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const nav = document.querySelector(".portfolio-showcase .portfolio-nav");
      if (!nav) return;
      nav.querySelector(`[data-pf-step="${e.key === "ArrowLeft" ? -1 : 1}"]`)?.click();
    });
  }

  const renderBulletPoints = (listEl, raw) => {
    if (!listEl || !raw) return;
    const pts = raw.split("|").map((s) => s.trim()).filter(Boolean);
    if (!pts.length) return;
    listEl.replaceChildren(...pts.map((txt) => {
      const li = document.createElement("li");
      li.textContent = txt;
      return li;
    }));
  };

  const mountPreviewSwitchers = () => {
    document.querySelectorAll(".hub-map").forEach((root) => {
      bindPreviewSwitcher(root, ".hub-map__nav a", ".hub-map__visual", (stage, target, item) => {
        setImage(target.querySelector("img"), item);
        setText(target, ".hub-map__tag", item.dataset.previewKicker);
        setText(target, "strong", item.dataset.previewTitle);
        setText(target, "small", item.dataset.previewDesc);
        setText(stage, ".hub-map__brief h3", item.dataset.briefTitle);
        setText(stage, ".hub-map__brief-desc, .hub-map__brief p:last-of-type", item.dataset.briefDesc);
        renderBulletPoints(stage.querySelector(".hub-map__points"), item.dataset.briefPoints);
        const accent = item.dataset.previewAccent || "#47e8ff";
        target.style.setProperty("--pillar-accent", accent);
        stage.querySelector(".hub-map__brief")?.style.setProperty("--pillar-accent", accent);
      });
    });

    document.querySelectorAll(".topic-showcase").forEach((root) => {
      bindPreviewSwitcher(root, ".topic-rail a", ".topic-feature", (_stage, target, item) => {
        const href = item.getAttribute("href") || "#";
        setImage(target.querySelector("img"), item);
        setText(target, ".hub-kicker", item.dataset.previewKicker);
        setText(target, "h3", item.dataset.previewTitle);
        setText(target, ".topic-feature__desc, .topic-feature__copy p:not(.hub-kicker)", item.dataset.previewDesc);
        renderBulletPoints(target.querySelector(".topic-feature__points"), item.dataset.previewPoints);
        target.querySelector(".topic-feature__cta")?.setAttribute("href", href);
        target.querySelector(".topic-feature__media")?.setAttribute("href", href);
        if (item.dataset.previewAccent) target.style.setProperty("--topic-accent", item.dataset.previewAccent);
      });
    });

    document.querySelectorAll(".process-showcase").forEach((root) => {
      const links = Array.from(root.querySelectorAll(".process-switch a"));
      const meterBtns = Array.from(root.querySelectorAll(".process-meter [data-phase]"));
      const syncPhase = (phase) => {
        if (!phase) return;
        meterBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.phase === phase));
      };
      bindPreviewSwitcher(root, ".process-switch a", ".process-focus", (_stage, target, item) => {
        const href = item.getAttribute("href") || "#";
        setImage(target.querySelector("img"), item);
        setText(target, ".hub-kicker", item.dataset.previewKicker);
        setText(target, "h3", item.dataset.previewTitle);
        setText(target, ".process-focus__desc, .process-focus__copy p:not(.hub-kicker)", item.dataset.previewDesc);
        renderBulletPoints(target.querySelector(".process-focus__points"), item.dataset.previewPoints);
        target.querySelector(".process-focus__cta")?.setAttribute("href", href);
        target.querySelector(".process-focus__media")?.setAttribute("href", href);
        if (item.dataset.phase) {
          target.dataset.phase = item.dataset.phase;
          syncPhase(item.dataset.phase);
        }
        const idx = links.indexOf(item);
        if (idx >= 0) target.style.setProperty("--proc-idx", String(idx + 1));
      });
      if (!root.dataset.procControlsBound && links.length) {
        root.dataset.procControlsBound = "1";
        meterBtns.forEach((btn) => {
          btn.addEventListener("click", () => {
            const stepIdx = Number(btn.dataset.jumpStep || 0);
            const targetLink = links[stepIdx];
            if (targetLink) {
              targetLink.dispatchEvent(new Event("mouseenter"));
              targetLink.scrollIntoView({ block: "nearest", behavior: "smooth" });
            }
          });
        });
        root.querySelectorAll("[data-proc-step]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const cur = Math.max(0, links.findIndex((l) => l.classList.contains("is-active")));
            const next = (cur + Number(btn.dataset.procStep) + links.length) % links.length;
            links[next].dispatchEvent(new Event("mouseenter"));
            links[next].scrollIntoView({ block: "nearest", behavior: "smooth" });
          });
        });
      }
    });

    document.querySelectorAll(".course-showcase").forEach((root) => {
      bindPreviewSwitcher(root, ".course-roster a", ".course-feature", (_stage, target, item) => {
        setImage(target.querySelector(".course-feature__art img"), item);
        setText(target, ".hub-kicker", item.dataset.previewKicker);
        setText(target, "h3", item.dataset.previewTitle);
        setText(target, ".course-feature__desc", item.dataset.previewDesc);
        setText(target, ".course-feature__direction", item.dataset.previewDirection);
        setText(target, ".course-feature__note", item.dataset.previewNote);
        target.classList.toggle("is-pending", item.dataset.previewPending === "1");
      });
    });

    document.querySelectorAll(".portfolio-showcase").forEach((root) => {
      const links = Array.from(root.querySelectorAll(".portfolio-roster a"));
      const card = root.querySelector(".portfolio-card");
      if (card && links.length && !card.querySelector(".portfolio-nav")) {
        const nav = document.createElement("div");
        nav.className = "portfolio-nav";
        nav.innerHTML = `<button type="button" data-pf-step="-1" aria-label="上一幅">← 上一幅</button>` +
          `<span data-pf-pos>01 / ${String(links.length).padStart(2, "0")}</span>` +
          `<button type="button" data-pf-step="1" aria-label="下一幅">下一幅 →</button>`;
        card.querySelector(".portfolio-card__copy")?.appendChild(nav);
        nav.addEventListener("click", (ev) => {
          const btn = ev.target.closest("[data-pf-step]");
          if (!btn) return;
          ev.preventDefault();
          ev.stopPropagation();
          const cur = links.findIndex((l) => l.classList.contains("is-active"));
          const next = (cur + Number(btn.dataset.pfStep) + links.length) % links.length;
          links[next].click();
          links[next].scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
        });
        card.addEventListener("click", (ev) => {
          if (ev.target.closest(".portfolio-nav")) return;
          ev.preventDefault();
          openPortfolioLightbox(card);
        });
      }
      bindPreviewSwitcher(root, ".portfolio-roster a", ".portfolio-card", (_stage, target, item) => {
        setImage(target.querySelector(".portfolio-art img"), item);
        setText(target, ".hub-kicker", item.dataset.previewKicker);
        setText(target, ".portfolio-rank__tier", item.dataset.previewRank);
        setText(target, ".portfolio-rank__name", item.dataset.previewRole);
        setText(target, "h3", item.dataset.previewTitle);
        setText(target, ".portfolio-date", item.dataset.previewDate);
        setText(target, ".portfolio-desc", item.dataset.previewDesc);
        setText(target, ".portfolio-note", item.dataset.previewNote);
        setText(target, ".portfolio-role", item.dataset.previewTime);
        if (item.dataset.previewAccent) {
          target.style.setProperty("--portfolio-accent", item.dataset.previewAccent);
        }
        const idx = links.indexOf(item);
        const pos = target.querySelector("[data-pf-pos]");
        if (pos && idx >= 0) pos.textContent = `${String(idx + 1).padStart(2, "0")} / ${String(links.length).padStart(2, "0")}`;
      }, { activateOnHover: false, activateOnFocus: false });
      // Default to the newest piece (or URL hash if specified) on initial mount
      if (!root.dataset.initialPicked && links.length) {
        root.dataset.initialPicked = "1";
        const hashLink = location.hash && links.find((l) => l.getAttribute("href") === location.hash);
        const pick = hashLink || links[links.length - 1];
        pick.click();
        requestAnimationFrame(() => pick.scrollIntoView({ block: "nearest", inline: "center" }));
      }
    });
  };

  const runMount = (name, mount) => {
    try {
      mount();
    } catch (error) {
      console.warn(`Drawing notes ${name} mount failed`, error);
    }
  };

  const PROCESS_STEPS = [
    {
      id: "起草", num: "01", phaseCode: "PHASE 01", phaseName: "立骨定型",
      sub: "动态 / 体块 / 翻转检查", accent: "#47e8ff", rgb: "71, 232, 255",
      cover: "img/火柴人.jpg",
      mission: "用大胆放松的线条先抓全身律动线与球柱方锥体块，高频水平翻转校准结构，在大关系站稳前绝不提前抠局部。",
      specs: [["阶段定位", "立骨定构图"], ["核心快捷键", "H 键水平翻转"], ["概括模型", "球 / 柱 / 方 / 棱台"], ["过关判据", "镜像翻转不歪不僵"]],
      checks: [
        "已用杂乱大胆的草线定出动态趋势，没有过早描死局部轮廓",
        "头、胸腔、盆骨与四肢已按球柱方锥搭出透视朝向与人体中线",
        "多次按 H 键左右翻转检查，重心、肩胯错位和透视线均无歪斜",
      ],
      related: [
        { tag: "基础关联", title: "人体知识 · 律动线与三动线", href: "人体知识.html" },
        { tag: "空间关联", title: "场景知识 · 透视与球柱方锥", href: "场景知识.html" },
      ],
      blueprint: {
        stackTitle: "STAGE FLOW // 起草四阶推进流",
        stack: [
          { badge: "STAGE 01", mode: "动态草图", name: "火柴人定势", note: "只抓头胸胯律动与大构图剪影，线条越放松越容易抓动态" },
          { badge: "STAGE 02", mode: "几何体块", name: "球柱方锥搭体", note: "头与关节用球、四肢用圆柱、胸腔用长方体、盆骨用棱台" },
          { badge: "STAGE 03", mode: "中线骨肌", name: "找中线转肌肉", note: "先锁胸腹正中线，再挂接锁骨、胸锁乳突肌与常见大肌群" },
          { badge: "STAGE 04", mode: "空间校准", name: "透视线 + H 键翻转", note: "拉出视平线与地面透视线，反复镜像翻转揪出惯用手视觉偏差" },
        ],
        gaugeTitle: "PRIORITY // 草稿精力分配",
        gauges: [
          { label: "动态张力与重心稳定", val: "最高优先", pct: 96, tone: "cyan" },
          { label: "球柱体块透视朝向", val: "核心骨架", pct: 86, tone: "cyan" },
          { label: "正中线与大肌群穿插", val: "结构衔接", pct: 70, tone: "pink" },
          { label: "五官发丝细碎装饰", val: "本步禁抠", pct: 14, tone: "gold" },
        ],
      },
    },
    {
      id: "勾线", num: "02", phaseCode: "PHASE 02", phaseName: "线稿秩序",
      sub: "外粗内细 / 闭塞 / 蒙版", accent: "#6cc9eb", rgb: "108, 201, 235",
      cover: "img/概括过程1.png",
      mission: "通过外粗内细、交叠卡闭塞与内部断线建立线稿呼吸感，并用图层蒙版实现无损柔边擦除而不破坏闭合选区。",
      specs: [["阶段定位", "线稿层级秩序"], ["核心法则", "外粗内细 + 卡闭塞"], ["无损工具", "图层蒙版（黑白擦回）"], ["过关判据", "前后叠压清晰且选区完好"]],
      checks: [
        "整组部位与外轮廓做到了外粗内细，内部适当断线不死板",
        "发束与结构交错处已卡出深色闭塞或双排线厚度提示",
        "使用图层蒙版而非直接硬擦改线，线稿原本的选区闭合依然完好",
      ],
      related: [
        { tag: "局部深化", title: "眼睛塑造 · 睫毛与双线眼球", href: "专题/眼睛塑造.html" },
        { tag: "局部深化", title: "衣褶刻画 · 结构线取舍", href: "专题/衣褶.html" },
      ],
      blueprint: {
        stackTitle: "LAYER STACK // 线稿与无损蒙版结构",
        stack: [
          { badge: "MASK", mode: "图层蒙版", name: "白色蒙版层（专属橡皮）", note: "画黑=透明擦除，画白=恢复线条；可配喷枪做柔和消隐且不伤原线" },
          { badge: "LINE", mode: "普通图层", name: "主线稿层（外粗内细）", note: "反复刻画只为调控粗细权重，非机械描线；保持选区可提取" },
          { badge: "ACCENT", mode: "辅助阴影", name: "交叠闭塞 & 预铺褶影", note: "发丝交错处卡深色闭塞，可用马克笔提前点出少量关键衣褶暗角" },
        ],
        gaugeTitle: "LINE WEIGHT // 线条粗细权重谱",
        gauges: [
          { label: "人物与大组外轮廓线", val: "重权重 · 加粗锁定剪影", pct: 92, tone: "cyan" },
          { label: "发束交错卡闭塞点", val: "局部极深 · 拉开前后叠压", pct: 84, tone: "pink" },
          { label: "边缘双排线（暗示厚度）", val: "双线并列 · 留出透气感", pct: 58, tone: "gold" },
          { label: "内部转折与装饰线", val: "轻权重 · 适度断线防密集", pct: 32, tone: "cyan" },
        ],
      },
    },
    {
      id: "固有色", num: "03", phaseCode: "PHASE 03", phaseName: "铺色明暗",
      sub: "灰底 / 分层 / 轻渐变", accent: "#91abd7", rgb: "145, 171, 215",
      cover: "img/色相.png",
      mission: "先以线稿为选取样本魔棒反选铺好完整灰底，再按部位建立剪贴蒙版填充低饱和高明度固有色，并轻刷冷暖通透渐变。",
      specs: [["阶段定位", "灰底分件铺色"], ["图层结构", "灰底 + 分部位剪贴蒙版"], ["取色区间", "低饱和 · 高明度"], ["过关判据", "边缘无漏白、去色层次干净"]],
      checks: [
        "线稿已设为选取样本，魔棒反选铺出的灰底严丝合缝无漏边",
        "头发、皮肤、衣物已分剪贴蒙版铺好低饱和高明度固有色",
        "用喷枪按上深下浅及近脸暖、发梢冷/邻近色刷出了微妙通透感",
      ],
      related: [
        { tag: "色彩基准", title: "色彩知识 · 白色系与混合模式", href: "色彩知识.html" },
        { tag: "局部应用", title: "头发塑造 · 底色冷暖渐变", href: "专题/头发塑造.html" },
      ],
      blueprint: {
        stackTitle: "LAYER STACK // 灰底剪贴标准图层栈",
        stack: [
          { badge: "CHECK", mode: "饱和度层", name: "黑白灰关系检视层", note: "随时开关检查各部位固有色明度跨度是否和谐" },
          { badge: "LINE", mode: "选取样本", name: "线稿层（勾选指定样本）", note: "供魔棒跨图层识别闭合边界；未闭合处先用选区笔封口" },
          { badge: "CLIP ×N", mode: "剪贴蒙版", name: "头发 / 皮肤 / 衣服固有色层", note: "低饱和高明度填色；喷枪刷上深下浅、近脸淡橘暖色与内发反差色" },
          { badge: "BASE", mode: "普通图层", name: "灰底基准层（魔棒反选填充）", note: "颜色只需与后续二分有明显对比，承载上方全部剪贴蒙版" },
        ],
        gaugeTitle: "COLOR PICK // 固有色取色参数带",
        gauges: [
          { label: "明度 Value（留出压暗空间）", val: "高明度 75%–92%", pct: 86, tone: "cyan" },
          { label: "饱和度 Saturation（防后期发脏）", val: "低至中低饱和 15%–42%", pct: 34, tone: "gold" },
          { label: "上深下浅喷枪大渐变", val: "轻柔克制 · 不抢二分", pct: 48, tone: "pink" },
        ],
      },
    },
    {
      id: "二分", num: "04", phaseCode: "PHASE 03", phaseName: "铺色明暗",
      sub: "明暗分组 / 交界线", accent: "#b58cc2", rgb: "181, 140, 194",
      cover: "img/概括过程2.png",
      mission: "只用硬边铅笔和橡皮果断切出受光与背光两大阵营，变化集中于明暗交界线，按材质调控边缘软硬，严禁把二分画碎。",
      specs: [["阶段定位", "大光影体积分组"], ["主力图层", "正片叠底 + 叠加 + 发光"], ["初切工具", "仅限铅笔与橡皮（禁喷枪）"], ["过关判据", "关闭线稿仅看色块体积成立"]],
      checks: [
        "初次二分严格只用了铅笔和橡皮切大形，没有把灰面细节混进二分",
        "关闭线稿图层后，单靠二分色块依然能清晰读出立体感与光源方向",
        "按材质拉开了软硬节奏（金属硬边、头发较硬、腰腹柔过渡），交界线已叠暖",
      ],
      related: [
        { tag: "局部深化", title: "头发塑造 · 整理与细化二分", href: "专题/头发塑造.html" },
        { tag: "局部深化", title: "衣褶刻画 · 二分阴影卡形", href: "专题/衣褶.html" },
      ],
      blueprint: {
        stackTitle: "LAYER STACK // 二分进阶叠色管线",
        stack: [
          { badge: "LIGHT", mode: "发光 Glow", name: "亮部反选提亮层", note: "反选二分选区提亮亮面；头发暗部可轻喷冷蓝、脸部暗部轻喷暖橘" },
          { badge: "WARM", mode: "叠加 Overlay", name: "明暗交界线染暖层", note: "剪贴于二分之上，用喷枪沿明显明暗交界线向内喷橘暖光模拟照射感" },
          { badge: "SHADOW", mode: "正片叠底", name: "分部位二分阴影层", note: "初切可取 h249 s17 v65 暗紫；后锁不透明度按深色明度差20-40/浅色10-20调色" },
          { badge: "BG", mode: "正片叠底+发光", name: "背景二分参照层", note: "背景二分略淡于人物突出主体，加暖黄发光层建立整体塑光参照" },
        ],
        gaugeTitle: "EDGE RHYTHM // 材质二分边缘模糊度标尺",
        gauges: [
          { label: "胸部金属（坚硬高反差）", val: "保留纯硬边 · 0% 模糊", pct: 10, tone: "cyan" },
          { label: "手部投影 & 头发材质", val: "硬阴影 · 微弱模糊", pct: 26, tone: "cyan" },
          { label: "额头皮肤（软质缓转折）", val: "中等水彩柔化过渡", pct: 62, tone: "pink" },
          { label: "腰腹平缓皮肤（近平面）", val: "大胆柔和过渡 · 拉开对比", pct: 88, tone: "gold" },
        ],
      },
    },
    {
      id: "三分", num: "05", phaseCode: "PHASE 03", phaseName: "铺色明暗",
      sub: "腮红 / 弱结构 / 线染", accent: "#da6eae", rgb: "218, 110, 174",
      cover: "img/概括过程3.png",
      mission: "用正片叠底配合半透明马克笔补齐双眼皮、鼻翼、腮红与眼白等弱结构色面，在保持二次元干净平面感的同时注入血色与层次。",
      specs: [["阶段定位", "面部弱结构与血色"], ["主力工具", "正片叠底 + 半透明马克笔"], ["快捷寻层", "Ctrl + 点击画面切图层"], ["过关判据", "层次丰富且肤色不黑不脏"]],
      checks: [
        "腮红、双眼皮、眉弓、鼻翼与下巴弱阴影已用半透明马克笔干净铺出",
        "眼皮交界与眼白边缘点入了高饱和红透感，嘴唇克制不过厚",
        "肤色保持明亮干净（必要时正片叠底喷高明度暖色提亮），并完成了线稿染色",
      ],
      related: [
        { tag: "专项精修", title: "皮肤塑造 · 面部腮红与五官融合", href: "专题/皮肤塑造.html" },
        { tag: "专项精修", title: "眼睛塑造 · 眼白阴影与高光", href: "专题/眼睛塑造.html" },
      ],
      blueprint: {
        stackTitle: "FACE PIPELINE // 三分面部推进图层序",
        stack: [
          { badge: "TINT", mode: "锁定透明像素", name: "五官与局部线稿染色", note: "吸取邻近深色喷涂线稿，五官外轮廓受肤色影响大可多喷暖红融入皮肤" },
          { badge: "GLOW", mode: "发光 Glow", name: "局部受光与选区高光", note: "选区笔/套索先定形状大小，喷枪提亮 + 模糊过渡 + 橡皮主动修形" },
          { badge: "SUB-FORM", mode: "正片叠底", name: "马克笔弱结构 & 重色闭塞层", note: "刻画双眼皮/眉弓/脸颊/下巴微转折；刘海缝隙压稍高饱和硬边重色" },
          { badge: "BLUSH", mode: "普通图层", name: "腮红 / 纯白半透明眼白 / 眼影", note: "腮红单独图层反复调形，深色排线角度交错；眼白半透明透出底肤色" },
        ],
        gaugeTitle: "BALANCE // 三分刻画轻重控制",
        gauges: [
          { label: "双眼皮 / 眼皮交界高饱和红透感", val: "点睛提气色 · 呼应眼妆", pct: 82, tone: "pink" },
          { label: "面部弱结构（眉弓/鼻翼/脸颊）", val: "微妙半透明 · 守住平面感", pct: 52, tone: "cyan" },
          { label: "嘴唇体块存在感", val: "宁淡勿厚 · 贴合眼影调子", pct: 28, tone: "gold" },
        ],
      },
    },
    {
      id: "闭塞", num: "06", phaseCode: "PHASE 03", phaseName: "铺色明暗",
      sub: "接触缝隙 / 压实重量", accent: "#ff4f9a", rgb: "255, 79, 154",
      cover: "img/典型曲面.png",
      mission: "在光线彻底无法抵达的物体接触面、急转折与遮挡根部，用普通剪贴图层压上高饱和低明度极暗重色，瞬间锚定空间重量。",
      specs: [["阶段定位", "极暗锚点与空间贴合"], ["图层模式", "普通（Normal）剪贴图层"], ["取色铁律", "高饱和 · 低明度重色"], ["高频落位", "接触面 / 转折处 / 遮挡根部"]],
      checks: [
        "新建了普通模式的剪贴图层刻画闭塞，而非继续叠脏正片叠底",
        "取色遵循高饱和、低明度原则，暗部深邃有色彩倾向而不发灰死黑",
        "只精准卡在接触缝隙、折角与遮挡根部，没有画太宽破坏二分干净度",
      ],
      related: [
        { tag: "前期呼应", title: "勾线 · 发丝交错卡闭塞", href: "流程/勾线.html" },
        { tag: "局部应用", title: "皮肤塑造 · 压暗闭塞强化边缘", href: "专题/皮肤塑造.html" },
      ],
      blueprint: {
        stackTitle: "OCCLUSION ZONES // 闭塞三大必卡落位解剖",
        stack: [
          { badge: "ZONE 01", mode: "接触缝隙", name: "物体贴合接触面", note: "衣领紧贴脖颈处、手掌按压身体处、饰品贴肤边缘——不卡闭塞物体会像悬空贴纸" },
          { badge: "ZONE 02", mode: "结构折角", name: "急剧内凹转折深处", note: "衣褶V字深谷、关节弯曲折痕、鼻翼与嘴角深点——用极窄重色卡出结构锐度" },
          { badge: "ZONE 03", mode: "遮挡根部", name: "前后叠压背光死角", note: "两组发束交叠根部、刘海压额头根部、袖口内腔——光线无法折射进入的最暗极值" },
        ],
        gaugeTitle: "COLOR & VALUE // 闭塞取色与明度锚点标尺",
        gauges: [
          { label: "色相饱和度（拒绝纯黑发灰）", val: "高饱和 55%–85% · 带冷暖倾向", pct: 76, tone: "pink" },
          { label: "明度极值（全图最暗锚点）", val: "低明度 12%–28% · 压住底盘", pct: 20, tone: "cyan" },
          { label: "涂抹面积占比（宁精勿宽）", val: "极窄线点状 3%–8% · 严禁涂成大片黑块", pct: 12, tone: "gold" },
        ],
      },
    },
    {
      id: "灰面", num: "07", phaseCode: "PHASE 04", phaseName: "塑形收光",
      sub: "选区喷枪 / 虚实过渡", accent: "#fd6a8e", rgb: "253, 106, 142",
      cover: "img/球柱方锥.png",
      mission: "用「选区笔定界 + 喷枪铺色 + 单侧模糊」攻克喷枪边缘失控难题，在睫毛、眼球与发束体块上建立一硬一软的立体过渡。",
      specs: [["阶段定位", "缓转折体块与五官精塑"], ["黄金组合", "选区笔 + 喷枪 + 模糊"], ["眼球铁律", "同色系上深下浅 + 晶莹顶白"], ["头发思路", "急转折实黑线 + 其余按块塑"]],
      checks: [
        "灰面塑造使用了「选区笔定边缘 → 喷枪上色 → 局部柔化」，边缘干净可控",
        "眼睫毛避免死板实心，加入反光与透肤感，眼球保持上深下浅与冷暖微对比",
        "头发在明显转折处卡实心深线，其余区域坚持按大块体积推进而非碎线乱描",
      ],
      related: [
        { tag: "专项精修", title: "眼睛塑造 · 虹膜玻璃感与睫毛", href: "专题/眼睛塑造.html" },
        { tag: "专项精修", title: "头发塑造 · 三分灰面马克笔技法", href: "专题/头发塑造.html" },
      ],
      blueprint: {
        stackTitle: "BRUSH COMBO // 选区喷枪控边三步法",
        stack: [
          { badge: "STEP 01", mode: "选区笔", name: "勾勒明确受光/灰面边界", note: "先锁死需要保留硬边的一侧轮廓，彻底杜绝直接用喷枪四处漏色发糊" },
          { badge: "STEP 02", mode: "柔和喷枪", name: "在选区内轻扫过渡色阶", note: "控制笔压喷出均匀渐变，让球面/柱面缓转折自然浮现" },
          { badge: "STEP 03", mode: "模糊工具", name: "仅柔化缓转折侧（一硬一软）", note: "取消选区后只虚化平缓过渡侧，保留结构卡边侧，体积立刻立住" },
        ],
        gaugeTitle: "DETAIL FOCUS // 本步局部刻画标尺",
        gauges: [
          { label: "眼球上深下浅 + 顶部纯白晶莹感", val: "核心焦点 · 高完成度", pct: 92, tone: "cyan" },
          { label: "上睫毛包裹上翘 & 局部反光透肤", val: "体积层次 · 忌涂死黑实心", pct: 74, tone: "pink" },
          { label: "下睫毛与瞳孔饱和度", val: "克制偏淡 · 外圈清晰即可", pct: 34, tone: "gold" },
        ],
      },
    },
    {
      id: "高光", num: "08", phaseCode: "PHASE 04", phaseName: "塑形收光",
      sub: "发光图层 / 点睛落位", accent: "#fb8582", rgb: "251, 133, 130",
      cover: "img/眼睛.png",
      mission: "按材质反光强度精准匹配叠加、强光、发光与线性减淡五种图层模式，用选区笔+喷枪在面部骨点高处点出克制锐利的高光。",
      specs: [["阶段定位", "受光极值点睛"], ["主力模式", "发光 / 强光 / 线性减淡"], ["控形手法", "选区笔 + 喷枪组合"], ["面部锚点", "鼻尖 / 额头三角 / 眉弓颧骨"]],
      checks: [
        "面部高光准确落在迎光骨点（鼻头、近光额头三角、眉弓/脸颊），下巴仅轻微带过",
        "使用选区笔+喷枪控制住了高光边缘形状，没有直接拿发光笔刷涂出一团糊光",
        "根据强度正确区分了叠加、强光、发光与线性减淡图层，高光不散乱不油腻",
      ],
      related: [
        { tag: "模式联动", title: "反光 · 暗部混合模式对照", href: "流程/反光.html" },
        { tag: "局部高光", title: "头发塑造 · 鼓点梭形高光画法", href: "专题/头发塑造.html" },
      ],
      blueprint: {
        stackTitle: "BLEND MODES // 五大提亮混合模式强度阶梯",
        stack: [
          { badge: "MAX · 100%", mode: "线性减淡", name: "Linear Dodge · 极限强高光", note: "专用于高反光金属棱线、烈日直射极亮白点，面积必须极小" },
          { badge: "HIGH · 85%", mode: "发光 Glow", name: "Glow · 主力面部与眼神高光", note: "鼻尖、眉弓、颧骨点睛主力；爆发力强，务必配合选区笔控形" },
          { badge: "MID · 65%", mode: "强光 Hard Light", name: "Hard Light · 柔和亮面与反光", note: "适合较弱的高光、发束柔亮圈或清晰的材质反光边" },
          { badge: "SOFT · 45%", mode: "叠加 / 普通", name: "Overlay & Normal · 提亮增艳与主观笔触", note: "叠加用于大块提亮兼提饱和；普通层用于纯白硬边睫毛高光等主观覆盖" },
        ],
        gaugeTitle: "FACE HIGHPOINTS // 面部迎光落位强度比",
        gauges: [
          { label: "鼻尖高点 & 眼神主高光", val: "最亮核心 · 锐利明确", pct: 95, tone: "gold" },
          { label: "近光源额头三角区", val: "喷枪轻扫 · 柔和受光面", pct: 68, tone: "cyan" },
          { label: "眉弓 / 颧骨（或双颊点位）", val: "选区笔+喷枪 · 结构提点", pct: 58, tone: "pink" },
          { label: "下巴迎光边缘", val: "轻微带过 · 切忌抢戏", pct: 24, tone: "cyan" },
        ],
      },
    },
    {
      id: "反光", num: "09", phaseCode: "PHASE 04", phaseName: "塑形收光",
      sub: "环境反弹 / 暗部透气", accent: "#f99f77", rgb: "249, 159, 119",
      cover: "img/艾妮斯虚晓流光.png",
      mission: "把天空、皮肤、衣物或地面的环境色小面积反弹进背光边缘，让暗部透气活络，但严格守在暗部组内，绝不亮过受光面。",
      specs: [["阶段定位", "暗部环境色透气"], ["归属阵营", "严守暗部组（禁超亮面）"], ["核心原则", "颜色倾向比提亮更重要"], ["过关判据", "关掉反光层大明暗依然成立"]],
      checks: [
        "已明确每处反光的物理来源（冷天光、暖肤色、草地或邻近衣物固有色）",
        "反光面积宁小勿大、边缘随材质软硬变化，且没有把投影和闭塞涂没",
        "开关反光图层自检：关掉时大二分依然稳固，打开后暗部透气但绝不发灰翻亮",
      ],
      related: [
        { tag: "亮暗对照", title: "高光 · 亮部混合模式表", href: "流程/高光.html" },
        { tag: "局部实战", title: "泳装衣褶 · 贴肤环境色与透肤感", href: "专题/泳装衣褶.html" },
      ],
      blueprint: {
        stackTitle: "BOUNCE SOURCES // 常见环境反光色彩映射",
        stack: [
          { badge: "SKY", mode: "冷色反弹", name: "天空散射环境光 → 偏冷蓝/青紫", note: "常落在头发背光外缘、肩膀背光上沿，与暖主光拉开高级冷暖对比" },
          { badge: "SKIN", mode: "暖色反弹", name: "邻近皮肤漫反射 → 偏暖橘/肉粉", note: "常落在下巴与脖子互弹处、贴脸刘海底端、贴身衣褶边缘，极其通透" },
          { badge: "SPECULAR", mode: "材质硬反光", name: "金属 / 饰品 / 玻璃背光窄亮边", note: "高反射材质可用强光/发光层拉出极窄锐边；皮肤则保持柔和低对比" },
        ],
        gaugeTitle: "VALUE CEILING // 全图明度秩序警戒尺（反光严禁越界）",
        gauges: [
          { label: "亮部阵营：高光 & 受光亮面", val: "70%–100% 明度区", pct: 90, tone: "gold" },
          { label: "反光安全上限（只比核心暗部略亮）", val: "32%–48% · 严禁越过二分线!", pct: 42, tone: "cyan" },
          { label: "核心暗部 & 明暗交界带", val: "22%–36% 明度区", pct: 28, tone: "pink" },
          { label: "闭塞极暗锚点（不可被反光覆盖）", val: "10%–20% 极暗区", pct: 14, tone: "pink" },
        ],
      },
    },
    {
      id: "塑造", num: "10", phaseCode: "PHASE 04", phaseName: "塑形收光",
      sub: "材质软硬 / 焦点收放", accent: "#f7ba6b", rgb: "247, 186, 107",
      cover: "img/体块概括.png",
      mission: "在大明暗通顺的前提下，用边缘软硬与明暗跳变速度区分皮肤、头发、布料、金属与玻璃材质，并把刻画火力集中于视觉中心。",
      specs: [["阶段定位", "材质区分与焦点收放"], ["推进前提", "先验二分灰面，再定转折"], ["焦点策略", "脸与胸像精修，远端主动收"], ["过关判据", "去色缩小看材质反差鲜明"]],
      checks: [
        "动手堆细节前已确认二分与灰面通顺，标清了骨点、折线、发束鼓点与金属棱线",
        "去色检查下，皮肤（低对比软边）与金属（高反差硬边紧贴亮暗）区分一目了然",
        "缩略图下视觉中心（脸、眼、胸像上半部）清晰突出，远端没有喧宾夺主",
      ],
      related: [
        { tag: "材质专题", title: "皮肤塑造 · 真实而不写实", href: "专题/皮肤塑造.html" },
        { tag: "材质专题", title: "衣褶刻画 · 折峰硬边与宽面简化", href: "专题/衣褶.html" },
      ],
      blueprint: {
        stackTitle: "EXECUTION // 塑造四步标准作业序",
        stack: [
          { badge: "01 AUDIT", mode: "回退校验", name: "先查二分与灰面通顺度", note: "大关系不顺绝不硬抠细节，否则只会把错误刻得更死" },
          { badge: "02 LANDMARK", mode: "标定转折", name: "锁定骨点 / 折线 / 鼓点 / 棱线", note: "只在关键结构转折处发力，拒绝全画面平均用力" },
          { badge: "03 MATERIAL", mode: "材质分化", name: "拉开边缘软硬与明暗跳变率", note: "全硬必碎、全软必塌；靠软硬对比建立真实触感" },
          { badge: "04 FOCUS", mode: "收束焦点", name: "反光 + 高光 + 微纹理收官", note: "焦点区给足信息量，非焦点区大胆省略概括" },
        ],
        gaugeTitle: "MATERIAL SPECTRUM // 五大材质边缘硬度与反差谱",
        gauges: [
          { label: "金属（暗紧贴窄亮 · 极快跳变）", val: "极硬边 · 极高反差", pct: 96, tone: "gold" },
          { label: "玻璃 / 水晶（边缘高光 + 内部暗形）", val: "硬锐边 · 局部通透高反差", pct: 82, tone: "cyan" },
          { label: "头发（按束成块 · 叠压硬边）", val: "中硬结合 · 成组层次", pct: 64, tone: "cyan" },
          { label: "布料（受力折峰硬 · 宽面过渡软）", val: "软硬交替 · 抓支撑线", pct: 50, tone: "pink" },
          { label: "皮肤（低对比微暖红 · 忌硬描）", val: "柔边为主 · 一硬一软护体积", pct: 26, tone: "pink" },
        ],
      },
    },
    {
      id: "光源衰减", num: "11", phaseCode: "PHASE 04", phaseName: "塑形收光",
      sub: "空间衰减 / 终局收束", accent: "#f5d55f", rgb: "245, 213, 95",
      cover: "img/空集生日path胸像（作品）.png",
      mission: "按表面距主光与视觉中心的远近、角度与遮挡关系，同步递减明度、饱和度与边缘清晰度，压暗远端将第一眼死死锁在主角脸上。",
      specs: [["阶段定位", "终局光感与视线引导"], ["三维递减", "明度 ↘ 饱和度 ↘ 清晰度 ↘"], ["救急铁律", "画面发平先压远端，别乱提亮"], ["终极验收", "缩略图第一眼直击主角面孔"]],
      checks: [
        "全图亮点没有到处乱撒，高光与最高对比严格服从主光距离、材质与角度",
        "手脚、发尾、背光侧与远景已主动压低明度、饱和度与边缘锐度",
        "缩小到缩略图尺寸时，视线能在 0.5 秒内锁定角色脸部与上半身焦点",
      ],
      related: [
        { tag: "成图对照", title: "作品集 · 查看完稿光影收束实例", href: "作品集.html" },
        { tag: "流程复盘", title: "返回绘画流程总控台", href: "绘画流程.html" },
      ],
      blueprint: {
        stackTitle: "FALLOFF ZONES // 全图空间光感三级衰减梯队",
        stack: [
          { badge: "TIER 01 · 焦点", mode: "100% 权重", name: "脸部与胸像上半身（近主光迎光面）", note: "保留最高明度对比、最清澈色彩纯度与最讲究的五官边缘锐度" },
          { badge: "TIER 02 · 过渡", mode: "55% 权重", name: "手臂 / 躯干中段 / 外轮廓剪影光", note: "背景光效仅服务于剥离人物剪影；头发内部克制发亮，金属远端只留关键边" },
          { badge: "TIER 03 · 远端", mode: "25% 权重", name: "手脚末端 / 发尾 / 后景背光区", note: "正片叠底或曲线主动压暗降纯、柔化边缘；用投影和闭塞压深空间纵深" },
        ],
        gaugeTitle: "DECAY CURVE // 远离焦点时的三项衰减指标",
        gauges: [
          { label: "焦点区（明度 · 纯度 · 边缘锐度）", val: "峰值锁定 · 第一视觉锚点", pct: 95, tone: "gold" },
          { label: "次级受光区（中景躯干与近景道具）", val: "梯度回落 · 承接主体体量", pct: 60, tone: "cyan" },
          { label: "远端 / 背光 / 后景（压空间防发平）", val: "显著压低 · 绝不与脸抢戏", pct: 24, tone: "pink" },
        ],
      },
    },
  ];

  const FOUNDATION_PAGES = [
    {
      id: "人体知识", title: "人体知识", num: "01", accent: "#47e8ff", rgb: "71, 232, 255",
      sub: "动线 / 骨点肌肉 / 男女与五官透视",
      cover: "img/人体动线.png",
      mission: "从律动线与头胸胯三动线错位出发，掌握头肩比例、锁骨胸腔体块、四肢肌肉穿插及侧脸折叠透视规律。",
      specs: [["坐标轴", "AXIS 01 · 人体结构"], ["动态核心", "律动线 + 三动线错位"], ["关键比例", "肩宽≈1.25头 / 三庭三眼"], ["五官铁律", "侧脸远眼变窄而非变小"]],
      checks: [
        "草稿中头、胸、胯三动线有自然错位，没有画成僵硬笔直的木头人",
        "锁骨衣架造型、胸骨上窝锚点、胸腔椭圆柱与腹外斜肌/盆骨骨点交代清晰",
        "侧脸透视遵循折叠压缩：离镜头远的眼睛做水平变窄，高度保持一致",
      ],
      related: [
        { tag: "实战落位", title: "01 起草 · 火柴人与体块概括", href: "流程/起草.html" },
        { tag: "局部深化", title: "皮肤塑造 · 锁骨腋下肌肉过渡", href: "专题/皮肤塑造.html" },
      ],
    },
    {
      id: "场景知识", title: "场景知识", num: "02", accent: "#ff4f9a", rgb: "255, 79, 154",
      sub: "一二三点透视 / 球柱方锥与曲面概括",
      cover: "img/两点透视.png",
      mission: "先按平视或俯仰机位锁定 1–3 个消失点，再将复杂景物退回方体切分、球柱方锥与典型曲面组合。",
      specs: [["坐标轴", "AXIS 02 · 空间透视"], ["平视镜头", "正对1点 / 看转角2点透视"], ["俯仰镜头", "3点透视（俯下 / 仰上）"], ["造型底座", "先大方块切分再组合曲面"]],
      checks: [
        "落笔前已明确视平线高度与消失点数量（平视1-2点，俯仰视3点）",
        "复杂物体已先退回外包大方块，再在方块内部做切分与结构变化",
        "人物与场景共用同一套透视网格与俯仰压缩，没有出现贴纸感悬空",
      ],
      related: [
        { tag: "实战落位", title: "01 起草 · 搭透视线与几何体块", href: "流程/起草.html" },
        { tag: "光影空间", title: "11 光源衰减 · 远近空间对比控制", href: "流程/光源衰减.html" },
      ],
    },
    {
      id: "色彩知识", title: "色彩知识", num: "03", accent: "#f5d55f", rgb: "245, 213, 95",
      sub: "白色系取色偏好 / 三大核心混合模式",
      cover: "img/莉莉的白色.png",
      mission: "以干净通透的白色系高明度低饱和色盘为审美锚点，用正片叠底、滤色与叠加三大混合模式建立不脏不灰的叠色秩序。",
      specs: [["坐标轴", "AXIS 03 · 色彩与图层"], ["审美基调", "莉莉式干净冷暖白系"], ["压暗主力", "正片叠底（Multiply）"], ["提亮增艳", "滤色（Screen）+ 叠加（Overlay）"]],
      checks: [
        "白色系固有色没有直接填死纯白 #FFFFFF，而是留出了高光提亮余量（高明度微灰冷暖白）",
        "暗部统一交给正片叠底建立冷紫/暖灰体积，没有在普通层乱涂黑灰导致发脏",
        "受光空气感用滤色柔化，交界线冷暖与局部血色饱和度用叠加图层精准提振",
      ],
      related: [
        { tag: "实战铺色", title: "03 固有色 · 灰底与低饱和取色", href: "流程/固有色.html" },
        { tag: "实战二分", title: "04 二分 · 正片叠底与叠加染暖", href: "流程/二分.html" },
        { tag: "模式进阶", title: "08 高光 · 五大提亮模式对照表", href: "流程/高光.html" },
      ],
      blueprint: {
        stackTitle: "BLEND LAB // 三大核心图层混合模式职责拆解",
        stack: [
          { badge: "MULTIPLY", mode: "正片叠底", name: "压暗体积与二分/三分阴影主力", note: "模拟透明色片叠压变暗，完整保留底色明暗纹理；适合二分大暗部、弱结构阴影与闭塞压重" },
          { badge: "SCREEN", mode: "滤色", name: "清透提亮、逆光空气感与柔雾光", note: "黑透白亮、温和不炸裂；适合白色系角色受光面整体提亮、发梢透光与环境柔光晕染" },
          { badge: "OVERLAY", mode: "叠加", name: "拉大对比并注入冷暖高饱和倾向", note: "亮更亮、暗更暗且显著提纯度；适合明暗交界线喷暖橘色、面部提亮肤色与终局色调统一" },
        ],
        gaugeTitle: "WHITE PALETTE // 白色系不发脏取色层次参考（莉莉白系）",
        swatches: [
          { hex: "#F6F7FC", name: "极亮高光白", meta: "H228 S02 V99 · 仅留给高光点睛" },
          { hex: "#E4E7F1", name: "白色系固有底", meta: "H226 S06 V94 · 低饱和留提亮余量" },
          { hex: "#EFE4E8", name: "近肤暖透白", meta: "H338 S05 V94 · 贴脸发丝/衣领暖调" },
          { hex: "#B9C0D8", name: "冷紫二分暗白", meta: "H226 S14 V85 · 正片叠底清透阴影" },
          { hex: "#7E86A3", name: "闭塞深灰蓝紫", meta: "H227 S23 V64 · 交叠缝隙压重不死黑" },
        ],
      },
    },
  ];

  const TOPIC_PAGES = [
    {
      id: "眼睛塑造", title: "眼睛塑造", num: "01", accent: "#47e8ff", rgb: "71, 232, 255",
      sub: "瞳孔定位 / 虹膜玻璃感 / 强反光与睫毛",
      cover: "img/眼睛.png",
      mission: "从同角度参考定准瞳孔朝向，按上深下浅叠出虹膜与眼白球面体积，再用强光/发光层点入高光、水光强反光与透光睫毛。",
      specs: [["专题编号", "TOPIC 01 · 全图第一焦点"], ["体积法则", "虹膜与眼白均上深下浅"], ["质感组合", "叠加提纯 + 强光高光 + 发光光斑"], ["睫毛秘诀", "暗部压深 + 选区喷红透光感"]],
      checks: [
        "瞳孔朝向与侧脸压缩找了同角度参考校准，突兀时适当降低了瞳孔层不透明度",
        "虹膜下半部用叠加层提亮提纯，内部做出了高饱和暗块与套索玻璃感色阶",
        "高光有大小/水滴形状变化，擦出了窗户几何投影反光，睫毛做出了红透光与底端肤色反光",
      ],
      related: [
        { tag: "流程节点", title: "05 三分 · 眼白与眼影铺底", href: "流程/三分.html" },
        { tag: "流程节点", title: "07 灰面 · 睫毛与眼球上深下浅", href: "流程/灰面.html" },
        { tag: "流程节点", title: "08 高光 · 发光与强光模式", href: "流程/高光.html" },
      ],
    },
    {
      id: "头发塑造", title: "头发塑造", num: "02", accent: "#9b7bff", rgb: "155, 123, 255",
      sub: "发束二分 / 马克笔三分 / 鼓点高光与线染",
      cover: "img/螳螂鬓.png",
      mission: "死守「整体二分形状远大于碎发细节」的二次元铁律，依次推进冷暖底色、马克笔三分灰面、鼓点梭形高光与线稿染色。",
      specs: [["专题编号", "TOPIC 02 · 发束大块体积"], ["第一铁律", "整体二分形状 ≫ 碎发质感"], ["灰面主力", "正片叠底 + 马克笔一笔滑尖"], ["高光落点", "发束突起鼓点（梭形破发丝）"]],
      checks: [
        "二分阴影边缘整洁不碎（没有画成狗啃状），浅色头发也果断压暗了闭塞与投影",
        "三分灰面严格控制在二分边界内部，马克笔下笔果断不反复涂脏，过多小笔触已合并",
        "高光落在发束鼓点且数量克制，贴脸刘海喷了暖肤色透气，线稿已完成锁定透明像素染色",
      ],
      related: [
        { tag: "流程节点", title: "02 勾线 · 发丝闭塞与双排线", href: "流程/勾线.html" },
        { tag: "流程节点", title: "04 二分 · 硬材质弱模糊原则", href: "流程/二分.html" },
        { tag: "流程节点", title: "07 灰面 · 螳螂鬓与块面塑造", href: "流程/灰面.html" },
      ],
      blueprint: {
        stackTitle: "6-STEP HAIR // 头发六步完整叠层管线",
        stack: [
          { badge: "STEP 5–6", mode: "叠加+锁定像素", name: "环境光点缀 · 线稿分区染色 · 亮色飞白单发丝", note: "刘海染深暖、发尾染深蓝绿；五官组补头发投影，顶层点缀少量亮色散落发丝" },
          { badge: "STEP 04", mode: "强光 / 发光", name: "亮部反选喷暖黄 · 鼓点梭形高光 · 背光冷反光", note: "选区笔+选区擦定出下弧线梭形高光；马尾薄处做透光提亮形成亮暗对比" },
          { badge: "STEP 03", mode: "正片叠底", name: "马克笔三分灰面（严守二分边界内）", note: "从发梢向上滑出尖角，或画两头尖中间宽再用橡皮擦出交错；中心刘海偏装饰性" },
          { badge: "STEP 1–2", mode: "二分+正片叠底", name: "细化交错二分 + 球体背光冷暖微底色", note: "先把头部当球体从下往上轻喷冷调立体底色（极低存在感），守住大块平整干净" },
        ],
        gaugeTitle: "PITFALL GUARD // 头发翻车高危警戒度",
        gauges: [
          { label: "二分大形状干净度（决定成败核心）", val: "权重 95% · 严禁画碎如狗啃", pct: 95, tone: "cyan" },
          { label: "马克笔一笔成型度（错了直接撤销重来）", val: "果断利落 · 忌反复涂抹变脏", pct: 80, tone: "pink" },
          { label: "高光数量与现实碎发质感", val: "严格克制 · 过多必显油腻杂乱", pct: 22, tone: "gold" },
        ],
      },
    },
    {
      id: "皮肤塑造", title: "皮肤塑造", num: "03", accent: "#ff4f9a", rgb: "255, 79, 154",
      sub: "真实而不写实 / 一硬一软过渡 / 面部五官融合",
      cover: "img/圣诞快乐，莉莉（作品）.png",
      mission: "贯彻「真实而不写实」，控制肤色饱和度区间不乱用冷色画脏，靠一硬一软的虚实过渡与高饱和红挤压感塑造鲜活肉感。",
      specs: [["专题编号", "TOPIC 03 · 肤色与面部精修"], ["美学准则", "真实（有结构）而不写实（简化）"], ["过渡铁律", "一侧稍硬、一侧模糊（忌全糊）"], ["面部秘诀", "叠加先提亮 + 鼻梁保亮 + 五官染红"]],
      checks: [
        "全身皮肤阴影遵循一侧稍硬、平缓侧模糊的虚实结合，亮部补了浅灰面没有一片流白",
        "面部先用叠加层提亮了底色，鼻梁保持干净提亮（不同时堆阴影高光），高饱和红点出了挤压肉感",
        "五官线稿已锁定透明像素喷高饱和红融入皮肤，暗部补压了低饱和闭塞且未画一整圈环境光",
      ],
      related: [
        { tag: "结构底座", title: "人体知识 · 锁骨胸腔腰腹骨点", href: "人体知识.html" },
        { tag: "流程节点", title: "05 三分 · 腮红与弱结构阴影", href: "流程/三分.html" },
        { tag: "流程节点", title: "10 塑造 · 皮肤与其他材质对比", href: "流程/塑造.html" },
      ],
      blueprint: {
        stackTitle: "7-STEP SKIN // 皮肤实操七步标准流",
        stack: [
          { badge: "01–03", mode: "定结构压空间", name: "查参考定凸凹 → 马克笔铺影微糊 → 硬笔卡重色", note: "明确锁骨/腋下/大臂起伏；可分设「偏暖暗面层」与「偏硬正片叠底投影层」" },
          { badge: "04–05", mode: "亮面与高光", name: "过渡层浅马克笔破流白 → 选区笔+喷枪点高光", note: "发光层直接手涂极易失控，必须先用选区笔规划形状再轻喷柔化" },
          { badge: "06–07", mode: "调色与融线", name: "近光偏黄近暗偏红 → 线稿锁像素交替染色", note: "结构深处线染高饱和，边缘浅深交替；五官线喷高饱和红彻底融入肌肤" },
        ],
        gaugeTitle: "SKIN RULES // 肤色控制三大红线指标",
        gauges: [
          { label: "边缘虚实对比（必须保留一侧稍硬边）", val: "铁律 90% · 全模糊必软塌", pct: 90, tone: "pink" },
          { label: "面部挤压处与五官线染色饱和度", val: "高饱和暖红 · 提振血色肉感", pct: 78, tone: "gold" },
          { label: "冷色皮肤与整圈边缘环境光", val: "前期慎用 15% · 极易画脏抢整体", pct: 16, tone: "cyan" },
        ],
      },
    },
    {
      id: "衣褶", title: "衣褶刻画", num: "04", accent: "#f5d55f", rgb: "245, 213, 95",
      sub: "取舍重于刻画 / 硬边卡影 / 四步简化法",
      cover: "img/菲奥娜·伯克利（作品）.png",
      mission: "抓住「衣褶取舍比刻画本身更重要」的核心，大胆砍掉无意义杂乱碎皱，只用硬边笔刷精准卡出人体支撑、挤压与韵律主褶。",
      specs: [["专题编号", "TOPIC 04 · 衣褶取舍与简化"], ["核心心法", "取舍与简化 ≫ 盲目堆细节"], ["主力笔刷", "硬边笔刷直接卡清晰影形"], ["四类参考", "边缘突起 / 挤压 / 关节支撑 / 亮面形"]],
      checks: [
        "主观删减了不影响结构的杂乱碎褶，只重点保留了身体支撑、挤压与有韵律感的主褶皱",
        "使用硬边笔刷顺鼓起处画出了干净明确的阴影图形，整体同步推进而非死抠单边",
        "靠「暗部 + 强边缘 + 深色卡影」即立住体积，大亮面仅在转折处做了极简灰面概括",
      ],
      related: [
        { tag: "进阶变体", title: "泳装衣褶 · 贴身平缓布料专项", href: "专题/泳装衣褶.html" },
        { tag: "流程节点", title: "04 二分 · 大块图形感切分", href: "流程/二分.html" },
        { tag: "流程节点", title: "10 塑造 · 布料折峰硬宽面软", href: "流程/塑造.html" },
      ],
      blueprint: {
        stackTitle: "4-STEP FOLDS // 衣褶四步极简推进法",
        stack: [
          { badge: "STEP 01", mode: "准备起稿", name: "选区锁外套 · 整理二分与参考落位", note: "对照四大类参考库（边缘突起/挤压/关节支撑/大亮面），先定位置再定形状" },
          { badge: "STEP 02", mode: "硬边卡影", name: "硬边笔刷顺鼓起处直接画清晰影形", note: "可直接挪用成熟照片/作品的优秀阴影剪影，忌犹豫涂抹发糊" },
          { badge: "STEP 03", mode: "强化自检", name: "深色卡交界线 + 高频放大缩小全局推进", note: "左右两边同步整体推进，缩略图不顺眼立刻对比参考修剪图形" },
          { badge: "STEP 04", mode: "简化收官", name: "交界线反光提味 + 大亮面仅留转折微灰面", note: "守住暗部/强边缘/深色阴影三要素，后期即便局部抹平依然耐看" },
        ],
        gaugeTitle: "FOLD FILTER // 褶皱取舍保留率漏斗",
        gauges: [
          { label: "关节支撑点 & 肢体挤压受力主褶", val: "重点保留 95% · 结构合理性锚点", pct: 95, tone: "gold" },
          { label: "顺应动态走向的画面韵律长褶", val: "优选保留 75% · 强化动势美感", pct: 75, tone: "cyan" },
          { label: "久置自然产生的无序杂乱碎褶", val: "果断砍除 10% · 保持二次元干净度", pct: 12, tone: "pink" },
        ],
      },
    },
    {
      id: "泳装衣褶", title: "泳装衣褶", num: "05", accent: "#5fe6b9", rgb: "95, 230, 185",
      sub: "贴身大灰面 / 选区喷枪造褶 / 防内线与透肤",
      cover: "img/菲奥娜洛璃（作品）.png",
      mission: "针对紧贴皮肤缺乏转折的平缓布料，运用「选区+喷枪」主观造一硬一软轻褶、防内线暗示厚度、花边返修线稿与喷肤色透肤。",
      specs: [["专题编号", "TOPIC 05 · 贴身材质攻坚"], ["造褶利器", "选区 + 喷枪（一头硬一头模糊）"], ["结构暗示", "边缘防内线 + 挤压硬笔重影"], ["氛围公式", "贴肤喷暖肤色透肤 + 交界线高饱和"]],
      checks: [
        "平缓无转折区已用「选区+喷枪」主观造出一头硬一头软的轻微受力褶，或干净留白",
        "沿边缘添加了防内线暗示厚度，花边阴影不顺时已回退优化线稿，裙摆支撑处果断压重影",
        "贴肤处轻喷了肤色营造透肤感，并在衣料上同步应用了与头发一致的环境色公式",
      ],
      related: [
        { tag: "基础衣褶", title: "衣褶刻画 · 通用取舍与硬边四步", href: "专题/衣褶.html" },
        { tag: "肌肤联动", title: "皮肤塑造 · 挤压感与肤色过渡", href: "专题/皮肤塑造.html" },
        { tag: "流程节点", title: "09 反光 · 环境色一致性呼应", href: "流程/反光.html" },
      ],
      blueprint: {
        stackTitle: "TIGHT FABRIC // 贴身泳装四大区域破局策略",
        stack: [
          { badge: "FLAT ZONE", mode: "选区 + 喷枪", name: "平缓贴身大灰面 → 主观设定历史受力轻褶", note: "笔触一头硬一头模糊，可控增层次；极难处理的弧面也可主动选择干净「流白」" },
          { badge: "EDGE & FRILL", mode: "线稿联动", name: "边缘加「防内线」+ 花边凹陷按结构卡影", note: "防内线暗示布料截面厚度；花边加不上好看阴影时直接退回线稿层改结构" },
          { badge: "HEM & PRESS", mode: "硬笔重影", name: "肉感挤压处 & 裙摆腿部支撑处 → 果断压深", note: "要么不画，要画就参考成熟作品把阴影压得具体明确，提亮破素描后用正片叠底压回" },
          { badge: "SHEER GLOW", mode: "环境与透肤", name: "贴肤处喷肤色透肤 + 交界线高饱和冷暖色", note: "近肤高光带亮肤色，远肤弱带背景色，与头发环境光公式保持全图统一" },
        ],
        gaugeTitle: "CONTRAST CHECK // 贴身材质立体度自检标尺",
        gauges: [
          { label: "挤压处与裙摆支撑阴影明暗跨度", val: "果断压重 · 忌全图灰平畏手畏脚", pct: 86, tone: "cyan" },
          { label: "贴肤区域暖肤色透肤感融合度", val: "冷暖对比下尤佳 · 凸显紧贴质感", pct: 74, tone: "pink" },
          { label: "远端背景环境色存在感", val: "极度克制 · 防画面花乱", pct: 22, tone: "gold" },
        ],
      },
    },
  ];

  const PAGE_COVERS = Object.fromEntries([
    ...PROCESS_STEPS.map((s) => [s.id, s.cover]),
    ...FOUNDATION_PAGES.map((f) => [f.id, f.cover]),
    ...TOPIC_PAGES.map((t) => [t.id, t.cover]),
  ]);

  const getArticleRoot = () => {
    const inner = document.querySelector(".md-content__inner");
    if (!inner || inner.querySelector(".home-stage, .hub-stage")) return null;
    return inner;
  };

  const headingText = (h) => {
    const clone = h.cloneNode(true);
    clone.querySelectorAll(".headerlink").forEach((a) => a.remove());
    return clone.textContent.trim();
  };

  const detectSectionTone = (txt) => {
    if (/(避坑|注意|常见错误|常见问题|难点|禁忌)/.test(txt)) return "warn";
    if (/(检查|验收|总结|判断)/.test(txt)) return "check";
    if (/(核心|原则|取舍|要点|什么是)/.test(txt)) return "key";
    return "";
  };

  const toneBadgeLabel = (tone, idx) => {
    if (tone === "warn") return "CAUTION // 避坑警示";
    if (tone === "check") return "VERIFY // 自检标准";
    if (tone === "key") return "PRINCIPLE // 核心法则";
    return `MODULE ${String(idx).padStart(2, "0")}`;
  };

  const enhanceListAndTableMicroUi = (scope) => {
    // Remove accidental empty trailing bullets from Typora edits without touching .md source
    scope.querySelectorAll("li").forEach((li) => {
      if (!li.textContent.trim() && !li.querySelector("img, picture, svg, video")) {
        li.remove();
      }
    });

    // Upgrade bold-prefixed bullets ("- **关键词**：说明") into structured key-value rows
    scope.querySelectorAll("ul > li").forEach((li) => {
      if (li.classList.contains("wb-kv") || li.querySelector("ul, ol, img")) return;
      const firstEl = li.firstElementChild;
      const firstNode = li.firstChild;
      const startsWithStrong = firstEl && firstEl.tagName === "STRONG" &&
        (!firstNode || firstNode === firstEl || (firstNode.nodeType === 3 && !firstNode.textContent.trim()));
      if (!startsWithStrong) return;
      const next = firstEl.nextSibling;
      if (next && next.nodeType === 3 && /^\s*[：:]/.test(next.textContent)) {
        next.textContent = next.textContent.replace(/^\s*[：:]\s*/, "");
        li.classList.add("wb-kv");
        firstEl.classList.add("wb-kv__key");
      }
    });

    // Tag ordered lists & blockquotes
    scope.querySelectorAll("ol").forEach((ol) => ol.classList.add("wb-oplist"));
    scope.querySelectorAll("blockquote").forEach((bq) => bq.classList.add("wb-callout"));

    // Color-code blend mode badges inside tables
    scope.querySelectorAll("table td strong").forEach((st) => {
      const t = st.textContent || "";
      if (/(发光|线性减淡|Glow|Dodge)/i.test(t)) st.dataset.mode = "glow";
      else if (/(强光|Hard Light)/i.test(t)) st.dataset.mode = "hard";
      else if (/(叠加|Overlay)/i.test(t)) st.dataset.mode = "overlay";
      else if (/(正片叠底|Multiply)/i.test(t)) st.dataset.mode = "multiply";
      else if (/(普通|Normal)/i.test(t)) st.dataset.mode = "normal";
    });
  };

  const extractMediaSplit = (container, cardEl) => {
    // If a card (without h3 subgrids or custom perspective-grid) mixes text/lists AND 1-3 images, split into [text | media]
    if (container.querySelector(".wb-subgrid, .perspective-grid, table")) return false;

    // Rescue trailing <img> attached inside <li> when Markdown had no blank line after a bullet
    const rescuedImgs = [];
    container.querySelectorAll(":scope > ul > li").forEach((li) => {
      const imgs = Array.from(li.querySelectorAll(":scope > img"));
      if (!imgs.length) return;
      imgs.forEach((img) => {
        const prev = img.previousSibling;
        if (prev && prev.nodeType === 1 && prev.tagName === "BR") prev.remove();
        rescuedImgs.push(img);
      });
    });

    const mediaNodes = [...rescuedImgs];
    Array.from(container.children).forEach((ch) => {
      if (ch.tagName === "IMG") {
        mediaNodes.push(ch);
      } else if (ch.tagName === "P" && ch.querySelector("img") && !ch.textContent.trim()) {
        mediaNodes.push(ch);
      }
    });
    const textNodes = Array.from(container.children).filter((ch) => !mediaNodes.includes(ch));
    if (!mediaNodes.length || !textNodes.length || mediaNodes.length > 3) return false;

    const split = document.createElement("div");
    split.className = "wb-split";
    const copyCol = document.createElement("div");
    copyCol.className = "wb-split__copy";
    const mediaCol = document.createElement("div");
    mediaCol.className = `wb-split__media${mediaNodes.length > 1 ? " is-multi" : ""}`;
    textNodes.forEach((n) => copyCol.append(n));
    mediaNodes.forEach((n) => {
      if (n.tagName === "P") {
        Array.from(n.querySelectorAll("img")).forEach((img) => {
          img.removeAttribute("width");
          mediaCol.append(img);
        });
        n.remove();
      } else {
        n.removeAttribute("width");
        mediaCol.append(n);
      }
    });
    // Clean any li left empty after rescuing its image
    copyCol.querySelectorAll("li").forEach((li) => {
      if (!li.textContent.trim() && !li.querySelector("img")) li.remove();
    });
    split.append(copyCol, mediaCol);
    container.append(split);
    cardEl.classList.add("wb-card--split", "wb-card--wide");
    return true;
  };

  const buildSubcardsIfPresent = (bodyEl, cardEl) => {
    const rawChildren = Array.from(bodyEl.children);
    const firstH3Idx = rawChildren.findIndex((el) => el.tagName === "H3");
    if (firstH3Idx < 0) return false;

    const introNodes = rawChildren.slice(0, firstH3Idx).filter((el) => el.tagName !== "HR");
    const rest = rawChildren.slice(firstH3Idx);
    const groups = [];
    let cur = null;
    rest.forEach((el) => {
      if (el.tagName === "HR") {
        el.remove();
        return;
      }
      if (el.tagName === "H3") {
        cur = { h3: el, nodes: [] };
        groups.push(cur);
      } else if (cur) {
        cur.nodes.push(el);
      }
    });
    if (!groups.length) return false;

    bodyEl.replaceChildren(...introNodes);
    const subgrid = document.createElement("div");
    subgrid.className = `wb-subgrid${groups.length === 3 ? " wb-subgrid--3" : ""}`;

    groups.forEach((g, idx) => {
      const sub = document.createElement("div");
      const tone = detectSectionTone(headingText(g.h3));
      sub.className = "wb-subcard";
      if (tone) sub.dataset.tone = tone;

      const head = document.createElement("div");
      head.className = "wb-subcard__head";
      const tag = document.createElement("span");
      tag.className = "wb-subcard__num";
      tag.textContent = `${String(idx + 1).padStart(2, "0")}`;
      head.append(tag, g.h3);

      const content = document.createElement("div");
      content.className = "wb-subcard__body";
      if (g.nodes.length) {
        g.nodes.forEach((n) => content.append(n));
      } else {
        sub.classList.add("wb-subcard--minimal");
        const hint = document.createElement("p");
        hint.className = "wb-subcard__placeholder";
        hint.textContent = "在画布上拉出视平线与主透视灭点网格，锁定角色站位基准面。";
        content.append(hint);
      }

      // Span wide inside 2-col subgrid if it's the trailing odd item (and not a 3-col grid) or very long with h4s
      const hasH4 = content.querySelector("h4");
      const chars = (content.textContent || "").trim().length;
      if (hasH4 || (groups.length > 1 && groups.length !== 3 && chars > 360)) {
        sub.classList.add("wb-subcard--wide");
      }
      sub.append(head, content);
      subgrid.append(sub);
    });

    // Balance odd half-subcards in 2-col subgrid so no empty slot remains
    if (groups.length !== 3) {
      let halfRun = [];
      Array.from(subgrid.children).forEach((sc) => {
        if (sc.classList.contains("wb-subcard--wide")) {
          if (halfRun.length % 2 === 1) halfRun[halfRun.length - 1].classList.add("wb-subcard--wide");
          halfRun = [];
        } else {
          halfRun.push(sc);
        }
      });
      if (halfRun.length % 2 === 1) halfRun[halfRun.length - 1].classList.add("wb-subcard--wide");
    }

    bodyEl.append(subgrid);
    cardEl.classList.add("wb-card--has-subgrid", "wb-card--wide");
    return true;
  };

  const buildBlueprintModule = (bp) => {
    if (!bp) return null;
    const sec = document.createElement("section");
    sec.className = "wb-blueprint";
    sec.setAttribute("aria-label", "工作台视觉辅助图解");

    const left = document.createElement("div");
    left.className = "wb-blueprint__col";
    left.innerHTML = `<header class="wb-mod-head"><span>WORKBENCH BLUEPRINT</span><h3>${bp.stackTitle}</h3></header>`;
    const stackEl = document.createElement("div");
    stackEl.className = "wb-stack";
    (bp.stack || []).forEach((it) => {
      const row = document.createElement("div");
      row.className = "wb-stack__item";
      row.innerHTML =
        `<div class="wb-stack__badges"><span class="wb-stack__idx">${it.badge}</span><em class="wb-stack__mode">${it.mode}</em></div>` +
        `<div class="wb-stack__copy"><strong>${it.name}</strong><small>${it.note}</small></div>`;
      stackEl.append(row);
    });
    left.append(stackEl);

    const right = document.createElement("div");
    right.className = "wb-blueprint__col";
    right.innerHTML = `<header class="wb-mod-head"><span>PARAMETER GAUGE</span><h3>${bp.gaugeTitle}</h3></header>`;

    if (bp.swatches && bp.swatches.length) {
      const swWrap = document.createElement("div");
      swWrap.className = "wb-swatches";
      bp.swatches.forEach((sw) => {
        const chip = document.createElement("div");
        chip.className = "wb-swatch";
        chip.innerHTML =
          `<i class="wb-swatch__chip" style="background:${sw.hex}"></i>` +
          `<div class="wb-swatch__info"><strong>${sw.name}</strong><code>${sw.hex}</code><small>${sw.meta}</small></div>`;
        swWrap.append(chip);
      });
      right.append(swWrap);
    } else if (bp.gauges && bp.gauges.length) {
      const gWrap = document.createElement("div");
      gWrap.className = "wb-gauges";
      bp.gauges.forEach((g) => {
        const row = document.createElement("div");
        row.className = `wb-gauge wb-gauge--${g.tone || "cyan"}`;
        row.style.setProperty("--g-pct", `${g.pct}%`);
        row.innerHTML =
          `<div class="wb-gauge__top"><strong>${g.label}</strong><span>${g.val}</span></div>` +
          `<div class="wb-gauge__track"><i></i></div>`;
        gWrap.append(row);
      });
      right.append(gWrap);
    }

    sec.append(left, right);
    return sec;
  };

  const buildChecklistModule = (pageKey, checks) => {
    if (!checks || !checks.length) return null;
    const storageKey = `drawing-notes:wb-check:${pageKey}`;
    let saved = [];
    try {
      saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
    } catch (_) { /* storage unavailable */ }

    const sec = document.createElement("section");
    sec.className = "wb-checkcard";
    sec.setAttribute("aria-label", "本页过关自检清单");
    sec.innerHTML =
      `<div class="wb-checkcard__head">` +
        `<div><span class="wb-checkcard__eyebrow">PASS VERIFICATION // 实战过关自检</span>` +
        `<h3>确认达标后再推进下一环节</h3></div>` +
        `<div class="wb-checkcard__status">` +
          `<strong data-wb-done>0/${checks.length}</strong>` +
          `<span data-wb-badge>STANDBY</span>` +
          `<button type="button" class="wb-checkcard__reset" data-wb-reset>重置</button>` +
        `</div>` +
      `</div>` +
      `<div class="wb-checkcard__list"></div>`;

    const list = sec.querySelector(".wb-checkcard__list");
    const doneEl = sec.querySelector("[data-wb-done]");
    const badgeEl = sec.querySelector("[data-wb-badge]");
    const btns = checks.map((txt, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "wb-checkitem";
      btn.dataset.idx = String(idx);
      btn.setAttribute("aria-pressed", saved.includes(idx) ? "true" : "false");
      btn.innerHTML =
        `<span class="wb-checkitem__no">0${idx + 1}</span>` +
        `<span class="wb-checkitem__txt">${txt}</span>` +
        `<span class="wb-checkitem__box" aria-hidden="true"></span>`;
      list.append(btn);
      return btn;
    });

    const sync = (persist) => {
      const active = btns
        .filter((b) => b.getAttribute("aria-pressed") === "true")
        .map((b) => Number(b.dataset.idx));
      const clear = active.length === checks.length;
      doneEl.textContent = `${active.length}/${checks.length}`;
      badgeEl.textContent = clear ? "ALL CLEAR" : (active.length ? "CHECKING" : "STANDBY");
      sec.classList.toggle("is-clear", clear);
      if (persist) {
        try { localStorage.setItem(storageKey, JSON.stringify(active)); } catch (_) { /* ignore */ }
      }
    };

    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        btn.setAttribute("aria-pressed", btn.getAttribute("aria-pressed") === "true" ? "false" : "true");
        sync(true);
      });
    });
    sec.querySelector("[data-wb-reset]")?.addEventListener("click", () => {
      btns.forEach((b) => b.setAttribute("aria-pressed", "false"));
      sync(true);
    });
    sync(false);
    return sec;
  };

  const mountArticleEnhancements = () => {
    document.querySelectorAll(".back-to-hub, .toc-dock, .read-progress").forEach((el) => el.remove());
    if (window.__articleScroll) {
      window.removeEventListener("scroll", window.__articleScroll);
      window.removeEventListener("resize", window.__articleScroll);
      window.__articleScroll = null;
    }

    const inner = getArticleRoot();
    if (!inner) {
      document.body.classList.remove("has-workbench");
      return;
    }
    document.body.classList.add("has-workbench");

    const path = decodeURIComponent(window.location.pathname);
    const page = (path.match(/([^/]+)\.html$/) || [])[1] || "";
    const base = pageBase();

    let kind = "note";
    let hub = null;
    let items = [];
    let curIdx = -1;
    let pageData = null;

    if (path.includes("/流程/")) {
      kind = "process";
      items = PROCESS_STEPS;
      curIdx = PROCESS_STEPS.findIndex((s) => s.id === page);
      pageData = PROCESS_STEPS[curIdx] || null;
      hub = { label: "绘画流程", href: `${base}绘画流程.html`, code: "PROCESS PIPELINE" };
    } else if (path.includes("/专题/")) {
      kind = "topics";
      items = TOPIC_PAGES;
      curIdx = TOPIC_PAGES.findIndex((t) => t.id === page);
      pageData = TOPIC_PAGES[curIdx] || null;
      hub = { label: "专题深入", href: `${base}专题深入.html`, code: "DETAIL TRAINING" };
    } else if (/(人体|场景|色彩)知识/.test(page)) {
      kind = "foundation";
      items = FOUNDATION_PAGES;
      curIdx = FOUNDATION_PAGES.findIndex((f) => f.id === page);
      pageData = FOUNDATION_PAGES[curIdx] || null;
      hub = { label: "基础知识", href: `${base}基础知识.html`, code: "FOUNDATION FIELD" };
    }

    const itemHref = (it) => {
      if (kind === "process") return `${base}流程/${it.id}.html`;
      if (kind === "topics") return `${base}专题/${it.id}.html`;
      return `${base}${it.id}.html`;
    };

    // Build Workbench DOM once per page Swap (idempotent if mountAll fires twice on initial load)
    if (inner.dataset.wbMounted !== "1") {
      inner.dataset.wbMounted = "1";
      inner.classList.add("is-workbench", `is-workbench--${kind}`);
      if (pageData?.accent) inner.style.setProperty("--wb-accent", pageData.accent);
      if (pageData?.rgb) inner.style.setProperty("--wb-rgb", pageData.rgb);

      const h1 = inner.querySelector(":scope > h1");
      const rawInlineImg = inner.querySelector("img:not(.no-zoom)");
      const mappedCover = PAGE_COVERS[page] ? playerAssetPath(PAGE_COVERS[page]) : "";
      const coverUrl = mappedCover || (rawInlineImg ? rawInlineImg.src : "");

      // Collect all content nodes after the first h1 before restructuring
      const contentNodes = Array.from(inner.childNodes).filter((n) => n !== h1);

      // Group contentNodes into logical section descriptors ({ heading, nodes, generated })
      const sections = [];
      let orphanNodes = [];
      let currentSec = null;

      contentNodes.forEach((node) => {
        if (node.nodeType === 3 && !node.textContent.trim()) return;
        if (node.nodeType === 1 && (node.classList.contains("article-meta") || node.classList.contains("article-siblings"))) return;
        if (node.nodeType === 1 && node.tagName === "HR") return;

        if (node.nodeType === 1 && (node.tagName === "H2" || node.tagName === "H1")) {
          if (!currentSec && orphanNodes.length) {
            const hasOnlyImgs = orphanNodes.every((n) => n.nodeType === 1 && (n.tagName === "IMG" || (n.tagName === "P" && n.querySelector("img") && !n.textContent.trim())));
            sections.push({
              heading: null,
              title: hasOnlyImgs ? "图层结构与视觉参考" : "核心法则与操作笔记",
              eyebrow: hasOnlyImgs ? "REFERENCE GALLERY" : "CORE NOTES",
              nodes: orphanNodes,
              isLeadGallery: hasOnlyImgs,
            });
            orphanNodes = [];
          }
          currentSec = { heading: node, title: headingText(node), nodes: [] };
          sections.push(currentSec);
        } else if (currentSec) {
          currentSec.nodes.push(node);
        } else {
          orphanNodes.push(node);
        }
      });

      if (orphanNodes.length) {
        sections.push({
          heading: null,
          title: kind === "process" ? `${pageData?.id || page} · 核心操作法则` : "核心偏好与要点记录",
          eyebrow: "CORE NOTES",
          nodes: orphanNodes,
        });
      }

      const totalImages = inner.querySelectorAll("img").length;
      const totalChars = (inner.textContent || "").replace(/\s/g, "").length;
      const readMins = Math.max(1, Math.round(totalChars / 420));

      // --- ZONE A: Split Asymmetric Hero Console ---
      const hero = document.createElement("header");
      hero.className = "wb-hero";

      const heroMain = document.createElement("div");
      heroMain.className = "wb-hero__main";

      const topBar = document.createElement("div");
      topBar.className = "wb-hero__top";
      if (hub) {
        const backLink = document.createElement("a");
        backLink.className = "wb-hero__back";
        backLink.href = hub.href;
        backLink.textContent = `← ${hub.label}`;
        topBar.append(backLink);
      }
      const phaseBadge = document.createElement("span");
      phaseBadge.className = "wb-hero__kicker";
      if (kind === "process" && pageData) {
        phaseBadge.textContent = `${pageData.phaseCode} · ${pageData.phaseName} // STEP ${pageData.num} OF ${PROCESS_STEPS.length}`;
      } else if (kind === "topics" && pageData) {
        phaseBadge.textContent = `DETAIL TOPIC ${pageData.num} / 0${TOPIC_PAGES.length} // 局部专项`;
      } else if (kind === "foundation" && pageData) {
        phaseBadge.textContent = `FOUNDATION AXIS ${pageData.num} / 0${FOUNDATION_PAGES.length} // 画面坐标系`;
      } else {
        phaseBadge.textContent = "DRAWING WORKBENCH";
      }
      const metaStat = document.createElement("span");
      metaStat.className = "wb-hero__stat";
      metaStat.textContent = `${sections.length} 个模块${totalImages ? ` · ${totalImages} 张配图` : ""} · 约 ${readMins} 分钟`;
      topBar.append(phaseBadge, metaStat);

      const titleWrap = document.createElement("div");
      titleWrap.className = "wb-hero__title-wrap";
      if (pageData?.num) {
        const ghostNum = document.createElement("span");
        ghostNum.className = "wb-hero__ghost";
        ghostNum.setAttribute("aria-hidden", "true");
        ghostNum.textContent = pageData.num;
        titleWrap.append(ghostNum);
      }
      if (h1) {
        titleWrap.append(h1);
      } else {
        const fallbackH1 = document.createElement("h1");
        fallbackH1.textContent = pageData?.title || page;
        titleWrap.append(fallbackH1);
      }
      if (pageData?.mission) {
        const missionP = document.createElement("p");
        missionP.className = "wb-hero__mission";
        missionP.textContent = pageData.mission;
        titleWrap.append(missionP);
      }

      heroMain.append(topBar, titleWrap);

      if (pageData?.specs?.length) {
        const specGrid = document.createElement("div");
        specGrid.className = "wb-specs";
        pageData.specs.forEach(([k, v]) => {
          const cell = document.createElement("div");
          cell.className = "wb-spec";
          cell.innerHTML = `<em>${k}</em><strong>${v}</strong>`;
          specGrid.append(cell);
        });
        heroMain.append(specGrid);
      }

      // Hero Right Column: Visual Reference Monitor + Live Pipeline Bar
      const heroAside = document.createElement("div");
      heroAside.className = "wb-hero__aside";

      if (coverUrl) {
        const monitor = document.createElement("figure");
        monitor.className = "wb-monitor";
        const frame = document.createElement("div");
        frame.className = "wb-monitor__frame";
        frame.style.setProperty("--monitor-bg", `url("${coverUrl}")`);
        frame.innerHTML =
          `<span class="wb-monitor__tag">VISUAL REF // 阶段图鉴</span>` +
          `<img src="${coverUrl}" alt="${pageData?.title || page} 参考图鉴">`;
        monitor.append(frame);
        heroAside.append(monitor);
      }

      if (items.length && curIdx >= 0) {
        const prevItem = curIdx > 0 ? items[curIdx - 1] : null;
        const nextItem = curIdx < items.length - 1 ? items[curIdx + 1] : null;
        const pipe = document.createElement("div");
        pipe.className = "wb-minipipe";
        const track = document.createElement("div");
        track.className = "wb-minipipe__track";
        items.forEach((it, idx) => {
          const node = document.createElement("a");
          node.href = itemHref(it);
          node.title = `${it.num} ${it.title || it.id}`;
          node.className = `wb-minipipe__node${idx === curIdx ? " is-current" : (idx < curIdx ? " is-passed" : "")}`;
          if (it.accent) node.style.setProperty("--node-accent", it.accent);
          node.innerHTML = `<span>${it.num}</span>`;
          track.append(node);
        });
        const navRow = document.createElement("div");
        navRow.className = "wb-minipipe__nav";
        navRow.innerHTML =
          (prevItem
            ? `<a class="wb-minipipe__btn" href="${itemHref(prevItem)}">← ${prevItem.num} ${prevItem.title || prevItem.id}</a>`
            : `<a class="wb-minipipe__btn is-hub" href="${hub?.href || "#"}">← ${hub?.label || "总览"}</a>`) +
          `<span class="wb-minipipe__pos">${String(curIdx + 1).padStart(2, "0")} / ${String(items.length).padStart(2, "0")}</span>` +
          (nextItem
            ? `<a class="wb-minipipe__btn is-next" href="${itemHref(nextItem)}">${nextItem.num} ${nextItem.title || nextItem.id} →</a>`
            : `<a class="wb-minipipe__btn is-next" href="${base}作品集.html">查看作品集 →</a>`);
        pipe.append(track, navRow);
        heroAside.append(pipe);
      }

      hero.append(heroMain, heroAside);

      // Mobile / Tablet Horizontal Module Switcher Strip (< 66em)
      let mobileStrip = null;
      if (items.length) {
        mobileStrip = document.createElement("nav");
        mobileStrip.className = `wb-strip wb-strip--${kind}`;
        mobileStrip.setAttribute("aria-label", "同板块节点快速切换");
        items.forEach((it, idx) => {
          const a = document.createElement("a");
          a.href = itemHref(it);
          if (idx === curIdx) a.classList.add("is-active");
          if (it.accent) a.style.setProperty("--sib-accent", it.accent);
          a.innerHTML = `<span>${it.num}</span><strong>${it.title || it.id}</strong>`;
          mobileStrip.append(a);
        });
      }

      // --- ZONE B: 2-Column Website Workspace (Sticky Rail + Bento Canvas) ---
      const workspace = document.createElement("div");
      workspace.className = "wb-workspace";

      const rail = document.createElement("aside");
      rail.className = "wb-rail";
      rail.setAttribute("aria-label", "工作台侧边导航");

      if (items.length) {
        const navBox = document.createElement("nav");
        navBox.className = "wb-rail__box wb-rail__nav";
        navBox.setAttribute("aria-label", hub?.label || "板块导航");
        const railTitle = kind === "process" ? "11 步绘画流程管线" : (kind === "topics" ? "5 大局部专项突破" : "3 大基础画面坐标轴");
        navBox.innerHTML = `<p class="wb-rail__title">${hub?.code || "NAVIGATION"} // ${railTitle}</p>`;
        const list = document.createElement("div");
        list.className = "wb-rail__list";
        items.forEach((it, idx) => {
          const a = document.createElement("a");
          a.href = itemHref(it);
          a.className = `wb-rail__item${idx === curIdx ? " is-active" : (kind === "process" && idx < curIdx ? " is-done" : "")}`;
          if (it.accent) a.style.setProperty("--item-accent", it.accent);
          a.innerHTML =
            `<span class="wb-rail__num">${it.num}</span>` +
            `<span class="wb-rail__meta"><strong>${it.title || it.id}</strong><small>${it.sub || ""}</small></span>`;
          list.append(a);
        });
        navBox.append(list);
        rail.append(navBox);
      }

      // Right Bento Canvas
      const canvas = document.createElement("div");
      canvas.className = "wb-canvas";

      const grid = document.createElement("div");
      grid.className = "wb-grid";

      sections.forEach((sec, idx) => {
        const card = document.createElement("article");
        card.className = "wb-card";
        const tone = detectSectionTone(sec.title);
        if (tone) card.dataset.tone = tone;

        const cardHead = document.createElement("header");
        cardHead.className = "wb-card__head";
        const idxBadge = document.createElement("span");
        idxBadge.className = "wb-card__num";
        idxBadge.textContent = String(idx + 1).padStart(2, "0");

        const titleCol = document.createElement("div");
        titleCol.className = "wb-card__titles";
        const eyebrow = document.createElement("span");
        eyebrow.className = "wb-card__eyebrow";
        eyebrow.textContent = sec.eyebrow || toneBadgeLabel(tone, idx + 1);

        let headingEl = sec.heading;
        if (!headingEl) {
          headingEl = document.createElement("h2");
          headingEl.id = `wb-sec-${idx + 1}`;
          headingEl.textContent = sec.title;
        } else if (!headingEl.id) {
          headingEl.id = `wb-sec-${idx + 1}`;
        }
        titleCol.append(eyebrow, headingEl);
        cardHead.append(idxBadge, titleCol);

        const cardBody = document.createElement("div");
        cardBody.className = "wb-card__body";
        sec.nodes.forEach((n) => cardBody.append(n));

        enhanceListAndTableMicroUi(cardBody);
        const hasSubgrid = buildSubcardsIfPresent(cardBody, card);
        const hasSplit = !hasSubgrid && extractMediaSplit(cardBody, card);

        if (sec.isLeadGallery) {
          card.classList.add("wb-card--gallery", "wb-card--wide");
        } else if (!hasSubgrid && !hasSplit) {
          const imgCount = cardBody.querySelectorAll("img").length;
          const hasWideGrid = Boolean(cardBody.querySelector(".perspective-grid"));
          const tableCols = cardBody.querySelectorAll("table thead th").length;
          const liCount = cardBody.querySelectorAll("li").length;
          const textLen = (cardBody.textContent || "").trim().length;
          if (hasWideGrid || imgCount >= 2 || tableCols >= 3 || sections.length === 1 || liCount > 7 || textLen > 340) {
            card.classList.add("wb-card--wide");
          } else {
            card.classList.add("wb-card--half");
          }
        }

        // If a single-section note has only 3-4 concise bullets (e.g., 闭塞.md), lay them out as horizontal feature tiles
        if (sections.length === 1 && !hasSubgrid && !hasSplit) {
          const onlyUl = cardBody.children.length === 1 && cardBody.firstElementChild?.tagName === "UL";
          if (onlyUl && cardBody.firstElementChild.children.length <= 4) {
            cardBody.firstElementChild.classList.add("wb-feature-bullets");
          }
        }

        card.append(cardHead, cardBody);
        grid.append(card);
      });

      // Auto-balance contiguous runs of half-width cards so no row ever ends with a blank 50% hole
      let halfRun = [];
      Array.from(grid.children).forEach((c) => {
        if (c.classList.contains("wb-card--wide")) {
          if (halfRun.length % 2 === 1) {
            halfRun[halfRun.length - 1].classList.replace("wb-card--half", "wb-card--wide");
          }
          halfRun = [];
        } else {
          halfRun.push(c);
        }
      });
      if (halfRun.length % 2 === 1) {
        halfRun[halfRun.length - 1].classList.replace("wb-card--half", "wb-card--wide");
      }

      canvas.append(grid);

      // Append Visual Blueprint & Interactive Self-Check Deck
      const bpEl = buildBlueprintModule(pageData?.blueprint);
      if (bpEl) canvas.append(bpEl);

      const checkEl = buildChecklistModule(page || "note", pageData?.checks);
      if (checkEl) canvas.append(checkEl);

      // Related Cross-Links in Sticky Rail (if available)
      if (pageData?.related?.length) {
        const relBox = document.createElement("div");
        relBox.className = "wb-rail__box wb-rail__related";
        relBox.innerHTML = `<p class="wb-rail__title">LINKED NODES // 关联实战跳转</p>`;
        const relList = document.createElement("div");
        relList.className = "wb-rail__rel-list";
        pageData.related.forEach((r) => {
          const a = document.createElement("a");
          a.className = "wb-rail__rel";
          a.href = `${base}${r.href}`;
          a.innerHTML = `<em>${r.tag}</em><strong>${r.title} →</strong>`;
          relList.append(a);
        });
        relBox.append(relList);
        rail.append(relBox);
      }

      // Bottom Next-Step / Sibling Handoff Deck
      if (items.length && curIdx >= 0) {
        const prevItem = curIdx > 0 ? items[curIdx - 1] : null;
        const nextItem = curIdx < items.length - 1 ? items[curIdx + 1] : null;
        const handoff = document.createElement("nav");
        handoff.className = "wb-handoff";
        handoff.setAttribute("aria-label", "上下节点交接导航");

        const prevCard = document.createElement("a");
        prevCard.className = "wb-handoff__card wb-handoff__card--prev";
        if (prevItem) {
          prevCard.href = itemHref(prevItem);
          prevCard.innerHTML =
            `<span class="wb-handoff__dir">← PREVIOUS · ${prevItem.num}</span>` +
            `<strong>${prevItem.title || prevItem.id}</strong>` +
            `<small>${prevItem.sub || ""}</small>`;
        } else {
          prevCard.href = hub?.href || `${base}index.html`;
          prevCard.innerHTML =
            `<span class="wb-handoff__dir">← OVERVIEW</span>` +
            `<strong>返回${hub?.label || "首页"}总控台</strong>` +
            `<small>查看完整阶段地图与章节索引</small>`;
        }

        const nextCard = document.createElement("a");
        nextCard.className = "wb-handoff__card wb-handoff__card--next";
        if (nextItem) {
          const nextCover = nextItem.cover ? playerAssetPath(nextItem.cover) : "";
          if (nextItem.accent) nextCard.style.setProperty("--next-accent", nextItem.accent);
          nextCard.href = itemHref(nextItem);
          nextCard.innerHTML =
            `<div class="wb-handoff__copy">` +
              `<span class="wb-handoff__dir">NEXT STAGE · ${nextItem.num} →</span>` +
              `<strong>${nextItem.title || nextItem.id}</strong>` +
              `<small>${nextItem.mission || nextItem.sub || ""}</small>` +
            `</div>` +
            (nextCover ? `<img class="wb-handoff__thumb no-zoom" src="${nextCover}" alt="${nextItem.title || nextItem.id}">` : "");
        } else {
          nextCard.href = `${base}作品集.html`;
          nextCard.innerHTML =
            `<div class="wb-handoff__copy">` +
              `<span class="wb-handoff__dir">PIPELINE COMPLETE →</span>` +
              `<strong>前往成图作品集检视实战效果</strong>` +
              `<small>对照 17 幅成图档案复盘完整光影与塑造收束</small>` +
            `</div>`;
        }

        handoff.append(prevCard, nextCard);
        canvas.append(handoff);
      }

      workspace.append(rail, canvas);
      if (mobileStrip) {
        inner.replaceChildren(hero, mobileStrip, workspace);
      } else {
        inner.replaceChildren(hero, workspace);
      }

      // Scroll active sibling pill & rail item into view cleanly
      requestAnimationFrame(() => {
        mobileStrip?.querySelector(".is-active")?.scrollIntoView({ block: "nearest", inline: "center" });
        const railList = rail.querySelector(".wb-rail__list");
        const activeRail = railList?.querySelector(".is-active");
        if (railList && activeRail) {
          railList.scrollTop = Math.max(0, activeRail.offsetTop - railList.clientHeight / 2 + activeRail.clientHeight / 2);
        }
      });
    }

    // Populate On-Page TOC both inside Desktop Sticky Rail AND Mobile Floating Dock
    const rail = inner.querySelector(".wb-rail");
    const heads = Array.from(inner.querySelectorAll(".wb-card__head h1, .wb-card__head h2")).filter((h) => h.id);
    const tocLinks = [];

    if (rail && heads.length >= 2 && !rail.querySelector(".wb-rail__toc")) {
      const tocBox = document.createElement("nav");
      tocBox.className = "wb-rail__box wb-rail__toc";
      tocBox.setAttribute("aria-label", "本页模块目录");
      tocBox.innerHTML = `<p class="wb-rail__title">ON THIS PAGE // 本页模块 (${heads.length})</p>`;
      const ol = document.createElement("ol");
      ol.className = "wb-rail__toc-list";
      heads.forEach((h, idx) => {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = `#${h.id}`;
        a.innerHTML = `<span>${String(idx + 1).padStart(2, "0")}</span><em>${headingText(h)}</em>`;
        a.addEventListener("click", (ev) => {
          ev.preventDefault();
          h.scrollIntoView({ behavior: "smooth", block: "start" });
          history.replaceState(null, "", `#${h.id}`);
        });
        li.append(a);
        ol.append(li);
      });
      tocBox.append(ol);
      const navBox = rail.querySelector(".wb-rail__nav");
      if (navBox) navBox.after(tocBox);
      else rail.prepend(tocBox);
    }
    if (rail) {
      rail.querySelectorAll(".wb-rail__toc-list a").forEach((a) => tocLinks.push(a));
    }

    // Mobile/Compact Floating TOC Dock (< 66em)
    let panel = null;
    const dockLinks = [];
    if (heads.length >= 2) {
      const dock = document.createElement("nav");
      dock.className = "toc-dock";
      dock.setAttribute("aria-label", "本页目录");
      const toggle = document.createElement("button");
      toggle.className = "toc-dock__toggle";
      toggle.type = "button";
      toggle.setAttribute("aria-expanded", "false");
      toggle.innerHTML = `<span>模块</span><b>${heads.length}</b>`;
      panel = document.createElement("div");
      panel.className = "toc-dock__panel";
      const title = document.createElement("p");
      title.className = "toc-dock__title";
      title.textContent = "ON THIS PAGE";
      const list = document.createElement("ol");
      list.className = "toc-dock__list";
      heads.forEach((h, idx) => {
        const li = document.createElement("li");
        li.className = "toc-dock__item";
        const a = document.createElement("a");
        a.href = `#${h.id}`;
        a.textContent = `${String(idx + 1).padStart(2, "0")} · ${headingText(h)}`;
        a.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          h.scrollIntoView({ behavior: "smooth", block: "start" });
          history.replaceState(null, "", `#${h.id}`);
          dock.classList.remove("is-open");
          toggle.setAttribute("aria-expanded", "false");
        });
        li.append(a);
        list.append(li);
        dockLinks.push(a);
      });
      panel.append(title, list);
      dock.append(panel, toggle);
      toggle.addEventListener("click", () => {
        const open = !dock.classList.contains("is-open");
        dock.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", String(open));
      });
      document.body.appendChild(dock);
    }

    // Lightbox (Medium Zoom) — bind all content & monitor images once
    const zoomImgs = Array.from(inner.querySelectorAll("img:not(.no-zoom)")).filter((img) => !img.dataset.zoomBound);
    if (zoomImgs.length) {
      zoomImgs.forEach((img) => { img.dataset.zoomBound = "1"; });
      const zoomOpts = { margin: 24, background: "rgba(4,5,8,0.94)", scrollOffset: 0 };
      if (window.mediumZoom) {
        window.mediumZoom(zoomImgs, zoomOpts);
      } else {
        const s = document.createElement("script");
        s.src = "https://cdn.jsdelivr.net/npm/medium-zoom@1.1.0/dist/medium-zoom.min.js";
        s.onload = () => { if (window.mediumZoom) window.mediumZoom(zoomImgs, zoomOpts); };
        document.body.appendChild(s);
      }
    }

    // Back-to-hub floating button (helpful on mobile after scrolling past hero)
    const heroEl = inner.querySelector(".wb-hero");
    if (hub) {
      const btn = document.createElement("a");
      btn.className = "back-to-hub";
      btn.href = hub.href;
      btn.textContent = `返回 ${hub.label}`;
      document.body.appendChild(btn);
      if (heroEl && window.IntersectionObserver) {
        new IntersectionObserver(([e]) => { btn.classList.toggle("is-visible", !e.isIntersecting); }, { threshold: 0 }).observe(heroEl);
      }
    }

    // Top reading progress bar + live scroll-spy for both desktop rail TOC & mobile dock
    const bar = document.createElement("div");
    bar.className = "read-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);

    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.transform = `scaleX(${max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0})`;
        if (!heads.length) return;
        const line = window.innerHeight * 0.32;
        let cur = 0;
        heads.forEach((h, i) => { if (h.getBoundingClientRect().top <= line) cur = i; });
        tocLinks.forEach((a, i) => a.classList.toggle("is-current", i === cur));
        dockLinks.forEach((a, i) => a.classList.toggle("is-current", i === cur));
      });
    };
    window.__articleScroll = onScroll;
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    onScroll();
  };

  // 4. Homepage hero parallax float
  const mountHeroParallax = () => {
    const visual = document.querySelector('.home-hero__visual');
    if (!visual || visual.dataset.parallaxBound) return;
    visual.dataset.parallaxBound = "1";
    const imgs = visual.querySelectorAll('img');
    if (imgs.length === 0) return;
    const factors = [0.025, 0.04, 0.015];
    let raf = null;
    visual.addEventListener('mousemove', (e) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        const r = visual.getBoundingClientRect();
        const cx = (e.clientX - r.left) / r.width - 0.5;
        const cy = (e.clientY - r.top) / r.height - 0.5;
        imgs.forEach((img, i) => {
          const f = factors[i % factors.length];
          img.style.transform = `translate(${cx * r.width * f}px, ${cy * r.height * f}px)`;
        });
        raf = null;
      });
    });
    visual.addEventListener('mouseleave', () => { imgs.forEach(img => { img.style.transform = ''; }); });
  };

  const mountPreflight = () => {
    document.querySelectorAll("[data-preflight]").forEach((root) => {
      if (root.dataset.bound) return;
      root.dataset.bound = "1";
      const items = Array.from(root.querySelectorAll(".preflight__item"));
      const total = items.length;
      const now = new Date();
      const prefix = "drawing-notes:preflight:";
      const key = `${prefix}${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
      let saved = [];
      try {
        saved = JSON.parse(localStorage.getItem(key) || "[]");
        Object.keys(localStorage).forEach((k) => { if (k.startsWith(prefix) && k !== key) localStorage.removeItem(k); });
      } catch (_) { /* storage unavailable */ }

      const doneEl = root.querySelector("[data-preflight-done]");
      const stateEl = root.querySelector("[data-preflight-state]");
      const hintEl = root.querySelector("[data-preflight-hint]");
      const hintDefault = hintEl ? hintEl.textContent : "";

      const update = (persist) => {
        const done = items.filter((i) => i.getAttribute("aria-pressed") === "true");
        const n = done.length;
        const clear = total > 0 && n === total;
        if (doneEl) doneEl.textContent = String(n);
        root.style.setProperty("--pf-progress", total ? String(n / total) : "0");
        root.classList.toggle("is-clear", clear);
        if (stateEl) stateEl.textContent = clear ? "ALL CLEAR" : (n ? "CHECKING" : "STANDBY");
        if (hintEl) hintEl.textContent = clear ? "全部确认完毕，可以安心落笔了。" : hintDefault;
        if (persist) {
          try { localStorage.setItem(key, JSON.stringify(done.map((i) => i.dataset.check))); } catch (_) { /* ignore */ }
        }
      };

      items.forEach((item) => {
        item.setAttribute("aria-pressed", saved.includes(item.dataset.check) ? "true" : "false");
        item.addEventListener("click", () => {
          item.setAttribute("aria-pressed", item.getAttribute("aria-pressed") === "true" ? "false" : "true");
          update(true);
        });
      });
      const reset = root.querySelector("[data-preflight-reset]");
      if (reset) {
        reset.addEventListener("click", () => {
          items.forEach((i) => i.setAttribute("aria-pressed", "false"));
          update(true);
        });
      }
      update(false);
    });
  };

  const syncNavigationChrome = () => {
    const pfHref = `${pageBase()}作品集.html`;
    const isPortfolio = decodeURIComponent(location.pathname).endsWith("作品集.html");
    const pfBtn = document.querySelector(".neo-action--portfolio");
    if (pfBtn) {
      pfBtn.href = pfHref;
      pfBtn.classList.toggle("is-current", isPortfolio);
    }
    const drawer = document.getElementById("__drawer");
    if (drawer) drawer.checked = false;
    const navList = document.querySelector(".md-nav--primary > .md-nav__list");
    if (navList) {
      let pfItem = navList.querySelector(".md-nav__item--portfolio");
      if (!pfItem) {
        pfItem = document.createElement("li");
        pfItem.className = "md-nav__item md-nav__item--portfolio";
        const a = document.createElement("a");
        a.className = "md-nav__link";
        a.textContent = "作品集";
        pfItem.append(a);
        navList.append(pfItem);
      }
      const a = pfItem.querySelector("a");
      if (a) {
        a.href = pfHref;
        a.classList.toggle("md-nav__link--active", isPortfolio);
      }
      if (!navList.dataset.drawerCloseBound) {
        navList.dataset.drawerCloseBound = "1";
        navList.addEventListener("click", (ev) => {
          const link = ev.target.closest("a.md-nav__link");
          if (link && link.getAttribute("href") && drawer) drawer.checked = false;
        });
      }
    }
    if (!window.__drawerResizeBound) {
      window.__drawerResizeBound = true;
      window.addEventListener("resize", () => {
        if (window.matchMedia("(min-width: 52em)").matches) {
          const d = document.getElementById("__drawer");
          if (d && d.checked) d.checked = false;
        }
      });
    }
  };

  const mountAll = () => {
    runMount("header actions", mountHeaderActions);
    runMount("nav chrome", syncNavigationChrome);
    runMount("data sections", mountDataSections);
    runMount("preview switchers", mountPreviewSwitchers);
    runMount("article enhancements", mountArticleEnhancements);
    runMount("hero parallax", mountHeroParallax);
    runMount("preflight", mountPreflight);
    document.querySelectorAll(".pf-lightbox").forEach((el) => el.remove());
  };

  window.setTimeout(mountAll, 0);
  if (window.document$) window.document$.subscribe(mountAll);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountAll, { once: true });
  }
})();
