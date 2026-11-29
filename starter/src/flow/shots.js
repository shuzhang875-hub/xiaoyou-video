// 镜头表。片子每一次「变」都要在这里登记一行，工程读这张表，表不合格就渲染不了。
// 一行 = 一次变化。字段说明见 rules.md 第二节：
//   想表达什么 · 因果 · 换成什么 · 先看哪 · 怎么变 · 发现什么 + 对准哪个字 · 停在哪（停多久由下一行的开始自动算）· 怎么接下一个（自动查）
// 开始、结束是帧号（30fps），这一段里只有这一处在变（镜头移动不算）。
import {W, H, toScreen} from './core.js';
import {designProblems} from '../design.js';

export const FIELDS = ['想表达什么', '因果', '换成什么', '先看哪', '怎么变', '发现什么', '对准哪个字', '停在哪'];
export const OVERLAP_OK = 3;   // 前后两处变化最多叠 3 帧（0.1 秒），再多就是两处一起变
export const HOLD_MAX = 60;    // 停住最多 2 秒；超过 2 秒镜头必须在慢推
export const WORD_SLACK = 15;  // 对准的字可以比变化早或晚 0.5 秒以内
export const ILL_MIN = 60;     // AI 插图整张展示至少 2 秒

// 插图和镜头是两条规则（2026-11-27 小悠定）：
//   插图：这句话已经翻译成这张图了，整张完整露出，至少 2 秒；镜头不摇、不推，不画圈、不加字。
//   插图本身可以是一张图，也可以是一段 AI 动画（图里的东西自己动），只要镜头不动（小悠 11-27 补）。
//   动画画面：话一直在说、重点一直在换，镜头跟着配音里的重点走（上面的「停死」「跟丢」检查只管动画画面）。
// 插图那一行写：插图: true，结束 = 整张撑开到位那一帧，插图到 = 开始缩回那一帧。

// 画面干净（2026-11-27 小悠定）。defineShots 传 干净: true 时查：
//   每一行写 画面里: [...]，是这一行停住时画面里看得见的东西（一样东西的一部分写成「页面·图片框」）。
//   ① 旧的退场：换一幕（写 新幕: true；插图那一行自动算换幕）要写 接力：从上一幕带过来的那一样东西。
//      上一幕别的东西不能出现在新一幕里；先看哪 = 接力，观众的眼睛跟着这一样东西走。
//      没写新幕、却和上一行一样东西都不挨着，也算偷偷换了一幕，要报。
//   ② 只带一样：接力只能写一样。
//   ③ 插图那一行画面里只有这张插图。
//   ④ 最后一帧只留一样东西。

// 先露出做不成，最后亲眼看到做成（2026-11-28 小悠定）。干净: true 时一起查：
//   defineShots 的选项写 做成了: '这几句讲完，观众亲眼看见哪件原本做不成的事做成了'（开工先答这一句）。
//   选项还要写 全稿: 整篇稿子（不只是这一段）。先读前后文，问题往往写在这一段前面。
//   问题第一次露出来的那一行写 卡住: '车·前轴'（一样东西·它缺的那个部位），出处: '稿子里提出这个问题的原话'。
//   出处必须在全稿里找得到：道具从稿子里已有的人、东西、任务来，不从动词来。
//   问题被解决的那一行写 做成: true，停在哪 = 卡住的那个部位：在同一个部位上看到结果，整样东西盖个勾不算。
//   从卡住到做成，那一样一直留在画面里（插图那几行除外）；它留着不算「旧的没退场」，其余东西照旧退场。

const sec = (f) => (f / 30).toFixed(2) + ' 秒';
const camMoves = (cam, a, b) => {
  if (!cam) return null;
  const p = cam(a), q = cam(b);
  return Math.abs(p[0] - q[0]) > 2 || Math.abs(p[1] - q[1]) > 2 || Math.abs(Math.log(q[2] / p[2])) > 0.004;
};

/**
 * 检查镜头表。有错就抛出（渲染直接停），一条条写清是哪一行、第几秒、违反了哪条。
 * @param shots    镜头表
 * @param captions 字幕 [{start, end, text}]（秒）
 * @param cam      镜头函数（camTrack 的返回值），用来查「镜头带路」和「停着有没有慢推」
 * @param range    [起帧, 止帧]，这张表管的范围
 */
const owner = (x) => String(x).split('·')[0];

export function checkShots(shots, {captions, cam, range, 干净: clean, 做成了: payoff, 全稿: fullScript, 查做成了: checkPayoff = true, 示范: isDemo = false, 风格测试: styleTest = false}) {
  const errs = [];
  // 风格没定，自己的片子渲染不了（示范片、反例写 示范: true 不查）
  if (!isDemo) { const d = designProblems(undefined, {测试: styleTest}); if (d.length) errs.push((styleTest ? '动态测试前先把风格问出来、填好颜色和字体（src/design.js）：' : '先定风格（src/design.js，SKILL 第 2 步：AI 反问把风格问出来 → 3 套候选做 10 秒动态测试 → 挑一套、写确认）：') + d.join('；')); }
  const id = (s, i) => `第 ${i + 1} 行「${s.编号 || '?'}」(${sec(s.开始)})`;
  // 卡住的那一样：从露出来到被解决这段时间里，它可以一直留着
  const stuckAt = shots.findIndex((s) => s.卡住);
  const doneAt = shots.findIndex((s, i) => s.做成 && i > stuckAt);
  const carrier = stuckAt >= 0 ? owner(shots[stuckAt].卡住) : null;
  const keeps = (i) => carrier && stuckAt >= 0 && i > stuckAt && (doneAt < 0 || i <= doneAt);
  shots.forEach((s, i) => {
    const miss = FIELDS.filter((k) => !s[k] || !String(s[k]).trim());
    if (miss.length) errs.push(`${id(s, i)} 没填：${miss.join('、')}`);
    if (!(s.结束 > s.开始)) errs.push(`${id(s, i)} 结束帧不在开始帧后面`);
    if (i && s.开始 < shots[i - 1].开始) errs.push(`${id(s, i)} 比上一行开始得早，表要按时间排`);
    // 对准哪个字：这个字要在这段时间附近的字幕里真的出现
    if (s.对准哪个字 && captions) {
      const hit = captions.some((c) => c.text.includes(s.对准哪个字) && c.start * 30 <= s.结束 + WORD_SLACK && c.end * 30 >= s.开始 - WORD_SLACK);
      if (!hit) errs.push(`${id(s, i)} 对准的字「${s.对准哪个字}」不在这段时间的配音里`);
    }
    if (s.插图) {
      if (!(s.插图到 > s.结束)) errs.push(`${id(s, i)} 是插图，要写「插图到」（开始缩回的那一帧）`);
      else {
        if (s.插图到 - s.结束 < ILL_MIN) errs.push(`${id(s, i)} 插图只完整停了 ${sec(s.插图到 - s.结束)}，至少 2 秒`);
        if (camMoves(cam, s.结束, s.插图到)) errs.push(`${id(s, i)} 插图展示时镜头在动：插图整张完整露出，镜头不动`);
      }
      if (s.屏幕上的字 && s.屏幕上的字.length) errs.push(`${id(s, i)} 插图上加了字（${s.屏幕上的字.join('、')}）：插图不画圈、不加字`);
    }
  });
  if (clean) shots.forEach((s, i) => {
    const on = s.画面里;
    if (!Array.isArray(on) || !on.length) { errs.push(`${id(s, i)} 没写「画面里」（停住时画面里看得见哪几样）`); return; }
    if (!on.includes(owner(s.停在哪))) errs.push(`${id(s, i)} 停在「${s.停在哪}」，可画面里没有它`);
    if (s.插图 && (on.length !== 1 || on[0] !== s.停在哪)) errs.push(`${id(s, i)} 是插图，画面里只能有这张插图，现在是：${on.join('、')}`);
    if (!i) return;
    const prev = shots[i - 1].画面里 || [];
    const newScene = s.新幕 || s.插图;
    if (newScene) {
      if (!s.接力 || Array.isArray(s.接力)) { errs.push(`${id(s, i)} 换了一幕，要写「接力」：从上一幕带过来的那一样东西（只能一样）`); return; }
      if (!prev.includes(owner(s.接力))) errs.push(`${id(s, i)} 接力的「${s.接力}」不在上一行的画面里`);
      if (s.先看哪 !== s.接力) errs.push(`${id(s, i)} 换幕时先看「${s.先看哪}」，接力的是「${s.接力}」：眼睛要跟着接力的那一样走`);
      const stay = prev.filter((x) => x !== owner(s.接力) && on.includes(x) && !(keeps(i) && x === carrier));
      if (stay.length) errs.push(`${id(s, i)} 换了一幕，上一幕的「${stay.join('、')}」还留在画面里：旧的要退场`);
    } else if (!on.some((x) => prev.includes(x))) {
      errs.push(`${id(s, i)} 画面里的东西和上一行一样都不挨着，等于换了一幕：写 新幕: true 和 接力`);
    }
  });
  if (clean && checkPayoff) {
    if (!payoff || !String(payoff).trim()) errs.push("没答「做成了」：开工先写一句，这几句讲完，观众亲眼看见哪件原本做不成的事做成了（defineShots 的选项 做成了: '…'）");
    const norm = (t) => String(t || '').replace(/[\s，。、！？!?,.：:；;「」“”"'…—\-]/g, '');
    if (!norm(fullScript)) errs.push('没给「全稿」：把整篇稿子（不只是这一段）写进 defineShots 的选项 全稿，先读前后文再选道具');
    if (stuckAt < 0) errs.push("没有一行写「卡住」：做不成的那件事要先在画面里露出来，那一行写 卡住: '那一样·缺的部位'");
    else {
      const s0 = shots[stuckAt];
      if (!String(s0.卡住).includes('·')) errs.push(`${id(s0, stuckAt)} 卡住写的是「${s0.卡住}」：要落到一个部位，写成「车·前轴」（哪一样·它缺的那一处）`);
      if (!norm(s0.出处)) errs.push(`${id(s0, stuckAt)} 卡住那一行没写「出处」：稿子里提出这个问题的原话`);
      else if (norm(fullScript) && !norm(fullScript).includes(norm(s0.出处))) errs.push(`${id(s0, stuckAt)} 出处「${s0.出处}」在全稿里找不到：问题要从稿子里来`);
      if (!(s0.画面里 || []).includes(carrier)) errs.push(`${id(s0, stuckAt)} 卡住的「${s0.卡住}」不在这一行的画面里：问题要看得见`);
      if (doneAt < 0) errs.push(`「${s0.卡住}」卡住以后，后面没有一行写 做成: true：观众要亲眼看到它被解决`);
      else {
        const s1 = shots[doneAt];
        if (!(s1.画面里 || []).includes(carrier) || s1.停在哪 !== s0.卡住) errs.push(`${id(s1, doneAt)} 做成了，但停在「${s1.停在哪}」，不是先前卡住的「${s0.卡住}」：要在同一个部位上看到结果，不靠盖章或换一张卡`);
        for (let i = stuckAt + 1; i < doneAt; i++) {
          const s = shots[i];
          if (!s.插图 && !(s.画面里 || []).includes(carrier)) errs.push(`${id(s, i)} 画面里没有卡住的「${carrier}」：它要一直留到被解决`);
        }
      }
    }
  }
  if (clean && range) {
    const last = shots[shots.length - 1];
    if (last && Array.isArray(last.画面里) && last.画面里.length !== 1) errs.push(`最后一帧画面里有 ${last.画面里.length} 样（${last.画面里.join('、')}）：最后只留一样`);
  }
  for (let i = 0; i < shots.length - 1; i++) {
    const a = shots[i], b = shots[i + 1];
    const aEnd = a.插图 && a.插图到 > a.结束 ? a.插图到 : a.结束;   // 插图停着是故意的，从它缩回开始算
    if (a.插图 && b.开始 < aEnd - OVERLAP_OK) errs.push(`${id(b, i + 1)} 在插图还没缩回时就开始变：插图展示时别的东西不动`);
    // 规则 5：一次一处
    if (b.开始 < a.结束 - OVERLAP_OK) errs.push(`${id(b, i + 1)} 和上一行叠了 ${a.结束 - b.开始} 帧：两处在同时变（一次只变一处）`);
    // 停多久
    const gap = b.开始 - aEnd;
    if (gap > HOLD_MAX && camMoves(cam, aEnd, b.开始) === false) errs.push(`${id(a, i)} 之后停了 ${sec(gap)}，镜头也没动：画面停死了`);
    // 切换不跟丢：停住的东西就是下一处先看的东西；不是同一个，就得靠镜头把眼睛带过去（规则 6），
    // 或者下一处先点亮要看的东西（规则 4，这一行写 先点亮: true）
    if (a.停在哪 !== b.先看哪 && !b.先点亮 && camMoves(cam, aEnd - OVERLAP_OK, b.开始 + 8) === false) {
      errs.push(`${id(b, i + 1)} 先看「${b.先看哪}」，可上一行停在「${a.停在哪}」，中间镜头没带过去，也没先点亮：观众会跟丢`);
    }
  }
  if (range) {
    const last = shots[shots.length - 1];
    if (last && range[1] - last.结束 > HOLD_MAX && camMoves(cam, last.结束, range[1]) === false) errs.push(`最后一行之后停了 ${sec(range[1] - last.结束)}，镜头也没动`);
  }
  return errs;
}

/** 在组件里用：表不合格就抛出，渲染不了 */
export function defineShots(shots, opts) {
  const errs = checkShots(shots, opts);
  if (errs.length) throw new Error('镜头表没过：\n' + errs.join('\n'));
  return shots;
}

/**
 * 取景提醒（不拦渲染，只报）：先看的东西在不在画面里；停住的主角有没有半个画面大。
 * rects: {名字: {x,y,w,h, space: 'world'|'screen'}}，没登记框的东西跳过并列出来。
 */
export function framingReport(shots, {cam, rects}) {
  const out = [], skipped = new Set();
  const screenRect = (name, f) => {
    const r = rects[name];
    if (!r) { skipped.add(name); return null; }
    return r.space === 'screen' ? r : toScreen(cam(f), r);
  };
  const inFrame = (r) => r.x >= -2 && r.y >= -2 && r.x + r.w <= W + 2 && r.y + r.h <= H + 2;
  shots.forEach((s, i) => {
    const a = screenRect(s.先看哪, s.开始 + 4);
    if (a && !inFrame(a)) out.push(`${sec(s.开始)}「${s.编号}」先看的「${s.先看哪}」有一部分在画面外`);
    const b = screenRect(s.停在哪, s.结束);
    if (b && !inFrame(b)) out.push(`${sec(s.结束)}「${s.编号}」停住的「${s.停在哪}」有一部分在画面外`);
    if (b && b.w < W / 2 && b.h < H / 2) out.push(`${sec(s.结束)}「${s.编号}」停住的「${s.停在哪}」只有 ${Math.round(b.w)}×${Math.round(b.h)}，不到半个画面`);
  });
  if (skipped.size) out.push(`没登记框、没查取景的：${[...skipped].join('、')}`);
  return out;
}
