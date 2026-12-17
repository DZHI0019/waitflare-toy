# AI 开发入口

先阅读 README.md 与 docs/INTEGRATE.md。仅需在另一个 Toy 中接入时，通常只需复制 dist/kit/waitflare.js，照 examples/index.html 使用公开接口。不要编辑压缩产物。重新生成发行件使用 npm run build。

## 按任务找文件

| 变更                 | 首选文件                                                   | 验收                                    |
| -------------------- | ---------------------------------------------------------- | --------------------------------------- |
| 宿主 API             | src/index.js、types/index.d.ts、types/usage.ts             | typecheck 和独立宿主测试                |
| 抽题、概率、参数     | src/core/policy.js、src/core/random.js                     | tests/core.test.mjs                     |
| 状态切换、定时、卸载 | src/session.js、src/core/jobs.js                           | tests/browser.mjs 的 integration        |
| 新题型               | src/challenges/index.js 以及该目录下的模块                 | 注册工厂、更新模式类型、抽题及测试      |
| 真人语音             | src/challenges/audio.js、src/core/wave.js                  | 桌面 R 重听、手机播放、切题停音、前导零 |
| 新照片               | assets/photos/index.json 和同目录 WebP                     | 按 docs/MAINTENANCE.md 逐格复核         |
| 布局与弹窗定位       | src/ui、src/ui/position.js                                 | 键盘、触控、横竖屏、偏移视口            |
| 故障样式和错误码     | src/errors、types/index.d.ts、src/shell.html               | 逐码检查红叉、箭头与回调                |
| 发行文件             | scripts/build.mjs、scripts/library.mjs、scripts/source.mjs | ZIP 启动、离线 HTML 与宿主示例          |

## 约定

1. 公开 API 与类型、接入文档、示例同步改。示例中不要把临时绿勾视为成功。
2. 不在原始页面加题型选择、难度、积分或关卡。语音只由用户主动切换。测试需要固定题目时使用 Playwright 注入，仅作用于本机测试。
3. 组件的 DOM 查询和键盘事件限制在本实例。切题、重置或卸载时释放定时器、音频、Blob URL、观察器与动画帧。异步结果回来时先判断实例是否仍有效。
4. 不收集登录信息、输入、真实 IP 或设备特征，不接入真实认证。宿主回调只传最终结果、题型和可选错误码。
5. 运行 `npm run format`、`npm run check`。改动发行内容后检查归档清单。提交说明包含所改行为、实测场景、平台未验证的部分。平台上传与发布均不属于本地构建步骤。
