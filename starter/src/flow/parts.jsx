// 卡片风格组件。小悠：「把这个每一个框框变成我们视频的那个风格的那个框框……你就像第一期。我们每个组件的风格。」
// 照第 01 期成片：米白卡片 + 粗黑边 + 黑色硬投影；窗口卡顶上一条「● ◦ ◦ 路径」小标题栏；淡紫横条带编号；荧光黄绿标签带黑边；
// 背景用底盘 World（薄荷底 + 两层点阵，无限画布，镜头在上面走）。真东西（钟、钱）也按这套画：粗黑描边、平涂、硬投影。
import React from 'react';
import {Img, OffthreadVideo, Sequence} from 'remotion';
import {C} from '../chassis.jsx';

const HARD = (px = 12) => `${px}px ${px}px 0 ${C.ink}`;
const mono = (size, extra = {}) => ({font: `700 ${size}px ${C.mono}`, color: C.ink, letterSpacing: 1, ...extra});
const bold = (size, extra = {}) => ({font: `900 ${size}px ${C.font}`, color: C.ink, lineHeight: 1.15, ...extra});
export const STYLE = {HARD, mono, bold};

/** 卡片：米白（或指定颜色）+ 粗黑边 + 硬投影。lit = 0–1 荧光黄绿外圈 */
export function Card({rect, color = C.card, rot = 0, lit = 0, border = 5, shadow = 12, dashed = false, radius = 12, style, children}) {
  const {x, y, w, h} = rect;
  const ring = lit > 0 ? `0 0 0 ${10 * lit}px ${C.hi}, ` : '';
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, transform: rot ? `rotate(${rot}deg)` : undefined,
      background: color, border: `${border}px ${dashed ? 'dashed' : 'solid'} ${C.ink}`, borderRadius: radius,
      boxShadow: dashed ? (lit > 0 ? `0 0 0 ${10 * lit}px ${C.hi}` : 'none') : `${ring}${HARD(shadow)}`, overflow: 'hidden', ...style}}>
      {children}
    </div>
  );
}

/** 窗口卡顶上的小标题栏：● ◦ ◦ + 等宽小字路径 */
export function WinBar({path, h = 44}) {
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: h, borderBottom: `3px solid ${C.ink}`, display: 'flex', alignItems: 'center', gap: 8, padding: '0 16px', background: C.card}}>
      <i style={{width: 12, height: 12, borderRadius: 6, background: C.ink, display: 'block'}}/>
      <i style={{width: 12, height: 12, borderRadius: 6, border: `2px solid ${C.ink}`, display: 'block'}}/>
      <i style={{width: 12, height: 12, borderRadius: 6, border: `2px solid ${C.ink}`, display: 'block'}}/>
      <span style={{...mono(18), marginLeft: 10}}>{path}</span>
    </div>
  );
}

/** 编号横条（第一期「01 方法 / 02 步骤」那种） */
export function Row({rect, n, label, color = C.paper, rot = 0, lit = 0, dashed = false, size = 44}) {
  return (
    <Card rect={rect} color={color} rot={rot} lit={lit} border={4} shadow={dashed ? 0 : 8} dashed={dashed} radius={6}>
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', gap: 22, paddingLeft: 22}}>
        <span style={mono(size * 0.7)}>{n}</span>
        <span style={bold(size, {color: dashed ? '#555' : C.ink})}>{label}</span>
      </div>
    </Card>
  );
}

/** 荧光黄绿标签（黑边、硬投影） */
export function Chip({x, y, children, size = 40, color = C.hi, rot = 0, scale = 1, origin = '0 100%'}) {
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `rotate(${rot}deg) scale(${scale})`, transformOrigin: origin, background: color,
      border: `4px solid ${C.ink}`, boxShadow: HARD(7), padding: '4px 18px', whiteSpace: 'nowrap', ...bold(size, {color: color === C.ink ? C.hi : C.ink})}}>{children}</div>
  );
}

/** 第一期背景上的淡紫斜线纸（放在画布上，跟镜头走） */
export function LinedPaper({x, y, w = 1400, h = 260, rot = -12}) {
  return <div style={{position: 'absolute', left: x, top: y, width: w, height: h, transform: `rotate(${rot}deg)`, background: C.paper,
    backgroundImage: `repeating-linear-gradient(180deg, transparent 0 40px, rgba(17,17,17,.55) 40px 43px)`}}/>;
}

/** 插图：套第一期粗黑边相框；focus=[0–1,0–1] 是镜头在图里对准的点，zoom 是图比框大多少（镜头在图里移动靠改 focus） */
// 插图可以是一张图，也可以是一段 AI 动画（2026-11-27 小悠：「有的时候比较懒，我就只放一张图，有的时候勤快一点，我就会去把这个图做成一段AI动画」）。
// src 是 .mp4/.webm/.mov 就当动画放（静音），from = 动画从全片第几帧开始播（一般写插图开始撑开那一帧）。
const isVideo = (src) => /\.(mp4|webm|mov)(\?|$)/i.test(String(src));

export function Picture({rect, src, focus = [0.5, 0.5], zoom = 1.2, lit = 0, aspect = 941 / 1672, from = 0}) {
  const {x, y, w, h} = rect;
  const W = w * zoom, H = W * aspect;
  const left = Math.min(0, Math.max(w - W, w / 2 - focus[0] * W));
  const top = Math.min(0, Math.max(h - H, h / 2 - focus[1] * H));
  const b = Math.max(4, Math.min(10, w * 0.006));
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, border: `${b}px solid ${C.ink}`, borderRadius: 12, overflow: 'hidden', background: C.card,
      boxShadow: `${lit > 0 ? `0 0 0 ${10 * lit}px ${C.hi}, ` : ''}${HARD(Math.max(6, b * 1.6))}`}}>
      {isVideo(src)
        ? <Sequence from={from} layout="none"><OffthreadVideo src={src} muted style={{position: 'absolute', left, top, width: W, height: H}}/></Sequence>
        : <Img src={src} style={{position: 'absolute', left, top, width: W, height: H}}/>}
    </div>
  );
}

/** 钟：真的表盘，指针按 spin（圈数）转 */
export function Clock({rect, spin = 0, lit = 0}) {
  const {x, y, w, h} = rect, d = Math.min(w, h);
  const ring = lit > 0 ? `0 0 0 ${10 * lit}px ${C.hi}, ` : '';
  return (
    <div style={{position: 'absolute', left: x + (w - d) / 2, top: y + (h - d) / 2, width: d, height: d, borderRadius: '50%', background: '#fff',
      border: `${Math.max(4, d * 0.035)}px solid ${C.ink}`, boxShadow: `${ring}${HARD(Math.max(6, d * 0.04))}`}}>
      <svg viewBox="-100 -100 200 200" width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        {Array.from({length: 12}, (_, i) => { const a = (i / 12) * Math.PI * 2; const r0 = i % 3 ? 78 : 70; return <line key={i} x1={Math.sin(a) * r0} y1={-Math.cos(a) * r0} x2={Math.sin(a) * 86} y2={-Math.cos(a) * 86} stroke={C.ink} strokeWidth={i % 3 ? 4 : 8} strokeLinecap="round"/>; })}
        <line x1="0" y1="0" x2={Math.sin(spin * Math.PI * 2 / 12) * 42} y2={-Math.cos(spin * Math.PI * 2 / 12) * 42} stroke={C.ink} strokeWidth="10" strokeLinecap="round"/>
        <line x1="0" y1="0" x2={Math.sin(spin * Math.PI * 2) * 66} y2={-Math.cos(spin * Math.PI * 2) * 66} stroke={C.ink} strokeWidth="6" strokeLinecap="round"/>
        <circle r="9" fill={C.hi} stroke={C.ink} strokeWidth="4"/>
      </svg>
    </div>
  );
}

/** 钱：一叠硬币（left = 还剩几枚），每枚粗黑边、印 ¥ */
export function Coins({rect, total = 5, left = 5, lit = 0}) {
  const {x, y, w, h} = rect;
  const cw = Math.min(w, 220), ch = cw * 0.32;
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h}}>
      {Array.from({length: total}, (_, i) => i < left && (
        <div key={i} style={{position: 'absolute', left: (w - cw) / 2, top: h - ch - i * ch * 0.42, width: cw, height: ch, borderRadius: '50%',
          background: '#F2C94C', border: `4px solid ${C.ink}`, boxShadow: i === 0 ? HARD(6) : `0 4px 0 #C99A1E`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', ...bold(ch * 0.62)}}>{i === left - 1 ? '¥' : ''}</div>
      ))}
      {lit > 0 && <div style={{position: 'absolute', inset: -10, borderRadius: 20, boxShadow: `0 0 0 ${10 * lit}px ${C.hi}`}}/>}
    </div>
  );
}
