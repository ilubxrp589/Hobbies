"""Build the combined field guide: the camera teardown (src/teardown.html) with the photo path
(src/path.html) spliced in as a second tab, the Mini 5 Pro drone (src/drone.html, drone-data.js,
drone.js) as a third, and Understanding photography (src/learn.html, learn-calc.js, learn-figs.js,
learn-data.js, learn.js) as a fourth. Path styles are scoped under #pathView and its colour tokens
renamed --pp-*, so neither page's CSS reaches the other. The drone tab shares the teardown's dark
studio styles; the Learn tab's styles are already scoped under #learnView and use the --pp-* tokens.
Output: build/t7-field-guide.html, an artifact page fragment (site/build-site.py wraps it as a
full page for static hosting)."""
import os, re

D = os.path.dirname(os.path.abspath(__file__))
tear = open(f'{D}/teardown.html').read()
path = open(f'{D}/path.html').read()

TOK = r'--(blue-soft|gold-soft|ok-soft|rose-soft|teal-soft|rose|teal|paper|card|ink|muted|line|blue|gold|ok|warn|dawn[1-4]|display|body|mono)(?![\w-])'
ren = lambda s: re.sub(TOK, r'--pp-\1', s)

style = ren(re.search(r'<style>\n(.*?)</style>', path, re.S).group(1))
style = re.sub(r'/\*.*?\*/', '', style, flags=re.S)
markup = ren(path[path.index('<div class="wrap">'):path.index('<script>')]).rstrip()
script = ren(path[path.index('<script>'):]).rstrip()
figs = open(f'{D}/figures.js').read()
script = '<script>\n' + figs + '</script>\n' + script

def scope(css):
    out, i = [], 0
    while True:
        j = css.find('{', i)
        if j < 0:
            break
        pre = css[i:j].strip()
        if pre.startswith('@'):
            d, k = 1, j + 1
            while d:
                d += {'{': 1, '}': -1}.get(css[k], 0)
                k += 1
            out.append(pre + '{\n' + scope(css[j + 1:k - 1]) + '\n}')
            i = k
            continue
        k = css.find('}', j)
        sels = []
        for s in (x.strip() for x in pre.split(',')):
            if s.startswith(':root'):
                sels.append(s)                      # token blocks stay on :root (all renamed --pp-*)
            elif s == 'body':
                sels.append('#pathView')
            elif s == '*':
                sels.append('#pathView *')
            else:
                sels.append('#pathView ' + s)
        out.append(','.join(sels) + '{' + css[j + 1:k] + '}')
        i = k + 1
    return '\n'.join(out)

extra = '''
/* photo path tab: its own theme-aware palette, and guards against the teardown's dark-panel rules */
#pathView{color-scheme:light;min-height:calc(100vh - 49px)}
@media (prefers-color-scheme:dark){ :root:not([data-theme="light"]) #pathView{color-scheme:dark} }
:root[data-theme="dark"] #pathView{color-scheme:dark}
html.on-path body{background:var(--pp-paper)}
#pathView p{color:inherit}
#pathView .buy{color:inherit}
#pathView .level{scroll-margin-top:64px}
'''
css = '/* ---------- photo path (scoped) ---------- */\n' + scope(style) + extra

drone = open(f'{D}/drone.html').read()
dstyle = re.search(r'<style>\n(.*?)</style>', drone, re.S).group(1)
dmarkup = drone[drone.index('</style>') + len('</style>'):].strip()
dscript = '<script>\n' + open(f'{D}/drone-data.js').read() + '</script>\n<script>\n' + open(f'{D}/drone.js').read() + '</script>'

learn = open(f'{D}/learn.html').read()
lstyle = re.search(r'<style>\n(.*?)</style>', learn, re.S).group(1)
lmarkup = learn[learn.index('</style>') + len('</style>'):].strip()
lscript = ''.join('<script>\n' + open(f'{D}/{f}').read() + '</script>\n' for f in ('learn-calc.js', 'learn-figs.js', 'learn-data.js', 'learn.js')).rstrip()

out = tear
for marker, text in (('/*DRONESTYLE*/', dstyle),
                      ('<!--DRONEVIEW-->', dmarkup),
                      ('<!--DRONESCRIPT-->', dscript),
                      ('/*PATHSTYLE*/', css),
                      ('<!--PATHVIEW-->', '<div id="pathView" hidden>\n' + markup + '\n</div>'),
                      ('<!--PATHSCRIPT-->', script),
                      ('/*LEARNSTYLE*/', lstyle),
                      ('<!--LEARNVIEW-->', '<div id="learnView" hidden>\n' + lmarkup + '\n</div>'),
                      ('<!--LEARNSCRIPT-->', lscript)):
    assert out.count(marker) == 1, marker
    out = out.replace(marker, text)
open(f'{D}/../build/t7-field-guide.html', 'w').write(out)
print('built', len(out), 'bytes')
