# 让 AI 接入一个 B 站 Toy

## 可直接交给代码助手的任务

> 读本目录的 INTEGRATE.md 和 index.d.ts。找到我的 Toy 的入口文件与启动函数，保留原有内容、资源路径、触控逻辑和归属说明。把接入包中的 waitflare.js 放进 Toy 目录，用相对路径作为普通脚本加载，创建独立空容器。先隐藏宿主内容并暂停原有交互，调用 window.Waitflare.mount。只有 onResult 的 outcome 等于 passed 才调用 destroy、显示内容并启动原来的 Toy，且仅启动一次。拒绝和过期交给组件处理。路由离开时清理实例。用浏览器测试成功、失败重试和卸载，不调用任何平台发布命令。提交前列出修改的文件和实测结果。

## 最小接入

将生成的 `dist/kit/waitflare.js` 和宿主页面放在同一目录。它已内嵌题库、语音和样式，不需要安装前端框架或访问 CDN。运行 `dist/kit/index.html` 可体验完整示例。源码中的原始示例位于 `examples/index.html`，需要构建后再打开。

```html
<main id="toy" hidden>你的内容</main>
<div id="gate"></div>
<script src="./waitflare.js"></script>
<script>
  const gate = window.Waitflare.mount(document.querySelector('#gate'), {
    onResult({ outcome }) {
      if (outcome !== 'passed') return;
      gate.destroy();
      document.querySelector('#toy').hidden = false;
    },
  });
</script>
```

组件以全屏形式显示，使用独立的 Shadow DOM。建议把空容器放在 body 下，避开使用 transform 或 overflow 裁剪的祖先。宿主可把原启动代码移进成功分支。若宿主已注册全局键盘事件或播放音频，挂载期间自行暂停。移动端音频需要用户点击播放。

## 接口约定

| 配置项      | 默认值 | 行为                                                             |
| ----------- | ------ | ---------------------------------------------------------------- |
| delayMs     | 6000   | 每次提交后的等待时间，整数 0 至 60000 毫秒                       |
| expiryMs    | 120000 | 每道题的有效时间，整数 1000 至 3600000 毫秒                      |
| refusalRate | 0.25   | 答对后仍被拒绝或会话过期的总概率，0 至 1                         |
| errorPage   | false  | 拒绝时可显示指定错误码，或使用 `'random'` 随机故障               |
| onResult    | 空函数 | 最终结果 `{ outcome, mode, errorCode? }`，仅故障分支含 errorCode |

- `passed` 表示本次体验通过。`refused` 表示拒绝。`expired` 表示超时或短暂成功后的会话过期。普通选错会自动换题，不会触发宿主回调。
- `mode` 可能是 light、bike、grid、slide、turn 或 audio。首次题目由组件抽取。刷新、选错、查看帮助、图片加载失败或拒绝后重试可使用语音入口。
- `instance.reset()` 回到初始方框并取消尚未完成的判定。`instance.destroy()` 移除组件和监听器，可重复调用。同一容器只能有一个存活实例。
- 这是本地交互效果。宿主不能将结果用于真实账号、支付、受保护数据或访问控制。请勿传入密码、令牌或用户资料。

## 仅使用故障页

不需要先挂载验证。下面的回调在用户点击页面中的 “Please try again in a few minutes.” 时运行。单独调用时，宿主决定重试后进入哪个页面。

```js
const target = document.getElementById('gate');
const fault = window.Waitflare.mountError(target, {
  code: 521,
  onRetry() {
    fault.destroy();
    document.querySelector('#toy').hidden = false;
  },
});
```

可选错误码为 500、502、520、521、522、524、525、526。示例把 500 映射为中间节点故障，其余映射为源站或连接故障。设置 `code: 'random'` 时，两类场景等概率抽取。故障页显示当前 UTC、随机 Ray ID、虚构站点和文档示例 IP，不会读取真实 IP 或发出探测请求。错误页的帮助链接需用户主动点击才在新标签页打开。

完整独立版在 `mount` 时启用 `errorPage: 'random'`。接入其他 Toy 时默认关闭。启用后，直接拒绝分支显示故障页，点击重试返回勾选框。先成功再过期仍走过期提示。别用页面标题、绿色勾或错误码判断是否应放行，只认 `outcome === 'passed'`。

## 退出后再次进入

调用 destroy 后，旧对象上的 reset 不再生效。重新验证要重新 mount。在 SPA 中，进入页面时 mount，离开时 destroy 并清空引用。浏览器前进后退缓存还原页面时，如果验证尚未完成，可在 pageshow 的 persisted 分支重新挂载。发行包中的 palette.html 是一个可离线打开的完整宿主示例，演示通过后开启色卡、换色和再次验证。

## 自测与打包

1. 调试时设置 `refusalRate: 0`，检查输入正确后只启动一次。再设为 1，确认即使先显示绿勾也不会触发启动。交付时按需要恢复配置。
2. 点刷新，再点耳机。重听应是同一段录音，切回原题型后声音应立即停止。
3. 在等待期间 reset 或 destroy，确认旧回调不会到达宿主。检查窄屏与横屏、键盘焦点、无网络模式。
4. Toy 包根目录保留宿主自己的 index.html。保留 waitflare.js 顶部的 MIT 许可声明和组件内的素材署名，第三方素材的条款见 MEDIA.md。不要将完整源码、开发依赖或凭据打进 Toy。
