// 背景层（背景不动，只有前面在变）。
// 包在 <Backdrop> 里的东西被冻在第 0 帧：里面用 useCurrentFrame() 拿到的永远是 0，做不出动画。
// 镜头照常推拉（镜头在外层的 layerStyle 上），背景本身不变。
// 注意：如果手动把帧号当参数传进去（<WallDecor f={f}/>），冻不住。背景组件不许收帧号参数。
import React from 'react';
import {Freeze} from 'remotion';

export function Backdrop({children}) {
  return <Freeze frame={0}>{children}</Freeze>;
}
