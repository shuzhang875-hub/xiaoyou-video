// 缓动曲线（2026-11-27 从 motion.js 原样搬出来，数值一个没改）。
// 搬出来是为了让检查脚本（tools/flowcheck）不经过 .jsx 也能用同一套曲线。motion.js 从这里转出，旧片行为不变。
import {Easing} from 'remotion';

export const ease = {
  camera: Easing.bezier(0.3, 0, 0.25, 1),    // 镜头推拉摇移：起步果断，后段长收尾
  push: Easing.bezier(0.35, 0.1, 0.25, 1),
  reveal: Easing.bezier(0.16, 1, 0.3, 1),    // 出现、到位
  travel: Easing.bezier(0.22, 0.72, 0.22, 1),// 转交、飞过去：主要看落点
  process: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2), // 过程本身要被看清：搜索、展开、划线
  leave: Easing.bezier(0.5, 0, 0.75, 0.4),   // 离场：加速离开
  fall: (p) => p * p,                        // 重力下落
};
