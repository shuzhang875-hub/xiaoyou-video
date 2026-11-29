import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {Demo, DEMO_FRAMES} from './src/demo/Demo.jsx';
import {BadDemo, BAD_FRAMES} from './src/demo/BadDemo.jsx';

registerRoot(() => (
  <>
    <Composition id="Demo" component={Demo} width={1920} height={1080} fps={30} durationInFrames={DEMO_FRAMES}/>
    {/* 反例：同一段稿子的旧做法，结尾只盖一个「✓ 做好了」，留着对照 */}
    <Composition id="Bad" component={BadDemo} width={1920} height={1080} fps={30} durationInFrames={BAD_FRAMES}/>
  </>
));
