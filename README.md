# Waitflare · B 站 Toy 人机验证体验

打开页面后显示一个复选框。勾选后随机进入图片、滑块或旋转验证。遇到困难时可以改用普通话语音。验证通过前会等待，偶尔出现会话过期、节点故障或源站错误。所有判定均在本地完成，不处理真实登录。

**接入已有 Toy** 请直接看 [给开发者和 AI 的接入说明](docs/INTEGRATE.md)，其中提供了可复制的任务、API、示例和验收步骤。**维护此仓库** 请先读 [AGENTS.md](AGENTS.md)。

## 从干净目录启动

使用 Node.js 22.13+ 或 24 与 npm。所有前端运行资源均随源码提供，不依赖在线接口。

```sh
npm ci
npx playwright install chromium
npm run check
npm run dev
```

如果已有可用的 Chromium，可设置 `CHROME_BIN` 为其可执行文件的路径，跳过浏览器安装。开发服务器仅绑定本机，默认端口 4173。修改源码后重新运行 `npm run build` 并刷新浏览器。

## 产物

| 文件                              | 用途                                       |
| --------------------------------- | ------------------------------------------ |
| dist/waitflare.html               | 可双击运行的完整体验                       |
| dist/waitflare-toy.zip            | 完整 Toy 上传包，根目录为 index.html       |
| dist/waitflare-kit.zip            | 接入包，含独立脚本、示例、声明、说明和署名 |
| dist/error.html 与 dist/host.html | 单独预览中间节点 500 和源站 521            |
| dist/waitflare-errors-toy.zip     | 只展示错误页的 Toy 包，默认 500            |
| release/waitflare-source.zip      | 运行 `npm run source` 后生成的源码归档     |

访问本地 `/site/index.html?error=521` 可直接检查故障并点击英文重试文字回到验证。独立错误页地址为 `/site/error.html?code=522`。两个参数只接受内置码，普通入口没有验证方式菜单。请勿将体积更大的离线 HTML 作为 Toy 的入口文件上传。

## 交互默认值

- 首题视觉抽取比例为红绿灯 32%、自行车 32%、九宫格 18%、拼图 9%、旋转 9%。同类单图抽完一轮再重复。
- 首次视觉题按信息键可直接切换语音。选错、刷新或加载失败后，工具条出现耳机。每道语音题有五位数字。重复播放使用同一录音，错误后继续语音，切换图片回到原题型。
- 每次提交等待 6 秒，每题有效期 120 秒。答对后有 25% 的概率仍不通过，其中一半先显示成功再过期，另一半在完整独立版中显示随机的节点或源站故障。宿主只有在最终收到 passed 后才应显示内容。
- `npm run check` 包括 ESLint、Prettier、公开接口类型检查、单元测试、打包和 Chromium 回归。测试中的固定随机数只注入本机测试浏览器。

## 隐私与许可

验证和语音均在浏览器本地处理。组件不提供身份鉴别能力，请勿用于登录、支付或真实访问控制。参见 [数据与隐私](docs/PRIVACY.md)。

Waitflare 自有代码和文档使用 [MIT 许可证](LICENSE)。照片和语音保留各自许可，详见 [素材与署名](docs/MEDIA.md)、[照片清单](assets/photos/index.json) 和 [录音清单](assets/voice/credits.json)。第三方名称和标识的权利归各自权利人所有。项目与 B 站、Cloudflare 和 Google 没有关联。package.json 中的 private 仅用于防止误发到 npm。

## 参考

界面与交互参照 [Cloudflare 设计复盘](https://blog.cloudflare.com/the-most-seen-ui-on-the-internet-redesigning-turnstile-and-challenge-pages/)、[常见故障说明](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/) 和 [reCAPTCHA 语音帮助](https://support.google.com/recaptcha/answer/6175971?hl=en)。模块拆分与状态配置参考 [Nawa Captcha](https://github.com/oriebalzyuot96/nawa-captcha) 和 [Cloudflare Error Page Generator](https://github.com/donlon/cloudflare-error-page)。前端未引入这些项目的运行库。
