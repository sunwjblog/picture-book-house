# 亲子绘本屋

一个专为儿童设计的绘本阅读网站，支持导入 PDF/EPUB 格式的绘本，提供沉浸式的阅读体验。

##  在线访问

网站已部署到 GitHub Pages：
**https://yourusername.github.io/picture-book-house**

## 功能特点

- 📚 **绘本图书馆**：卡片式展示所有绘本，支持搜索和排序
- 📖 **PDF 阅读器**：专业的 PDF 渲染，支持触摸滑动翻页
- 💾 **进度保存**：自动保存阅读进度，下次打开继续阅读
- 🎨 **儿童友好界面**：鲜艳配色、大按钮、流畅动画
- 📱 **平板优化**：专为触摸屏设备优化
- 🔒 **本地存储**：所有数据保存在本地，保护隐私
- 🔊 **翻页音效**：4 种可爱音效可选
- 🎵 **背景音乐**：支持自定义上传背景音乐

## 部署到 GitHub Pages

### 1. 创建 GitHub 仓库

1. 打开 [GitHub](https://github.com)
2. 点击右上角 "+" → "New repository"
3. 仓库名：`picture-book-house`
4. 选择 "Public"
5. 点击 "Create repository"

### 2. 修改 package.json

编辑 `package.json`，将 `yourusername` 替换为您的 GitHub 用户名：

```json
"homepage": "https://yourusername.github.io/picture-book-house",
```

### 3. 推送代码并部署

```bash
# 添加所有文件
git add .

# 提交
git commit -m "Initial commit: 亲子绘本屋"

# 关联远程仓库（替换为您的仓库地址）
git remote add origin https://github.com/yourusername/picture-book-house.git

# 推送到 GitHub
git push -u origin main

# 部署到 GitHub Pages
npm run deploy
```

### 4. 启用 GitHub Pages

1. 打开您的 GitHub 仓库
2. 点击 "Settings" → "Pages"
3. 在 "Branch" 下选择 "gh-pages" 和 "(root)"
4. 点击 "Save"
5. 等待 1-2 分钟，网站即可访问

## 本地开发

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

### 构建生产版本

```bash
npm run build
```

## 使用说明

### 添加绘本

1. 点击右上角「添加绘本」按钮
2. 拖拽 PDF 或 EPUB 文件到上传区域
3. 或点击选择文件
4. 点击「开始导入」

### 阅读绘本

1. 点击绘本卡片进入阅读器
2. 左右滑动屏幕翻页
3. 点击顶部/底部显示控制栏
4. 可调节缩放、添加书签等
5. 点击 🔊 按钮设置翻页音效
6. 点击 🎵 按钮设置背景音乐

### 阅读进度

- 系统自动保存阅读进度
- 返回图书馆后，绘本卡片显示阅读进度
- 再次打开从上次位置继续

### 删除绘本

- 在图书馆页面，向左滑动绘本卡片
- 点击红色删除按钮
- 确认删除

## 支持的格式

- **PDF** (.pdf) - 完全支持
- **EPUB** (.epub) - 阅读器开发中

## 项目结构

```
src/
├── components/       # 可复用组件
│   ├── SoundControl.jsx      # 音效控制面板
│   └── SwipeableBookCard.jsx # 滑动删除卡片
├── pages/            # 页面组件
│   ├── Library.jsx         # 图书馆页面
│   ├── Reader.jsx          # 阅读器页面
│   ├── ImportBook.jsx      # 导入页面
│   └── PDFReader.jsx       # PDF 阅读器
├── store/             # 状态管理
│   └── bookStore.js
├── utils/             # 工具函数
│   ├── fileUtils.js
│   └── soundPlayer.js
├── App.jsx           # 主应用组件
└── index.css         # 全局样式
```

## 浏览器支持

- Chrome 90+
- Safari 14+
- Edge 90+
- Firefox 88+

## 隐私说明

- 所有绘本文件存储在浏览器本地
- 不上传到任何服务器
- 清除浏览器数据将删除所有绘本

## License

MIT

