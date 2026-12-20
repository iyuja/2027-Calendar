(function (global) {
  function hashSeed(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i += 1) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function rng(seed) {
    let s = seed || 1;
    return function next() {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function pick(rand, list) {
    return list[Math.floor(rand() * list.length)];
  }

  function fill(ctx, color, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
  }

  function grad(ctx, w, h, a, b, vertical) {
    const g = vertical ? ctx.createLinearGradient(0, 0, 0, h) : ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  function noise(ctx, w, h, rand, alpha) {
    ctx.fillStyle = "rgba(255,255,255," + alpha + ")";
    for (let i = 0; i < 90; i += 1) ctx.fillRect(rand() * w, rand() * h, 1, 1);
  }

  function strokeText(ctx, text, x, y, fill, stroke, size, font) {
    ctx.font = "700 " + size + "px " + font;
    ctx.lineWidth = Math.max(2, size / 8);
    ctx.strokeStyle = stroke;
    ctx.fillStyle = fill;
    ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
  }

  function metalText(ctx, text, x, y, size) {
    const g = ctx.createLinearGradient(0, y - size, 0, y + 4);
    g.addColorStop(0, "#fff7c2");
    g.addColorStop(0.45, "#f0c14a");
    g.addColorStop(0.55, "#8a5a00");
    g.addColorStop(1, "#ffe9a0");
    ctx.font = "700 " + size + "px Impact, Haettenschweiler, sans-serif";
    ctx.fillStyle = "#000";
    ctx.fillText(text, x + 2, y + 2);
    ctx.fillStyle = g;
    ctx.fillText(text, x, y);
  }

  function clipText(text, n) {
    return text.length > n ? text.slice(0, n - 1) + "…" : text;
  }

  function bannerLine(day) {
    return String(day.field || "art").toUpperCase() + " / " + day.banner.word;
  }

  function drawFace(ctx, x, y, s, skin, hair, mood) {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.ellipse(x, y - s * 0.08, s * 0.62, s * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(x, y, s * 0.48, s * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.ellipse(x - s * 0.16, y - s * 0.06, s * 0.12, s * 0.08, 0, 0, Math.PI * 2);
    ctx.ellipse(x + s * 0.16, y - s * 0.06, s * 0.12, s * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1a1a1a";
    ctx.beginPath();
    ctx.arc(x - s * 0.14, y - s * 0.05, s * 0.05, 0, Math.PI * 2);
    ctx.arc(x + s * 0.18, y - s * 0.05, s * 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#7a3b2e";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (mood > 0.5) ctx.arc(x, y + s * 0.16, s * 0.16, 0.15, Math.PI - 0.15);
    else ctx.arc(x, y + s * 0.28, s * 0.14, Math.PI + 0.2, -0.2);
    ctx.stroke();
  }

  function drawAnimal(ctx, kind, x, y, s, rand) {
    if (kind === "panda") {
      ctx.fillStyle = "#f4f4f4";
      ctx.beginPath();
      ctx.ellipse(x, y, s * 0.7, s * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#111";
      ctx.beginPath();
      ctx.arc(x - s * 0.38, y - s * 0.38, s * 0.22, 0, Math.PI * 2);
      ctx.arc(x + s * 0.38, y - s * 0.38, s * 0.22, 0, Math.PI * 2);
      ctx.ellipse(x - s * 0.22, y - s * 0.05, s * 0.16, s * 0.2, 0, 0, Math.PI * 2);
      ctx.ellipse(x + s * 0.22, y - s * 0.05, s * 0.16, s * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === "cat") {
      ctx.fillStyle = pick(rand, ["#d9a066", "#888", "#222", "#f2d2a2"]);
      ctx.beginPath();
      ctx.ellipse(x, y, s * 0.62, s * 0.5, 0, 0, Math.PI * 2);
      ctx.moveTo(x - s * 0.4, y - s * 0.2);
      ctx.lineTo(x - s * 0.55, y - s * 0.7);
      ctx.lineTo(x - s * 0.1, y - s * 0.35);
      ctx.moveTo(x + s * 0.4, y - s * 0.2);
      ctx.lineTo(x + s * 0.55, y - s * 0.7);
      ctx.lineTo(x + s * 0.1, y - s * 0.35);
      ctx.fill();
      ctx.fillStyle = "#9cff57";
      ctx.beginPath();
      ctx.ellipse(x - s * 0.18, y - s * 0.04, s * 0.1, s * 0.14, 0, 0, Math.PI * 2);
      ctx.ellipse(x + s * 0.18, y - s * 0.04, s * 0.1, s * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = pick(rand, ["#c48a4a", "#eee", "#333"]);
      ctx.beginPath();
      ctx.ellipse(x, y + s * 0.1, s * 0.7, s * 0.42, 0, 0, Math.PI * 2);
      ctx.ellipse(x + s * 0.45, y - s * 0.1, s * 0.32, s * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#111";
      ctx.beginPath();
      ctx.arc(x + s * 0.55, y - s * 0.12, s * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGlobe(ctx, x, y, r) {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, "#9fe7ff");
    g.addColorStop(0.5, "#2f7dff");
    g.addColorStop(1, "#062a6b");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 1;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.ellipse(x, y, r * 0.95, r * (0.25 + Math.abs(i) * 0.18), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "#3cb44a";
    ctx.beginPath();
    ctx.ellipse(x - r * 0.15, y - r * 0.05, r * 0.28, r * 0.18, 0.4, 0, Math.PI * 2);
    ctx.ellipse(x + r * 0.25, y + r * 0.15, r * 0.2, r * 0.14, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  const STYLES = [
    function metallic(ctx, w, h, day, rand) {
      grad(ctx, w, h, "#1a1a1a", "#4a4a4a", true);
      metalText(ctx, clipText(day.banner.word, 10), 10, h * 0.62, Math.min(28, h * 0.48));
      ctx.fillStyle = "#ffef9a";
      ctx.font = "11px Times New Roman, serif";
      ctx.fillText(clipText(bannerLine(day), 16), 10, h * 0.88);
    },
    function splitEyes(ctx, w, h, day, rand) {
      fill(ctx, "#f3f0e6", w, h);
      ctx.fillStyle = "#111";
      ctx.fillRect(0, 0, w * 0.38, h);
      drawFace(ctx, w * 0.19, h * 0.52, h * 0.42, "#e0b089", "#2b1a12", rand());
      ctx.fillStyle = "#111";
      ctx.font = "700 13px Georgia, serif";
      ctx.fillText("Best Viewed", w * 0.42, h * 0.38);
      ctx.fillStyle = "#c1121f";
      ctx.fillText("With " + clipText(day.banner.word, 8), w * 0.42, h * 0.68);
    },
    function globeAd(ctx, w, h, day, rand) {
      grad(ctx, w, h, "#dfefff", "#7eb6ff", false);
      drawGlobe(ctx, h * 0.55, h * 0.52, h * 0.38);
      ctx.fillStyle = "#003399";
      ctx.font = "700 14px Arial, sans-serif";
      ctx.fillText(clipText(bannerLine(day), 14), h * 1.15, h * 0.42);
      ctx.fillStyle = "#c1121f";
      ctx.font = "700 12px Arial Black, Arial, sans-serif";
      ctx.fillText(day.banner.word + " NOW!!!", h * 1.15, h * 0.72);
    },
    function softwareBox(ctx, w, h, day, rand) {
      fill(ctx, "#d9d9d9", w, h);
      ctx.fillStyle = "#0a246a";
      ctx.fillRect(0, 0, w, h * 0.28);
      ctx.fillStyle = "#fff";
      ctx.font = "700 11px Tahoma, sans-serif";
      ctx.fillText("STUDIO " + day.banner.word, 8, h * 0.2);
      ctx.fillStyle = pick(rand, ["#ffcc00", "#33cc33", "#ff6600", "#6699ff"]);
      ctx.fillRect(8, h * 0.4, h * 0.42, h * 0.42);
      ctx.fillStyle = "#111";
      ctx.font = "12px Tahoma, sans-serif";
      ctx.fillText(clipText(bannerLine(day), 18), h * 0.62, h * 0.58);
      ctx.fillStyle = "#666";
      ctx.font = "10px Tahoma, sans-serif";
      ctx.fillText("DOWNLOAD / OPEN", h * 0.62, h * 0.8);
    },
    function skullAd(ctx, w, h, day) {
      fill(ctx, "#111", w, h);
      ctx.fillStyle = "#eee";
      ctx.beginPath();
      ctx.arc(h * 0.48, h * 0.42, h * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(h * 0.32, h * 0.55, h * 0.32, h * 0.22);
      ctx.fillStyle = "#111";
      ctx.beginPath();
      ctx.arc(h * 0.38, h * 0.4, h * 0.08, 0, Math.PI * 2);
      ctx.arc(h * 0.58, h * 0.4, h * 0.08, 0, Math.PI * 2);
      ctx.fill();
      strokeText(ctx, day.banner.word, h * 0.95, h * 0.42, "#ff2a2a", "#000", 16, "Impact, sans-serif");
      ctx.fillStyle = "#fff";
      ctx.font = "11px Courier New, monospace";
      ctx.fillText("Now!", h * 0.95, h * 0.7);
    },
    function neonJP(ctx, w, h, day, rand) {
      fill(ctx, "#050510", w, h);
      ctx.strokeStyle = pick(rand, ["#ff4fd8", "#4dfff3", "#ffe14d"]);
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 8;
      ctx.fillStyle = ctx.strokeStyle;
      ctx.font = "700 18px Arial Black, Arial, sans-serif";
      ctx.fillText(clipText(bannerLine(day), 8), 12, h * 0.58);
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#fff";
      ctx.font = "10px Silkscreen, monospace";
      ctx.fillText(day.banner.sub, w - 52, 16);
    },
    function glitter(ctx, w, h, day, rand) {
      fill(ctx, pick(rand, ["#5b2a86", "#8b004b", "#003366"]), w, h);
      for (let i = 0; i < 70; i += 1) {
        ctx.fillStyle = pick(rand, ["#fff", "#ffe56a", "#ff9de2", "#9be7ff"]);
        ctx.fillRect(rand() * w, rand() * h, 2, 2);
      }
      metalText(ctx, clipText(day.banner.word, 9), 12, h * 0.62, 22);
    },
    function animalAd(ctx, w, h, day, rand) {
      grad(ctx, w, h, "#7ec8e3", "#e8f6c8", true);
      drawAnimal(ctx, pick(rand, ["panda", "cat", "dog"]), w * 0.22, h * 0.55, h * 0.42, rand);
      ctx.fillStyle = "#123";
      ctx.font = "700 13px Comic Sans MS, Comic Sans, cursive";
      ctx.fillText(clipText(bannerLine(day), 14), w * 0.42, h * 0.45);
      ctx.fillStyle = "#c1121f";
      ctx.fillText("CLICK!", w * 0.42, h * 0.72);
    },
    function animeFace(ctx, w, h, day, rand) {
      grad(ctx, w, h, "#1b3a2a", "#0b1a12", false);
      drawFace(ctx, w * 0.22, h * 0.52, h * 0.5, "#f3d2b3", pick(rand, ["#1a1a1a", "#6b2d5b", "#c9a227"]), 0.8);
      ctx.fillStyle = "#b6ff4a";
      ctx.font = "700 16px Arial Black, Arial, sans-serif";
      ctx.fillText(clipText(day.banner.word, 8), w * 0.42, h * 0.48);
      ctx.fillStyle = "#fff";
      ctx.font = "11px Arial, sans-serif";
      ctx.fillText(clipText(bannerLine(day), 16), w * 0.42, h * 0.74);
    },
    function yinYang(ctx, w, h, day) {
      fill(ctx, "#10203a", w, h);
      const cx = h * 0.55;
      const cy = h * 0.5;
      const r = h * 0.36;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#111";
      ctx.beginPath();
      ctx.arc(cx, cy, r, Math.PI * 0.5, Math.PI * 1.5);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy - r / 2, r / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(cx, cy + r / 2, r / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#111";
      ctx.beginPath();
      ctx.arc(cx, cy + r / 2, r / 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(cx, cy - r / 2, r / 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffe56a";
      ctx.font = "700 14px Arial, sans-serif";
      ctx.fillText(clipText(bannerLine(day), 10), h * 1.15, h * 0.42);
      ctx.fillStyle = "#fff";
      ctx.font = "12px Arial, sans-serif";
      ctx.fillText(day.banner.word, h * 1.15, h * 0.7);
    },
    function flagAd(ctx, w, h, day, rand) {
      const colors = pick(rand, [
        ["#c1121f", "#fff", "#003049"],
        ["#111", "#c1121f", "#f0c14a"],
        ["#0a7a32", "#fff", "#0a7a32"]
      ]);
      const band = h / 3;
      colors.forEach(function (c, i) {
        ctx.fillStyle = c;
        ctx.fillRect(0, band * i, w, band + 1);
      });
      strokeText(ctx, clipText(bannerLine(day), 12), 10, h * 0.62, "#fff", "#000", 16, "Impact, sans-serif");
    },
    function liveCam(ctx, w, h, day, rand) {
      fill(ctx, "#111", w, h);
      ctx.fillStyle = "#222";
      ctx.fillRect(6, 6, w * 0.42, h - 12);
      drawFace(ctx, w * 0.22, h * 0.55, h * 0.32, "#d7a07a", "#111", rand());
      ctx.fillStyle = "#ff1a1a";
      ctx.beginPath();
      ctx.arc(w * 0.52, h * 0.32, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "700 12px Arial, sans-serif";
      ctx.fillText("Live CAM", w * 0.56, h * 0.36);
      ctx.fillStyle = "#ffe56a";
      ctx.font = "700 13px Impact, sans-serif";
      ctx.fillText(clipText(day.banner.word, 10), w * 0.52, h * 0.68);
    },
    function clickHere(ctx, w, h, day) {
      grad(ctx, w, h, "#001a66", "#2f6bff", false);
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.moveTo(18, 8);
      ctx.lineTo(34, h * 0.55);
      ctx.lineTo(26, h * 0.55);
      ctx.lineTo(32, h - 8);
      ctx.lineTo(14, h * 0.48);
      ctx.lineTo(22, h * 0.48);
      ctx.closePath();
      ctx.fill();
      strokeText(ctx, "CLICK HERE", 48, h * 0.48, "#ffe56a", "#001a66", 18, "Arial Black, Arial, sans-serif");
      ctx.fillStyle = "#fff";
      ctx.font = "11px Arial, sans-serif";
      ctx.fillText(clipText(bannerLine(day), 20), 48, h * 0.78);
    },
    function matrix(ctx, w, h, day, rand) {
      fill(ctx, "#020802", w, h);
      ctx.font = "10px Courier New, monospace";
      for (let x = 4; x < w; x += 10) {
        for (let y = 10; y < h; y += 10) {
          ctx.fillStyle = rand() > 0.7 ? "#9dff9d" : "#1f7a1f";
          ctx.fillText(String.fromCharCode(65 + Math.floor(rand() * 26)), x, y);
        }
      }
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillRect(8, h * 0.28, w - 16, h * 0.44);
      ctx.fillStyle = "#9dff9d";
      ctx.font = "700 14px Courier New, monospace";
      ctx.fillText(clipText(day.banner.word, 12), 14, h * 0.58);
    },
    function pixelArt(ctx, w, h, day, rand) {
      const pal = ["#1a1c2c", "#5d275d", "#b13e53", "#ef7d57", "#ffcd75", "#a7f070", "#38b764", "#257179", "#29366f", "#3b5dc9", "#41a6f6", "#73eff7", "#f4f4f4", "#94b0c2", "#566c86", "#333c57"];
      const s = 6;
      for (let y = 0; y < h; y += s) {
        for (let x = 0; x < w; x += s) {
          ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
          ctx.fillRect(x, y, s, s);
        }
      }
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.fillRect(0, h * 0.55, w, h * 0.45);
      ctx.fillStyle = "#fff";
      ctx.font = "700 12px Silkscreen, monospace";
      ctx.fillText(clipText(day.banner.word, 10), 8, h * 0.82);
    },
    function natGeo(ctx, w, h, day, rand) {
      fill(ctx, "#111", w, h);
      ctx.strokeStyle = "#ffcc00";
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, w - 6, h - 6);
      drawAnimal(ctx, pick(rand, ["panda", "cat", "dog"]), w * 0.78, h * 0.52, h * 0.38, rand);
      ctx.fillStyle = "#ffcc00";
      ctx.font = "700 11px Arial, sans-serif";
      ctx.fillText("NATIONAL", 12, h * 0.38);
      ctx.fillStyle = "#fff";
      ctx.font = "700 13px Arial, sans-serif";
      ctx.fillText(clipText(day.banner.word, 10), 12, h * 0.64);
    },
    function sunburst(ctx, w, h, day, rand) {
      fill(ctx, pick(rand, ["#111", "#3b0a0a", "#0a1a3b"]), w, h);
      ctx.save();
      ctx.translate(w * 0.78, h * 0.5);
      for (let i = 0; i < 18; i += 1) {
        ctx.rotate((Math.PI * 2) / 18);
        ctx.fillStyle = i % 2 ? "#ffe56a" : "#ff6a00";
        ctx.fillRect(0, -3, w * 0.4, 6);
      }
      ctx.restore();
      strokeText(ctx, clipText(bannerLine(day), 10), 10, h * 0.58, "#fff", "#000", 16, "Impact, sans-serif");
    },
    function chromeLogo(ctx, w, h, day) {
      grad(ctx, w, h, "#efefef", "#9aa3ad", true);
      ctx.fillStyle = "#fff";
      ctx.fillRect(8, 8, h * 0.7, h * 0.7);
      drawGlobe(ctx, 8 + h * 0.35, 8 + h * 0.35, h * 0.28);
      metalText(ctx, clipText(day.banner.word, 8), h * 0.95, h * 0.55, 20);
      ctx.fillStyle = "#333";
      ctx.font = "11px Arial, sans-serif";
      ctx.fillText(clipText(bannerLine(day), 18), h * 0.95, h * 0.82);
    },
    function starfield(ctx, w, h, day, rand) {
      fill(ctx, "#020214", w, h);
      for (let i = 0; i < 50; i += 1) {
        ctx.fillStyle = "#fff";
        ctx.fillRect(rand() * w, rand() * h, rand() > 0.8 ? 2 : 1, 1);
      }
      drawGlobe(ctx, w * 0.18, h * 0.52, h * 0.32);
      ctx.fillStyle = "#9be7ff";
      ctx.font = "700 14px Trebuchet MS, sans-serif";
      ctx.fillText(clipText(bannerLine(day), 14), w * 0.36, h * 0.45);
      ctx.fillStyle = "#ffe56a";
      ctx.fillText(day.banner.word, w * 0.36, h * 0.72);
    },
    function dither(ctx, w, h, day, rand) {
      const a = pick(rand, ["#ff00aa", "#00a2ff", "#ffe600", "#00c853"]);
      const b = pick(rand, ["#111", "#fff", "#330066"]);
      for (let y = 0; y < h; y += 2) {
        for (let x = 0; x < w; x += 2) {
          ctx.fillStyle = ((x + y) / 2 + Math.floor(rand() * 2)) % 2 ? a : b;
          ctx.fillRect(x, y, 2, 2);
        }
      }
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fillRect(0, h * 0.3, w, h * 0.4);
      ctx.fillStyle = "#fff";
      ctx.font = "700 14px Courier New, monospace";
      ctx.fillText(clipText(bannerLine(day), 16), 8, h * 0.58);
    },
    function headline(ctx, w, h, day) {
      fill(ctx, "#f7f1de", w, h);
      ctx.fillStyle = "#111";
      ctx.fillRect(0, 0, w, h * 0.22);
      ctx.fillStyle = "#fff";
      ctx.font = "700 10px Times New Roman, serif";
      ctx.fillText("DAILY ART  ·  " + day.banner.sub, 8, h * 0.16);
      ctx.fillStyle = "#111";
      ctx.font = "700 15px Times New Roman, serif";
      ctx.fillText(clipText(bannerLine(day), 16), 8, h * 0.55);
      ctx.fillStyle = "#c1121f";
      ctx.font = "700 12px Times New Roman, serif";
      ctx.fillText(day.banner.word + "  >>>", 8, h * 0.82);
    },
    function button3d(ctx, w, h, day, rand) {
      fill(ctx, "#c0c0c0", w, h);
      ctx.fillStyle = pick(rand, ["#000080", "#008000", "#800000", "#808000"]);
      ctx.fillRect(6, 6, w - 12, h - 12);
      ctx.strokeStyle = "#fff";
      ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.fillStyle = "#fff";
      ctx.font = "700 14px MS Sans Serif, Tahoma, sans-serif";
      ctx.fillText(clipText(day.banner.word, 12), 16, h * 0.45);
      ctx.font = "11px MS Sans Serif, Tahoma, sans-serif";
      ctx.fillText(clipText(bannerLine(day), 18), 16, h * 0.72);
    },
    function fashionCrop(ctx, w, h, day, rand) {
      grad(ctx, w, h, "#f7d6e0", "#fff", false);
      drawFace(ctx, w * 0.18, h * 0.5, h * 0.55, pick(rand, ["#f0c7a8", "#c68642", "#8d5524"]), pick(rand, ["#111", "#5a2a12", "#d4af37"]), rand());
      ctx.fillStyle = "#111";
      ctx.font = "italic 16px Georgia, serif";
      ctx.fillText(clipText(bannerLine(day), 12), w * 0.36, h * 0.42);
      ctx.fillStyle = "#c1121f";
      ctx.font = "700 12px Arial, sans-serif";
      ctx.fillText(day.banner.word + " LOOK", w * 0.36, h * 0.7);
    },
    function stampSheet(ctx, w, h, day, rand) {
      fill(ctx, pick(rand, ["#f4e1b5", "#d9f0ff", "#ffe0ea"]), w, h);
      ctx.setLineDash([3, 2]);
      ctx.strokeStyle = "#333";
      ctx.strokeRect(5, 5, w - 10, h - 10);
      ctx.setLineDash([]);
      ctx.fillStyle = "#111";
      ctx.font = "700 13px Courier New, monospace";
      ctx.fillText(clipText(day.banner.word, 10), 12, h * 0.42);
      ctx.font = "11px Courier New, monospace";
      ctx.fillText(clipText(bannerLine(day), 18), 12, h * 0.7);
    },
    function zigzag(ctx, w, h, day, rand) {
      fill(ctx, "#111", w, h);
      ctx.fillStyle = pick(rand, ["#ff3b3b", "#3bff8a", "#3b8cff", "#ffef3b"]);
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 16) {
        ctx.lineTo(x, x % 32 === 0 ? h * 0.25 : h * 0.7);
      }
      ctx.lineTo(w, h);
      ctx.fill();
      strokeText(ctx, clipText(day.banner.word, 10), 10, h * 0.42, "#fff", "#000", 16, "Arial Black, Arial, sans-serif");
    }
  ];

  function bevelBanner(ctx, w, h) {
    const gloss = ctx.createLinearGradient(0, 0, 0, h);
    gloss.addColorStop(0, "rgba(255,255,255,0.28)");
    gloss.addColorStop(0.38, "rgba(255,255,255,0.04)");
    gloss.addColorStop(0.62, "rgba(0,0,0,0.04)");
    gloss.addColorStop(1, "rgba(0,0,0,0.28)");
    ctx.fillStyle = gloss;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(1, h - 1);
    ctx.lineTo(1, 1);
    ctx.lineTo(w - 1, 1);
    ctx.stroke();

    ctx.strokeStyle = "rgba(0,0,0,0.7)";
    ctx.beginPath();
    ctx.moveTo(w - 1, 1);
    ctx.lineTo(w - 1, h - 1);
    ctx.lineTo(1, h - 1);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 1;
    ctx.strokeRect(3.5, 3.5, w - 7, h - 7);
  }

  function paintBanner(canvas, day, large) {
    const cssW = large ? 468 : 264;
    const cssH = large ? 120 : 93;
    const ratio = 2;
    canvas.width = cssW * ratio;
    canvas.height = cssH * ratio;
    const ctx = canvas.getContext("2d");
    ctx.scale(ratio, ratio);
    const rand = rng(hashSeed(day.id + bannerLine(day) + day.banner.word));
    const style = STYLES[hashSeed(day.id) % STYLES.length];
    style(ctx, cssW, cssH, day, rand);
    noise(ctx, cssW, cssH, rand, 0.08);
    bevelBanner(ctx, cssW, cssH);
  }

  global.BannerArt = { paintBanner };
})(window);
