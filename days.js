"use strict";

/* The date, and a number made from any words. Everything that is the same for
   everybody on one day comes from these two. */
/* One day for the whole casino, turning over at 4 in the morning, Eastern, summer
   and winter: everything daily changes at the same moment for everybody. */
const DAY_TURNS = 4, dayClock = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric' });
function dayNo(d) {
  const p = {}; for (const x of dayClock.formatToParts(d)) p[x.type] = +x.value;
  return Date.UTC(p.year, p.month - 1, p.day) / 864e5 - (p.hour < DAY_TURNS ? 1 : 0);
}
const todayKey = d => new Date(dayNo(d || new Date()) * 864e5).toISOString().slice(0, 10);

// FNV-1a over the date string. Deterministic everywhere, so two people on the
// same day get the same things without having to ask a server.
function dayHash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
