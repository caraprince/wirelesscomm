# Copyright 2026 caraprince
# SPDX-License-Identifier: Apache-2.0
"""把 src/ 的檔案合成 repo 根目錄的 index.html（只需要 Python，不用另外裝套件）

用法：python src/build.py              產生 index.html
      python src/build.py 其他路徑.html  寫到別的地方，先試看用
"""
import sys
from pathlib import Path

SRC = Path(__file__).resolve().parent
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else SRC.parent / 'index.html'
SCRIPTS = ['vendor/three.min.js', 'vendor/katex.min.js', 'js/math.js', 'js/lang.js', 'js/lang-en.js', 'js/stats.js', 'js/g3d.js', 'js/stages-tx.js',
           'js/stages-ch.js', 'js/stages-rx.js', 'js/stages-sys.js', 'js/pano.js', 'js/anim.js', 'js/app.js']


def read(name):
    return (SRC / name).read_text(encoding='utf-8')


def put(html, mark, text):
    if html.count(mark) != 1:
        raise SystemExit(f'template.html 裡應該剛好有一個 {mark}')
    return html.replace(mark, text)


html = read('template.html')
html = put(html, '/*{{katex.css}}*/', read('vendor/katex.css'))
html = put(html, '/*{{style.css}}*/', read('style.css'))
html = put(html, '/*{{third-party}}*/', read('vendor/LICENSES.txt'))
blocks = []
for name in SCRIPTS:
    code = read(name)
    if '</script' in code.lower():
        raise SystemExit(f'{name} 裡不能出現 </script')
    blocks.append(f'<script>\n{code}\n</script>')
html = put(html, '<!--{{scripts}}-->', '\n'.join(blocks))
OUT.write_text(html, encoding='utf-8', newline='\n')
print(f'{len(html.encode("utf-8")) // 1024} KB -> {OUT}')
