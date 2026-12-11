import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CountryDatabase, countryDatabase } from '../apps/api/src/services/geography.js';
test('offline country ranges support IPv4, IPv6 and mapped IPv4; private IPs stay unknown', () => {
  const data = new CountryDatabase(
    '8.8.8.0,8.8.8.255,US\n2606:4700::,2606:4700:ffff:ffff:ffff:ffff:ffff:ffff,US',
  );
  for (const ip of ['8.8.8.8', '::ffff:8.8.8.8', '2606:4700:4700::1111']) assert.equal(data.lookup(ip), 'US');
  for (const ip of ['127.0.0.1', '10.0.0.1', '169.254.169.254', '::1', 'garbage', '9.9.9.9'])
    assert.equal(data.lookup(ip), undefined);
  assert.throws(() => new CountryDatabase('8.8.8.0,8.8.8.255,US\n8.8.8.1,8.8.8.2,GB'));
});
test('configured real DB-IP country file resolves known public ranges', () => {
  assert.ok(countryDatabase, 'Run scripts/update-geography.py before verification');
  assert.equal(countryDatabase.lookup('8.8.8.8'), 'US');
  assert.equal(countryDatabase.lookup('2001:4860:4860::8888'), 'CA');
  assert.equal(countryDatabase.lookup('127.0.0.1'), undefined);
});
