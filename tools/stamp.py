"""Fyller i version och fillista i service workern. Anvands av publiceringen: stamp.py <mapp> <version>"""
import sys, json, pathlib
root=pathlib.Path(sys.argv[1]); sw=root/'sw.js'
files=['./']+sorted(str(p.relative_to(root)) for p in root.rglob('*') if p.is_file() and p.name not in('sw.js','og.jpg') and p.suffix not in('.md','.txt'))
s=sw.read_text(); old="const VERSION = 'dev', FILES = [];"
assert old in s
sw.write_text(s.replace(old,f"const VERSION = {json.dumps(sys.argv[2][:12])}, FILES = {json.dumps(files)};")); print(len(files),'filer')
