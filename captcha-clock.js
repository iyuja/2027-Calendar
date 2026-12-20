// Live KST and user lettering share one panel. The typed text never leaves the browser.
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const clock = $("clock-time");
  const canvas = $("captcha-canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx || !clock.dateTime) return;
  const panel = canvas.closest(".captcha");
  const form = $("captcha-form");
  const input = $("captcha-input");
  const status = $("captcha-status");
  const toggle = $("captcha-toggle");
  const maker = $("type-canvas");
  const clear = $("captcha-clear");
  const liveButton = $("live-clock");
  const alpha = $("alpha");
  const options = $("captcha-presets");
  const drawer = $("preset-toggle");
  const audio = $("captcha-audio");
  const { presets, print } = captchaType;
  let preset = 0, seed = Math.random() * 2**32, text = "", pending = 0;
  const liveTime = () => clock.dateTime.slice(0, 19).replace("T", " ");
  let stamp = liveTime();
  const ink = document.createElement("canvas");
  const pen = ink.getContext("2d", { willReadFrequently: true });
  if (!pen) return;
  const family = getComputedStyle(canvas).fontFamily;
  const fonts = ["500", "700", "900", "italic 700"].map(weight => weight + " 100px " + family);
  const between = (a, b) => a + (b - a) * Math.random();
  function newStyle() {
    return {
      letters: Array.from({length: 19}, () => ({
        font: fonts[Math.floor(Math.random() * fonts.length)],
        lean: between(-.26, .26), angle: between(-.34, .34),
        width: between(.82, 1.17), height: between(.82, 1.07),
        lift: between(-.12, .12), outline: Math.random() < .25
      })),
      strokes: Array.from({length: 8}, (_, i) => ({
        x: (i + Math.random()) / 9, y: between(-.25, .25),
        end: between(-.3, .3), bend: between(-.8, .8),
        length: between(1.7, 4.1), weight: between(.025, .056)
      })),
      flecks: Array.from({length: 660}, () => [Math.random(), Math.random(), Math.random()]),
      phase: Math.random() * 6.28, twist: Math.random() * 6.28,
      ripple: between(1.95, 3.3), sway: between(3.5, 5.4)
    };
  }
  let style = newStyle();
  let start = -Infinity, frame = 0;
  let source, output, pixels, dx, dy, unit, pitch;
  const motionOn = () => document.documentElement.classList.contains("motion-on");

  // Lay out the original glyphs in a separate buffer. A clock tick changes
  // the digits but leaves the rest of the print and all its bends in place.
  function typeset(w, h) {
    const rows = w < 490 ? stamp.split(" ") : [stamp];
    const line = h / rows.length;
    const step = ch => ch === " " ? .69 : /[-:]/.test(ch) ? .48 : 1;
    pitch = w / (rows.length > 1 ? 9.7 : 17.55);
    unit = Math.min(pitch * 1.05, line * .55);
    pen.clearRect(0, 0, w, h);
    pen.fillStyle = pen.strokeStyle = getComputedStyle(canvas).color;
    pen.textAlign = "center";
    pen.lineJoin = "round";
    rows.forEach((text, row) => {
      const y = (row + .5) * line;
      let x = (w - [...text].reduce((sum, ch) => sum + step(ch) * pitch, 0)) / 2;
      [...text].forEach((ch, i) => {
        const advance = pitch * step(ch);
        const center = x + advance / 2;
        x += advance;
        if (ch === " ") return;
        const letter = style.letters[i + row * 11];
        const separator = /[-:]/.test(ch);
        pen.font = letter.font;
        const m = pen.measureText(ch);
        const size = unit * letter.height;
        const a = separator ? .5 : 1;
        const sy = size / (separator ? 81 : m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
        const sx = Math.min(sy * letter.width, advance * .9 / m.width);
        const base = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * .5;
        pen.save();
        pen.translate(center, y + letter.lift * unit * a);
        pen.rotate(letter.angle * a);
        pen.transform(sx, 0, letter.lean * sy * a, sy, 0, 0);
        if (letter.outline && !separator && ch !== "1") {
          pen.lineWidth = Math.max(4, 1.4 / sy);
          pen.strokeText(ch, 0, base);
        } else {
          pen.fillText(ch, 0, base);
        }
        pen.restore();
      });
      // Break up the baseline with short, uneven pen strokes.
      for (const [i, s] of style.strokes.entries()) {
        if (rows.length > 1 && (i % 2 !== row || i > 5)) continue;
        const x0 = s.x * w, length = pitch * s.length;
        pen.beginPath();
        pen.moveTo(x0, y + s.y * unit);
        pen.bezierCurveTo(x0 + length * .25, y + s.bend * unit,
          x0 + length * .65, y - s.bend * unit, x0 + length, y + s.end * unit);
        pen.lineWidth = Math.max(.65, s.weight * unit);
        pen.stroke();
      }
    });
    for (const [x, y, n] of style.flecks.slice(0, Math.round(w * .63))) {
      const size = Math.max(.7, unit * .047 * n);
      if (n > .54) pen.clearRect(x * w, y * h, size, size);
      else pen.fillRect(x * w, y * h, size * 1.7, size);
    }
    source = new Uint32Array(pen.getImageData(0, 0, ink.width, ink.height).data.buffer);
  }

  // Bend the ink itself along two axes. No frame-by-frame randomisation.
  function warp(now) {
    const w = ink.width, h = ink.height;
    const t = text || !motionOn() ? 1 : Math.min(1, Math.max(0, (now - start) / 720));
    const wave = (1 - t) ** 2;
    const drift = wave * 6;
    const {phase, twist, ripple, sway} = style;
    for (let y = 0; y < h; y++) {
      const z = y / unit;
      dx[y] = Math.round(unit * ((.123 + wave * .14) * Math.sin(z * sway + twist + drift)
                           + .029 * Math.sin(z * 10 + phase)));
    }
    for (let x = 0; x < w; x++) {
      const z = x / pitch;
      dy[x] = Math.round(unit * ((.162 + wave * .17) * Math.sin(z * ripple + phase - drift)
                           + .044 * Math.sin(z * 5.6 + twist)));
    }
    for (let y = 0, k = 0; y < h; y++) {
      for (let x = 0; x < w; x++, k++) {
        const u = x + dx[y], v = y + dy[x];
        pixels[k] = u >= 0 && u < w && v >= 0 && v < h ? source[v * w + u] : 0;
      }
    }
    ctx.putImageData(output, 0, 0);
    if (t < 1 && !form.hidden && !document.hidden) frame = requestAnimationFrame(warp);
  }

  function draw() {
    cancelAnimationFrame(frame);
    if (text || preset || form.hidden || document.hidden || !canvas.clientWidth) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    // Supersampling keeps the fine curves intact even on non-Retina screens.
    const ratio = 2;
    const width = Math.round(w * ratio), height = Math.round(h * ratio);
    if (!output || canvas.width !== width || canvas.height !== height) {
      canvas.width = ink.width = width;
      canvas.height = ink.height = height;
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      output = ctx.createImageData(width, height);
      pixels = new Uint32Array(output.data.buffer);
      dx = new Int32Array(height);
      dy = new Int32Array(width);
    }
    typeset(w, h);
    pitch *= ratio;
    unit *= ratio;
    warp(performance.now());
    canvas.setAttribute("aria-label", "Seoul time " + stamp);
  }

  function sync() {
    if (text || form.hidden || document.hidden) return;
    canvas.hidden = preset !== 0;
    maker.hidden = !canvas.hidden;
    stamp = liveTime();
    $("clock-mode").textContent = "KST LIVE";
    if (preset) {
      cancelAnimationFrame(frame);
      print(maker, stamp, preset, seed, {clock:true, narrow:maker.clientWidth<490});
    } else draw();
  }

  function showOptions(open) {
    options.hidden = !open;
    drawer.setAttribute("aria-expanded",String(open));
  }

  function renderType() {
    cancelAnimationFrame(pending);
    pending = 0;
    if (!text) return;
    print(maker, text, preset, seed);
    $("clock-mode").textContent = presets[preset].toUpperCase();
  }

  function update() {
    const previous = text;
    text = input.value.trim().normalize("NFC");
    status.textContent = "";
    clear.hidden = !input.value;
    liveButton.disabled = !input.value;
    canvas.hidden = !!text;
    maker.hidden = !text;
    audio.title = text ? "Hear your text" : "Hear the date and time";
    audio.setAttribute("aria-label",audio.title);
    if (!text) {
      if (previous) showOptions(false);
      sync();
      return;
    }
    cancelAnimationFrame(frame);
    if (!previous) showOptions(true);
    // Coalesce input events during IME composition, but never change the input itself.
    if (!pending) pending = requestAnimationFrame(renderType);
  }

  for (const [i,name] of presets.entries()) {
    const button = document.createElement("button");
    button.className = "win-btn";
    button.type = "button";
    button.title = name;
    button.setAttribute("aria-label",name);
    button.setAttribute("aria-pressed",String(i===preset));

    const preview = document.createElement("canvas");
    preview.setAttribute("aria-hidden","true");
    button.append(preview, name.toUpperCase());
    print(preview, "V1C3", i, 470+i, {sample:true});
    button.addEventListener("click",()=>{
      options.children[preset].setAttribute("aria-pressed","false");
      preset=i;
      button.setAttribute("aria-pressed","true");
      if (!text) sync();
      else renderType();
    });
    options.append(button);
  }
  drawer.addEventListener("click",()=>showOptions(options.hidden));
  alpha.addEventListener("change",()=>{
    panel.querySelector(".captcha-picture").classList.toggle("show-alpha",alpha.checked);
  });
  input.addEventListener("input",update);
  function restore(refocus = true) {
    input.value = "";
    update();
    showOptions(false);
    if (refocus) input.focus({preventScroll:true});
  }
  clear.addEventListener("click", () => restore());
  liveButton.addEventListener("click", () => restore(false));
  panel.addEventListener("keydown",event=>{
    if (event.key==="Escape" && !event.isComposing) {
      if (input.value) restore();
      else showOptions(false);
    }
  });
  $("captcha-refresh").addEventListener("click",()=>{
    status.textContent = "";
    seed = Math.random() * 2**32;
    if (text) {
      renderType();
    } else {
      style = newStyle();
      start = motionOn() ? performance.now() : -Infinity;
      sync();
    }
  });
  audio.addEventListener("click",()=>{
    const value = text || stamp;
    const fallback = () => { if (value === (text || stamp)) status.textContent = value; };
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return fallback();
    const spoken = text || value.replace(/\D/g, "").split("").join(", ");
    const speech = new SpeechSynthesisUtterance(spoken);
    speech.lang = /[가-힣]/.test(value) ? "ko-KR" : "en-US";
    speech.rate = .85;
    speech.onerror = fallback;
    speechSynthesis.cancel();
    speechSynthesis.speak(speech);
  });

  $("save-png").addEventListener("click",()=>{
    if (pending) renderType();
    const source = canvas.hidden ? maker : canvas;
    const out = document.createElement("canvas");
    out.width=source.width;
    out.height=source.height;
    const brush=out.getContext("2d");
    if (!alpha.checked) {
      brush.fillStyle = "#000";
      brush.fillRect(0,0,out.width,out.height);
    }
    brush.drawImage(source,0,0);
    const a=document.createElement("a");
    const label = text ? presets[preset].toLowerCase() : "kst";
    a.download = "V1C3-" + label + "-" + liveTime().replace(/\D/g,"") + ".png";
    out.toBlob(blob=>{
      if (!blob) { status.textContent="PNG unavailable. Please try again."; return; }
      const url=URL.createObjectURL(blob);
      a.href=url;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
    },"image/png");
  });
  toggle.addEventListener("click", () => {
    form.hidden = !form.hidden;
    toggle.textContent = form.hidden ? "+" : "−";
    toggle.setAttribute("aria-expanded", String(!form.hidden));
    toggle.setAttribute("aria-label", form.hidden ? "Expand the V1C3 clock" : "Collapse the V1C3 clock");
    if (!form.hidden) sync();
  });
  new MutationObserver(sync).observe(clock, {attributes:true, attributeFilter:["datetime"]});
  new ResizeObserver(sync).observe(panel.querySelector(".captcha-picture"));
  document.addEventListener("visibilitychange", sync);
  panel.hidden = false;
  if (motionOn()) start = performance.now();
  update();
})();
