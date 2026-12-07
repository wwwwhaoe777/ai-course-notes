# AI Field Notes

一份面向初学者的人工智能课程笔记网站，覆盖机器学习、神经网络、计算机视觉、自然语言处理、生成式 AI 与强化学习。

## 功能

- 六个核心章节与关键概念速记
- 按基础、深度学习、生成式主题筛选
- 支持关键词搜索和键盘导航
- 学习进度保存在浏览器本地
- 深浅色主题切换
- 课程自测与即时反馈
- 无框架依赖，直接部署为静态网站

## 本地预览

直接打开 `index.html`，或启动一个本地静态服务器：

```powershell
python -m http.server 8000
```

然后访问 `http://localhost:8000`。

## 部署

项目通过 GitHub Pages 自动发布。推送到 `main` 分支后，`.github/workflows/pages.yml` 会构建并部署静态内容。

## 项目结构

```text
.
├── index.html
├── styles.css
├── script.js
├── assets/
│   └── favicon.svg
└── .github/
    └── workflows/
        └── pages.yml
```

## 说明

内容以建立概念框架为目标，适合作为课堂笔记、复习入口和进一步学习的索引。外部资源链接归原网站所有。
