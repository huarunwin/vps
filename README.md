# 华润赢 VPS 阅读站

[阅读目录](https://huarunwin.github.io/vps/) · [根站](https://huarunwin.github.io/) · [已发布版本](https://huarunwin.github.io/vps/version.json)

这里维护 VPS 套餐资料、配置和报价比较的 GitHub Pages 项目站。目录和详情保留主站规范地址，结算、账号和其他在线业务留在原网站。请以厂商实际报价和库存为准。

## 更新与回滚

工作流在 main 更新、手动运行或每刻钟定时检查公开快照。只读固定的 [公开镜像](https://github.com/huarunwin/huarunwin-static) 版本。相同发布程序和 VPS 输入跳过部署，版本记录中的 mirrorSha 指上次实际使用的快照。根站和项目站分别排队。只上传生成的站点文件，不向根站或镜像写入内容。

本地用 Node 24 运行 `npm ci --ignore-scripts`、`npm test`，再用 `npm run build -- snapshot dist <公开快照完整提交号> <本站完整提交号>`。输出目录必须为空。部署路径为 /vps/，所有静态资源放在该项目内。检查 files.sha256、目录搜索、手机与桌面布局、深色模式、分页、详情和返回根站链接。恢复旧构建器时在 main 还原对应修改并重新发布，保留原站入口和最后一次成功版本。

迁移期间继续使用公开镜像。后续独立快照必须经过正式站确认，保持相同路径和 Flutter 可读的初始 HTML，验证通过后再替换输入。

2026-12-20 [首次独立部署](https://github.com/huarunwin/vps/actions/runs/50585056278)核对了 1,852 页、1,680 个套餐和 97 个筛选索引。浏览器还须在脚本延迟加载时立即输入搜索词，确认手机与桌面列表都能按最后一次输入筛选。
