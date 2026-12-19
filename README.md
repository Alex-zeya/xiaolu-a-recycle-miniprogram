# 小鹿A回收 · 微信小程序开发交接

**雪豹插画版 · 2026-12-19**　|　uni-app / Vue 3　|　微信小程序

本包包含完整的 `smart-app` 前端源码、界面增量补丁、设计素材和验收清单。共注册 **50 个页面**，其中用户端 24 个、反馈 2 个、回收员及运维 24 个。此次改版集中在用户端，回收员端的界面改动仅涉及登录标题。服务端、管理后台、称重端和数据库脚本由公司原工程维护。

**接手前先选一种方式。单独运行交接版需要补齐公司测试环境配置。**

| 手头的工程 | 建议操作 |
| --- | --- |
| 已有公司原工程 | 优先用 [增量补丁](docs/xiaolu-a-ui-20261219.patch)，在独立分支合并，保留原接口、AppID、通信配置和订阅模板。详见 [合并与回退](docs/接入指南.md#合并到公司工程)。 |
| 只有本仓库或 ZIP | 直接使用 `smart-app/`，它已包含全部改动，无需再打补丁。详见 [独立运行](docs/接入指南.md#独立运行交接版)。 |
| 负责评审或测试 | 先看 [改动与验收](docs/改动与验收.md) 和 [89 个文件的变更清单](docs/变更清单.md)。 |

![首页、动态资讯、订单和个人中心，使用模拟数据](docs/overview.png)

## 快速检查编译

从解压后的根目录执行。`.env.example` 仅提供占位配置，以下命令用于首次检查编译。已有 `.env.local` 时保留原文件。

```sh
cd smart-app
test -f .env.local || cp .env.example .env.local
npm ci
npm run build:mp-weixin
cd ..
node scripts/verify-build.mjs
```

微信开发者工具导入 `smart-app/dist/build/mp-weixin`。日常开发在 `smart-app` 目录执行 `npm run dev:mp-weixin`，改为导入 `dist/dev/mp-weixin`。接口联调前请完成 [环境配置](docs/接入指南.md#独立运行交接版)。

## 代码与资料

| 路径 | 用途 |
| --- | --- |
| `smart-app/src/pages/customer/` | 首页、扫码、预约、订单、资讯、环保金、账户与协议 |
| `smart-app/src/pages/support/`、`smart-app/src/pages/worker/` | 反馈、回收员和运维分包 |
| `smart-app/src/pages.json`、`src/manifest.json` | 路由、导航栏、微信项目设置，均位于 `smart-app` 内 |
| `smart-app/src/components/eco-*/`、`smart-app/src/theme/customer.scss` | 导航、站点、雪豹组件及用户端样式 |
| `smart-app/src/lib/`、`smart-app/src/api/` | 品牌、分享、品类映射、本机常用点和请求封装 |
| `smart-app/src/static/images/eco/` | 实际随小程序发布的 48 个图片文件 |
| [图标](design/icons)、[场景原图](design/illustrations) | 38 个 SVG 和 4 张高分辨率 PNG，供设计维护，避免整份打进小程序 |
| [接入指南](docs/接入指南.md)、[改动与验收](docs/改动与验收.md) | 配置、补丁用法、回退、已知问题和真机检查表 |

## 版本定位

- `baseline-20261215` 对应公司原包中小程序的脱敏基线。
- `ui-20261219` 对应本次 89 个文件的改动。可在 GitHub [直接比较两个标签](https://github.com/Alex-zeya/xiaolu-a-recycle-miniprogram/compare/baseline-20261215...ui-20261219)。
- `handoff-20261219` 是本次完整交接快照，另含依赖锁、配置样例、校验脚本、设计文件与文档。后续开发请从此版本或更新的主分支创建工作分支。

仓库按公司项目私有交接。包内保留原项目的 [LICENSE](LICENSE) 和第三方声明，雪豹标识及品牌素材按公司授权范围使用。请勿把配置、证书、真实订单或用户信息放入提交、截图或问题单。
