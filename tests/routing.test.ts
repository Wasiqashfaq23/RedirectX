import test from 'node:test';
import assert from 'node:assert/strict';
import {
  matches,
  matchGroup,
  selectRule,
  chooseVariant,
  effectiveStatus,
  canTransition,
  withUtm,
  csv,
  type Rule,
} from '../packages/shared/src/index.js';
import { publicAddress, matchesNetwork } from '../packages/shared/src/outbound.js';
import { linkInput, ruleGroup, experimentInput } from '../packages/validation/src/index.js';
test('unknown attributes do not satisfy negative operators', () => {
  for (const operator of ['eq', 'neq', 'not_in', 'not_contains'] as const)
    assert.equal(matches({ field: 'country', operator, value: 'US' }, {}), false);
});
test('nested conditions and deterministic priority', () => {
  const group = {
    mode: 'AND' as const,
    conditions: [{ field: 'device', operator: 'eq' as const, value: 'mobile' }],
    groups: [
      {
        mode: 'OR' as const,
        conditions: [{ field: 'country', operator: 'in' as const, value: ['US', 'CA'] }],
      },
    ],
  };
  assert.equal(matchGroup(group, { device: 'mobile', country: 'CA' }), true);
  assert.equal(matchGroup(group, { device: 'mobile' }), false);
  const rules: Rule[] = [
    { id: 'b', priority: 2, enabled: true, destination: 'https://b.example', conditions: group },
    { id: 'a', priority: 1, enabled: true, destination: 'https://a.example', conditions: group },
  ];
  assert.equal(selectRule(rules, { device: 'mobile', country: 'US' })?.id, 'a');
});
test('weighted variants allocate all buckets and reject invalid totals', () => {
  const variants = [
    { id: 'a', weight: 20 },
    { id: 'b', weight: 80 },
  ];
  assert.equal(
    Array.from({ length: 100 }, (_, i) => chooseVariant(variants, i)).filter((v) => v?.id === 'a').length,
    20,
  );
  assert.equal(chooseVariant([{ id: 'a', weight: 30 }], 0), undefined);
});
test('activation and expiration derive availability without a worker', () => {
  const now = new Date('2026-12-01T00:00:00Z');
  assert.equal(effectiveStatus({ status: 'ACTIVE', expiresAt: now }, now), 'EXPIRED');
  assert.equal(effectiveStatus({ status: 'ACTIVE', startsAt: '2027-01-01' }, now), 'SCHEDULED');
  assert.equal(effectiveStatus({ status: 'QUARANTINED', expiresAt: now }, now), 'QUARANTINED');
  assert.equal(effectiveStatus({ status: 'SCHEDULED', startsAt: '2026-01-01' }, now), 'ACTIVE');
});
test('quarantine cannot be directly reactivated', () => {
  assert.equal(canTransition('QUARANTINED', 'ACTIVE'), false);
  assert.equal(canTransition('DELETED', 'ACTIVE'), false);
  assert.equal(canTransition('DELETED', 'DRAFT'), true);
});
test('UTM encoding preserves existing parameters and fragments', () => {
  const result = new URL(
    withUtm('https://example.org/path?x=1#details', { utm_source: 'a & b', utm_campaign: 'launch' }),
  );
  assert.equal(result.searchParams.get('x'), '1');
  assert.equal(result.searchParams.get('utm_source'), 'a & b');
  assert.equal(result.hash, '#details');
});
test('private and metadata addresses are blocked including IPv4-mapped IPv6', () => {
  for (const ip of [
    '127.0.0.1',
    '10.0.0.1',
    '169.254.169.254',
    '192.168.0.1',
    '172.16.1.1',
    '0.0.0.0',
    '::1',
    'fe80::1',
    'fc00::1',
    '::ffff:127.0.0.1',
  ])
    assert.equal(publicAddress(ip), false, ip);
  assert.equal(publicAddress('8.8.8.8'), true);
  assert.equal(matchesNetwork('192.168.1.20', ['192.168.1.0/24']), true);
});
test('destinations, aliases, and weights reject invalid input', () => {
  assert.equal(linkInput.safeParse({ destination: 'javascript:alert(1)' }).success, false);
  assert.equal(linkInput.safeParse({ destination: 'https://user:password@example.org' }).success, false);
  assert.equal(linkInput.safeParse({ destination: 'https://example.org', code: 'api' }).success, false);
  assert.equal(
    experimentInput.safeParse({
      name: 'x',
      variants: [
        { name: 'A', destination: 'https://a.example', weight: 60 },
        { name: 'B', destination: 'https://b.example', weight: 60 },
      ],
    }).success,
    false,
  );
  assert.equal(ruleGroup.safeParse({ mode: 'AND', conditions: [] }).success, false);
});
test('CSV exports neutralize spreadsheet formulas', () => {
  const result = csv([{ title: '=HYPERLINK("evil")', destination: 'https://example.org' }]);
  assert.ok(result.includes("'=HYPERLINK"));
});
