set -e
cd /home/claude/work && python3 patch.py && python3 - <<'PY'
import re
s=open('/home/claude/work/Hobart_Rampage_gruff.html',encoding='utf-8').read()
i=s.index('<script type="module">')+len('<script type="module">'); j=s.rindex('</script>')
open('/home/claude/work/mod.mjs','w',encoding='utf-8').write(s[i:j])
m=re.search(r'<script type="importmap">.*?</script>',s)
s=s.replace(m.group(0),'<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>')
s=s.replace('window.__app = { sk,','window.__app = { applyTod, sk,')
open('/home/claude/test/app.html','w',encoding='utf-8').write(s)
PY
node --check /home/claude/work/mod.mjs && echo SYNTAX_OK
