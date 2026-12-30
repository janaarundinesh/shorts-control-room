// Line chart drawn as SVG. Used for views, likes and comments.
window.drawLineChart = (() => {
  const HOUR = 36e5;
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const number = (value) => (Number(value) || 0).toLocaleString("en-GB");
  const time = (t) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(t);
  const date = (t) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(t);

  // A round step that gives three or four grid lines
  function niceStep(max) {
    const base = 10 ** Math.floor(Math.log10(max / 3 || 1));
    const factor = [1, 2, 2.5, 4, 5, 10].find((k) => base * k * 3.4 >= max) || 10;
    return Math.max(1, Math.ceil(base * factor));
  }

  return function draw(element, videos, metric) {
    const width = element.clientWidth;
    const height = element.clientHeight;
    if (!width || !height) return;
    if (!videos.length) {
      element.textContent = "No counts yet";
      return;
    }
    const small = width < 560;
    const left = small ? 50 : 56;
    const right = width - (small ? 84 : 110);
    const bottom = height - 34;
    const top = 16;

    const lines = videos.map((video) => ({
      video,
      points: [
        { t: +new Date(video.published), value: 0, released: true },
        ...video.points.map((p) => ({ t: +new Date(p.at), value: p[metric] || 0 })),
      ],
    }));
    const all = lines.flatMap((line) => line.points.map((point) => ({ ...point, video: line.video })));
    const start = Math.min(...all.map((p) => p.t));
    const end = Math.max(...all.map((p) => p.t));
    const max = Math.max(1, ...all.map((p) => p.value));
    const step = niceStep(max);
    const limit = Math.ceil((max * 1.04) / step) * step;
    const x = (t) => left + ((t - start) / (end - start || 1)) * (right - left);
    const y = (value) => bottom - (value / limit) * (bottom - top);

    let svg = "";
    for (let v = 0; v <= limit; v += step) {
      svg += `<line x1="${left}" x2="${right}" y1="${y(v)}" y2="${y(v)}" stroke="#fff" stroke-opacity="${v ? 0.16 : 0.45}"/>`;
      svg += `<text x="${left - 10}" y="${y(v) + 5}" text-anchor="end" fill="#ffffffd9">${number(v)}</text>`;
    }

    const hours = (end - start) / HOUR;
    const everyHours = hours <= 72 ? (small ? 24 : 12) : 24 * Math.ceil(hours / 24 / (small ? 3 : 7));
    let lastLabel = -Infinity;
    const tick = new Date(start);
    tick.setHours(0, 0, 0, 0);
    for (let t = +tick; t <= end; t += everyHours * HOUR) {
      if (x(t) < left + 16 || x(t) - lastLabel < 62) continue;
      lastLabel = x(t);
      const midnight = new Date(t).getHours() === 0;
      svg += `<text x="${x(t)}" y="${height - 8}" text-anchor="middle" fill="#ffffffd9">${midnight ? date(t) : time(t)}</text>`;
    }

    const labels = [];
    for (const { video, points } of lines) {
      const path = points.map((p) => `${x(p.t).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
      const last = points[points.length - 1];
      const color = escapeHtml(video.color);
      svg += `<polygon points="${x(points[0].t)},${bottom} ${path} ${x(last.t)},${bottom}" fill="${color}" opacity=".13"/>`;
      svg += `<polyline points="${path}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
      svg += points
        .map(
          (p) =>
            `<circle cx="${x(p.t)}" cy="${y(p.value)}" r="5.5" fill="${color}" stroke="#1d383e" stroke-width="2"/>`,
        )
        .join("");
      labels.push({ x: x(last.t) + 14, y: y(last.value), value: last.value, name: video.short });
    }
    // Keep the labels at the line ends from covering each other
    labels.sort((a, b) => a.y - b.y);
    labels.forEach((label, i) => {
      if (i) label.y = Math.max(label.y, labels[i - 1].y + 46);
    });
    let lowest = bottom - 22;
    for (const label of [...labels].reverse()) {
      label.y = Math.min(label.y, lowest);
      lowest = label.y - 46;
    }
    for (const label of labels) {
      svg += `<text x="${label.x}" y="${label.y + 1}" fill="#fff" font-weight="600" font-size="19">${number(label.value)}</text>`;
      svg += `<text x="${label.x}" y="${label.y + 21}" fill="#ffffffe6" font-size="${small ? 14 : 16}">${escapeHtml(label.name)}</text>`;
    }

    const summary = labels.map((label) => `${label.name}: ${number(label.value)} ${metric}`).join(", ");
    element.innerHTML = `<svg role="img" aria-label="${escapeHtml(summary)}">${svg}</svg><div class="tip" hidden></div>`;

    const tip = element.querySelector(".tip");
    element.onpointermove = (event) => {
      const box = element.getBoundingClientRect();
      const distance = (p) => Math.hypot(x(p.t) - (event.clientX - box.left), y(p.value) - (event.clientY - box.top));
      const nearest = all.reduce((a, b) => (distance(b) < distance(a) ? b : a));
      tip.hidden = distance(nearest) > 46;
      if (tip.hidden) return;
      const headline = nearest.released ? "Released" : `${number(nearest.value)} ${metric}`;
      tip.innerHTML = `<b>${headline}</b><br>${escapeHtml(nearest.video.short)}<br>${date(nearest.t)}, ${time(nearest.t)}`;
      tip.style.left = `${Math.min(Math.max(0, x(nearest.t) - tip.offsetWidth / 2), width - tip.offsetWidth)}px`;
      const above = y(nearest.value) - tip.offsetHeight - 14;
      tip.style.top = `${above < 0 ? y(nearest.value) + 16 : above}px`;
    };
    element.onpointerleave = () => {
      tip.hidden = true;
    };
  };
})();
