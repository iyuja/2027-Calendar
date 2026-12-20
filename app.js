(function () {
  "use strict";
  const fields = { art: "예술", design: "디자인", architecture: "건축", fashion: "패션" };
  const $ = id => document.getElementById(id);
  const grid = $("year-grid");
  const select = $("month");
  const search = $("article-search");
  const status = $("search-status");
  const modes = document.querySelectorAll(".view-btn");
  const weekdays = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  const effects = ["shine", "punch", "lights", "glitch", "spark", "reel", "blink", "slide"];
  const calendar = new Map(DAYS.map(d => [d.id, d]));
  const monthOf = d => d.id.slice(0, 7);
  const months = Array.from(new Set(DAYS.map(monthOf)));
  const dateLabel = d => d.id.slice(5).replace("-", ".");
  const longDate = id => id.replace(/-/g, ".");
  const byDate = (a, b) => b.id.localeCompare(a.id);
  const local = location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const param = new URLSearchParams(location.search).get("preview");
  const preview = local && calendar.has(param) ? param : "";
  const kst = () => new Date(Date.now() + 9 * 3600000).toISOString();
  let current = preview || kst().slice(0, 10);
  let opened = [];
  const currentMonth = () => months.includes(current.slice(0, 7)) ? current.slice(0, 7)
    : current < DAYS[0].id ? months[0] : months[months.length - 1];
  let state = { month: currentMonth(), mode: "banner", article: null };
  let beforeSearch = null;

  const fullMonth = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const monthTitle = key => fullMonth.format(new Date(key + "-01T00:00:00Z")).toUpperCase();
  for (const month of months) select.add(new Option(monthTitle(month), month));

  function clock() {
    const iso = kst();
    const date = preview || iso.slice(0, 10);
    $("clock-year").textContent = date.slice(0, 4);
    $("clock-date").textContent = longDate(date.slice(5));
    $("clock-time").textContent = iso.slice(11, 19);
    $("clock-time").dateTime = date + "T" + iso.slice(11, 19) + "+09:00";
    if (date === current) return;
    const follow = state.month === currentMonth() && !state.article;
    current = date;
    if (follow) state.month = currentMonth();
    render();
  }

  const normalize = value => String(value).normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
  function matches(d, q) {
    if (!q) return true;
    const refs = d.sources || d.resources || [];
    const text = normalize([d.id, longDate(d.id), d.id.replace(/-/g,"/"), d.m + "/" + d.d,
      d.m + "월 " + d.d + "일", d.field, fields[d.field], d.bannerName, d.title, ...d.body,
      ...d.tags, ...(d.keywords || []), d.illustration.caption, d.illustration.credit, ...refs.map(r => r.label)].join(" "));
    return q.split(" ").every(word => word === "ai" ? d.tags.includes("AI") || /\bai\b/.test(text) : text.includes(word));
  }

  function related(d) {
    const score = item => {
      const rank = (d.related || []).indexOf(item.id);
      if (rank >= 0) return 500 - rank - (item.body.some(sentence => d.body.includes(sentence)) ? 10 : 0);
      if (item.sources.some(s => d.sources.some(t => s.url === t.url))) return 90;
      const overlap = d.tags.filter(tag => item.tags.includes(tag)).length;
      return 10 * overlap + (d.field === item.field ? 1 : 0);
    };
    return opened.filter(item => item !== d && score(item) > 0)
      .sort((a, b) => score(b) - score(a) || byDate(a, b)).slice(0, 2);
  }

  function element(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }

  function textButton(label, action) {
    const btn = element("button", "text-link", label);
    btn.type = "button";
    btn.addEventListener("click", action);
    return btn;
  }

  function banner(host, d) {
    const img = element("img");
    img.src = "assets/banners/" + (d.bannerFile || d.id + ".png") + "?v=4";
    img.width = 352;
    img.height = 124;
    img.alt = "";
    img.decoding = "async";
    // Keep each banner's rhythm when moving between calendar and list.
    const beat = d.d * 17 + d.m * 13;
    host.dataset.effect = effects[beat % effects.length];
    host.style.setProperty("--delay", -(beat % 31) * .137 + "s");
    host.style.setProperty("--cycle", (2.9 + beat % 9 * .21) + "s");
    const fx = element("span", "banner-fx");
    fx.setAttribute("aria-hidden", "true");
    if (host.dataset.effect === "reel" || host.dataset.effect === "glitch") {
      fx.style.backgroundImage = 'url("' + img.src + '")';
    }
    host.append(img, fx);
  }

  function article(d) {
    const panel = element("article", "inline-article");
    panel.id = "reading";
    panel.dataset.for = d.id;
    panel.setAttribute("aria-labelledby", "reading-title");
    panel.innerHTML =
      '<header class="titlebar"><strong></strong><button class="tb-btn" type="button" data-close aria-label="Close article">×</button></header>' +
      '<div class="article-body-wrap"><p class="article-meta"></p>' +
      '<h2 id="reading-title" lang="ko" tabindex="-1"></h2><figure lang="ko" class="article-figure"></figure><div class="article-copy"></div>' +
      '<div class="article-actions"><button class="win-btn" type="button" data-close>CLOSE</button></div></div>';
    panel.querySelector(".titlebar strong").textContent = "ARTICLE";
    const { file, caption, credit, url } = d.illustration;
    const photo = element("img", "article-hero");
    photo.src = "assets/articles/" + file;
    photo.alt = caption;
    photo.decoding = "async";
    panel.querySelector("figure").append(photo);
    const legend = element("span", "image-credit", "Image　");
    if (url && /^https:\/\//i.test(url)) {
      const link = element("a", "", credit);
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      legend.append(link);
    } else {
      legend.append(credit);
    }
    const meta = panel.querySelector(".article-meta");
    meta.textContent = longDate(d.id) + "  ·  " + d.field.toUpperCase();
    for (const tag of d.tags) {
      const tagButton = textButton(tag, () => {
        search.value = tag;
        applySearch();
        search.focus({ preventScroll: true });
        search.scrollIntoView({ block: "center" });
      });
      tagButton.lang = "ko";
      meta.append("  ·  ", tagButton);
    }
    panel.querySelector("#reading-title").textContent = d.title;
    const copy = panel.querySelector(".article-copy");
    const summary = element("p", "article-summary");
    summary.lang = "ko";
    for (const sentence of d.body) summary.append(element("span", "", sentence), " ");
    copy.append(summary);
    const sameSource = d.sources.length === 1 && url === d.sources[0].url && d.sources[0].label.includes(credit);
    const links = element("p", "references", sameSource ? "Source & image　" : d.sources.length === 1 ? "Source　" : "Sources　");
    (d.sources || d.resources || []).forEach((ref, i) => {
      if (!/^https?:\/\//i.test(ref.url)) return;
      const a = element("a", "", ref.label);
      a.href = ref.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      if (i) links.append(" / ");
      links.append(a);
    });
    if (!sameSource) links.append(legend);
    copy.append(links);
    const recommendations = related(d);
    if (recommendations.length) {
      const more = element("nav", "related");
      const label = element("span", "related-label", "Read next");
      label.id = "read-next-label";
      more.setAttribute("aria-labelledby", label.id);
      more.append(label);
      for (const item of recommendations) {
        const relatedLink = textButton("", () => goTo(item.id));
        const details = element("span", "related-meta", longDate(item.id) + " · ");
        details.append(element("strong", "", item.field.toUpperCase()));
        const title = element("span", "related-title", item.title);
        title.lang = "ko";
        relatedLink.append(details, title);
        more.append(relatedLink);
      }
      copy.append(more);
    }
    return panel;
  }

  function entry(d, list) {
    const button = element("button", list ? "list-row" : "day-cell");
    button.type = "button";
    button.dataset.id = d.id;
    const face = list ? null : element("span", "day-face");
    if (face) {
      button.append(face, element("span", "day-number", d.id.slice(-2)));
      button.title = longDate(d.id) + " · " + (d.id > current ? "Coming soon" : d.field.toUpperCase());
    }
    if (d.id > current) {
      button.classList.add("is-waiting");
      button.disabled = true;
      button.setAttribute("aria-label", longDate(d.id) + " Coming soon");
      if (face) face.append(element("span", "wait-date", dateLabel(d)));
      return button;
    }
    button.classList.add("is-open");
    if (d.id === current) button.classList.add("is-today");
    button.classList.toggle("is-expanded", state.article === d.id);
    button.setAttribute("aria-expanded", String(state.article === d.id));
    button.setAttribute("aria-label", list ? longDate(d.id) + " · " + d.title : button.title);
    if (list) {
      const headline = element("span", "list-title", d.title);
      headline.lang = "ko";
      button.append(element("span", "list-date", dateLabel(d)), headline,
        element("span", "list-field", d.field.toUpperCase()));
    } else banner(face, d);
    return button;
  }

  function render() {
    const list = state.mode === "list";
    const q = normalize(search.value);
    opened = DAYS.filter(d => d.id <= current);
    const visible = list ? opened.filter(d => matches(d, q)).reverse()
                         : DAYS.filter(d => monthOf(d) === state.month);
    $("opened-count").textContent = opened.length;
    $("waiting-count").textContent = DAYS.length - opened.length;
    const active = calendar.get(current);
    const notice = active ? "A new article opens at midnight in Seoul." :
      opened.length ? "All articles are open." : "First article opens on " + longDate(DAYS[0].id) + " (KST)";
    $("release-note").textContent = (preview ? "PREVIEW · " + longDate(current) + "　" : "") + notice;
    select.value = state.month;
    $("month-nav").hidden = list;
    $("month-label").textContent = monthTitle(state.month);
    $("prev-month").disabled = select.selectedIndex <= 0;
    $("next-month").disabled = select.selectedIndex === months.length - 1;
    for (const btn of modes) {
      const selected = btn.dataset.view === state.mode;
      btn.classList.toggle("is-active", selected);
      btn.setAttribute("aria-pressed", String(selected));
    }
    status.hidden = !q && visible.length > 0;
    status.textContent = status.hidden ? "" : visible.length ? visible.length + " MATCH" + (visible.length === 1 ? "" : "ES")
      : q ? "NO MATCHING ARTICLES" : "NO ARTICLES OPEN YET";
    grid.classList.toggle("is-list", list);
    grid.setAttribute("aria-label", list ? "Published articles" : longDate(state.month) + " banner calendar");
    const fragment = document.createDocumentFragment();
    if (list) {
      visible.forEach((d, i) => {
        if (!i || monthOf(visible[i-1]) !== monthOf(d)) {
          fragment.append(element("h2", "list-month", monthTitle(monthOf(d))));
        }
        fragment.append(entry(d, true));
        if (state.article === d.id) fragment.append(article(d));
      });
    } else {
      for (const name of weekdays) fragment.append(element("span", "weekday", name));
      const first = new Date(state.month + "-01T00:00:00Z").getUTCDay();
      for (let start = -first; start < visible.length; start += weekdays.length) {
        let selected;
        for (let col = 0; col < weekdays.length; col++) {
          const d = visible[start + col];
          if (!d) {
            const pad = element("span", "day-pad");
            pad.setAttribute("aria-hidden", "true");
            fragment.append(pad);
          } else {
            fragment.append(entry(d, false));
            if (d.id === state.article) selected = d;
          }
        }
        if (selected) fragment.append(article(selected));
      }
    }
    grid.replaceChildren(fragment);
  }

  function showArticle() {
    render();
    const reading = $("reading");
    if (!reading) return;
    $("reading-title").focus({ preventScroll: true });
    reading.scrollIntoView({ block: "nearest" });
    if (reading.getBoundingClientRect().top < 0) reading.scrollIntoView({ block: "start" });
  }

  function resetSearch() {
    beforeSearch = null;
    search.value = "";
  }

  function goTo(id) {
    if (!calendar.has(id) || id > current) return;
    resetSearch();
    state = { mode: "banner", month: id.slice(0,7), article: id };
    showArticle();
  }

  function closeArticle() {
    const previous = state.article;
    state.article = null;
    render();
    const button = grid.querySelector('[data-id="' + previous + '"]');
    if (button) button.focus();
  }

  function applySearch() {
    if (normalize(search.value)) {
      if (!beforeSearch) beforeSearch = { state: { ...state }, y: window.scrollY };
      state.mode = "list";
      state.article = null;
      render();
    } else if (beforeSearch) {
      const saved = beforeSearch;
      resetSearch();
      state = saved.state;
      render();
      window.scrollTo(0, saved.y);
    }
  }

  function showMonth(month) {
    if (!months.includes(month)) return;
    resetSearch();
    state = { month, mode: "banner", article: null };
    render();
  }
  select.addEventListener("change", () => showMonth(select.value));
  $("prev-month").addEventListener("click", () => showMonth(months[select.selectedIndex - 1]));
  $("next-month").addEventListener("click", () => showMonth(months[select.selectedIndex + 1]));
  modes.forEach(btn => btn.addEventListener("click", () => {
    if (btn.dataset.view === state.mode) return;
    if (btn.dataset.view === "banner" && beforeSearch && !state.article) {
      state = beforeSearch.state;
    }
    resetSearch();
    state.mode = btn.dataset.view;
    if (state.article) state.month = state.article.slice(0, 7);
    showArticle();
  }));
  search.addEventListener("input", applySearch);
  grid.addEventListener("click", event => {
    if (event.target.closest("[data-close]")) return closeArticle();
    const trigger = event.target.closest("button[data-id]");
    if (!trigger || trigger.disabled) return;
    if (state.article === trigger.dataset.id) return closeArticle();
    state.article = trigger.dataset.id;
    state.month = state.article.slice(0, 7);
    showArticle();
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || event.isComposing || event.target === select || event.target.closest(".captcha")) return;
    if (state.article) {
      event.preventDefault();
      closeArticle();
    } else if (beforeSearch) {
      event.preventDefault();
      search.value = "";
      applySearch();
    }
  });

  const motion = $("motion-toggle");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const motionKey = "v1c3-motion";
  function syncMotion() {
    let enabled = !reduce.matches;
    try { enabled = enabled && localStorage.getItem(motionKey) !== "off"; } catch {}
    setMotion(enabled);
  }
  function setMotion(enabled) {
    document.documentElement.classList.toggle("motion-on", enabled);
    motion.setAttribute("aria-pressed", String(enabled));
    motion.textContent = enabled ? "MOTION ON" : "MOTION OFF";
    motion.title = enabled ? "Turn motion off" : "Turn motion on";
  }
  motion.addEventListener("click", () => {
    const enabled = motion.getAttribute("aria-pressed") !== "true";
    try { localStorage.setItem(motionKey, enabled ? "on" : "off"); } catch {}
    setMotion(enabled);
  });
  reduce.addEventListener("change", syncMotion);
  syncMotion();

  clock();
  render();
  setInterval(clock, 1000);
  document.addEventListener("visibilitychange", clock);
})();
