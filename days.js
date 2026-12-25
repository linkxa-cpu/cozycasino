"use strict";

/* The date, and a number made from any words. Everything that is the same for
   everybody on one day comes from these two. */
// the day, in the player's own timezone: everything daily turns over at their midnight
function todayKey(d) {
  d = d || new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') +
         '-' + String(d.getDate()).padStart(2, '0');
}

// FNV-1a over the date string. Deterministic everywhere, so two people on the
// same day get the same things without having to ask a server.
function dayHash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
