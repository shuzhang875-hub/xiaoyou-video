// 公用部件 · 核心：镜头、换形、长成、受力、跟随、挤压拉伸。
// 规则见 Skill 根目录的 rules.md。
import {ease} from './ease.js';
import {PALETTE} from '../design.js';

export const W = 1920, H = 1080, FPS = 30;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const prog = (f, a, b, e = ease.reveal) => e(clamp01((f - a) / (b - a)));
export const arc = (t, h) => -Math.sin(t * Math.PI) * h;
/** 亮一下：a 到 b 之间从 0 升到 1 再落回 0 */
export const bump = (f, a, b) => (f >= a && f < b ? Math.sin(((f - a) / (b - a)) * Math.PI) : 0);
export const lerpRect = (a, b, t) => ({x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t)});
export const FULL = {x: 0, y: 0, w: W, h: H};

// ── 镜头：[帧, 世界x, 世界y, 缩放]。镜头只负责把眼睛带到下一个要变的东西（规则 6），自己不制造新东西。
export function camTrack(keys) {
  for (let i = 1; i < keys.length; i++) {
    if (!(keys[i][0] > keys[i - 1][0])) throw new Error(`镜头关键帧第 ${i} 个的帧号 ${keys[i][0]} 没有比前一个大`);
  }
  const at = (f) => {
    if (f <= keys[0][0]) return keys[0].slice(1);
    for (let i = 0; i < keys.length - 1; i++) {
      const [f0, x0, y0, s0] = keys[i], [f1, x1, y1, s1] = keys[i + 1];
      if (f <= f1) {
        const t = ease.camera((f - f0) / (f1 - f0));
        return [lerp(x0, x1, t), lerp(y0, y1, t), Math.exp(lerp(Math.log(s0), Math.log(s1), t))];
      }
    }
    return keys[keys.length - 1].slice(1);
  };
  at.keys = keys;
  return at;
}
/** 世界坐标的框 → 屏幕坐标 */
export const toScreen = (cam, r) => {
  const [cx, cy, s] = cam;
  return {x: W / 2 + (r.x - cx) * s, y: H / 2 + (r.y - cy) * s, w: r.w * s, h: r.h * s};
};
/** 一层世界（k 是远近：远处 <1 走得慢，前景 >1 走得快） */
export const layerStyle = (cam, k, size = [3840, 2160]) => {
  const [cx, cy, s] = cam;
  return {position: 'absolute', left: 0, top: 0, width: size[0], height: size[1], transformOrigin: '0 0', transform: `translate(${W / 2 - cx * s * k}px, ${H / 2 - cy * s * k}px) scale(${s * k})`};
};

// ── 换形：一个东西变成另一个东西（规则 1、2、4）
export const LIT_FRAMES = 8;   // 先点亮多久再变（约 0.27 秒）
/**
 * 新形状从旧形状的位置长出来，先点亮旧的，再变。
 * @param f      当前帧
 * @param from   旧东西的框（必须有：新东西必须从一个已经在画面里的东西身上长出来）
 * @param to     新东西最后的框
 * @param at     开始点亮的帧
 * @param dur    变的帧数
 * @param mark   新东西身上留着旧东西的哪个记号（必须写：同一张纸、同一个数字、同一行字……）
 * @returns {lit: 0–1 亮度, t: 0–1 变到哪了, rect: 当前的框, on: 这一帧在不在变}
 */
export function morph(f, {from, to, at, dur = 12, lit = LIT_FRAMES, mark, e = ease.travel}) {
  if (!from) throw new Error('换形缺少 from：新东西必须从画面里已有的东西身上长出来（规则 1）');
  if (!mark) throw new Error('换形缺少 mark：要写明新东西留着旧东西的哪个记号（规则 2）');
  if (at == null) throw new Error('换形缺少 at');
  const t = prog(f, at + lit, at + lit + dur, e);
  const litK = f < at ? 0 : f < at + lit ? (f - at) / lit : 1 - clamp01((f - at - lit - dur) / 6);
  return {lit: litK, t, rect: lerpRect(from, to || from, t), on: f >= at && f < at + lit + dur};
}
/**
 * 长成：一个东西撑开、长成另一个东西，变化过程看得见（DESIGN「图形之间 12 原则」第 1、2、4、5、6、7 条）。
 * 顺序：先点亮 → 往里收一下（缩到 97%，预备）→ 先横着撑开 → 晚 3 帧再竖着撑开 → 强缓出停住；
 *       走的路线带一点弧线；里面的字比外框晚 4 帧跟上（contentT）。
 * 和 morph 一样必须写 from 和 mark。
 */
export function grow(f, {from, to, at, dur = 12, lit = LIT_FRAMES, mark, lagH = 3, lagIn = 4, arcPx = 40}) {
  if (!from) throw new Error('长成缺少 from：新东西必须从画面里已有的东西身上长出来');
  if (!mark) throw new Error('长成缺少 mark：要写明留着旧东西的哪个记号');
  const a0 = at + lit;                         // 点亮完开始变
  const pre = clamp01((f - a0) / 2) * (1 - clamp01((f - a0 - 2) / 2)); // 2 帧往里收，2 帧回来
  const s0 = a0 + 2;
  const tw = prog(f, s0, s0 + dur, ease.reveal);
  const th = prog(f, s0 + lagH, s0 + lagH + dur, ease.reveal);
  const tp = prog(f, s0, s0 + dur + lagH, ease.travel);
  const cx = lerp(from.x + from.w / 2, to.x + to.w / 2, tp), cy = lerp(from.y + from.h / 2, to.y + to.h / 2, tp) + arc(tp, arcPx);
  const k = 1 - 0.03 * pre;
  const os = 1 + settle(f, s0 + dur + lagH, {amp: 0.05});   // 到位冲过头一点再回来（跟随）
  const w = lerp(from.w, to.w, tw) * k * os, h = lerp(from.h, to.h, th) * k * os;
  const litK = f < at ? 0 : f < a0 ? (f - at) / lit : 1 - clamp01((f - s0 - dur - lagH) / 6);
  return {lit: litK, t: Math.min(tw, th), rect: {x: cx - w / 2, y: cy - h / 2, w, h}, contentT: prog(f, s0 + lagIn, s0 + lagIn + dur, ease.reveal), on: f >= at && f < s0 + dur + lagH};
}
// ── 受力、跟随、挤压拉伸（2026-11-27 小悠：「两个图形之间相互碰撞的话，有没有那种受力被带动的感觉，和图形的跟随次要运动」「还有运动时候的挤压和拉伸」）
// 一根阻尼弹簧：从 0 出发，先冲向 dir，再回弹过一点，最后停住。被撞的、被带动的、停下后晃一下的，都用它。
const spring = (t, zeta, omega) => (t <= 0 ? 0 : Math.exp(-zeta * omega * t) * Math.sin(omega * Math.sqrt(1 - zeta * zeta) * t));
/**
 * 受力：at 帧被撞到，往 dir（[x,y] 方向）被推出 amp 像素，再弹回原位。lag：被撞的东西晚几帧才动（越远越晚）。
 * hits 可以是一串 [{at, dir, amp}]，位移叠加。返回 {x, y, rot}：rot 是顺着受力方向的小歪斜（度）。
 */
export function hit(f, hits, {lag = 2, zeta = 0.42, omega = 15, tilt = 0.12} = {}) {
  let x = 0, y = 0;
  for (const h of [].concat(hits)) {
    const k = spring((f - h.at - lag) / FPS, zeta, omega) * (h.amp ?? 16);
    x += (h.dir?.[0] ?? 0) * k; y += (h.dir?.[1] ?? 1) * k;
  }
  return {x, y, rot: x * tilt};
}
/** 到位后的余震：东西在 at 帧停下，冲过头一点再回来；返回 0 附近的系数，乘到缩放或位移上 */
export const settle = (f, at, {amp = 0.05, zeta = 0.5, omega = 18} = {}) => spring((f - at) / FPS, zeta, omega) * amp;
/** 跟随：挂在别人身上的东西比带它的晚 lag 帧（传一个按帧求值的函数） */
export const follow = (fn, f, lag = 3) => fn(f - lag);
/**
 * 挤压和拉伸：动得越快，顺着运动方向拉长、横向变细（体积不变）；落地那一下压扁再弹回。
 * pos：按帧求 [x,y] 的函数（用来算速度）；land：落地帧（可不传）；返回 CSS transform 片段（绕中心）。
 */
export function squashStretch(f, pos, {land, k = 0.0045, max = 0.35, squash = 0.22} = {}) {
  const [x0, y0] = pos(f - 1), [x1, y1] = pos(f);
  const vx = x1 - x0, vy = y1 - y0, v = Math.hypot(vx, vy);
  const st = Math.min(max, v * k);
  const ang = v > 0.5 ? (Math.atan2(vy, vx) * 180) / Math.PI : 0;
  let sq = 0;
  if (land != null && f >= land) sq = Math.max(0, spring((f - land) / FPS, 0.45, 20)) * squash;
  return `rotate(${ang}deg) scale(${1 + st}, ${1 / (1 + st)}) rotate(${-ang}deg) scale(${1 + sq}, ${1 - sq})`;
}

export const glowRing =(k, px = 12, color = PALETTE.hi) => (k > 0 ? `0 0 0 ${px * k}px ${color}` : 'none');
