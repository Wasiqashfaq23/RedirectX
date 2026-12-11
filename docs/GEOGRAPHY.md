# Local country data

ScaleLink reads the free **DB-IP IP-to-Country Lite** CSV database locally. No paid API, account, API key, or per-request external lookup is required. Both IPv4 and IPv6 are supported, including mapped IPv4. Private, loopback, reserved, malformed, and absent addresses remain unknown. This country-only dataset does not provide regions or cities.

Source and license: [DB-IP Lite downloads](https://db-ip.com/db/download/ip-to-country-lite), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Country values are approximate, particularly for anycast, VPNs and proxies. Do not treat them as identity or legal residency evidence. Keep the DB-IP attribution links when deploying.

Download or refresh (Python standard library only):

```sh
python3 scripts/update-geography.py --month 2026-12
# For subsequent monthly releases, omit --month or choose an available release.
docker compose restart api
```

The file is `data/geo/country.csv.gz`, excluded from Git and mounted read-only into the API by Compose. Native API development must set `GEO_COUNTRY_DB` to its absolute path. A configured but missing or malformed file prevents API startup. Refresh the file monthly and restart the API; the data is loaded once at startup. `data/geo/source.json` records provenance and SHA-256 when using the update script.

The local source takes precedence over geographic headers. When no local database is configured, `TRUST_GEO_HEADERS=true` remains an optional deployment integration, **only** behind an ingress that strips/replaces those headers and prevents direct access to the API.

Local Compose uses `TRUST_PROXY_HOPS=0`: callers cannot forge `X-Forwarded-For` to override country or IP restrictions. Thus local loopback/Docker requests correctly have unknown geography. Tests invoke the real redirect service with known public request addresses to exercise the real offline data and persisted analytics, and separately prove the public HTTP endpoint rejects forged forwarding and country headers. No test IP override endpoint exists.

For public deployment, configure an exact trusted proxy path, sanitize forwarding headers at the ingress, and firewall the API so that clients cannot reach it around that ingress. Set `TRUST_PROXY_HOPS` for that topology only. Country rules using an allowlist fail closed for unknown countries; blocklists reject known matching countries. Raw IP addresses are not retained in click events.
