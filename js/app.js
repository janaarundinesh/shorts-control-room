(() => {
  const data = window.DASHBOARD_DATA;
  const HOUR = 36e5;
  const byId = (id) => document.getElementById(id);
  const answers = {}; // kept in memory only, gone after a reload
  let view = "home";
  let metric = "views";

  const VIEWS = [
    { id: "home", label: "Home", title: "How your Shorts are doing" },
    { id: "calendar", label: "Calendar", title: "Next 10 days" },
    { id: "numbers", label: "Numbers", title: "Numbers" },
    { id: "renders", label: "Renders", title: "Render nights" },
  ];
  const METRICS = { views: "Views", likes: "Likes", comments: "Comments" };
  const ICONS = {
    home: '<path d="M4 10.5L12 4l8 6.5V20h-5v-6H9v6H4z"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    numbers: '<path d="M5 20v-7M12 20V4M19 20v-11"/>',
    renders: '<rect x="4" y="5" width="16" height="11" rx="2"/><path d="M2 20h20"/>',
    ok: '<path d="M20 6L9 17l-5-5"/>',
    close: '<path d="M18 6L6 18M6 6l12 12"/>',
    wait: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    go: '<path d="M7 5l11 7-11 7z"/>',
    hold: '<path d="M9 5v14M15 5v14"/>',
  };

  /* ---------- helpers ---------- */
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const icon = (name) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.wait}</svg>`;
  const number = (value) => (Number(value) || 0).toLocaleString("en-GB");
  const format = (date, options) => new Intl.DateTimeFormat("en-GB", options).format(new Date(date));
  const day = (date) => `${format(date, { weekday: "short" })} ${format(date, { day: "numeric", month: "short" })}`;
  const dateTime = (date) => `${day(date)}, ${format(date, { hour: "2-digit", minute: "2-digit" })}`;
  const dot = (channel) => `<i class="dot ${channel === "b" ? "b" : ""}"></i>`;
  const picture = (item, extra = "") =>
    item.image
      ? `<img class="${extra}" src="${escapeHtml(item.image)}" alt="">`
      : `<span class="tile ${extra}" style="background:${escapeHtml(item.color)}"></span>`;
  const status = (item) =>
    `<span class="s ${escapeHtml(item.state)}">${icon(item.state)}${escapeHtml(item.status)}</span>`;
  const latest = (video) => video.points[video.points.length - 1];
  const viewsPerHour = (video) =>
    latest(video).views / ((new Date(latest(video).at) - new Date(video.published)) / HOUR);
  const likesPerHundred = (video) => (latest(video).likes / latest(video).views) * 100 || 0;

  /* ---------- pages ---------- */
  function renderNav() {
    const open = data.waiting.filter((item) => !answers[item.id]).length;
    byId("nav").innerHTML = VIEWS.map(({ id, label }) => {
      const current = id === view ? 'aria-current="page"' : "";
      const badge = id === "home" && open ? `<b aria-label="${open} waiting">${open}</b>` : "";
      return `<a href="#${id}" ${current}>${icon(id)}${label}${badge}</a>`;
    }).join("");
  }

  function waitingItem(item) {
    const answer = answers[item.id];
    const actions = answer
      ? `<div class="st">${icon("ok")}${answer}, not sent anywhere</div><button class="lnk" data-undo="${escapeHtml(item.id)}">Undo</button>`
      : `<div class="b"><button class="btn g" data-answer="Approved" data-item="${escapeHtml(item.id)}">${icon("ok")}Approve</button>
         <button class="btn" data-answer="Rejected" data-item="${escapeHtml(item.id)}">${icon("close")}Reject</button></div>`;
    const label = item.due ? dateTime(item.due) : data.channels[item.channel];
    return `<div class="it"><span class="th">${picture(item)}</span><div>
      <div class="ch">${dot(item.channel)}${escapeHtml(label)}</div>
      <h3>${escapeHtml(item.title)}</h3><p class="s2">${escapeHtml(item.text)}</p>${actions}</div></div>`;
  }

  function comparisonBars(title, valueOf, digits) {
    const values = data.videos.map(valueOf);
    const max = Math.max(...values, 0.01);
    const bars = data.videos.map(
      (video, i) =>
        `<div class="rw"><i style="width:${(values[i] / max) * 72}%;background:${escapeHtml(video.color)}"></i>${values[i].toFixed(digits)}</div>`,
    );
    return `<div><p>${title}</p>${bars.join("")}</div>`;
  }

  function renderHome() {
    const total = data.videos.reduce((sum, video) => sum + latest(video).views, 0);
    const first = data.subscribers[0].count;
    const now = data.subscribers[data.subscribers.length - 1].count;
    byId("views-card").innerHTML = `<div class="hd">
      <div><h2>Views since release</h2><p class="s2">Dots are counts, lines only join them</p></div>
      <div class="k"><b>${number(total)}</b><span>views</span></div>
      <div class="k"><b>${number(now)}</b><span>subscribers, ${now >= first ? "+" : ""}${now - first}</span></div></div>
      <div class="plot" id="home-plot"></div>`;
    window.drawLineChart(byId("home-plot"), data.videos, "views");

    byId("waiting").innerHTML =
      data.waiting.map(waitingItem).join("") + '<p class="demo">Buttons are a demo and are not connected</p>';

    const legend = data.videos.map(
      (video) => `<span><i style="background:${escapeHtml(video.color)}"></i>${escapeHtml(video.short)}</span>`,
    );
    byId("compare").innerHTML = `<h2>Shorts compared</h2><div class="lg">${legend.join("")}</div><div class="cmp">
      ${comparisonBars("Views per hour since release", viewsPerHour, 0)}${comparisonBars("Likes per 100 views", likesPerHundred, 1)}</div>`;

    const upcoming = data.calendar
      .slice(0, 3)
      .map(
        (video) =>
          `<button data-video="${escapeHtml(video.id)}">${picture(video)}<b>${day(video.at)}</b>${status(video)}</button>`,
      );
    byId("next").innerHTML = `<h2>Next Shorts</h2><div class="up">${upcoming.join("")}</div>`;

    const jobs = data.renders[0].jobs.map(
      (job) => `<div class="q">${escapeHtml(job.name)}<span>${escapeHtml(job.time)}</span></div>`,
    );
    byId("tonight").innerHTML = `<h2>Rendering tonight</h2>${jobs.join("")}`;
  }

  function renderCalendar() {
    byId("calendar-label").textContent = `${data.channels.a}, every day at 15:00`;
    byId("days").innerHTML = data.calendar
      .map(
        (video) => `<button class="day" data-video="${escapeHtml(video.id)}">
      <span class="d">${day(video.at)}</span>${picture(video)}<span class="n">${escapeHtml(video.title)}</span>${status(video)}</button>`,
      )
      .join("");
    byId("plans").innerHTML = data.plans
      .map(
        (plan) => `<div class="gl cd">${picture(plan)}<div>
      <div class="ch">${dot(plan.channel)}${escapeHtml(data.channels[plan.channel])}, ${day(plan.at)}</div>
      <h3>${escapeHtml(plan.title)}</h3><p class="s2">${escapeHtml(plan.status)}</p></div></div>`,
      )
      .join("");
  }

  function renderNumbers() {
    byId("metric-title").textContent = `${METRICS[metric]} per Short`;
    byId("metrics").innerHTML = Object.entries(METRICS)
      .map(([id, label]) => `<button data-metric="${id}" aria-pressed="${id === metric}">${label}</button>`)
      .join("");
    window.drawLineChart(byId("metric-plot"), data.videos, metric);

    const columns = [
      ["Views", (v) => number(latest(v).views)],
      ["Likes", (v) => number(latest(v).likes)],
      ["Comments", (v) => number(latest(v).comments)],
      ["Views per hour", (v) => viewsPerHour(v).toFixed(0)],
      ["Likes per 100 views", (v) => likesPerHundred(v).toFixed(1)],
    ];
    const rows = data.videos.map(
      (video) => `<tr><td><i style="background:${escapeHtml(video.color)}"></i>${escapeHtml(video.title)}
      <small>Released ${dateTime(video.published)}</small></td>${columns.map(([label, value]) => `<td data-l="${label}">${value(video)}</td>`).join("")}</tr>`,
    );
    byId("table").innerHTML = `<h2>At the last count</h2><table><thead><tr><th scope="col">Short</th>
      ${columns.map(([label]) => `<th scope="col">${label}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table>`;

    const subscribers = data.subscribers[data.subscribers.length - 1].count;
    byId("channels").innerHTML =
      `<div class="gl card"><div class="ch">${dot("a")}${escapeHtml(data.channels.a)}</div><h2>${number(subscribers)} subscribers</h2></div>
      <div class="gl card"><div class="ch">${dot("b")}${escapeHtml(data.channels.b)}</div><h2>No numbers yet</h2></div>`;
  }

  function renderRenders() {
    const [tonight, ...later] = data.renders;
    const jobs = tonight.jobs.map(
      (job) => `<div class="job ${escapeHtml(job.state)}">${icon(job.state)}<div>
      <h3>${escapeHtml(job.name)}</h3><p class="s2">${escapeHtml(job.detail)}</p></div></div>`,
    );
    const checks = data.renderChecks.map((check) => `<li>${icon("ok")}<span>${escapeHtml(check)}</span></li>`);
    byId("render-tonight").innerHTML =
      `<h2>Tonight</h2>${jobs.join("")}<h2 class="gap">Before each night</h2><ul class="ck">${checks.join("")}</ul>`;
    byId("render-next").innerHTML = `<h2>Coming nights</h2>${later
      .map((night) => {
        const names =
          night.jobs.map((job) => `${escapeHtml(job.name)}<p class="s2">${escapeHtml(job.detail)}</p>`).join("") ||
          "Free";
        return `<div class="ni"><b>${day(night.at)}</b><div>${names}</div><span>${escapeHtml(night.jobs[0]?.time)}</span></div>`;
      })
      .join("")}`;
  }

  function render() {
    renderNav();
    byId("title").textContent = VIEWS.find((item) => item.id === view).title;
    for (const { id } of VIEWS) byId(`view-${id}`).hidden = id !== view;
    ({ home: renderHome, calendar: renderCalendar, numbers: renderNumbers, renders: renderRenders })[view]();
  }

  /* ---------- video details ---------- */
  const dialog = byId("dialog");
  function openVideo(id) {
    const video = data.calendar.find((item) => item.id === id);
    dialog.innerHTML = `<div class="dl"><button class="x" data-close aria-label="Close">${icon("close")}</button>
      <div>${picture(video, "cov")}</div><div>
      <div class="ch">${dot("a")}${dateTime(video.at)}</div><h2 id="dialog-title">${escapeHtml(video.title)}</h2>${status(video)}
      <p class="s2 gap">${escapeHtml(video.detail)}</p></div></div>`;
    dialog.showModal();
  }

  /* ---------- events ---------- */
  document.addEventListener("click", (event) => {
    if (event.target === dialog || event.target.closest("[data-close]")) return dialog.close();
    const button = event.target.closest("button");
    if (!button) return;
    const { video, metric: chosen, item, answer, undo } = button.dataset;
    if (video) openVideo(video);
    if (chosen) {
      metric = chosen;
      renderNumbers();
      document.querySelector(`[data-metric="${chosen}"]`).focus();
    }
    if (item) {
      answers[item] = answer; // connect your own backend here
      render();
    }
    if (undo) {
      delete answers[undo];
      render();
    }
  });

  function readAddress() {
    const id = location.hash.slice(1);
    view = VIEWS.some((item) => item.id === id) ? id : "home";
    render();
  }
  window.addEventListener("hashchange", () => {
    readAddress();
    window.scrollTo(0, 0);
    byId("title").focus({ preventScroll: true });
  });
  let frame;
  window.addEventListener("resize", () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(render);
  });
  readAddress();
})();
