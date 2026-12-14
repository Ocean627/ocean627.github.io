# 极简杂志风个人网站（GitHub Pages 零构建版）

这是一个无需安装 Node.js 或构建工具、开箱即用的个人网站项目。你可以直接修改一个配置文件完成所有内容的更新，并通过 **GitHub Pages** 免费发布到公网，让所有知道网址的人随时访问。

---

## 一、目录结构

```text
personal-site/
├── index.html          # 网站主页面（双击即可在浏览器本地预览）
├── .nojekyll           # 告诉 GitHub Pages 直接发布静态文件
├── data/
│   └── site-data.js    # ★ 核心配置文件：个人信息、成就、文章、相册都在这里改
├── assets/
│   └── images/         # 存放你的头像、首页主图、相册照片与文章配图
├── css/
│   └── style.css       # 极简杂志风样式表（支持浅色/深色主题）
├── js/
│   └── app.js          # 页面渲染、分类筛选、文章阅读器与相册灯箱逻辑
└── README.md           # 本使用与部署指南
```

---

## 二、如何修改为你的个人内容

你几乎不需要修改任何 HTML/CSS/JS 代码，只需要编辑 **`data/site-data.js`**：

1. **修改基本信息**：编辑 `profile` 中的 `name`（名字）、`role`（身份）、`location`（城市）、`shortBio`（首页一句话简介）、`aboutParagraphs`（点击展开后的完整介绍）、`email`（邮箱）与 `socials`（社交链接）。
2. **增删个人成就**：在 `achievements` 数组中复制或修改条目（首页自动展示前 3 条精简标题，点击后展开完整履历与分类筛选）。
3. **发布新文章**：在 `articles` 数组最前面新增一篇对象（首页自动展示最新 3 篇标题，点击直接阅读或点“全部”展开完整目录），正文支持简易 Markdown（`## 二级标题`、`> 引用`、`- 列表`、`**加粗**`、空行分段）。
4. **更新相册照片**：
   - 将你的照片放入 `assets/images/` 文件夹（建议使用 `.jpg` 或 `.webp` 格式，单张控制在 1MB 以内加载更快）。
   - 在 `data/site-data.js` 的 `gallery` 数组中添加路径、标题、分类、日期与描述（首页自动以 2×2 缩略图展示前 4 张，点击直达全屏灯箱，点“全部”查看完整相册）。
5. **隐藏暂不需要的模块**：在 `site.sections` 中将对应项改为 `false` 即可暂时隐藏，首页网格会自动填补空位。

> **本地预览**：修改保存后，直接双击 `index.html` 即可在浏览器中查看效果（无需启动服务器）。

---

## 三、免费发布到 GitHub Pages（让所有人都能访问）

### 方式 A：网页直接上传（零命令行，最简单）

1. **注册或登录 GitHub**：访问 [https://github.com](https://github.com)。
2. **新建公开仓库**：
   - 点击右上角 `+` → `New repository`。
   - **Repository name** 填写：`<你的GitHub用户名>.github.io`（例如你的用户名是 `zhangsan`，仓库名就填 `zhangsan.github.io`）。
   - 可见性选择 **Public**，点击 **Create repository**。
3. **上传网站文件**：
   - 进入刚建好的仓库页面，点击 `uploading an existing file`。
   - 把 `personal-site` 文件夹里的**全部文件与子文件夹**（`index.html`、`.nojekyll`、`css`、`js`、`data`、`assets`）直接拖拽到网页上传框中。
   - 点击底部的 **Commit changes** 提交。
4. **开启 GitHub Pages**：
   - 进入仓库顶部的 **Settings** → 左侧 **Pages**。
   - 在 **Build and deployment → Source** 选择 **Deploy from a branch**，Branch 选择 `main`（或 `master`）和 `/ (root)`，点击 **Save**。
5. **等待 1～2 分钟生效**：
   - 刷新 Pages 设置页，顶部会出现你的公网网址：`https://<你的GitHub用户名>.github.io/`。
   - 以后任何知道这个网址的人，都可以直接在手机或电脑浏览器中访问你的个人网站！

### 日常更新内容（网页版）

- 想修改文字、加成就、写新文章：在 GitHub 仓库里打开 `data/site-data.js` → 点击右上角铅笔图标（Edit）→ 修改后点 **Commit changes**，约 1 分钟后线上网站自动更新。
- 想加新照片：进入仓库的 `assets/images/` 目录 → 点击 `Add file` → `Upload files` 上传图片，再在 `data/site-data.js` 的 `gallery` 中登记即可。

### 可选：绑定你自己的独立域名

如果你购买了域名（例如 `yourname.com`），可在仓库的 **Settings → Pages → Custom domain** 中填入域名，并按 GitHub 提示在域名服务商处添加 DNS 解析即可，GitHub Pages 会自动免费配置 HTTPS 证书。
