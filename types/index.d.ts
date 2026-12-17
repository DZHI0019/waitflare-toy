/** 局部交互结果，仅供 Toy 内部改变界面。 */
export type Outcome = 'passed' | 'refused' | 'expired';
export type Mode = 'light' | 'bike' | 'grid' | 'slide' | 'turn' | 'audio';
export type ErrorCode = 500 | 502 | 520 | 521 | 522 | 524 | 525 | 526;
export interface ErrorOptions {
  code?: ErrorCode | 'random';
  onRetry?: () => void;
}
export interface Result {
  readonly outcome: Outcome;
  readonly mode: Mode;
  readonly errorCode?: ErrorCode;
}
export interface Options {
  /** 提交后的等待毫秒数，默认 6000。 */
  delayMs?: number;
  /** 每题有效期，默认 120000 毫秒。 */
  expiryMs?: number;
  /** 答对后仍显示失败或过期的概率，默认 0.25。 */
  refusalRate?: number;
  /** 仅在直接拒绝分支展示故障页，独立 SDK 默认关闭。 */
  errorPage?: false | ErrorCode | 'random';
  /** 一次尝试仅在得到最终判定后调用一次。换题不会触发。 */
  onResult?: (result: Result) => void;
}
export interface Instance {
  /** 取消所有待处理任务，回到初始复选框。 */
  reset(): void;
  /** 移除组件、计时器、事件监听器、音频及其 Blob URL。可重复调用。 */
  destroy(): void;
}
export interface WaitflareApi {
  mount(container: HTMLElement, options?: Options): Instance;
  mountError(container: HTMLElement, options?: ErrorOptions): Pick<Instance, 'destroy'>;
}
declare global {
  interface Window {
    Waitflare: WaitflareApi;
  }
}
