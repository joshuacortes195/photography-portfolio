// The entrance on the home page: a lens opens in the dark, one photo comes into
// focus, and it settles into its frame in the hero.
//
// This whole function is printed into the page as an inline script, so it runs
// before the first paint and doesn't wait for react. That means it can't use
// anything from outside itself. If it never runs, the page is just the page.
export function lens(key: string) {
  const root = document.documentElement;
  const nav = window as Window & typeof globalThis;

  // once per tab session, not for a link to a section, and not for less motion
  try {
    const seen = sessionStorage.getItem(key);
    sessionStorage.setItem(key, "1");
    if (
      seen ||
      location.hash.length > 1 ||
      document.visibilityState !== "visible" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
  } catch {
    return;
  }

  // how long it runs, how fast a skip finishes it, and how long the photo and the page get to load.
  // a slow phone runs out of that time and just gets the page
  const MS = 1900;
  const RUSH = 160;
  const PATIENCE = 800;
  const BLADES = 9;
  const SKIPS = ["pointerdown", "keydown", "wheel", "touchmove", "scroll"];
  const VARS = ["x", "y", "r", "k", "o", "blur", "page", "rise"];

  let t = 0;
  let last = 0;
  let raf = 0;
  let rush = 0;
  let slow = 16;
  let frames = 0;
  let over = false;
  let going = false;
  let photo: HTMLElement | null = null;
  // how much of the page is showing, a tap before that shouldn't press something nobody can see
  let shown = 0;

  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const part = (from: number, to: number) => clamp((t - from) / (to - from));
  const smooth = (x: number) => x * x * (3 - 2 * x);
  const set = (name: string, value: string) => root.style.setProperty(`--lens-${name}`, value);

  // takes it all down, only ever once
  function stop() {
    if (over) return;
    over = true;
    cancelAnimationFrame(raf);
    clearTimeout(limit);
    clearTimeout(wait);
    nav.removeEventListener("page-awake", start);
    SKIPS.forEach((name) => nav.removeEventListener(name, skip, true));
    document.removeEventListener("visibilitychange", stop);
    root.classList.remove("lens");
    VARS.forEach((name) => root.style.removeProperty(`--lens-${name}`));
    // gives the canvas memory back
    const canvas = document.querySelector<HTMLCanvasElement>(".lens-blades");
    if (canvas) canvas.width = canvas.height = 0;
  }

  // any input plays the rest in a blink
  function skip(e?: Event) {
    if (!going) stop();
    if (!rush) rush = (1 - t) / RUSH;
    const at = e?.target as Element | null | undefined;
    if (e?.type !== "pointerdown" || shown > 0.3 || at?.closest?.("header")) return;
    // the tap landed on something still in the dark, so it only skips
    const eat = (click: Event) => {
      click.preventDefault();
      click.stopPropagation();
    };
    nav.addEventListener("click", eat, { capture: true, once: true });
    setTimeout(() => nav.removeEventListener("click", eat, true), 600);
  }

  // the blades: each one runs from the edge of the opening out to the rim, like a real iris
  function blades(ctx: CanvasRenderingContext2D, x: number, y: number, rim: number, hole: number, turn: number) {
    const step = (Math.PI * 2) / BLADES;
    // corners of the opening, and where each blade's edge meets the rim
    const corner: number[][] = [];
    const end: number[][] = [];
    for (let i = 0; i < BLADES; i++) {
      const a = turn + i * step;
      const vx = Math.cos(a) * hole;
      const vy = Math.sin(a) * hole;
      corner.push([vx, vy]);
      // the edge before this corner carries on in the same direction until the rim
      const dir = a + Math.PI / 2 - step / 2;
      const dx = Math.cos(dir);
      const dy = Math.sin(dir);
      const dot = vx * dx + vy * dy;
      const run = -dot + Math.sqrt(Math.max(0, dot * dot + rim * rim - hole * hole));
      end.push([vx + dx * run, vy + dy * run, dx, dy, run]);
    }
    // a blade's edge bows a little on its way out
    const edge = (i: number) => {
      const v = corner[i];
      const e = end[i];
      const bow = e[4] * 0.1;
      return [v[0] + e[2] * e[4] * 0.5 + e[3] * bow, v[1] + e[3] * e[4] * 0.5 - e[2] * bow];
    };

    ctx.save();
    ctx.translate(x, y);
    for (let i = 0; i < BLADES; i++) {
      const n = (i + 1) % BLADES;
      const c1 = edge(i);
      const c2 = edge(n);
      ctx.beginPath();
      ctx.moveTo(corner[i][0], corner[i][1]);
      ctx.lineTo(corner[n][0], corner[n][1]);
      ctx.quadraticCurveTo(c2[0], c2[1], end[n][0], end[n][1]);
      const from = Math.atan2(end[n][1], end[n][0]);
      ctx.arc(0, 0, rim, from, from - step, true);
      ctx.quadraticCurveTo(c1[0], c1[1], corner[i][0], corner[i][1]);
      ctx.closePath();
      // dark metal, lit from the upper left, each blade catching a bit more or less of it
      const lit = 0.5 + 0.5 * Math.cos(turn + (i + 0.5) * step + 2.3);
      const g = ctx.createLinearGradient(c1[0], c1[1], c2[0], c2[1]);
      const a = Math.round(34 + lit * 40);
      const b = Math.round(20 + lit * 18);
      g.addColorStop(0, `rgb(${b},${b},${b + 2})`);
      g.addColorStop(1, `rgb(${a},${a},${a + 3})`);
      ctx.fillStyle = g;
      ctx.fill();
      // closes the hairline between neighbours, then the bright lip of the blade on top
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(0,0,0,0.75)";
      ctx.stroke();
    }
    for (let i = 0; i < BLADES; i++) {
      const p = (i + BLADES - 1) % BLADES;
      const c = edge(i);
      const lit = 0.5 + 0.5 * Math.cos(turn + i * step + 2.3);
      ctx.beginPath();
      ctx.moveTo(corner[p][0], corner[p][1]);
      ctx.lineTo(corner[i][0], corner[i][1]);
      ctx.quadraticCurveTo(c[0], c[1], end[i][0], end[i][1]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(255,236,205,${(0.12 + lit * 0.3).toFixed(3)})`;
      ctx.stroke();
    }
    ctx.restore();
  }

  function draw() {
    const canvas = document.querySelector<HTMLCanvasElement>(".lens-blades");
    const ctx = canvas?.getContext("2d");
    const hero = canvas?.parentElement;
    if (!canvas || !ctx || !hero || !photo) return;
    const w = hero.clientWidth;
    const h = hero.clientHeight;
    // dark soft blades don't need every pixel of a sharp screen
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    // the whole photo, as big as fits in the hero without going past the file's own size
    const pw = photo.offsetWidth;
    const ph = photo.offsetHeight;
    const big = Math.min(w * 0.92, 620, ((h * 0.84) / ph) * pw) / pw;
    const mx = w / 2;
    const my = Math.min(h, innerHeight - hero.offsetTop) / 2;
    const rim = (Math.hypot(pw, ph) * big * 1.12) / 2;

    // it flies from the middle of the lens to its frame, turning to the tilt it hangs at
    const go = smooth(smooth(part(0.56, 0.97)) * 0.6 + part(0.56, 0.97) * 0.4);
    const k = big * Math.pow(1 / big, go);
    // up or down first and sideways after, so it clears the words before they show
    const rise = 1 - Math.pow(1 - go, 1.9);
    const px = photo.offsetLeft + pw / 2;
    const py = photo.offsetTop + ph / 2;
    set("x", `${((mx - px) * (1 - go)).toFixed(2)}px`);
    set("y", `${((my - py) * (1 - rise)).toFixed(2)}px`);
    set("k", k.toFixed(4));
    set("r", go.toFixed(4));
    // the photo isn't there at all until the blades are shut in front of it
    set("o", t < 0.065 ? "0" : (1 - 0.45 * smooth(part(0.72, 1))).toFixed(3));

    // focus pulls in, slips a hair past, and locks
    const f = part(0.14, 0.52);
    const blur = f < 0.78 ? 22 * Math.pow(1 - f / 0.78, 1.5) : 2.2 * Math.sin(((f - 0.78) / 0.22) * Math.PI);
    set("blur", `${(blur / big).toFixed(2)}px`);

    // the rest of the page comes up once the photo is out of the way
    shown = smooth(part(0.72, 0.95));
    set("page", shown.toFixed(3));
    set("rise", `${(10 * (1 - shown)).toFixed(1)}px`);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // the iris turns as it opens, slow to start like it has some weight
    const o = part(0.07, 0.5);
    const open = o < 0.5 ? 4 * o * o * o : 1 - Math.pow(-2 * o + 2, 3) / 2;
    if (open < 1) {
      ctx.globalAlpha = smooth(part(0, 0.06)) * (1 - smooth(part(0.33, 0.45)));
      blades(ctx, mx, my, rim, Math.max(0.5, open * rim), -0.5 + open * 1.15);
      // the rim falls off into the dark of the page, before it reaches the edge of the hero
      const dark = Math.min(rim, h / 2);
      const g = ctx.createRadialGradient(mx, my, dark * 0.62, mx, my, dark);
      g.addColorStop(0, "rgba(10,10,11,0)");
      g.addColorStop(1, "rgba(10,10,11,1)");
      ctx.globalAlpha = 1 - smooth(part(0.36, 0.5));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(mx, my, rim + 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // the viewfinder's thirds, the ones in the name, drawn while the focus locks
    const grid = smooth(part(0.32, 0.44)) * (1 - smooth(part(0.54, 0.64)));
    if (grid > 0) {
      const gw = pw * big;
      const gh = ph * big;
      const draws = smooth(part(0.32, 0.48));
      ctx.globalAlpha = grid * 0.55;
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 1; i < 3; i++) {
        const gx = Math.round(mx - gw / 2 + (gw * i) / 3) + 0.5;
        const gy = Math.round(my - gh / 2 + (gh * i) / 3) + 0.5;
        ctx.moveTo(gx, my - (gh / 2) * draws);
        ctx.lineTo(gx, my + (gh / 2) * draws);
        ctx.moveTo(mx - (gw / 2) * draws, gy);
        ctx.lineTo(mx + (gw / 2) * draws, gy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function frame(now: number) {
    // a long frame while the page loads only moves it a little, so nothing jumps
    const gap = last ? now - last : 0;
    last = now;
    t = Math.min(1, t + Math.min(gap, 50) * (rush || 1 / MS));
    // ends early when the frames stay slow
    slow += (gap - slow) * 0.12;
    if (++frames > 12 && slow > 45) skip();
    try {
      draw();
    } catch {
      return stop();
    }
    if (t >= 1) stop();
    else raf = requestAnimationFrame(frame);
  }

  // starts once the page has finished waking up and the photo is in, so it never competes with loading.
  // until then it's just dark
  function start() {
    photo = document.querySelector<HTMLElement>("[data-lens]");
    const img = photo?.querySelector("img");
    if (over) return;
    if (!img || scrollY > 10) return stop();
    img.decode().then(() => {
      if (over) return;
      clearTimeout(wait);
      going = true;
      raf = requestAnimationFrame(frame);
    }, stop);
  }

  // the page shows without any of this when loading takes too long, and there's a hard limit in case the frames never come
  const wait = setTimeout(stop, PATIENCE);
  const limit = setTimeout(stop, MS + 1200);
  root.classList.add("lens");
  SKIPS.forEach((name) => nav.addEventListener(name, skip, { capture: true, passive: true }));
  document.addEventListener("visibilitychange", stop);
  // sent by the Awake component once react is running
  nav.addEventListener("page-awake", start, { once: true });
}
