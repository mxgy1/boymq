# BRO CODE · 兄弟默契局

> 两台手机，一个房间，12 道送命题。  
> 看看你俩是过命交情，还是塑料兄弟。

一个可直接部署的**实时双人默契测试**：原生 HTML / CSS / JS + Node.js + WebSocket，无框架、无数据库、无外部字体。房间状态只存内存，答案由服务端统一结算。

![BRO CODE 首页](preview-home.png)

## 怎么玩

1. 阿伟输入代号，点击「开个房间，喊兄弟」，拿到 4 位房间码。
2. 把 `/room/1234` 邀请链接甩给小帅。
3. 小帅打开链接、输入代号、加入房间；任意一方点击「开始验货」。
4. 两台手机各答各的，页面实时显示对方答到第几题，但**看不到对方答案**。
5. 双方答完，服务端统一结算，两边同时看到同一份「兄弟默契鉴定报告」。
6. 可以保存 1080 × 1440 战报图、复制文字战报，或直接再来一局。

刷新页面会自动回到房间并保留已答答案；对方短暂掉线也能重连继续。

## 页面预览

| 房间 | 答题 |
| --- | --- |
| ![房间页](preview-lobby-ready.png) | ![答题页](preview-quiz.png) |

| 结果页 | 战报图 |
| --- | --- |
| ![结果页](preview-result.png) | ![战报图](preview-card.png) |

移动端：

<img src="preview-home-mobile.png" width="300" alt="移动端首页">
<img src="preview-result-mobile.png" width="300" alt="移动端结果页">

答题过程还会显示等待页、完整答案对照；邀请链接打开时是专属的「挑战书」入场页。

## 本地跑通

要求 Node.js 20+。

```bash
npm install
npm start
```

打开 <http://localhost:3000>。

```bash
curl http://localhost:3000/healthz
# ok
```

```bash
npm test
# 3 个协议测试：创建/加入/结算、断线重连、错误房间
```

如果本机没有全局 Node / npm，可以使用 DSH 自带运行时：

```powershell
$node = "C:\Users\hsj\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"
$pnpm = "C:\Users\hsj\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\pnpm\bin\pnpm.mjs"

& $node $pnpm install
& $node server.js
```

本地联调时，邀请链接会自动优先使用局域网 IP，同一 Wi-Fi 下的手机可以直接打开。如果手机打不开，检查 Windows 防火墙是否放行了端口。

## 技术结构

```text
bro-code-online/
├─ public/
│  ├─ index.html       # 首页 / 房间 / 答题 / 等待 / 结果
│  ├─ styles.css       # 街头海报视觉、响应式、动效
│  └─ app.js           # WebSocket 客户端、重连、战报 Canvas
├─ server.js           # HTTP 静态服务 + WebSocket 房间 + 服务端计分
├─ test/room.test.js   # Node 内置 test runner 协议测试
├─ render.yaml         # Render Blueprint
├─ Dockerfile          # 可选，Railway / Fly 也能用
├─ package.json
├─ pnpm-lock.yaml
└─ README.md
```

### 协议

WebSocket 路径：`/ws`

| 客户端 → 服务端 | 作用 |
| --- | --- |
| `{type:'create', name}` | 创建房间，成为 A |
| `{type:'join', code, name}` | 加入房间，成为 B |
| `{type:'rejoin', code, token}` | 刷新 / 断线后恢复 |
| `{type:'start'}` | 双方在线后开始 |
| `{type:'answer', index, choice}` | 提交某一题 |
| `{type:'rematch'}` | 双方在线时重开一局 |
| `{type:'leave'}` | 离开房间 |

服务端广播 `state`，其中只包含对方的 `progress`；`answers` 和 `result` 在双方都答完后才会下发。计分、题数校验、重复提交都在服务端完成。

### 关键硬约束

- `process.env.PORT` 读取端口，监听 `0.0.0.0`。
- `GET /healthz` 返回纯文本 `ok`。
- HTTPS 页面自动使用 `wss://`；CSP 放行 `connect-src 'self' ws: wss:`。
- 邀请链接使用路径 `/room/1234`，服务端对该路径返回 `index.html`。
- 房间 30 分钟无活动自动清理；免费 Render 休眠后内存房间也会消失。

## 部署到 GitHub + Render

### 方式 A：GitHub 网页上传（不需要 Git）

1. 解压 `bro-code-online-github.zip`。
2. 新建一个空仓库：<https://github.com/new>，不要勾选 README / .gitignore / license。
3. 在空仓库页面选择 **uploading an existing file**，把解压后的**内容本身**拖进去。
4. 确认仓库根目录直接能看到 `package.json`、`server.js`、`public/`、`render.yaml`，不要多套一层文件夹。
5. Commit changes。

不要上传 `node_modules/`；压缩包已经排除了它。

### 方式 B：Git 命令

```bash
git init
git add .
git commit -m "feat: BRO CODE online brotherhood quiz"
git branch -M main
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

### Render Blueprint

仓库里的 `render.yaml`：

```yaml
services:
  - type: web
    name: bro-code-online
    runtime: node
    plan: free
    buildCommand: npm install
    startCommand: npm start
    healthCheckPath: /healthz
    envVars:
      - key: NODE_VERSION
        value: 22.16.0
```

步骤：

1. Render Dashboard → **New → Blueprint**。
2. 连接 GitHub，选择刚上传的仓库。
3. Apply，等待构建完成。
4. Resources → Web Service → 状态变成 **Live**。
5. 打开 `https://bro-code-online.onrender.com`（实际域名以 Render 分配为准）。

如果服务名冲突，修改 `render.yaml` 里的 `name` 为全局唯一值，再重新 Apply / Manual sync。

也可以手动创建 **Web Service**：

- Build Command：`npm install`
- Start Command：`npm start`
- Health Check Path：`/healthz`

### 免费版必须知道

- 空闲一段时间会休眠，首次打开可能需要 30–60 秒。
- 休眠 / 重启会清空内存房间；适合两个人一次玩完。
- 免费实例不是永久在线，长期保存房间需要数据库 / Redis。
- 以后改代码推送后，Blueprint 页面可能需要点 **Manual sync**。

## 上线验证清单

- [ ] `curl https://你的域名/healthz` 返回 `ok`
- [ ] 页面右上角连接状态显示「在线」
- [ ] 输入代号 → 创建房间 → 得到 4 位房间码
- [ ] 复制邀请链接，格式为 `https://域名/room/1234`
- [ ] 第二个浏览器 / 手机打开链接 → 出现「挑战书」邀请页
- [ ] 双方加入 → 开始答题 → 各自答完
- [ ] 两边同时看到同一结果
- [ ] 刷新页面 → 自动回到原房间，答案保留
- [ ] 离开房间 → 对方收到「房间已结束」
- [ ] 保存战报图 / 复制战报可用
- [ ] 320 / 390 / 1440 宽度没有横向溢出

## 自定义

- 题目、选项、分类、结果文案：`public/app.js` 顶部的 `QUESTIONS`。
- 默契等级：`LEVELS`；四维评分：`DIMENSIONS`。
- 称号、徽章判定：`getBadges()`。
- 配色、边框、硬阴影、响应式：`public/styles.css` 的 `:root` 与媒体查询。
- 服务端题数必须与前端一致：`server.js` 的 `QUESTION_COUNT = 12`。

改完题目后建议重新跑一次 `npm test`；测试里的答案数组按 12 题写死。

## 隐私与边界

- 无账号、无第三方统计、无外部字体 / 图片请求。
- 答案只存在服务端内存与当前页面，结算前不会把对方答案发给客户端。
- 本地只存昵称、房间码和重连 token 到 `localStorage`。
- 房间码是 4 位数字，适合朋友之间的小游戏，不适合承载敏感数据。

---

**答案没有对错，只有你俩到底有多熟。**
