// Demo mode: runs first on every page of the demo copy.
// 1. Replaces localStorage with an in-memory store, so the demo never reads or writes real habit data.
// 2. Fills that store with sample habits, a few months of made-up history, goals, and mood.
// Reloading the page starts over with fresh sample data.
(function () {
  'use strict';

  var store = {};
  var memory = {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem: function (k, v) { store[k] = String(v); },
    removeItem: function (k) { delete store[k]; },
    clear: function () { store = {}; },
    key: function (i) { return Object.keys(store)[i] || null; },
    get length() { return Object.keys(store).length; }
  };
  Object.defineProperty(window, 'localStorage', { value: memory, configurable: true });
  if (window.localStorage !== memory) {
    document.write('<p style="font:16px sans-serif;padding:2em">Demo could not start: this browser does not allow the demo to keep its data separate. Please open it in Chrome or Edge.</p>');
    throw new Error('demo storage isolation failed');
  }

  // Deterministic random numbers, so the same sample history appears every time.
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var rand = rng(20261227);

  function ymd(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function daysAgo(n) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d; }

  var START = 90;
  var habits = [
    { id: 'h-gym', name: 'Go to the gym', type: 'weekly', days: [1, 3, 5], created: ymd(daysAgo(START)), p: 0.8 },
    { id: 'h-read', name: 'Read 20 pages', type: 'daily', days: [], created: ymd(daysAgo(START)), p: 0.7 },
    { id: 'h-clean', name: 'Clean the kitchen', type: 'weekly', days: [0], created: ymd(daysAgo(START)), p: 0.75 },
    { id: 'h-water', name: 'Drink 8 glasses of water', type: 'daily', days: [], created: ymd(daysAgo(START)), p: 0.8 },
    { id: 'h-walk', name: 'Walk 30 minutes', type: 'daily', days: [], created: ymd(daysAgo(60)), p: 0.6 },
    { id: 'h-call', name: 'Call a family member', type: 'weekly', days: [6], created: ymd(daysAgo(70)), p: 0.7 },
    { id: 'h-journal', name: 'Write in journal', type: 'daily', days: [], created: ymd(daysAgo(45)), p: 0.5 },
    { id: 'h-laundry', name: 'Do the laundry', type: 'weekly', days: [2], created: ymd(daysAgo(START)), p: 0.85 }
  ];

  function applies(h, date) {
    if (date < h.created) return false;
    if (h.type === 'daily') return true;
    return h.days.indexOf(date.getDay()) !== -1;
  }

  var log = {};
  for (var i = START; i >= 0; i--) {
    var d = daysAgo(i);
    var key = ymd(d);
    habits.forEach(function (h) {
      if (!applies(h, d)) return;
      if (rand() < h.p) {
        (log[key] || (log[key] = {}))[h.id] = 1;
      }
    });
  }

  var mood = {};
  for (var m = 60; m >= 0; m--) {
    var md = daysAgo(m);
    // Mostly good days, with the occasional rough one.
    var r = rand();
    mood[ymd(md)] = r < 0.05 ? 0 : r < 0.15 ? 1 : r < 0.35 ? 2 : r < 0.7 ? 3 : 4;
  }

  var monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(12, 0, 0, 0);
  var goals = [
    { id: 'g-gym', name: 'Gym 12 times this month', habitId: 'h-gym', target: 12, due: null, created: ymd(monthStart) },
    { id: 'g-read', name: 'Read on 60 days', habitId: 'h-read', target: 60, due: null, created: ymd(daysAgo(START)) }
  ];

  localStorage.setItem('habits-v1', JSON.stringify({
    habits: habits.map(function (h) { return { id: h.id, name: h.name, type: h.type, days: h.days, created: h.created }; }),
    log: log
  }));
  localStorage.setItem('habits-goals-v1', JSON.stringify(goals));
  localStorage.setItem('habits-mood-v1', JSON.stringify(mood));

  // A visible reminder on every page that this is sample data.
  document.addEventListener('DOMContentLoaded', function () {
    var bar = document.createElement('div');
    bar.setAttribute('role', 'status');
    bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:9999;padding:6px 12px;font:13px/1.4 system-ui,sans-serif;text-align:center;background:#1f2937;color:#fff;';
    bar.textContent = 'Demo with sample data. Changes reset when you reload this page.';
    document.body.appendChild(bar);
  });
})();
