# 维护与扩展

## 状态

```text
ready → checking → question → submitting → waiting → done
                    ↑             │             │
                    └── 选错重试 ──┘             └─ 通过或过期
```

每道题开始时注册过期计时。换题、更换题型或开始判定都会清理旧任务。提交后收起弹层，只释放题目资源，保留本次判定任务。拒绝也可以从 submitting 直接到 done。中途重置和卸载不能再触发先前的回调。

工厂返回同步的 check() 和 hint()。需要异步解码时实现 pending()，用 destroy() 取消任务或标记失效。长音频额外实现 pause()。所有题型共用一套确认、刷新与提示按钮。系统“减少动态效果”开启后应仍能判断加载中、成功和失败。

## 一张新照片

1. 选有明确许可的实拍，保留标题、作者、来源和许可页 HTTPS 链接。统一方向，清除 EXIF，转为合适尺寸的 WebP。建议长边约 1152 像素。
2. 放入 assets/photos，复制同类 JSON 对象并更新 file、kind、title、author、source、license、licenseUrl 与 position。position 是 CSS object-position 的水平和垂直百分比。用 object-fit: cover 正方形复核，别直接在原始长方形上标注。
3. 行优先编号从 0 到 15。answer 存必选格，optional 存目标仅擦到边缘、可选可不选的格子。两个数组不能重叠。自行车包含轮子与车把，交通灯包含灯箱，不含电线或支架。sky 只用作滑块背景，other 是干扰图。
4. 在浏览器实看 4×4 切图和 3×3 缩略图。构建会查重、检查许可、元数据和坐标范围，无法代替人眼判断格子内容。

## 替换声音

录音文件为 0.wav 至 9.wav，24 kHz、16 位 PCM 单声道，处理后约 0.1 至 2 秒。更新 assets/voice/credits.json 和 docs/MEDIA.md。内置录音是一组相同来源，若替换成多作者、多来源，需同时调整 scripts/library.mjs 汇总逻辑及 src/ui/dialogs.js 的署名列表。重新试听全部数字，重点检查首尾音节、前导零、重复数字、重播和中途切换。

## 发布前复核

运行 npm run check。源码压缩包只包含白名单路径。Toy 包由文件映射逐项写入，即使 dist 中留有旧的哈希文件，也不会被打进新包。部署请使用生成的 ZIP。若装有 Toy CLI，另用平台检查器验证根入口、封面、图标与资源大小。不要将 node_modules、个人路径、凭据、旧预览链接或本地调试录屏写入源码归档。
