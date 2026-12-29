export function animatePaper(paper) {
  const pen = paper.querySelector(".writing-pen");
  const ink = [];
  const frames = [];
  const move = (ms, x, y, angle = 35, opacity = 1) =>
    frames.push({
      ms,
      opacity,
      transform: "translate(" + x + "px," + y + "px) rotate(" + angle + "deg) translate(-8px,-103px)",
    });
  function write(el, start, end, x, y, width, slant = 0) {
    ink.push(
      el.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }], {
        delay: start,
        duration: end - start,
        fill: "backwards",
      }),
    );
    for (let k = 0; k <= 22; k++) {
      const t = k / 22;
      move(start + t * (end - start), x + width * t, y + slant * t - (k % 2) * 4, 35 + (k % 2) * 3);
    }
  }
  let time = 420;
  move(170, paper.offsetWidth * 0.45, -18, 50, 0);
  for (const row of paper.querySelectorAll(".notes .row")) {
    write(row, time, time + 295, row.offsetLeft, row.offsetTop + row.offsetHeight * 0.73, row.offsetWidth);
    time += 380;
  }
  const label = paper.querySelector("strong"),
    word = label.querySelector("span"),
    circle = label.querySelector("path");
  const w = label.offsetWidth,
    h = label.offsetHeight,
    x = label.offsetLeft,
    y = label.offsetTop;
  write(word, time, time + 265, x + word.offsetLeft, y + h * 0.82, word.offsetWidth, -10);
  time += 340;
  const length = circle.getTotalLength(),
    angle = (-4 * Math.PI) / 180;
  ink.push(
    circle.animate([{ strokeDashoffset: "1" }, { strokeDashoffset: "0" }], {
      delay: time,
      duration: 440,
      fill: "backwards",
    }),
  );
  for (let k = 0; k <= 44; k++) {
    const pt = circle.getPointAtLength((length * k) / 44);
    const dx = (pt.x / 210 - 0.5) * w,
      dy = (pt.y / 48 - 0.5) * h;
    move(
      time + k * 10,
      x + w / 2 + dx * Math.cos(angle) - dy * Math.sin(angle),
      y + h / 2 + dy * Math.cos(angle) + dx * Math.sin(angle),
    );
  }
  const duration = time + 620;
  move(duration, x + w + 25, y - 16, 48, 0);
  ink.push(
    pen.animate(
      frames.map(({ ms, ...frame }) => ({ ...frame, offset: ms / duration })),
      duration,
    ),
  );
  return () => ink.forEach((a) => a.cancel());
}
export function bindScrollGuide(list, rail) {
  function updateGuide() {
    rail.hidden = list.scrollHeight <= list.clientHeight;
    rail.style.setProperty("--size", (100 * list.clientHeight) / list.scrollHeight + "%");
    rail.style.setProperty("--start", (100 * list.scrollTop) / list.scrollHeight + "%");
  }
  list.addEventListener("scroll", updateGuide, { passive: true });
  let grab = 0;
  function moveThumb(e) {
    const fraction = (e.clientY - rail.getBoundingClientRect().top) / rail.clientHeight;
    list.scrollTop = fraction * list.scrollHeight - grab;
  }
  rail.onpointerdown = (e) => {
    if (e.button !== 0) return;
    const offset =
      ((e.clientY - rail.getBoundingClientRect().top) * list.scrollHeight) / rail.clientHeight -
      list.scrollTop;
    grab = offset >= 0 && offset <= list.clientHeight ? offset : list.clientHeight / 2;
    rail.setPointerCapture(e.pointerId);
    moveThumb(e);
  };
  rail.onpointermove = (e) => {
    if (rail.hasPointerCapture(e.pointerId)) moveThumb(e);
  };
  const observer = new ResizeObserver(updateGuide);
  observer.observe(list);
  return () => {
    observer.disconnect();
    list.removeEventListener("scroll", updateGuide);
    rail.onpointerdown = null;
    rail.onpointermove = null;
  };
}
