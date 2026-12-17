import { createAudioFactory } from './audio.js';
import { createImageChallenges } from './photos.js';
import { makeSlide } from './slide.js';
import { makeTurn } from './turn.js';
import { heading } from '../ui/icons.js';

/**
 * 新题型在这里注册，同时更新 core/policy.js、types/index.d.ts 和端到端用例。
 * 工厂只负责内容区，绝不能自行通知宿主通过或启动整页计时器。
 * @typedef {Object} Challenge
 * @property {()=>boolean} check 读取当前输入，同步返回本题是否答对。
 * @property {()=>string} hint 纯文本提示。
 * @property {()=>boolean} [empty] 是否需要先提示补全输入。
 * @property {string} [emptyMessage]
 * @property {()=>boolean} [pending] 资源尚未就绪时暂缓提交。
 * @property {()=>void} [pause] 界面失焦或正在判定时停止播放。
 * @property {()=>void} [focus] 首个可操作元素。
 * @property {()=>void} [destroy] 切题、重置、卸载时释放所有资源。
 * @property {string} [title] 自定义无障碍标题。
 */
export function factories(context) {
  const { host, photos } = context;
  const api = { heading, wall: photos.find((photo) => photo.kind === 'sky').url };
  return {
    ...createImageChallenges(context),
    turn: () => makeTurn(host, api),
    slide: () => makeSlide(host, api),
    audio: createAudioFactory(context),
  };
}
