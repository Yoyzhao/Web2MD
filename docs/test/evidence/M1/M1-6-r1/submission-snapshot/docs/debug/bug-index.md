# Bug 索引

> 先按 `症状关键词` / `错误签名` 检索，再跳转 `bug-record.md` 看完整案例。

| Bug ID | 标题 | 阶段 | 层级 | 症状关键词 | 错误签名 | 根因类别 | 状态 | 影响对象/影响范围 | 关联 Bug |
|--------|------|------|------|------------|----------|----------|------|-------------------|----------|
| Bug-003 | URL 抓取前端取消断开后后端未取消抓取任务，上游 TCP 空跑至 15s 超时才关闭 | 6-整合 | backend | 取消抓取上游未断开, 慢请求取消后后端仍抓取, 客户端断开不取消, ConnectionAbortedError 延迟 | 客户端 abort 后上游连接在请求开始后约 15.5s 才断开（契约 2.6 要求立即关闭）；`is_disconnected` 无监听者 | 异步取消与生命周期桥接缺失 | 已解决 | 后端 `POST /api/v1/fetch`（API-2）慢响应取消时的上游 TCP 释放与出站资源占用 | 无 |
| Bug-002 | 开发态 StrictMode 首屏健康请求被 dispose 取消出现 ERR_ABORTED 且徽标延迟变绿 | 5C-前端实现 | frontend | ERR_ABORTED、health aborted、StrictMode、徽标 5 秒变绿、首屏健康检查取消 | `net::ERR_ABORTED .../api/v1/health`；`signal.aborted=true` 但 `healthInflight` 未清 | 异步控制器清理时序与去重状态残留 | 已解决 | 开发模式 `5180` 首屏控制台与健康徽标时机（生产构建不受影响） | 无 |
| Bug-001 | `W2M_HOST`/`W2M_PORT` 未接入 uvicorn 监听绑定且非回环告警与实际监听不一致 | 5D-后端实现 | backend | W2M_HOST 不生效、W2M_PORT 不生效、env.dev 端口不生效、监听 8000、非回环警告误报、0.0.0.0 无警告 | `Settings.host`/`Settings.port` 无 uvicorn 消费点；监听端口默认落 uvicorn `8000`；`非回环` 告警与 `Get-NetTCPConnection` 实际 `LocalAddress` 不一致 | 启动装配顺序与配置消费断点 | 已解决 | 后端监听配置（`W2M_HOST`/`W2M_PORT`/`.env.dev`）、非回环安全告警、5D 启动入口 | 无 |
