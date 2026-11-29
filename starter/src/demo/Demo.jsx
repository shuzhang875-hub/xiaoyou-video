// 示范片段（12 秒）：先露出做不成，最后在同一样东西上看到做成。
// 做成了：一开始那张空白 PPT 页，最后被现成模板铺满，变成做好的一页。
// 空白页（卡住，一直留着）→ 页角圆点撑开成大圆「1200 套」→ 大圆撑开成模板截图 → 「套用」按钮亮
// → 截图缩小飞进空白页 → 模板在空白页上铺开（做成）。
// 空白页的标题框是「卡住」的那一处（出处：稿子第一句），留到被解决；其余东西换幕时照旧退场，最后一帧只留这一页。
// 照着改：换掉 captions.json 和 voice（配音），改下面的 T（时间）、布局、镜头表。
import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {ease} from '../flow/ease.js';
import {prog, bump, grow, camTrack, settle, hit, clamp01, lerp} from '../flow/core.js';
import {defineShots} from '../flow/shots.js';
import {Card, WinBar, STYLE} from '../flow/parts.jsx';
import {World, Hud, C} from '../chassis.jsx';
import captions from './captions.json';
import {全稿} from './script.js';

export const DEMO_FRAMES = 360;
const {bold, mono} = STYLE;

// ── 布局（画布坐标，单位像素）
const SEED = {x: 950, y: 545, w: 20, h: 20};                 // 空白页从这个点长出来
const PAGE = {x: 560, y: 330, w: 800, h: 450};               // 空白 PPT 页（16:9），卡住的那一样
const DOT = {x: 1310, y: 300, w: 60, h: 60};                 // 页角的小圆点
const CIRCLE = {x: 1520, y: 290, w: 500, h: 500};            // 大圆
const SHOT = {x: 1460, y: 230, w: 1100, h: 620};             // 模板截图（窗口）
const BTN = {x: SHOT.x + 850, y: SHOT.y + 520, w: 200, h: 70};// 截图里的「套用」按钮
const THUMB = {x: 860, y: 500, w: 200, h: 112};              // 截图缩成的小图，落在空白页中间
const SLIDE = {x: PAGE.x + 5, y: PAGE.y + 5, w: PAGE.w - 10, h: PAGE.h - 10}; // 铺满空白页

// ── 时间（帧，30 帧 = 1 秒）
const T = {page: 10, dot: 90, shot: 175, btnLit: 265, fly: 290, fill: 318};

// ── 镜头：[帧, 画布x, 画布y, 缩放]。动画画面里镜头跟着话里的重点走。
const cam = camTrack([
  [0, 960, 555, 1.3], [80, 960, 555, 1.36],
  [96, 1290, 545, 0.86], [170, 1290, 545, 0.9],
  [200, 1560, 545, 0.78], [236, 1560, 545, 0.8], [264, 1520, 620, 0.95], [288, 1525, 625, 0.97],
  [316, 960, 555, 1.2], [360, 960, 555, 1.32],
]);

// ── 镜头表：每一次「变」登记一行。表不合格，渲染直接停下并说明哪里不对。
export const DEMO_SHOTS = defineShots([
  {编号: '空白页', 开始: T.page, 结束: T.page + 26, 画面里: ['空白页'], 卡住: '空白页·标题框', 出处: '每次做 PPT 都从零开始',
    想表达什么: '每次做 PPT 都从零开始', 因果: '什么都没有 → 只能从空白页做起', 换成什么: '一张空白 PPT 页', 先看哪: '空白页',
    怎么变: '从画面中心一个点长出空白页，光标在空标题里闪', 发现什么: '这一页还是空的', 对准哪个字: 'PPT', 停在哪: '空白页'},
  {编号: '模板', 开始: T.dot, 结束: T.dot + 26, 先点亮: true, 新幕: true, 接力: '空白页·圆点', 画面里: ['空白页', '圆'],
    想表达什么: '网上早有现成模板', 因果: '从零做 → 其实不用', 换成什么: '大圆「1200 套」', 先看哪: '空白页·圆点',
    怎么变: '页角圆点先亮，撑开成大圆，空白页留在旁边', 发现什么: '有 1200 套', 对准哪个字: '1200', 停在哪: '圆'},
  {编号: '截图', 开始: T.shot, 结束: T.shot + 25, 新幕: true, 接力: '圆', 画面里: ['空白页', '截图'],
    想表达什么: '挑一套截图存下来', 因果: '模板这么多 → 挑一套', 换成什么: '一张模板截图', 先看哪: '圆',
    怎么变: '大圆往外撑开，圆角变方，变成截图窗口', 发现什么: '就长这样', 对准哪个字: '截图', 停在哪: '截图'},
  {编号: '套用', 开始: T.btnLit, 结束: T.btnLit + 14, 先点亮: true, 画面里: ['空白页', '截图'],
    想表达什么: '点一下套用', 因果: '挑好了 → 按这个按钮', 换成什么: '「套用」按钮亮起', 先看哪: '截图·套用按钮',
    怎么变: '镜头推到按钮，按钮亮', 发现什么: '按这里', 对准哪个字: '套用', 停在哪: '截图·套用按钮'},
  {编号: '飞进', 开始: T.fly, 结束: T.fly + 26, 画面里: ['空白页'],
    想表达什么: '模板用到这一页上', 因果: '按下套用 → 模板飞向空白页', 换成什么: '截图缩成小图', 先看哪: '截图·套用按钮',
    怎么变: '截图缩小，走弧线飞进空白页中间，空白页被砸得一沉', 发现什么: '模板落到这一页了', 对准哪个字: '套用', 停在哪: '空白页'},
  {编号: '做成', 开始: T.fill, 结束: T.fill + 28, 画面里: ['空白页'], 做成: true,
    想表达什么: '就做好了', 因果: '模板落上去 → 空白页变成做好的一页', 换成什么: '铺满模板的那一页', 先看哪: '空白页',
    怎么变: '小图在页上撑开，铺满整页，空着的标题框变成「年度工作汇报」', 发现什么: '刚才空着的标题框有了内容，这页做好了', 对准哪个字: '做好了', 停在哪: '空白页·标题框'},
], {captions, cam, range: [0, DEMO_FRAMES], 干净: true, 全稿, 示范: true,
  做成了: '一开始那张空白 PPT 页，最后被现成模板铺满，变成做好的一页'});

const SUBS = captions.map((c) => [Math.round(c.start * 30), Math.round(c.end * 30), c.text]);

// 模板那一页的版式（截图里看到的、最后铺到空白页上的是同一套）
function Slide({k = 1}) {
  return (
    <div style={{position: 'absolute', inset: 0, background: C.card}}>
      <div style={{position: 'absolute', left: '5%', top: '8%', width: '56%', height: '70%', background: C.paper, border: `${4 * k}px solid ${C.ink}`, borderRadius: 10 * k}}>
        <div style={{position: 'absolute', left: '8%', top: '18%', ...bold(56 * k)}}>年度工作汇报</div>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{position: 'absolute', left: '8%', top: `${52 + i * 13}%`, width: `${[62, 48, 55][i]}%`, height: 14 * k, borderRadius: 7 * k, background: C.ink, opacity: 0.75}}/>
        ))}
      </div>
      <div style={{position: 'absolute', left: '65%', top: '8%', width: '30%', height: '33%', background: C.mint, border: `${4 * k}px solid ${C.ink}`, borderRadius: 10 * k}}/>
      <div style={{position: 'absolute', left: '65%', top: '45%', width: '30%', height: '33%', background: C.hi, border: `${4 * k}px solid ${C.ink}`, borderRadius: 10 * k}}/>
    </div>
  );
}

export function Demo() {
  const f = useCurrentFrame();

  // ① 空白页从一个点长出来，之后一直留着
  const g1 = grow(f, {from: SEED, to: PAGE, at: T.page - 8, lit: 0, mark: '画面中心'});
  // ② 页角圆点先亮，撑开成大圆
  const g2 = grow(f, {from: DOT, to: CIRCLE, at: T.dot, mark: '同一个圆'});
  // ③ 大圆撑开成截图，圆角慢慢变方
  const g3 = grow(f, {from: CIRCLE, to: SHOT, at: T.shot, lit: 6, mark: '圆里的字留到最后一刻'});
  const square = prog(f, T.shot + 6, T.shot + 24, ease.reveal);
  // ④ 按钮亮
  const btnLit = f < T.btnLit ? 0 : Math.min(1, (f - T.btnLit) / 8);
  // ⑤ 截图缩成小图飞进空白页，落下时页被砸得一沉
  const g5 = grow(f, {from: SHOT, to: THUMB, at: T.fly, lit: 0, dur: 18, arcPx: 120, mark: '截图里的版式'});
  const land = T.fly + 2 + 18 + 3;
  const knock = hit(f, [{at: land, dir: [0, 1], amp: 14}]);
  // ⑥ 小图在页上撑开，铺满整页
  const g6 = grow(f, {from: THUMB, to: SLIDE, at: T.fill, lit: 6, mark: '小图的版式'});
  const done = f >= T.fill + 8;
  const pop = settle(f, T.fill + 24, {amp: 0.03});

  const blink = Math.floor(f / 15) % 2 === 0;

  return (
    <AbsoluteFill style={{background: C.mint}}>
      {/* 有配音时放开这一行，把配音放到 public/voice.mp3 */}
      {/* <Audio src={staticFile('voice.mp3')}/> */}
      <World keys={cam.keys.map(([fr, x, y, z]) => ({f: fr, x, y, z}))} ease={ease.camera}>
        {/* ① 空白页：卡住的那一样，一直留到被铺满 */}
        {f >= T.page - 8 && (() => {
          const r0 = f < T.page + 26 ? g1.rect : PAGE;
          const s = 1 + pop;
          const r = {x: r0.x + r0.w * (1 - s) / 2, y: r0.y + r0.h * (1 - s) / 2 + knock.y, w: r0.w * s, h: r0.h * s};
          return (
            <Card rect={r} color={C.card} radius={10} shadow={14} lit={done ? g6.lit : 0}>
              {!done && <div style={{position: 'absolute', inset: 0, opacity: g1.contentT}}>
                <div style={{position: 'absolute', left: '10%', top: '22%', width: '80%', height: '26%', border: `4px dashed rgba(17,17,17,.45)`, borderRadius: 8,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', ...mono(34), color: 'rgba(17,17,17,.5)'}}>
                  单击此处添加标题<span style={{display: 'inline-block', width: 4, height: 44, marginLeft: 8, background: C.ink, opacity: blink ? 1 : 0}}/>
                </div>
                <div style={{position: 'absolute', left: '10%', top: '56%', width: '80%', height: '28%', border: `4px dashed rgba(17,17,17,.3)`, borderRadius: 8}}/>
              </div>}
            </Card>
          );
        })()}
        {/* 页角的小圆点（第二幕的接力） */}
        {f >= T.page + 20 && f < T.dot + 10 && (
          <div style={{position: 'absolute', left: DOT.x, top: DOT.y, width: DOT.w, height: DOT.h, borderRadius: '50%', background: C.hi,
            border: `5px solid ${C.ink}`, boxShadow: `${g2.lit > 0 ? `0 0 0 ${14 * g2.lit}px #fff, ` : ''}${STYLE.HARD(6)}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: prog(f, T.page + 20, T.page + 28)}}>
            <span style={bold(32)}>?</span>
          </div>
        )}
        {/* ② 圆点 → 大圆 → 撑开成截图 */}
        {f >= T.dot + 10 && square < 1 && (() => {
          const r = f < T.shot ? g2.rect : g3.rect;
          const lit = f < T.shot ? g2.lit : g3.lit;
          const fade = 1 - clamp01((f - T.shot - 8) / 6);
          return (
            <div style={{position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: '50%', background: C.hi,
              border: `8px solid ${C.ink}`, boxShadow: `${lit > 0 ? `0 0 0 ${14 * lit}px #fff, ` : ''}${STYLE.HARD(14)}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: f >= T.shot ? Math.max(fade, 0) : 1}}>
              <div style={{textAlign: 'center', opacity: g2.contentT * fade}}>
                <div style={bold(150, {lineHeight: 1})}>1200</div>
                <div style={bold(54)}>套现成模板</div>
              </div>
            </div>
          );
        })()}
        {/* ③ 截图窗口（圆撑开变方）→ ⑤ 缩成小图飞进空白页 */}
        {f >= T.shot + 6 && f < T.fill + 10 && (() => {
          const flying = f >= T.fly;
          const r = flying ? (f < T.fill ? g5.rect : THUMB) : f < T.shot + 40 ? g3.rect : SHOT;
          const rad = flying ? lerp(12, 6, g5.t) : lerp(r.w / 2, 12, square);
          const bar = flying ? 1 - clamp01(g5.t * 2) : 1;
          const out = f >= T.fill + 6 ? 0 : 1;   // 铺开那一刻小图交给页面，同一时刻只留一份
          return (
            <Card rect={{...r, y: r.y + (f >= land ? knock.y : 0)}} radius={rad} shadow={flying ? lerp(14, 4, g5.t) : 14}
              style={{opacity: Math.min(1, square * 1.5) * out}}>
              {bar > 0 && <div style={{opacity: bar}}><WinBar path="模板库 / PPT / 商务简约"/></div>}
              <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, top: 44 * bar}}>
                {flying ? <Slide k={r.w / SLIDE.w}/> : <Img src={staticFile('demo/screenshot.svg')} style={{width: '100%', height: '100%'}}/>}
              </div>
            </Card>
          );
        })()}
        {/* ④ 截图里的「套用」按钮：亮，按下后跟着截图一起飞走 */}
        {f >= T.shot + 18 && f < T.fly + 4 && (
          <Card rect={BTN} color={C.hi} radius={10} lit={btnLit} shadow={6 - 4 * bump(f, T.btnLit + 14, T.btnLit + 22)}
            style={{opacity: prog(f, T.shot + 18, T.shot + 24) * (1 - prog(f, T.fly, T.fly + 4))}}>
            <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', ...bold(38)}}>套用</div>
          </Card>
        )}
        {/* ⑥ 小图在空白页上撑开、铺满：同一张页做好了 */}
        {f >= T.fill && (() => {
          const r0 = g6.rect, s = 1 + pop;
          const r = {x: r0.x + r0.w * (1 - s) / 2, y: r0.y + r0.h * (1 - s) / 2 + knock.y, w: r0.w * s, h: r0.h * s};
          return (
            <div style={{position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, overflow: 'hidden', borderRadius: 6}}>
              <Slide k={r.w / SLIDE.w}/>
            </div>
          );
        })()}
      </World>
      <Hud left="MY CHANNEL" right="我的频道" subs={SUBS}/>
    </AbsoluteFill>
  );
}
