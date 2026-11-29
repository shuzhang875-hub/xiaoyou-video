// 画布 + 镜头。
// 规则：所有画面都摆在同一张大画布（world）上，镜头在画布里推、拉、横移、跟随；
// 字幕和两角小字钉在屏幕上，不跟镜头动。
import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';

import {PALETTE} from './design.js';

// 颜色和字体一律从 design.js 读，不在这里改。mint=底色 ink=墨色 card=卡片 paper=辅色 hi=强调。
export const C = PALETTE;

// 全片统一的一条镜头曲线：起步干脆，落点长收。
export const camEase = Easing.bezier(0.72, 0, 0.18, 1);

// 镜头关键帧：{f, x, y, z}。相邻两帧位置不同 = 一次运动；相同 = 停住。
// 距离远的运动自动"先拉开再推近"，这是空间感的主要来源。
// ez：镜头曲线。不传 = 旧曲线 camEase（锁定旧片用）；新动效传 motion.js 的 ease.camera。
export function cameraAt(keys, frame, ez = camEase) {
  if (frame <= keys[0].f) return {...keys[0], vx: 0, vy: 0};
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (frame >= a.f && frame <= b.f) {
      const raw = (frame - a.f) / Math.max(1, b.f - a.f);
      const t = ez(raw);
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      // 三级运动：lv:1 换章节（先拉开再推近）；其余换站、站内挪焦点都不拉开，靠时长区分（换站约 0.7 秒，站内约 0.3 秒）
      const dip = b.lv === 1 ? Math.min(0.32, dist / 4200) : 0;
      // logz：穿进去的长推，按倍数匀速放大，越近越不会突然加速
      const z = b.logz ? a.z * Math.pow(b.z / a.z, t) : (a.z + (b.z - a.z) * t) * (1 - dip * Math.sin(Math.PI * raw));
      const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
      const t2 = ez(Math.min(1, raw + 1 / Math.max(1, b.f - a.f)));
      return {x, y, z, vx: (b.x - a.x) * (t2 - t), vy: (b.y - a.y) * (t2 - t)};
    }
  }
  const l = keys[keys.length - 1];
  return {...l, vx: 0, vy: 0};
}

// 世界层：薄荷纸底 + 点阵（点阵让观众感到镜头在空间里移动）。
// ease：镜头曲线（不传 = 旧曲线）。follow：跟拍，[(frame) => ({x, y, w}) | null]，w 是 0..1 的跟随权重：
// 镜头往主体这一帧真实所在的位置拉 w（2026-11-23：镜头跟住物件，不再和物件各走各的）。
export function World({keys, children, shakes = [], ease, follow}) {
  const frame = useCurrentFrame();
  let cam0 = cameraAt(keys, frame, ease);
  if (follow) for (const fn of follow) { const r = fn(frame); if (r && r.w > 0) cam0 = {...cam0, x: cam0.x + (r.x - cam0.x) * r.w, y: cam0.y + (r.y - cam0.y) * r.w}; }
  // 冲击抖动：在 shakes 列出的帧，画面按衰减正弦抖 7 帧（屏幕像素）
  let sx = 0, sy = 0;
  for (const [f0, amp] of shakes) { const d = frame - f0; if (d >= 0 && d < 7) { const k = amp * (1 - d / 7); sx += Math.sin(d * 2.6) * k; sy += Math.cos(d * 3.1) * k * 0.6; } }
  const cam = {...cam0, x: cam0.x - sx / cam0.z, y: cam0.y - sy / cam0.z};
  const tilt = Math.max(-5, Math.min(5, -cam.vx * 0.09));
  const tiltX = Math.max(-4, Math.min(4, cam.vy * 0.07));
  // 纸底只画屏幕大小，按镜头平移缩放，看起来和画布一起走（省内存）。
  const g1 = 64 * cam.z, g2 = 23 * cam.z;
  const px = 960 - cam.x * cam.z, py = 540 - cam.y * cam.z;
  return (
    <AbsoluteFill style={{background: C.mint, overflow: 'hidden'}}>
      <AbsoluteFill style={{
        backgroundImage: 'radial-gradient(rgba(17,17,17,.13) 2.2px, transparent 2.6px), radial-gradient(rgba(255,255,255,.22) 1.4px, transparent 1.8px)',
        backgroundSize: `${g1}px ${g1}px, ${g2}px ${g2}px`, backgroundPosition: `${px}px ${py}px, ${px + 9 * cam.z}px ${py + 13 * cam.z}px`}}/>
      <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080,
        transform: `rotate(${tilt * 0.12}deg)`}}>
        <div style={{position: 'absolute', left: 0, top: 0, width: 0, height: 0, transformOrigin: '0 0',
          transform: `translate(960px,540px) scale(${cam.z}) translate(${-cam.x}px,${-cam.y}px)`}}>
          {children}
        </div>
      </div>
    </AbsoluteFill>
  );
}

// 摆在画布上的东西：给中心点和尺寸。
export function Place({x, y, w, h, children, style}) {
  return <div style={{position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, ...style}}>{children}</div>;
}

export const shadow = `14px 16px 0 ${C.ink}, 0 30px 60px rgba(0,0,0,.18)`;

// 进场：放大落定 + 淡入。
export function pop(frame, start, dur = 12) {
  const p = interpolate(frame, [start, start + dur], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.2, 0.9, 0.3, 1.15)});
  return {opacity: Math.min(1, p * 1.6), transform: `scale(${0.9 + 0.1 * p}) translateY(${(1 - p) * 30}px)`};
}

// 2026-11-09 换克隆配音：外层按新时间画字幕时，用它关掉段内旧字幕。
export const HideSubs = React.createContext(false);

// 屏幕层：两角小字 + 字幕（不跟镜头）。
export function Hud({left, right, subs}) {
  const frame = useCurrentFrame();
  const hide = React.useContext(HideSubs);
  const s = hide ? null : subs.find(([a, b]) => frame >= a && frame < b);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: 56, top: 44, font: `500 26px ${C.mono}`, color: C.ink, letterSpacing: 1}}>{left}</div>
      <div style={{position: 'absolute', right: 56, top: 44, font: `500 26px ${C.mono}`, color: C.ink, letterSpacing: 1}}>{right}</div>
      {s && <div style={{position: 'absolute', left: '50%', top: 930, transform: 'translateX(-50%)', background: C.ink, color: '#fff',
        font: `900 40px ${C.font}`, padding: '8px 26px', whiteSpace: 'nowrap'}}>{s[2]}</div>}
    </AbsoluteFill>
  );
}

// 焦点框：荧光黄绿框 + 标签，外面压暗（在画布里，跟着镜头走）。
// reveal：新动效。框从左上角往右下展开、收起时反着收，标签从框角长出来；外面压暗照旧（压暗是退让焦点，允许）。
export function Focus({x, y, w, h, label, frame, start, end = 99999, reveal = false}) {
  const p = interpolate(frame, [start, start + 8, end, end + 6], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  if (p <= 0) return null;
  if (reveal) {
    const q = interpolate(frame, [start, start + 10, end, end + 8], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1)});
    return (
      <div style={{position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, borderRadius: 18, boxShadow: `0 0 0 4000px rgba(17,17,17,${0.38 * p})`}}>
        <div style={{position: 'absolute', inset: 0, border: `8px solid ${C.hi}`, borderRadius: 18, clipPath: `inset(0 ${(1 - q) * 100}% ${(1 - q) * 100}% 0)`}}/>
        {label && <div style={{position: 'absolute', left: -8, top: -64, transformOrigin: '0% 100%', transform: `scale(${q})`, background: C.hi, color: C.ink, font: `900 34px ${C.font}`, padding: '6px 18px', whiteSpace: 'nowrap', border: `4px solid ${C.ink}`}}>{label}</div>}
      </div>
    );
  }
  return (
    <div style={{position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, border: `8px solid ${C.hi}`, borderRadius: 18,
      boxShadow: `0 0 0 4000px rgba(17,17,17,${0.38 * p})`, opacity: p, transform: `scale(${1.06 - 0.06 * p})`}}>
      {label && <div style={{position: 'absolute', left: -8, top: -64, background: C.hi, color: C.ink, font: `900 34px ${C.font}`, padding: '6px 18px', whiteSpace: 'nowrap', border: `4px solid ${C.ink}`}}>{label}</div>}
    </div>
  );
}
