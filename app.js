(function () {
  const YEAR = 2026;
  const FIELD_LABEL = { art: "ART", fashion: "FASHION", design: "DESIGN", architecture: "ARCHITECTURE" };

  const grid = document.getElementById("year-grid");
  const openedCount = document.getElementById("opened-count");
  const waitingCount = document.getElementById("waiting-count");
  const searchInput = document.getElementById("article-search");
  const searchStatus = document.getElementById("search-status");
  const viewButtons = document.querySelectorAll(".view-btn");
  let expandedId = null;
  let viewMode = "banner";
  let searchQuery = "";

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function todayParts() {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
      stamp: now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate()
    };
  }

  function dayStamp(day) {
    return YEAR * 10000 + day.m * 100 + day.d;
  }

  function isActivated(day, today) {
    if (today.year > YEAR) return true;
    if (today.year < YEAR) return false;
    return dayStamp(day) <= today.stamp;
  }

  function formatWaitDate(day) {
    return pad(day.m) + "." + pad(day.d);
  }

  function fieldLabel(day) {
    return FIELD_LABEL[day.field] || String(day.field || "").toUpperCase();
  }

  const PHOTO_BANNER_LAST = "12-31";

  function hasPhotoBanner(day) {
    return day.id <= PHOTO_BANNER_LAST;
  }

  function paintInto(host, day, large) {
    host.innerHTML = "";
    if (hasPhotoBanner(day)) {
      const img = document.createElement("img");
      img.src = "assets/banners/" + day.id + ".png?v=2";
      img.alt = "";
      img.decoding = "async";
      host.appendChild(img);
      return;
    }
    const canvas = document.createElement("canvas");
    BannerArt.paintBanner(canvas, day, large);
    host.appendChild(canvas);
  }

  function updateClock() {
    const now = new Date();
    document.getElementById("clock-year").textContent = String(now.getFullYear());
    document.getElementById("clock-date").textContent = pad(now.getMonth() + 1) + "." + pad(now.getDate());
    document.getElementById("clock-time").textContent =
      pad(now.getHours()) + ":" + pad(now.getMinutes()) + ":" + pad(now.getSeconds());
  }

  function normalize(text) {
    return String(text || "").toLowerCase().replace(/\s+/g, " ").trim();
  }

  function matchesSearch(day, activated) {
    const query = normalize(searchQuery);
    if (!query) return true;
    const dateBits = [
      formatWaitDate(day),
      pad(day.m) + "-" + pad(day.d),
      day.id,
      String(day.m) + "/" + String(day.d)
    ].join(" ");
    if (normalize(dateBits).indexOf(query) !== -1) return true;
    if (!activated) return false;
    const haystack = [
      day.title,
      day.dek,
      fieldLabel(day),
      day.field,
      (day.body || []).join(" ")
    ].join(" ");
    return normalize(haystack).indexOf(query) !== -1;
  }

  function makeArticle(day) {
    const article = document.createElement("article");
    article.className = "inline-article";
    article.dataset.for = day.id;
    article.innerHTML =
      '<header class="titlebar">' +
        '<h2>' + pad(day.m) + "." + pad(day.d) + " ARTICLE</h2>" +
        '<button class="tb-btn" type="button" data-close aria-label="Close">×</button>' +
      "</header>" +
      '<div class="article-body-wrap">' +
        '<div class="article-banner"></div>' +
        '<p class="article-meta">' + YEAR + "." + pad(day.m) + "." + pad(day.d) + "  ·  " + fieldLabel(day) + "</p>" +
        "<h3></h3>" +
        '<p class="article-dek"></p>' +
        '<div class="article-copy"></div>' +
        '<div class="article-actions"><button class="win-btn" type="button" data-close>CLOSE</button></div>' +
      "</div>";

    article.querySelector("h3").textContent = day.title;
    article.querySelector(".article-dek").textContent = day.dek;
    article.querySelector(".article-copy").innerHTML = day.body.map(function (p) {
      return "<p>" + p + "</p>";
    }).join("");
    paintInto(article.querySelector(".article-banner"), day, true);
    return article;
  }

  function closeArticle() {
    expandedId = null;
    render();
  }

  function toggleArticle(day) {
    expandedId = expandedId === day.id ? null : day.id;
    render();
    if (expandedId) {
      const panel = grid.querySelector('.inline-article[data-for="' + day.id + '"]');
      if (panel) panel.scrollIntoView({ block: "nearest" });
    }
  }

  function columnCount() {
    if (viewMode === "list") return 1;
    const tracks = getComputedStyle(grid).gridTemplateColumns.split(" ").filter(Boolean);
    return tracks.length || 3;
  }

  function makeBannerCell(day, today, activated) {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "day-cell";
    cell.dataset.id = day.id;

    if (activated) {
      cell.classList.add("is-open");
      cell.setAttribute("aria-label", formatWaitDate(day) + " banner, " + day.title);
      paintInto(cell, day, false);
      cell.addEventListener("click", function () {
        toggleArticle(day);
      });
      if (today.year === YEAR && today.month === day.m && today.day === day.d) {
        cell.classList.add("is-today");
      }
      if (expandedId === day.id) cell.classList.add("is-expanded");
    } else {
      cell.classList.add("is-waiting");
      cell.disabled = true;
      cell.setAttribute("aria-label", formatWaitDate(day) + ", not yet active");
      const date = document.createElement("span");
      date.className = "wait-date";
      date.textContent = formatWaitDate(day);
      cell.appendChild(date);
    }
    return cell;
  }

  function makeListRow(day, today, activated) {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "list-row";
    row.dataset.id = day.id;

    const date = document.createElement("span");
    date.className = "list-date";
    date.textContent = formatWaitDate(day);

    const title = document.createElement("span");
    title.className = "list-title";

    const field = document.createElement("span");
    field.className = "list-field";

    if (activated) {
      row.classList.add("is-open");
      title.textContent = day.title;
      field.textContent = fieldLabel(day);
      row.setAttribute("aria-label", formatWaitDate(day) + " article, " + day.title);
      row.addEventListener("click", function () {
        toggleArticle(day);
      });
      if (today.year === YEAR && today.month === day.m && today.day === day.d) {
        row.classList.add("is-today");
      }
      if (expandedId === day.id) row.classList.add("is-expanded");
    } else {
      row.classList.add("is-waiting");
      row.disabled = true;
      title.textContent = formatWaitDate(day);
      field.textContent = "WAIT";
      row.setAttribute("aria-label", formatWaitDate(day) + ", not yet active");
    }

    row.appendChild(date);
    row.appendChild(title);
    row.appendChild(field);
    return row;
  }

  function setViewMode(next) {
    viewMode = next === "list" ? "list" : "banner";
    viewButtons.forEach(function (button) {
      const active = button.dataset.view === viewMode;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });
    render();
  }

  function render() {
    const today = todayParts();
    let opened = 0;
    let waiting = 0;
    const visible = [];

    DAYS.forEach(function (day) {
      const activated = isActivated(day, today);
      if (activated) opened += 1;
      else waiting += 1;
      if (matchesSearch(day, activated)) visible.push({ day: day, activated: activated });
    });

    grid.innerHTML = "";
    grid.classList.toggle("is-list", viewMode === "list");
    const cols = columnCount();

    visible.forEach(function (item, index) {
      const cell = viewMode === "list"
        ? makeListRow(item.day, today, item.activated)
        : makeBannerCell(item.day, today, item.activated);
      grid.appendChild(cell);

      const endOfRow = (index + 1) % cols === 0 || index === visible.length - 1;
      if (expandedId && endOfRow) {
        const rowStart = index - (index % cols);
        for (let i = rowStart; i <= index; i += 1) {
          if (visible[i].day.id === expandedId) {
            grid.appendChild(makeArticle(visible[i].day));
            break;
          }
        }
      }
    });

    openedCount.textContent = String(opened);
    waitingCount.textContent = String(waiting);

    if (normalize(searchQuery)) {
      searchStatus.hidden = false;
      searchStatus.textContent = visible.length
        ? visible.length + " MATCH" + (visible.length === 1 ? "" : "ES")
        : "NO MATCHING ARTICLES";
    } else {
      searchStatus.hidden = true;
      searchStatus.textContent = "";
    }
  }

  grid.addEventListener("click", function (event) {
    if (event.target.hasAttribute("data-close")) closeArticle();
  });

  viewButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      setViewMode(button.dataset.view);
    });
  });

  searchInput.addEventListener("input", function () {
    searchQuery = searchInput.value;
    if (expandedId) {
      const today = todayParts();
      const openDay = DAYS.find(function (day) { return day.id === expandedId; });
      if (!openDay || !matchesSearch(openDay, isActivated(openDay, today))) expandedId = null;
    }
    render();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && expandedId) closeArticle();
  });

  const v1c3Video = document.querySelector(".v1c3-banner video");
  if (v1c3Video) {
    const startV1c3 = function () {
      v1c3Video.muted = true;
      v1c3Video.defaultMuted = true;
      const playPromise = v1c3Video.play();
      if (playPromise && typeof playPromise.catch === "function") playPromise.catch(function () {});
    };
    startV1c3();
    v1c3Video.addEventListener("loadeddata", startV1c3);
    v1c3Video.addEventListener("canplay", startV1c3);
    v1c3Video.addEventListener("pause", function () {
      if (!document.hidden) startV1c3();
    });
    setInterval(function () {
      if (v1c3Video.paused && !document.hidden) startV1c3();
    }, 800);
  }

  updateClock();
  setInterval(updateClock, 1000);
  render();
  setInterval(function () {
    if (!expandedId) render();
  }, 60 * 1000);
})();
