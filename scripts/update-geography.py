#!/usr/bin/env python3
"""Download public DB-IP Lite country ranges; no API key or Python packages required."""
import argparse, datetime, gzip, hashlib, json, pathlib, urllib.request
parser = argparse.ArgumentParser()
parser.add_argument('--month', default=datetime.date.today().strftime('%Y-%m'))
args = parser.parse_args()
datetime.datetime.strptime(args.month, '%Y-%m')
url = f'https://download.db-ip.com/free/dbip-country-lite-{args.month}.csv.gz'
root = pathlib.Path(__file__).resolve().parents[1] / 'data/geo'
root.mkdir(parents=True, exist_ok=True)
request = urllib.request.Request(
    url,
    headers={
        # DB-IP's CDN rejects urllib's default Python user agent with HTTP 403.
        'User-Agent': 'Mozilla/5.0 (compatible; RedirectX-Geography-Updater/1.0)',
        'Referer': 'https://db-ip.com/db/download/ip-to-country-lite',
    },
)
with urllib.request.urlopen(request, timeout=120) as response:
    data = response.read(50_000_001)
if len(data) > 50_000_000: raise ValueError('Download exceeds expected bound')
rows = gzip.decompress(data).decode().splitlines()
if len(rows) < 100_000: raise ValueError('Unexpectedly small country dataset')
target = root / 'country.csv.gz'
temp = target.with_suffix('.tmp')
temp.write_bytes(data)
temp.replace(target)
(root / 'source.json').write_text(json.dumps(dict(source=url, license='CC BY 4.0', attribution='https://db-ip.com', sha256=hashlib.sha256(data).hexdigest(), rows=len(rows)), indent=2)+'\n')
print(f'Saved {len(rows)} country ranges. Restart API to reload. Attribution: https://db-ip.com')
