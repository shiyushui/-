/* 通用小工具 */
"use strict";

const TILE = 16;
const VIEW_W = 960;
const VIEW_H = 540;

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function clampInt(v, lo, hi) {
  return Math.round(clamp(v, lo, hi));
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fmt(n) {
  return Number.isInteger(n) ? n.toString() : n.toFixed(1);
}

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

function timeStr(hour) {
  const hh = String(Math.floor(hour)).padStart(2, "0");
  const mm = String(Math.floor((hour % 1) * 60)).padStart(2, "0");
  return `${hh}:${mm}`;
}
