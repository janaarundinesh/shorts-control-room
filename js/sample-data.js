// SAMPLE DATA. Every title, date and number in this file is made up.
// Replace this object with your own data to use the dashboard.
// Add image: "path/to/picture.jpg" to an item to show a picture instead of a plain colour.
// Dates are worked out from today, so the page always has something to show.
(() => {
  const HOUR = 36e5;
  const DAY = 24 * HOUR;
  const now = Date.now();
  const today = new Date();
  today.setHours(15, 0, 0, 0);
  const at = (days) => new Date(today.getTime() + days * DAY).toISOString();
  const ago = (hours) => new Date(now - hours * HOUR).toISOString();
  const COLORS = [
    "#f2b84b",
    "#43c6b8",
    "#5b3a6e",
    "#e4572e",
    "#f7a072",
    "#1f7a5a",
    "#7bc4c4",
    "#e06aa6",
    "#2f6db5",
    "#5a3fa0",
  ];
  const color = (n) => COLORS[n - 1];

  window.DASHBOARD_DATA = {
    channels: { a: "Channel A", b: "Channel B" },

    // Things that need an answer
    waiting: [
      {
        id: "check-1",
        channel: "a",
        due: at(1),
        color: color(1),
        title: "Check sample video 1",
        text: "Is the sound right?",
      },
      { id: "check-2", channel: "b", color: color(5), title: "Read sample script", text: "Is the story clear?" },
    ],

    // state: ok (scheduled), go (rendering), wait (planned), hold (waits for an answer)
    calendar: Array.from({ length: 10 }, (_, i) => ({
      id: `video-${i + 1}`,
      at: at(i + 1),
      color: color(i + 1),
      title: `Sample video ${i + 1}`,
      state: ["ok", "ok", "ok", "go", "wait", "ok", "hold", "ok", "wait", "hold"][i],
      status: [
        "Scheduled",
        "Scheduled",
        "Scheduled",
        "Rendering",
        "Planned",
        "Scheduled",
        "Preview first",
        "Scheduled",
        "Planned",
        "Preview first",
      ][i],
      detail: "Sample note about this video",
    })),
    plans: [
      { channel: "b", at: at(3), color: color(6), title: "Sample story 1", status: "Script is ready" },
      { channel: "b", at: at(9), color: color(8), title: "Sample story 2", status: "Preview comes next" },
    ],

    // One entry in points for every count
    videos: [
      {
        channel: "a",
        short: "Sample A",
        title: "Published sample A",
        color: "#2bb39f",
        published: ago(48),
        points: [
          { at: ago(36), views: 200, likes: 5, comments: 1 },
          { at: ago(12), views: 800, likes: 20, comments: 4 },
          { at: ago(2), views: 1000, likes: 30, comments: 5 },
        ],
      },
      {
        channel: "a",
        short: "Sample B",
        title: "Published sample B",
        color: "#ec7c4c",
        published: ago(30),
        points: [
          { at: ago(12), views: 300, likes: 10, comments: 2 },
          { at: ago(2), views: 600, likes: 24, comments: 3 },
        ],
      },
    ],
    subscribers: [
      { at: ago(48), count: 100 },
      { at: ago(2), count: 110 },
    ],

    // renders[0] is tonight
    renders: [
      {
        at: at(0),
        jobs: [
          { name: "Sample video 4", time: "until about 21:00", state: "go", detail: "Rendering now" },
          { name: "Sample video 5", time: "after that", state: "wait", detail: "Starts when the first one ends" },
        ],
      },
      { at: at(1), jobs: [{ name: "Sample story 1", time: "from 22:00", detail: "About 6 hours" }] },
      { at: at(2), jobs: [{ name: "Sample video 7", time: "from 22:00", detail: "About 3 hours" }] },
      { at: at(3), jobs: [] },
    ],
    renderChecks: ["Plugged in and lid open", "Online the whole time", "Enough free disk space"],
  };
})();
