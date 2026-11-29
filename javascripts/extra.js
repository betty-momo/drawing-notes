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

  const ARTICLE_STEPS = ["起草", "勾线", "固有色", "二分", "三分", "闭塞", "灰面", "高光", "反光", "塑造", "光源衰减"];
  const FOUNDATION_PAGES = [
    { id: "人体知识", title: "人体知识", num: "01", accent: "#47e8ff" },
    { id: "场景知识", title: "场景知识", num: "02", accent: "#ff4f9a" },
    { id: "色彩知识", title: "色彩知识", num: "03", accent: "#f5d55f" },
  ];
  const TOPIC_PAGES = [
    { id: "眼睛塑造", title: "眼睛塑造", num: "01", accent: "#47e8ff" },
    { id: "头发塑造", title: "头发塑造", num: "02", accent: "#9b7bff" },
    { id: "皮肤塑造", title: "皮肤塑造", num: "03", accent: "#ff4f9a" },
    { id: "衣褶", title: "衣褶刻画", num: "04", accent: "#f5d55f" },
    { id: "泳装衣褶", title: "泳装衣褶", num: "05", accent: "#5fe6b9" },
  ];
  const PAGE_COVERS = {
    "人体知识": "img/人体动线.png",
    "场景知识": "img/两点透视.png",
    "色彩知识": "img/莉莉的白色.png",
    "眼睛塑造": "img/眼睛.png",
    "头发塑造": "img/螳螂鬓.png",
    "皮肤塑造": "img/圣诞快乐，莉莉（作品）.png",
    "衣褶": "img/菲奥娜·伯克利（作品）.png",
    "泳装衣褶": "img/菲奥娜洛璃（作品）.png",
    "起草": "img/火柴人.jpg",
    "勾线": "img/概括过程1.png",
    "固有色": "img/色相.png",
    "二分": "img/概括过程2.png",
    "三分": "img/概括过程3.png",
    "闭塞": "img/典型曲面.png",
    "灰面": "img/球柱方锥.png",
    "高光": "img/眼睛.png",
    "反光": "img/艾妮斯虚晓流光.png",
    "塑造": "img/体块概括.png",
    "光源衰减": "img/空集生日path胸像（作品）.png",
  };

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

  const mountArticleEnhancements = () => {
    document.querySelectorAll(".back-to-hub, .toc-dock, .read-progress").forEach((el) => el.remove());
    if (window.__articleScroll) {
      window.removeEventListener("scroll", window.__articleScroll);
      window.removeEventListener("resize", window.__articleScroll);
      window.__articleScroll = null;
    }

    const inner = getArticleRoot();
    if (!inner) return;

    const path = decodeURIComponent(window.location.pathname);
    const page = (path.match(/([^/]+)\.html$/) || [])[1] || "";
    const h1 = inner.querySelector(":scope > h1");

    // 1. Hero: category kicker, curated cover fallback, step progress, meta strip, and sibling switcher
    let hub = null;
    let kicker = "NOTE FILE";
    let siblings = null;
    if (path.includes("/流程/")) {
      const i = ARTICLE_STEPS.indexOf(page);
      kicker = i >= 0 ? `PROCESS · STEP ${String(i + 1).padStart(2, "0")} / ${ARTICLE_STEPS.length}` : "PROCESS";
      if (h1 && i >= 0) h1.style.setProperty("--step-p", `${(((i + 1) / ARTICLE_STEPS.length) * 100).toFixed(2)}%`);
      hub = { label: "绘画流程", href: "../绘画流程.html" };
      siblings = {
        kind: "process",
        items: ARTICLE_STEPS.map((s, idx) => ({
          num: String(idx + 1).padStart(2, "0"),
          title: s,
          href: `${s}.html`,
          active: s === page,
        })),
      };
    } else if (path.includes("/专题/")) {
      const tIdx = TOPIC_PAGES.findIndex((t) => t.id === page);
      kicker = tIdx >= 0 ? `DETAIL · TOPIC ${TOPIC_PAGES[tIdx].num} / 05` : "DETAIL · 专题深入";
      if (h1 && tIdx >= 0) h1.style.setProperty("--hero-accent", TOPIC_PAGES[tIdx].accent);
      hub = { label: "专题深入", href: "../专题深入.html" };
      siblings = {
        kind: "topics",
        items: TOPIC_PAGES.map((t) => ({
          num: t.num,
          title: t.title,
          href: `${t.id}.html`,
          active: t.id === page,
          accent: t.accent,
        })),
      };
    } else if (/(人体|场景|色彩)知识/.test(page)) {
      const fIdx = FOUNDATION_PAGES.findIndex((f) => f.id === page);
      kicker = fIdx >= 0 ? `FOUNDATION · AXIS ${FOUNDATION_PAGES[fIdx].num} / 03` : "FOUNDATION · 基础知识";
      if (h1 && fIdx >= 0) h1.style.setProperty("--hero-accent", FOUNDATION_PAGES[fIdx].accent);
      hub = { label: "基础知识", href: "基础知识.html" };
      siblings = {
        kind: "foundation",
        items: FOUNDATION_PAGES.map((f) => ({
          num: f.num,
          title: f.title,
          href: `${f.id}.html`,
          active: f.id === page,
          accent: f.accent,
        })),
      };
    }

    if (h1) {
      h1.dataset.kicker = kicker;
      const inlineCover = inner.querySelector("img:not(.no-zoom)");
      const mappedCover = PAGE_COVERS[page] ? playerAssetPath(PAGE_COVERS[page]) : "";
      const coverUrl = (inlineCover && inlineCover.src) || mappedCover;
      if (coverUrl) h1.style.setProperty("--hero-img", `url("${coverUrl}")`);

      inner.querySelectorAll(":scope > .article-meta, :scope > .article-siblings").forEach((el) => el.remove());
      const sections = inner.querySelectorAll(":scope > h2, :scope > h1:not(:first-of-type)").length;
      const images = inner.querySelectorAll("img").length;
      const chars = (inner.textContent || "").replace(/\s/g, "").length;
      const minutes = Math.max(1, Math.round(chars / 450));
      const meta = document.createElement("div");
      meta.className = "article-meta";
      [["章节", sections ? String(sections) : ""], ["配图", images ? String(images) : ""], ["阅读", `约 ${minutes} 分钟`]]
        .filter(([, v]) => v && v !== "0")
        .forEach(([k, v]) => {
          const item = document.createElement("span");
          item.className = "article-meta__item";
          const em = document.createElement("em");
          const b = document.createElement("b");
          em.textContent = k;
          b.textContent = v;
          item.append(em, b);
          meta.append(item);
        });
      if (hub) {
        const a = document.createElement("a");
        a.className = "article-meta__hub";
        a.href = hub.href;
        a.textContent = `← 返回 ${hub.label}`;
        meta.append(a);
      }
      h1.after(meta);

      if (siblings && siblings.items.length) {
        const bar = document.createElement("nav");
        bar.className = `article-siblings article-siblings--${siblings.kind}`;
        bar.setAttribute("aria-label", "同板块快速切换");
        siblings.items.forEach((it) => {
          const a = document.createElement("a");
          a.href = it.href;
          if (it.active) a.classList.add("is-active");
          if (it.accent) a.style.setProperty("--sib-accent", it.accent);
          a.innerHTML = `<span>${it.num}</span><strong>${it.title}</strong>`;
          bar.append(a);
        });
        meta.after(bar);
        const activeSib = bar.querySelector(".is-active");
        if (activeSib) {
          requestAnimationFrame(() => activeSib.scrollIntoView({ block: "nearest", inline: "center" }));
        }
      }
    }

    // 1b. Smart section tone badges (warning / principle / check) without touching user markdown
    inner.querySelectorAll(":scope > h2, :scope > h3").forEach((h) => {
      const txt = headingText(h);
      if (/(避坑|注意|常见错误|常见问题|难点|禁忌)/.test(txt)) {
        h.dataset.tone = "warn";
        const next = h.nextElementSibling;
        if (next && (next.tagName === "UL" || next.tagName === "OL")) next.dataset.tone = "warn";
      } else if (/(核心|原则|检查|总结|取舍|要点)/.test(txt)) {
        h.dataset.tone = "key";
        const next = h.nextElementSibling;
        if (next && (next.tagName === "UL" || next.tagName === "OL")) next.dataset.tone = "key";
      }
    });

    // 2. Scroll reveal
    if (window.IntersectionObserver) {
      const sel = ":scope > p, :scope > ul, :scope > ol, :scope > table, :scope > h2, :scope > h3, :scope > h1:not(:first-of-type), " +
        ":scope > blockquote, :scope > .tip-card, :scope > .warning-card, :scope > .note-card, " +
        ":scope > .compare-split, :scope > .step-flow, :scope > div:not(.article-meta)";
      const els = Array.from(inner.querySelectorAll(sel));
      const obs = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            obs.unobserve(e.target);
          }
        });
      }, { rootMargin: "0px 0px -40px 0px" });
      els.forEach((el) => {
        if (!el.classList.contains("reveal-on-scroll")) {
          el.classList.add("reveal-on-scroll");
          obs.observe(el);
        }
      });
    }

    // 3. Lightbox (Medium Zoom) — bind each image once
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

    // 4. Back-to-hub floating button
    if (hub) {
      const btn = document.createElement("a");
      btn.className = "back-to-hub";
      btn.href = hub.href;
      btn.textContent = `返回 ${hub.label}`;
      document.body.appendChild(btn);
      if (h1 && window.IntersectionObserver) {
        new IntersectionObserver(([e]) => { btn.classList.toggle("is-visible", !e.isIntersecting); }, { threshold: 0 }).observe(h1);
      } else {
        btn.classList.add("is-visible");
      }
    }

    // 5. Reading progress + floating table of contents with scroll-spy
    const bar = document.createElement("div");
    bar.className = "read-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);

    const heads = Array.from(inner.querySelectorAll(":scope > h1:not(:first-of-type), :scope > h2, :scope > h3")).filter((h) => h.id);
    const links = [];
    let panel = null;
    if (heads.length >= 2) {
      const dock = document.createElement("nav");
      dock.className = "toc-dock";
      dock.setAttribute("aria-label", "本页目录");
      const toggle = document.createElement("button");
      toggle.className = "toc-dock__toggle";
      toggle.type = "button";
      toggle.setAttribute("aria-expanded", "false");
      toggle.innerHTML = `<span>目录</span><b>${heads.length}</b>`;
      panel = document.createElement("div");
      panel.className = "toc-dock__panel";
      const title = document.createElement("p");
      title.className = "toc-dock__title";
      title.textContent = "ON THIS PAGE";
      const list = document.createElement("ol");
      list.className = "toc-dock__list";
      heads.forEach((h) => {
        const li = document.createElement("li");
        li.className = `toc-dock__item toc-dock__item--${h.tagName.toLowerCase()}`;
        const a = document.createElement("a");
        a.href = `#${h.id}`;
        a.textContent = headingText(h);
        a.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          h.scrollIntoView({ behavior: "smooth", block: "start" });
          history.replaceState(null, "", `#${h.id}`);
          if (!window.matchMedia("(min-width: 100em)").matches) {
            dock.classList.remove("is-open");
            toggle.setAttribute("aria-expanded", "false");
          }
        });
        li.append(a);
        list.append(li);
        links.push(a);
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

    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.transform = `scaleX(${max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0})`;
        if (!links.length) return;
        const line = window.innerHeight * 0.3;
        let cur = 0;
        heads.forEach((h, i) => { if (h.getBoundingClientRect().top <= line) cur = i; });
        links.forEach((a, i) => a.classList.toggle("is-current", i === cur));
        const active = links[cur];
        if (panel && active) {
          const top = active.offsetTop - panel.clientHeight / 2;
          if (Math.abs(panel.scrollTop - top) > panel.clientHeight / 3) panel.scrollTop = top;
        }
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
