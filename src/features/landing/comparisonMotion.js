export function animateComparison(root) {
  let visible = false,
    frame,
    restore;
  function stopCount() {
    cancelAnimationFrame(frame);
    if (restore) restore();
    restore = null;
  }
  function sync() {
    stopCount();
    root.classList.toggle("wc-playing", visible && !document.hidden);
  }
  document.addEventListener("visibilitychange", sync);
  function play(row) {
    stopCount();
    const old = root.querySelector(".wc-row[aria-pressed=true]");
    if (old) old.setAttribute("aria-pressed", "false");
    if (old === row) void row.offsetWidth;
    row.setAttribute("aria-pressed", "true");
  }
  function count(event) {
    if (event.animationName !== "wcPop" || !event.target.matches(".wc-step:nth-child(3) i")) return;
    if (!root.classList.contains("wc-playing") || !event.target.closest("[aria-pressed=true]")) return;
    stopCount();
    const node = event.target.parentElement.lastChild,
      text = node.textContent;
    const digits = text.match(/[0-9][0-9,]*/)?.[0];
    if (!digits) return;
    const amount = Number(digits.replaceAll(",", ""));
    const start = performance.now();
    restore = () => {
      node.textContent = text;
    };
    function tick(now) {
      const progress = Math.min(1, Math.max(0, (now - start) / 1100));
      if (progress === 1) {
        stopCount();
        return;
      }
      const value = Math.round(amount * (1 - (1 - progress) ** 2));
      node.textContent = text.replace(digits, value.toLocaleString("en-IN"));
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  root.addEventListener("animationstart", count);
  root.addEventListener("animationiteration", count);
  for (const row of root.querySelectorAll(".wc-row")) row.onclick = () => play(row);
  const filters = root.querySelectorAll(".wc-select button");
  for (const tab of filters)
    tab.onclick = () => {
      for (const t of filters) {
        t.setAttribute("aria-pressed", String(t === tab));
        root.querySelector("#" + t.getAttribute("aria-controls")).hidden = t !== tab;
      }
      play(root.querySelector("#" + tab.getAttribute("aria-controls")).firstElementChild);
    };
  play(root.querySelector(".wc-row"));
  sync();
  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      sync();
    },
    { rootMargin: "-8% 0px" },
  );
  observer.observe(root.querySelector(".wc-table"));
  return () => {
    observer.disconnect();
    stopCount();
    document.removeEventListener("visibilitychange", sync);
    root.removeEventListener("animationstart", count);
    root.removeEventListener("animationiteration", count);
    for (const el of root.querySelectorAll(".wc-row,.wc-select button")) el.onclick = null;
  };
}
