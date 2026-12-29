# S-Tec Client Portal & Monthly Service Report (고객사 포털·월간 서비스 리포트) — 한 파일 index.html(담당자용) · client.html(고객사용) 빌드
# 사용법: python3 source/build.py   (저장소 최상위에서 실행)
# Designed & Developed by Rat Rae Choi
import base64, json, os, shutil, sys
S = os.path.dirname(os.path.abspath(__file__)) + '/'; V = S + 'vendor/'; ROOT = os.path.abspath(S + '..') + '/'
def rd(p): return open(p, encoding='utf-8').read()
def scr(s): return s.replace('</script', '<\\/script')
def uri(p, mime): return f'data:{mime};base64,' + base64.b64encode(open(p, 'rb').read()).decode()
def fill(html, items):
    for ph, val in items:
        assert html.count(ph) == 1, (ph, html.count(ph)); html = html.replace(ph, val)
    return html
def js(*names): return scr('\n'.join(rd(S + n + '.js') for n in names))
ver = json.loads(rd(ROOT + 'version.json'))['version']; core = rd(S + 'core.js')
assert f"version: 'v{ver}'" in core, 'core.js 의 APP.version 과 version.json 이 다릅니다'
asset = json.loads(rd(V + 'assets-base.json'))
asset['icon'] = uri(V + 'icon.png', 'image/png')            # 메인화면 좌측 상단 아이콘 · 앱 아이콘(업로드 그림)
asset['hero'] = uri(V + 'hero.jpg', 'image/jpeg')           # 메인화면 가운데 디오라마 · 출력물 표지
asset['thumbs'] = {f[:-4]: uri(ROOT + 'media/thumb/' + f, 'image/jpeg') for f in sorted(os.listdir(ROOT + 'media/thumb')) if f.endswith('.jpg')}
small = {k: asset[k] for k in ['logo', 'sigBase', 'dancing', 'headerTbc', 'icon', 'hero']}
css = rd(S + 'css_common.html'); aj = lambda a: 'const ASSET=' + json.dumps(a, ensure_ascii=False) + ';'
auth = json.loads(rd(ROOT + 'auth-config.json'))
LIBS = rd(V + 'libs.html')
html = fill(rd(S + 'index.html'), [('<!--CSS-->', css), ('<!--LIBS-->', LIBS + '\n<script>/* ExcelJS (MIT) */\n' + scr(rd(V + 'exceljs.min.js')) + '\n</script>'), ('<!--QR-->', rd(V + 'qr.html')),
    ('/*ASSETS*/', aj(asset)), ('/*HF*/', js('hf')), ('/*SITES*/', js('sites')), ('/*KB*/', js('kb', 'cat', 'hide')),
    ('/*APP*/', js('core', 'org', 'app', 'link', 'ui', 'out_base', 'rep', 'portal', 'out', 'cus', 'views', 'cusv', 'demo', 'media', 'guide', 'guide_view')),
    ('<!--AUTHCSS-->', rd(V + 'auth-css.html')), ('/*SUPABASE*/', rd(V + 'supabase.js')), ('/*AUTH*/', rd(V + 'auth.js')), ('/*APPACCESS*/', js('app-access'))])
client = fill(rd(S + 'client.html'), [('<!--CSS-->', css), ('<!--LIBS-->', LIBS), ('/*ASSETS*/', aj(small)), ('/*HF*/', js('hf')),
    ('/*APP*/', js('core', 'out_base', 'rep', 'portal', 'client').replace("/*SBCFG*/{ url: '', key: '' }/*END*/", json.dumps({'url': auth['supabaseUrl'], 'key': auth['supabaseAnonKey']})))])
assert auth['supabaseUrl'] in client
for n, h in [('index.html', html), ('client.html', client)]:
    open(ROOT + n, 'w', encoding='utf-8').write(h); print(n, len(h) // 1024, 'KB')
shutil.copy(ROOT + 'index.html', ROOT + f'releases/S-Tec-Client-Portal-Monthly-Service-Report_v{ver}.html')
