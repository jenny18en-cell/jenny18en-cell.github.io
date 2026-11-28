# 韦祯的个人主页

一个适合 GitHub Pages 发布的中文个人介绍网站，使用原生 HTML、CSS 和少量 JavaScript，不需要安装依赖。

## 本地预览

用 VS Code 的 Live Server 打开 `index.html`，或在项目目录运行：

```powershell
python -m http.server 8000
```

然后访问 `http://localhost:8000`。

## 更新个人资料

- 页面文字在 `index.html`。
- 页面样式在 `styles.css`。
- 头像动效交互在 `script.js`。
- 透明底 Q 版形象、点击播放的短动图、作品照片和公开简历都在 `assets/`。
- 作品区在桌面端按网格展示，在手机端可左右滑动。

## 替换个人资料

将隐藏手机号的公开版简历放在 `assets/weizhen-resume-public.pdf`；替换照片时，保持 `assets/gallery/` 内文件名不变，或同步修改 `index.html` 中对应的图片路径和说明。`assets/weizhen-resume.pdf` 是原始私有副本，已加入忽略清单。

## 发布到 GitHub Pages

把项目推送到 GitHub 仓库后，在仓库的 **Settings → Pages** 中选择 `Deploy from a branch`、`main` 和 `/ (root)`。保存后等待 GitHub Pages 构建即可。
