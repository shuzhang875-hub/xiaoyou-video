// 反例（故意留着对照，别照着做）：同一段稿子的旧做法。
// 结构上都过关：一样东西一路变下去、旧的退场、最后一帧一样。
// 毛病：开头的需求卡后来退场了，结尾换成一张「✓ 做好了」卡——观众看到的是一个成功标记，
// 没看到那一页 PPT 到底变成了什么。问「它做成了什么」，答不出来。正例看 Demo.jsx。
// 需求卡（方）→ 卡角的圆点撑开成大圆 → 大圆撑开成一张截图 → 截图里的「套用」按钮被拎出来 → 长成「做好了」卡。
// 每次换幕只带一样东西过去，旧的退场，最后一帧只留一样。
// 照着改：换掉 captions.json 和 voice（配音），改下面的 T（时间）、布局、镜头表。
import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {ease} from '../flow/ease.js';
import {prog, bump, grow, camTrack, settle, clamp01, lerp} from '../flow/core.js';
import {defineShots} from '../flow/shots.js';
import {Card, WinBar, Chip, STYLE} from '../flow/parts.jsx';
import {World, Hud, C} from '../chassis.jsx';
import captions from './captions.json';

export const BAD_FRAMES = 360;
const {bold} = STYLE;

// ── 布局（画布坐标，单位像素）
const SEED = {x: 950, y: 510, w: 20, h: 20};                 // 需求卡从这个点长出来
const NEED = {x: 660, y: 420, w: 600, h: 200};               // 需求卡（方）
const DOT = {x: 1225, y: 395, w: 60, h: 60};                 // 卡角的小圆点
const CIRCLE = {x: 710, y: 240, w: 500, h: 500};             // 大圆
const SHOT = {x: 360, y: 190, w: 1200, h: 700};              // 截图（窗口）
const BTN = {x: SHOT.x + 930, y: SHOT.y + 590, w: 220, h: 76};// 截图里的「套用」按钮
const DONE = {x: 610, y: 390, w: 700, h: 260};               // 「做好了」卡

// ── 时间（帧，30 帧 = 1 秒）
const T = {need: 10, dot: 90, shot: 175, btnLit: 265, done: 290, press: 324};

// ── 镜头：[帧, 画布x, 画布y, 缩放]。动画画面里镜头跟着话里的重点走。
const cam = camTrack([
  [0, 960, 520, 1.25], [80, 960, 520, 1.32],
  [100, 960, 490, 1.15], [170, 960, 490, 1.2],
  [205, 960, 540, 1.0], [236, 960, 540, 1.03], [264, 1260, 640, 1.5], [288, 1240, 630, 1.55],
  [318, 960, 520, 1.25], [360, 960, 520, 1.35],
]);

// ── 镜头表：每一次「变」登记一行。表不合格，渲染直接停下并说明哪里不对。
export const BAD_SHOTS = defineShots([
  {编号: '需求', 开始: T.need, 结束: T.need + 26, 画面里: ['需求卡'],
    想表达什么: '每次做 PPT 都从零开始', 因果: '有个需求 → 摆在面前', 换成什么: '需求卡', 先看哪: '需求卡',
    怎么变: '从画面中心一个点长出需求卡', 发现什么: '要做一页 PPT', 对准哪个字: 'PPT', 停在哪: '需求卡'},
  {编号: '模板', 开始: T.dot, 结束: T.dot + 26, 先点亮: true, 新幕: true, 接力: '需求卡·圆点', 画面里: ['圆'],
    想表达什么: '网上早有现成模板', 因果: '从零做 → 其实不用', 换成什么: '大圆「1200 套」', 先看哪: '需求卡·圆点',
    怎么变: '卡角圆点先亮，撑开成大圆，需求卡缩走', 发现什么: '有 1200 套', 对准哪个字: '1200', 停在哪: '圆'},
  {编号: '截图', 开始: T.shot, 结束: T.shot + 25, 新幕: true, 接力: '圆', 画面里: ['截图'],
    想表达什么: '挑一套截图存下来', 因果: '模板这么多 → 挑一套', 换成什么: '一张模板截图', 先看哪: '圆',
    怎么变: '大圆往外撑开，圆角变方，变成截图窗口', 发现什么: '就长这样', 对准哪个字: '截图', 停在哪: '截图'},
  {编号: '套用', 开始: T.btnLit, 结束: T.btnLit + 14, 先点亮: true, 画面里: ['截图'],
    想表达什么: '点一下套用', 因果: '挑好了 → 按这个按钮', 换成什么: '「套用」按钮亮起', 先看哪: '截图·套用按钮',
    怎么变: '镜头推到按钮，按钮亮', 发现什么: '按这里', 对准哪个字: '套用', 停在哪: '截图·套用按钮'},
  {编号: '做好了', 开始: T.done, 结束: T.done + 26, 新幕: true, 接力: '截图·套用按钮', 画面里: ['做好了'],
    想表达什么: '就做好了', 因果: '按下套用 → 做好了', 换成什么: '「✓ 做好了」卡', 先看哪: '截图·套用按钮',
    怎么变: '按钮被拎出来长成「做好了」卡，截图退场', 发现什么: '做好了', 对准哪个字: '做好了', 停在哪: '做好了'},
], {captions, cam, range: [0, BAD_FRAMES], 干净: true, 查做成了: false, 示范: true});   // 反例：故意不过「做成了」这条

const SUBS = captions.map((c) => [Math.round(c.start * 30), Math.round(c.end * 30), c.text]);

export function BadDemo() {
  const f = useCurrentFrame();

  // ① 需求卡从一个点长出来；② 时缩走退场
  const g1 = grow(f, {from: SEED, to: NEED, at: T.need - 8, lit: 0, mark: '画面中心'});
  const needOut = prog(f, T.dot + 10, T.dot + 22, ease.leave);
  // ② 圆点先亮，撑开成大圆
  const g2 = grow(f, {from: DOT, to: CIRCLE, at: T.dot, mark: '同一个圆'});
  // ③ 大圆撑开成截图，圆角慢慢变方
  const g3 = grow(f, {from: CIRCLE, to: SHOT, at: T.shot, lit: 6, mark: '圆里的字留到最后一刻'});
  const square = prog(f, T.shot + 6, T.shot + 24, ease.reveal);
  // ④ 按钮亮；⑤ 按钮被拎出来长成「做好了」，截图退场
  const btnLit = f < T.btnLit ? 0 : Math.min(1, (f - T.btnLit) / 8);
  const g5 = grow(f, {from: BTN, to: DONE, at: T.done, lit: 4, mark: '按钮的荧光绿'});
  const shotOut = prog(f, T.done + 6, T.done + 20, ease.leave);
  const pressK = bump(f, T.press, T.press + 8);

  return (
    <AbsoluteFill style={{background: C.mint}}>
      {/* 有配音时放开这一行，把配音放到 public/voice.mp3 */}
      {/* <Audio src={staticFile('voice.mp3')}/> */}
      <World keys={cam.keys.map(([fr, x, y, z]) => ({f: fr, x, y, z}))} ease={ease.camera}>
        {/* ① 需求卡 */}
        {f >= T.need - 8 && needOut < 1 && (() => {
          const r = g1.rect, k = 1 - needOut;
          const rr = {x: r.x + r.w * (1 - k) / 2, y: r.y + r.h * (1 - k) / 2 + needOut * 80, w: r.w * k, h: r.h * k};
          return (
            <Card rect={rr}>
              <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: g1.contentT * k, ...bold(64)}}>做一页 PPT</div>
            </Card>
          );
        })()}
        {/* ② 卡角圆点 → 大圆 */}
        {f >= T.need + 20 && square < 1 && (() => {
          const r = f < T.shot ? (f >= T.dot ? g2.rect : DOT) : g3.rect;
          const big = f >= T.dot + 10;
          const lit = f < T.shot ? g2.lit : g3.lit;
          const fade = 1 - clamp01((f - T.shot - 8) / 6);
          return (
            <div style={{position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: '50%', background: C.hi,
              border: `${big ? 8 : 5}px solid ${C.ink}`, boxShadow: `${lit > 0 ? `0 0 0 ${14 * lit}px #fff, ` : ''}${STYLE.HARD(big ? 14 : 6)}`,
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: f >= T.shot ? Math.max(fade, 0) : 1}}>
              {!big && <span style={bold(36)}>?</span>}
              {big && <div style={{textAlign: 'center', opacity: g2.contentT * fade}}>
                <div style={bold(150, {lineHeight: 1})}>1200</div>
                <div style={bold(54)}>套现成模板</div>
              </div>}
            </div>
          );
        })()}
        {/* ③ 截图窗口（圆撑开变方） */}
        {f >= T.shot + 6 && shotOut < 1 && (() => {
          const r = f < T.done ? g3.rect : SHOT, k = 1 - shotOut;
          const rr = {x: r.x + r.w * (1 - k) / 2, y: r.y + r.h * (1 - k) / 2, w: r.w * k, h: r.h * k};
          const rad = lerp(r.w / 2, 12, square);
          return (
            <Card rect={rr} radius={rad} shadow={14} style={{opacity: Math.min(1, square * 1.5) * k}}>
              <WinBar path="模板库 / PPT / 商务简约"/>
              <Img src={staticFile('demo/screenshot.svg')} style={{position: 'absolute', left: 0, top: 44, width: '100%', height: 'calc(100% - 44px)'}}/>
            </Card>
          );
        })()}
        {/* ④ 截图里的「套用」按钮：亮 → 被拎出来 */}
        {f >= T.shot + 18 && f < T.done + 30 && (() => {
          const r = f < T.done ? BTN : g5.rect;
          const lit = f < T.done ? btnLit : g5.lit;
          const away = f >= T.done ? g5.t : 0;
          return (
            <Card rect={r} color={C.hi} radius={lerp(10, 14, away)} lit={lit} shadow={lerp(6, 14, away)} style={{opacity: prog(f, T.shot + 18, T.shot + 24)}}>
              <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', ...bold(lerp(40, 96, away))}}>{away > 0.5 ? '✓ 做好了' : '套用'}</div>
            </Card>
          );
        })()}
        {/* ⑤ 「做好了」：按一下，最后一帧只留它 */}
        {f >= T.done + 30 && (() => {
          const s = 1 - 0.06 * pressK + settle(f, T.press + 8, {amp: 0.04});
          const r = {x: DONE.x + DONE.w * (1 - s) / 2, y: DONE.y + DONE.h * (1 - s) / 2, w: DONE.w * s, h: DONE.h * s};
          return (
            <Card rect={r} color={C.hi} radius={14} shadow={14 * (1 - pressK * 0.6)}>
              <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', ...bold(96 * s)}}>✓ 做好了</div>
            </Card>
          );
        })()}
      </World>
      <Hud left="MY CHANNEL" right="我的频道" subs={SUBS}/>
    </AbsoluteFill>
  );
}
