// 你的风格（DESIGN）。整个工程的颜色和字体都从这里读。
// 没定好之前，你自己的片子渲染不了：镜头表检查会停下来，叫你先定风格。示范片和反例不受影响。
//
// 怎么定（SKILL 第 2 步，问题清单在 Skill 根目录 design-interview.md）：
//   1. AI 一句一句问你：讲什么给谁看、想让人觉得你是什么样的人、喜欢和不喜欢的样子……你的回答原话记进「问答」。
//   2. AI 按你的回答出 3 套候选，各做一段 10 秒会动的测试给你看。静图好看不代表动起来好看，这一步不能省。
//   3. 你挑一套、点头了，「确认」写你哪天、看了什么、怎么说的。AI 不能替你写确认。
//
// 不要直接照抄示范片的配色：示范配色只是让示范片能跑，用了它，你的片子会和别人长得一样。

export const DESIGN = {
  名字: '',        // 你的系列名，比如「三分钟讲透 AI」
  问答: [],        // AI 问你的问题和你的原话回答，比如 ['讲什么给谁看：教宝妈用 AI 做副业', '三个词：亲切、靠谱、好玩', …]
  静态参考: '',    // 选填：你给的参考图放在哪，比如 'public/design/参考/'；没有就留空
  动态测试: '',    // 10 秒动态测试片在哪，比如 'out/风格测试-10秒.mp4'
  确认: '',        // 比如「2026-12-01 我看过静态参考和动态测试，定了」
  颜色: {
    底色: null,    // 画布底色，整片面积最大的颜色，比如 '#F5F1E8'
    墨色: null,    // 线条、字、硬投影
    卡片: null,    // 卡片、窗口的底
    辅色: null,    // 第二种面积色
    强调: null,    // 只给「这一刻在看的那一样」用：点亮、高光、重点
  },
  字体: {
    正文: null,    // 比如 '"Noto Sans SC","Microsoft YaHei",sans-serif'
    等宽: null,    // 角标、路径、代码用，比如 'Consolas,"Courier New",monospace'
  },
};

// 只给示范片和反例用。你自己的片子不会用到它。
export const 示范风格 = {
  颜色: {底色: '#A8DCD3', 墨色: '#111111', 卡片: '#F4F1EA', 辅色: '#C9C2F2', 强调: '#D6F24B'},
  字体: {
    正文: '"Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif',
    等宽: '"JetBrains Mono",Consolas,"Courier New",monospace',
  },
};

const HEX = /^#[0-9a-fA-F]{6}$/;

/** 风格哪里还没定，一条条列出来；空数组 = 定好了。
 *  测试: true 是做 10 秒动态测试那一步：问答、颜色、字体填了就能渲染，还没「确认」也行。 */
export function designProblems(d = DESIGN, {测试 = false} = {}) {
  const out = [];
  const qa = Array.isArray(d.问答) ? d.问答.filter((x) => String(x || '').trim()) : [];
  if (qa.length < 3) out.push(`「问答」只有 ${qa.length} 条：先让 AI 按 design-interview.md 把风格问出来，回答原话记进去（至少 3 条）`);
  if (!测试) for (const k of ['名字', '动态测试', '确认']) if (!String(d[k] || '').trim()) out.push(`没填「${k}」`);
  for (const [k, v] of Object.entries(d.颜色 || {})) if (!HEX.test(String(v || ''))) out.push(`颜色「${k}」没填或不是 #RRGGBB`);
  for (const [k, v] of Object.entries(d.字体 || {})) if (!String(v || '').trim()) out.push(`字体「${k}」没填`);
  const same = Object.values(示范风格.颜色).every((v, i) => String(Object.values(d.颜色 || {})[i] || '').toLowerCase() === v.toLowerCase());
  if (same) out.push('五个颜色和示范配色一模一样：先做静态参考和动态测试，定你自己的颜色');
  return out;
}

const colorsReady = (d) => Object.values(d.颜色 || {}).every((v) => HEX.test(String(v || ''))) && Object.values(d.字体 || {}).every((v) => String(v || '').trim());

/** 整个工程用的颜色和字体：颜色字体填好了就用你的（动态测试时就能看到效果），没填先用示范的 */
const use = colorsReady(DESIGN) ? DESIGN : 示范风格;
export const PALETTE = {
  mint: use.颜色.底色, ink: use.颜色.墨色, card: use.颜色.卡片, paper: use.颜色.辅色, hi: use.颜色.强调,
  font: use.字体.正文, mono: use.字体.等宽,
};
