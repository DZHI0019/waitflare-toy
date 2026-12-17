// @ts-check
import { scenarios } from '../errors/catalog.js';
/** @typedef {import('../../types/index.js').Options} Options */
/** @param {Options} options */
export function normalizeOptions(options = {}) {
  const {
    delayMs = 6000,
    expiryMs = 120000,
    refusalRate = 0.25,
    onResult = () => {},
    errorPage = false,
  } = options;
  if (
    errorPage !== false &&
    errorPage !== 'random' &&
    (typeof errorPage !== 'number' || !Object.hasOwn(scenarios, errorPage))
  )
    throw new RangeError('错误页选项无效');
  if (!Number.isInteger(delayMs) || delayMs < 0 || delayMs > 60000)
    throw new RangeError('delayMs 应为 0 到 60000 的整数');
  if (!Number.isInteger(expiryMs) || expiryMs < 1000 || expiryMs > 3600000)
    throw new RangeError('expiryMs 应为 1000 到 3600000 的整数');
  if (!Number.isFinite(refusalRate) || refusalRate < 0 || refusalRate > 1)
    throw new RangeError('refusalRate 应在 0 到 1 之间');
  if (typeof onResult !== 'function') throw new TypeError('onResult 应为函数');
  return { delayMs, expiryMs, refusalRate, onResult, errorPage };
}
/** 仅视觉题参与首抽。语音始终由用户主动选择。 */
export function drawVisual(roll = Math.random()) {
  if (roll < 0.32) return 'light';
  if (roll < 0.64) return 'bike';
  if (roll < 0.82) return 'grid';
  if (roll < 0.91) return 'slide';
  return 'turn';
}
/** @param {boolean} correct @param {number} refusalRate */
export function decide(correct, refusalRate, random = Math.random) {
  if (!correct) return 'incorrect';
  if (random() >= refusalRate) return 'passed';
  return random() < 0.5 ? 'refused' : 'expired';
}
