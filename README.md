# 方块世界

一个最小可玩的网页版方块世界，面向桌面和平板触控。

## 本地预览

```sh
npm run dev
```

打开 `http://127.0.0.1:5173/`。同一个 Wi-Fi 下，iPad 可以打开电脑的局域网 IP 加端口。

## 发布到 Cloudflare Pages

第一次发布前先登录 Cloudflare：

```sh
npm run cf:login
```

如果在 Codex 里登录时提示无法监听临时端口，请在 macOS 自带“终端”里进入本目录后运行同一条命令：

```sh
cd /Users/lori/Documents/luobin.hu
npm run cf:login
```

如果浏览器里当前登录的是错误的 Cloudflare 账号，先在 Cloudflare 网页右上角退出，或者用另一个浏览器/无痕窗口登录正确账号。也可以用手动登录模式复制授权链接：

```sh
npm run cf:login:manual
```

授权完成后检查当前账号：

```sh
npm run cf:whoami
```

## DNS

`luobin.hu` 需要一条根域名记录指向 Pages：

- 类型：`CNAME`
- 名称：`@` 或 `luobin.hu`
- 目标：`luobin-hu.pages.dev`
- 代理状态：开启

如果想用脚本自动配置 DNS，创建一个 Cloudflare API Token，权限给 `Zone:Read` 和 `DNS:Edit`，范围限制在 `luobin.hu` 这个 zone，然后运行：

```sh
CLOUDFLARE_API_TOKEN=你的_token npm run cf:dns
```

改完后检查 Pages 域名状态：

```sh
npm run cf:domains
```

如果还没有 Pages 项目，创建一次：

```sh
npm run cf:create
```

之后每次更新代码后发布：

```sh
npm run deploy
```

发布命令会自动递增补丁版本号，并在开始界面显示，例如 `v0.1.1`。

默认 Pages 项目名是 `luobin-hu`。如果 Cloudflare 里已有项目但名字不同，改 `package.json` 里的 `--project-name` 即可。

Cloudflare 登录状态会保存在本项目的 `.wrangler-home/` 目录中，并且已经被 `.gitignore` 忽略。

## 自动部署 (GitHub Actions)

推送到 `main` 分支会自动触发 GitHub Actions 构建并部署到 Cloudflare Pages。

### 首次配置

需要在 GitHub 仓库设置两个 Secrets（Settings → Secrets and variables → Actions）：

| Secret | 值 | 说明 |
|--------|------|------|
| `CLOUDFLARE_ACCOUNT_ID` | `0e35c4b70fec717c78a1ae6cfb9f2969` | 已配置 |
| `CLOUDFLARE_API_TOKEN` | 在 Cloudflare 创建 | 见下方步骤 |

创建 Cloudflare API Token：

1. 打开 https://dash.cloudflare.com/profile/api-tokens
2. 点击 **Create Token** → **Edit Cloudflare Workers** 模板（或自定义）
3. 权限选择：**Account → Cloudflare Pages → Edit**
4. 创建后复制 Token
5. 运行以下命令设置到 GitHub：

```sh
gh secret set CLOUDFLARE_API_TOKEN --repo homeir/luobin-hu
```

粘贴 Token 后回车。之后每次 `git push origin main` 即自动部署。
