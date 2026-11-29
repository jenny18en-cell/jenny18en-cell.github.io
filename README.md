# 韦祯的个人主页

暗色樱花场景里的中文个人网站。全站共用一张连续背景，搭配轻量飘落花瓣、玻璃导航、叠照片、半透明项目卡，以及基于韦祯原有 Q 版形象制作的多视角互动角色。

## 本地预览

Windows 上 `python -m http.server` 可能把 `.js` 当作 `text/plain` 返回，因此使用项目自带的 `serve.py`：

```powershell
python serve.py 8765
```

访问 `http://127.0.0.1:8765`。也可以使用 VS Code Live Server。

## 页面内容

- 首屏：个人介绍、作品拍立得、互动角色。
- 关于我：具体做过的事、个人资料、AI 工具 / 语言与基础 / 安全与办公三组能力。
- 项目：扫码求签网页、AI 向善实战营、抖音小游戏 Demo、AI 形象与海报。
- 作品：两列瀑布流，手机端单列，支持灯箱与键盘切换。
- 简历与经历：公开版 PDF、实践与教育时间轴。
- 联系：邮箱与简历下载。

## 文件说明

- `index.html`：页面文字与结构。
- `styles.css`：连续场景、导航、卡片、角色和响应式样式。
- `script.js`：滚动导航高亮、首屏卡片视差、作品灯箱。
- `avatar.js`：角色视角切换、拖动、点击挥手、气泡和樱花花瓣。
- `assets/sakura-night.jpg`：为本站生成的暗色樱花背景。
- `assets/avatar-idle.png`、`avatar-side.png`、`avatar-back.png`、`avatar-wave.png`：以 `avatar-cutout.png` 为基准制作并透明化的正面、侧面、背面和挥手图。

角色采用保真的多视角图片方案，不再使用 `avatar3d.js` 中的几何体拼装模型。拖动会在正面、侧面和背面之间切换，松手回到正面；轻点角色或点击“跟她打个招呼”会切换到挥手姿势。`vendor/` 中的 Three.js 文件目前保留但不再用于首屏角色。

## 修改素材

替换作品时保持 `assets/gallery/` 内文件名不变，或同步修改 `index.html` 与 `script.js` 的作品清单。公开简历位于 `assets/weizhen-resume-public.pdf`，电话与现居地已遮蔽。

修改 CSS 或 JS 后，可递增 `index.html` 中对应文件的 `?v=` 版本号，避免浏览器缓存旧版本。

## 发布到 GitHub Pages

推送到 GitHub 仓库后，在 **Settings → Pages** 选择 **Deploy from a branch**、`main` 和 `/ (root)`。当前仅修改本地源码，推送前线上网站不会更新。
