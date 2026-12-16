// CSS choreography and the WebGL pass share the activation timestamp.
export const timing = { burst: 600, settle: 1400, clouds: 2500, swap: 3650, end: 5150 };

export function prepareEntrance(reduced: boolean) {
  const root = document.getElementById("rise");
  const page = document.querySelector("main");
  if (root?.hasAttribute("data-boot")) {
    root.removeAttribute("data-boot");
    root.hidden = true;
  }
  if (!root || !page || reduced || location.hash || window.scrollY) return;
  const sessionKey = "ecell-rise-v1";
  try {
    if (sessionStorage.getItem(sessionKey)) return;
  } catch { return; }

  const enter = root.querySelector<HTMLButtonElement>(".rise-enter")!;
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const html = document.documentElement;
  const state = { active: true, started: 0, hover: false, ready, close };
  root.hidden = false;
  page.inert = true;
  html.dataset.rise = "loading";
  enter.disabled = true;
  let timeout = window.setTimeout(close, 6500);
  let swap = 0;

  function ready() {
    if (!state.active) return;
    window.clearTimeout(timeout);
    html.dataset.rise = "waiting";
    enter.disabled = false;
    enter.focus({ preventScroll: true });
  }

  function close(remember = true) {
    if (!state.active) return;
    state.active = false;
    listeners.abort();
    window.clearTimeout(timeout);
    window.clearTimeout(swap);
    delete html.dataset.rise;
    root!.hidden = true;
    page!.inert = false;
    if (remember) {
      try { sessionStorage.setItem(sessionKey, "seen"); } catch { /* storage disabled */ }
    }
  }

  enter.addEventListener("pointerenter", () => state.hover = true, options);
  enter.addEventListener("pointerleave", () => state.hover = false, options);
  enter.addEventListener("click", () => {
    if (state.started) return;
    state.started = performance.now();
    html.dataset.rise = "playing";
    enter.disabled = true;
    swap = window.setTimeout(() => {
      html.dataset.rise = "opening";
    }, timing.swap);
    timeout = window.setTimeout(close, timing.end);
  }, options);
  window.addEventListener("keydown", event => {
    if (event.key === "Escape") close();
  }, options);
  window.addEventListener("pagehide", () => close(), options);
  window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", () => close(), options);
  document.getElementById("capital-flow")?.addEventListener("webglcontextlost", () => close(), options);
  return state;
}
