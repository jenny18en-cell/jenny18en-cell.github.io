# 韦祯的个人主页

一个适合 GitHub Pages 发布的中文个人介绍网站，以清爽的浅色作品集版式展示韦祯的求职方向、项目练习、实践经历和视觉作品。

## 本地预览

用 VS Code 的 Live Server 打开 `index.html`，或在项目目录运行：

```powershell
python -m http.server 8000
```

然后访问 `http://localhost:8000`。

## 更新个人资料

- 页面文字和可访问标签在 `index.html`。
- 页面样式、手机横向滑动和昼夜主题在 `styles.css`。
- `script.js` 绘制了可跟随鼠标、点击挥手的程序化 3D Q 版形象；如果浏览器无法使用 WebGL，会显示透明底角色图作为后备。
- Three.js 0.187.0 使用本地文件 `vendor/three.module.min.js` 和配套核心模块 `vendor/three.core.min.js`，MIT 许可见 `vendor/THREE-LICENSE.txt`。
- 作品照片、角色后备图和隐藏手机号的公开简历都在 `assets/`。
- 作品区在桌面端按网格展示，在手机端可左右滑动。

## 替换个人资料

将隐藏手机号的公开版简历放在 `assets/weizhen-resume-public.pdf`；替换照片时，保持 `assets/gallery/` 内文件名不变，或同步修改 `index.html` 中对应的图片路径和说明。`assets/weizhen-resume.pdf`、源视频与未处理素材是私有副本，已加入忽略清单。

## 发布到 GitHub Pages

把项目推送到 GitHub 仓库后，在仓库的 **Settings → Pages** 中选择 `Deploy from a branch`、`main` 和 `/ (root)`。保存后等待 GitHub Pages 构建即可。
