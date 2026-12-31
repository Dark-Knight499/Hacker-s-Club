// A steady beat for the countdown. Timers in here keep running when the tab is behind other tabs.
setInterval(() => postMessage(0), 250);
