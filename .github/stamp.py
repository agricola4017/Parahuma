"""Version every script and stylesheet URL in the built page with the commit id.

GitHub Pages lets browsers cache files for ten minutes. Without this, a fresh
main.js can load against a stale module and the game fails to start.
"""
import json
import pathlib
import re
import sys

site, version = pathlib.Path(sys.argv[1]), sys.argv[2][:8]
index = site / 'index.html'
page = index.read_text(encoding='utf-8')
page = re.sub(r'\?v=[\w.]+', f'?v={version}', page)

# an import map redirects the modules' own relative imports to versioned URLs
modules = sorted(p.relative_to(site).as_posix() for p in (site / 'src').rglob('*.js'))
imports = {f'./{m}': f'./{m}?v={version}' for m in modules if m != 'src/main.js'}
import_map = f'<script type="importmap">{json.dumps({"imports": imports})}</script>\n</head>'
assert page.count('</head>') == 1
index.write_text(page.replace('</head>', import_map), encoding='utf-8')
print(f'stamped {len(imports)} modules with {version}')
