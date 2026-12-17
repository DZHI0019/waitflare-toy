/**
 * 所有流程定时器归当前阶段所有。清理阶段后，旧题的延迟回调不能再显示弹窗，
 * 也不能在宿主卸载组件后再发结果。动态照片另行管理自己的解码生命周期。
 */
export function makeJobs() {
  const pending = new Set();
  function later(ms, task) {
    const handle = setTimeout(() => {
      pending.delete(handle);
      task();
    }, ms);
    pending.add(handle);
  }
  function clear() {
    pending.forEach((handle) => clearTimeout(handle));
    pending.clear();
  }
  return { later, clear };
}
