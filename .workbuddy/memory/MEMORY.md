# 项目记忆 - luobin.hu 方块世界

## 项目概述
- 网页版"我的世界"体素游戏，部署在 luobin.hu (Cloudflare Pages)
- 技术栈: Three.js 0.164.1 (ESM CDN), 原生 JS, 无构建框架
- 核心文件: src/main.js (6722行, 291个函数), src/styles.css (1603行), index.html
- 版本: v0.1.56 (截至 2026-06-28)

## 部署架构
- Cloudflare Pages, 项目名 luobin-hu, 自定义域名 luobin.hu
- 自动部署: GitHub Actions (.github/workflows/deploy.yml), push to main 自动触发
- 手动部署: npm run deploy (bump版本 -> build -> wrangler pages deploy)
- Git/GitHub: https://github.com/homeir/luobin-hu.git (main 分支)
- GitHub Secrets: CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN
- Wrangler 认证: 本地 .wrangler-home/ 目录 (OAuth token, 仅手动部署用)
- Cloudflare 账户: homeirr@gmail.com, Account ID: 0e35c4b70fec717c78a1ae6cfb9f2969
- GitHub 账户: homeir (gh CLI 已认证, token scopes: gist, read:org, repo, workflow)

## 游戏功能
- 5个世界模组: 草原/沙漠/雪地/宝石/夜晚
- 体素地形: chunk系统, 水流模拟, 昼夜循环
- 实体: 动物(46上限)/村民(34上限)/僵尸(14上限), AI战斗系统
- 合成系统: 3x3合成格 + 背包 + 配方书
- 物品: 56种矿物方块 + 工具/食物/护具/家具/小工具
- 存储: localStorage + cookie备份, 按世界保存方块编辑
- 输入: 触控摇杆 + 键盘鼠标, 支持桌面和平板

## 待办
- Playwright 自动化测试未安装
