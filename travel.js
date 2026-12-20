// The studio sign is an ordinary link. Request one upcoming image at a time.
// The first design is static so reduced motion stops native GIFs as well.
(() => {
  "use strict";
  const designs = [
    ["01-fire.png","#080608",10.12],
    ["02-glitter.gif","#feb6e8",10.3],
    ["03-flaming.gif","#fefffc",9.2],
    ["04-princess.png","#080608",8.67],
    ["05-blinkie.gif","#000200",11.75],
    ["06-molten-core.gif","#fefffc",13.75],
    ["07-animated-glow.gif","#ffffff",5.7],
    ["08-love.gif","#fefffc",7.33],
    ["09-fire.png","#080608",8.4],
    ["10-glitter.gif","#feb6e8",12.66],
    ["11-flaming.gif","#fefffc",13.21],
    ["12-princess.png","#080608",7.93],
    ["13-blinkie.gif","#000200",12.31],
    ["14-molten-core.gif","#fefffc",9.8],
    ["15-animated-glow.gif","#ffffff",8.08],
    ["16-love.gif","#fefffc",9.01],
    ["17-fire.png","#080608",10.22],
    ["18-glitter.gif","#feb6e8",11.49],
    ["19-flaming.gif","#fefffc",14.99],
    ["20-princess.png","#080608",7.33],
    ["21-blinkie.gif","#000200",11.08],
    ["22-molten-core.gif","#fefffc",9.96],
    ["23-animated-glow.gif","#ffffff",10.8],
    ["24-love.gif","#fefffc",7.08],
    ["25-fire.png","#080608",8.21],
    ["26-glitter.gif","#feb6e8",10.78],
    ["27-flaming.gif","#fefffc",13.56],
    ["28-princess.png","#080608",11.38],
    ["29-blinkie.gif","#000200",9.78],
    ["30-molten-core.gif","#fefffc",13.11]
  ];
  const logo = document.getElementById("studio-logo");
  const frame = logo.parentElement;
  const root = document.documentElement;
  const path = index => "assets/travel/" + designs[index][0];
  const active = () => root.classList.contains("motion-on") && !document.hidden;
  let timer, generation = 0, current = 0;
  function show(index) {
    const [, color, ratio] = designs[index];
    frame.style.backgroundColor = color;
    logo.style.setProperty("--ratio",ratio);
    if (logo.getAttribute("src") !== path(index)) logo.src = path(index);
    current = index;
  }
  function queue(index) {
    if (!active()) return;
    const run = generation;
    const next = new Image();
    next.src = path(index);
    timer = setTimeout(async () => {
      const after = (index + 1) % designs.length;
      try {
        await next.decode();
        if (run !== generation || !active()) return;
        show(index);
      } catch {
        if (run !== generation || !active()) return;
      }
      queue(after);
    }, 2300);
  }
  function sync() {
    generation++;
    clearTimeout(timer);
    if (!root.classList.contains("motion-on")) show(0);
    else if (!document.hidden) queue((current + 1) % designs.length);
  }
  new MutationObserver(sync).observe(root, {attributes: true, attributeFilter: ["class"]});
  document.addEventListener("visibilitychange", sync);
  show(0);
  sync();
})();
