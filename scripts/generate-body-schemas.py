"""Extract inline Zod request-body schemas into the OpenAPI registry; no dependencies needed."""
from pathlib import Path
import re
root=Path(__file__).resolve().parents[1]
mounts={'auth.ts':('/auth','auth'),'accounts.ts':('/account','accounts'),'workspaces.ts':('/workspaces','workspaces'),'links.ts':('/links','links'),'routing.ts':('','routing'),'resources.ts':('','resources'),'analytics.ts':('','reports'),'integrations.ts':('','integrations'),'admin.ts':('/admin','admin'),'qr-export.ts':('','qrExport')}
def end_call(s,start):
 depth=0;state='code';escaped=False;cls=False;previous=''
 for i in range(start,len(s)):
  c=s[i]
  if state!='code':
   if escaped:escaped=False;continue
   if c=='\\':escaped=True;continue
   if state=='regex':
    if c=='[':cls=True
    if c==']':cls=False
    if c=='/' and not cls:state='code'
   elif c==state:state='code'
   continue
  if c in "'\"`":state=c;continue
  if c=='/' and previous in '(=,:[':state='regex';continue
  if c=='(':depth+=1
  if c==')':
   depth-=1
   if depth==0:return i+1
  if not c.isspace():previous=c
 return None
schemas={}
for filename,(prefix,router) in mounts.items():
 source=(root/'apps/api/src/modules'/filename).read_text()
 matches=list(re.finditer(r"\b("+router+r"|notifications|abuse|publicReports)\.(get|post|put|patch|delete)\('([^']+)'",source))
 for index,route in enumerate(matches):
  variable,method,path=route.groups()
  if method=='get':continue
  segment=source[route.end():matches[index+1].start() if index+1<len(matches) else len(source)]
  for match in re.finditer(r'z\.object\(',segment):
   end=end_call(segment,match.end()-1)
   if not end:continue
   tail=re.match(r'\s*\.parse\(req\.body\)',segment[end:])
   if not tail:continue
   route_prefix={'notifications':'/notifications','abuse':'/abuse','publicReports':'/shared'}.get(variable,prefix)
   route_path=re.sub(r':(\w+)',r'{\1}',(route_prefix+('' if path=='/' else path)) or '/')
   schemas[method+' '+route_path]=segment[match.start():end]
   break
validation=(root/'packages/validation/src/index.ts').read_text()
exported=re.findall(r'export const (\w+)\s*=',validation)
expressions='\n'.join(schemas.values())
imports=[name for name in exported if re.search(r'\b'+name+r'\b',expressions)]
text="// Generated from inline controller request-body validators. Regenerate after controller changes.\nimport { z } from 'zod';\n"
if imports:text+="import { "+','.join(imports)+" } from '@scalelink/validation';\n"
text+='export const controllerBodySchemas:Record<string,z.ZodTypeAny>={\n'+',\n'.join(repr(key)+':'+expression for key,expression in schemas.items())+'\n};\n'
(root/'apps/api/src/services/controller-body-schemas.ts').write_text(text)
print(f'Generated {len(schemas)} exact inline body schemas.')
