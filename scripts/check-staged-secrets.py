#!/usr/bin/env python3
"""Inspect Git's index, including exact local secret values without printing those values."""
import pathlib, re, subprocess, sys
files=subprocess.check_output(['git','diff','--cached','--name-only','-z']).decode().split('\0')
secrets=[]
for path in [pathlib.Path('.env'), pathlib.Path('.artifacts/admin-pass')]:
    if path.exists():
        for line in path.read_text().splitlines():
            if path.name=='.env':
                key,sep,value=line.partition('=')
                if not sep or not re.search('PASSWORD|SECRET|ENCRYPTION_KEY|VISITOR_HASH_KEY',key): continue
            else: value=line
            value=value.strip().strip('\"\'')
            if len(value)>=8: secrets.append(value.encode())
issues=[]
for name in filter(None,files):
    if re.search(r'(^|/)(node_modules|dist|data|\.artifacts|\.secrets)(/|$)|(^|/)\.env($|\.(?!example$))|admin-pass|test-password|\.(pem|key|p12|dump)$',name): issues.append((name,'excluded path'))
    content=subprocess.check_output(['git','show',':'+name])
    if any(value in content for value in secrets): issues.append((name,'exact local credential match'))
    if re.search(rb'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}',content):issues.append((name,'credential pattern'))
for name,reason in issues:print(f'BLOCKED {name}: {reason}')
print(f'Inspected {len(list(filter(None,files)))} staged files; {len(issues)} findings. No secret values printed.')
sys.exit(bool(issues))
