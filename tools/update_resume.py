"""把新的简历 PDF 换进网站并发布。

用法：
    python tools/update_resume.py "新的简历.pdf"
或者直接双击根目录的「更新简历.bat」，把 PDF 拖进窗口。

做的事：
1. 覆盖 assets/weizhen-resume-public.pdf（文件名固定，所以网站链接不用改）
2. 用第 1 页重新生成 assets/resume-preview.jpg（卡片缩略图）
3. git 提交并推送，GitHub 会自动重新发布
"""
import os
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(ROOT, 'assets', 'weizhen-resume-public.pdf')
PREVIEW = os.path.join(ROOT, 'assets', 'resume-preview.jpg')
LIVE = 'https://jenny18en-cell.github.io/'


def fail(msg):
    print('\n[失败] ' + msg)
    sys.exit(1)


def find_git():
    """Git 可能不在 PATH 里（这台机器是便携版），按常见位置找一遍。"""
    import shutil as _shutil
    exe = _shutil.which('git')
    if exe:
        return exe
    for cand in [
        r'F:\AI\git\Git\cmd\git.exe',
        r'C:\Program Files\Git\cmd\git.exe',
        r'C:\Program Files (x86)\Git\cmd\git.exe',
        os.path.expandvars(r'%LOCALAPPDATA%\Programs\Git\cmd\git.exe'),
    ]:
        if os.path.isfile(cand):
            return cand
    return 'git'


GIT = find_git()


def run(args):
    if args and args[0] == 'git':
        args = [GIT] + args[1:]
    print('> ' + ' '.join(args))
    p = subprocess.run(args, cwd=ROOT, text=True, capture_output=True)
    if p.stdout.strip():
        print(p.stdout.strip())
    if p.returncode != 0:
        print(p.stderr.strip())
        return False
    return True


src = sys.argv[1] if len(sys.argv) > 1 else ''
src = src.strip().strip('"').strip("'")

if not src:
    fail('没有拿到 PDF 路径。把简历 PDF 拖到「更新简历.bat」上，或拖进窗口后回车。')
if not os.path.isfile(src):
    fail('找不到文件：%s' % src)
if not src.lower().endswith('.pdf'):
    fail('需要 PDF 文件（现在给的是 %s）' % os.path.splitext(src)[1])

print('新简历：' + src)

# 1) 覆盖 PDF
os.makedirs(os.path.dirname(PDF), exist_ok=True)
shutil.copyfile(src, PDF)
size_kb = round(os.path.getsize(PDF) / 1024)
print('已替换 assets/weizhen-resume-public.pdf（%d KB）' % size_kb)

# 2) 生成缩略图
try:
    import fitz  # PyMuPDF
except ImportError:
    fitz = None

if fitz:
    doc = fitz.open(PDF)
    page = doc[0]
    zoom = 1000 / page.rect.width          # 目标宽度 1000px
    pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), alpha=False)
    from PIL import Image
    img = Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
    img.save(PREVIEW, quality=88, optimize=True)
    print('已重新生成缩略图 assets/resume-preview.jpg（%d×%d）' % img.size)
else:
    print('[提示] 没有 PyMuPDF，跳过缩略图；卡片仍显示旧缩略图。')

# 3) 提交并推送
run(['git', 'add', 'assets/weizhen-resume-public.pdf', 'assets/resume-preview.jpg'])
msg = 'docs: 更新公开版简历'
ok = run(['git', 'commit', '-m', msg])
if not ok:
    print('\n没有需要提交的改动（简历内容和上次一样？）')
    sys.exit(0)

# 推送时用仓库里配置的身份
run(['git', 'push', 'origin', 'HEAD'])

print('\n完成。GitHub Pages 大约 1 分钟后生效：')
print('  ' + LIVE)
print('简历链接不变：assets/weizhen-resume-public.pdf')
