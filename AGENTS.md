# VPS 阅读站维护

在普通 main 目录开发。只消费经过确认的公开资料。禁止凭据、受限源码、原始采集和私人信息进入仓库。只通过本仓 Pages 工作流发布，禁止写入根站、镜像或业务数据库。项目固定为 https://huarunwin.github.io/vps/，不设置 CNAME。保留主站规范地址、来源和推广链接身份，不推算价格、库存或周期。变更后按 README 验证，并更新迁移进度。

main 只维护发布程序。长期数据分支 codex/vps-snapshot 由正式发布器在上线后更新，仅允许 vps.html、vps/、vps-assets/、brand/、favicon.svg 和 apple-touch-icon.png。构建时复核路径、索引哈希和提交号，发布后核对 snapshotSha、rendererSha 及详情。禁止从原始采集、未确认版本或旧客户端镜像自动回退。
