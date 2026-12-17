/* Disposable probe: verifies that two manual health checks in the same minute enqueue two jobs. */
import { createClient, password } from '../../tests/helpers.js';
const owner = await createClient('probe-health');
try {
  const created = await owner.call('/links', 'POST', {
    title: 'Manual check probe',
    destination: 'https://example.com',
  });
  const id = created.result.data.id;
  const first = await owner.call(`/links/${id}/check`, 'POST', {});
  const second = await owner.call(`/links/${id}/check`, 'POST', {});
  console.log('post-1', first.status, 'post-2', second.status);
  let history: { status: string; httpStatus: number | null; error: string | null; checkedAt: string }[] = [];
  for (let i = 0; i < 60; i++) {
    history = (await owner.call(`/links/${id}/health-history`)).result.data ?? [];
    if (history.length >= 2) break;
    await new Promise((r) => setTimeout(r, 1000));
  }
  console.log(
    'results',
    history.length,
    JSON.stringify(history.map((h) => ({ s: h.status, http: h.httpStatus, e: h.error, at: h.checkedAt }))),
  );
} finally {
  await owner.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password });
}
