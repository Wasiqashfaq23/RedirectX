"""Dependency-free source consistency checks. This does not compile or execute the app."""
from pathlib import Path
import re,json,sys
root=Path(__file__).resolve().parents[1]
files=[]
for group in ['apps','packages']:
 for project in (root/group).iterdir():
  source=project/'src'
  if source.is_dir():files += [p for p in source.rglob('*') if p.is_file() and p.suffix in ['.ts','.tsx']]
missing=[];unused=[]
for path in files:
 text=path.read_text()
 for module in re.findall(r"(?:from\s+|import\s*)['\"]([^'\"]+)['\"]",text):
  if module.startswith('.'):
   target=path.parent/module
   if not any(p.exists() for p in [target,target.with_suffix('.ts'),target.with_suffix('.tsx'),target/'index.ts',target/'index.tsx']):missing.append(f'{path.relative_to(root)}: {module}')
 for names in re.findall(r'import\s*\{([^}]+)\}\s*from',text):
  for imported in names.split(','):
   name=re.sub(r'^type\s+','',imported.strip()).split(' as ')[-1].strip()
   if name and len(re.findall(r'\b'+re.escape(name)+r'\b',text))==1:unused.append(f'{path.relative_to(root)}: {name}')
manifests=[root/'package.json',*[p for group in ['apps','packages'] for p in (root/group).glob('*/package.json')]]
packages={json.loads(p.read_text())['name']:json.loads(p.read_text()) for p in manifests}
workspace_missing=[]
for name,pkg in packages.items():
 for dependency,value in pkg.get('dependencies',{}).items():
  if value.startswith('workspace:') and dependency not in packages:workspace_missing.append(f'{name}: {dependency}')
schema=(root/'packages/database/prisma/schema.prisma').read_text()
models=dict(re.findall(r'^model (\w+)\s*\{\n(.*?)^\}',schema,re.M|re.S))
sql=(root/'packages/database/prisma/migrations/202612110001_initial/migration.sql').read_text()
tables=dict(re.findall(r'CREATE TABLE "(\w+)" \(\n(.*?)\n\);',sql,re.S))
missing_tables=sorted(set(models)-set(tables));missing_columns=[];bad_relations=[]
for model,body in models.items():
 fields={}
 for line in body.splitlines():
  match=re.match(r'\s*(\w+)\s+(\w+)(\?|\[\])?\s*(.*)',line)
  if match:fields[match[1]]=(match[2],match[4])
 for field,(kind,attributes) in fields.items():
  if kind not in models and not re.search(r'^\s*"'+re.escape(field)+r'"\s',tables.get(model,''),re.M):missing_columns.append(f'{model}.{field}')
  relation=re.search(r'fields:\s*\[([^]]+)\],\s*references:\s*\[([^]]+)\]',attributes)
  if relation:
   for local in relation[1].split(','):
    if local.strip() not in fields:bad_relations.append(f'{model}.{field}: missing local field {local}')
   for target in relation[2].split(','):
    if not re.search(r'^\s*'+re.escape(target.strip())+r'\s',models.get(kind,''),re.M):bad_relations.append(f'{model}.{field}: missing target field {kind}.{target}')
report={'source_files':len(files),'package_manifests':len(manifests),'schema_models':len(models),'migration_tables':len(tables),'missing_relative_imports':missing,'possibly_unused_named_imports':unused,'unresolved_workspace_dependencies':workspace_missing,'missing_migration_tables':missing_tables,'missing_scalar_columns':missing_columns,'invalid_relation_fields':bad_relations,'scope':'Source structure only; no dependency, Prisma, TypeScript, database, browser or runtime verification.'}
print(json.dumps(report,indent=2))
if any([missing,workspace_missing,missing_tables,missing_columns,bad_relations]):sys.exit(1)
