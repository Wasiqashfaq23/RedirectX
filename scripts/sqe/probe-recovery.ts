/* eslint-disable @typescript-eslint/no-explicit-any -- Test-only API envelopes are asserted at runtime. */
/* Disposable probe: replicates the health BROKEN -> HEALTHY recovery transition with timing. */
import { createClient, password } from '../../tests/helpers.js';
const owner = await createClient('probe-recovery');
const t0 = Date.now();
const el = () => `${((Date.now() - t0) / 1000).toFixed(1)}s`;
try {
  const link = (
    await owner.call('/links', 'POST', { title: 'Recovery probe', destination: 'https://example.com' })
  ).result.data;
  const id = link.id;
  await owner.call(`/links/${id}`, 'PATCH', {
    destination: `https://example.com/scalelink-missing-${Date.now()}`,
  });
  console.log(el(), 'post check 1', (await owner.call(`/links/${id}/check`, 'POST', {})).status);
  for (let i = 0; i < 45; i++) {
    const h = (await owner.call(`/links/${id}/health-history`)).result.data ?? [];
    if (h[0]?.status === 'BROKEN') {
      console.log(el(), 'broken observed', h[0].httpStatus, h[0].error);
      break;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  await owner.call(`/links/${id}`, 'PATCH', { destination: 'https://example.com/' });
  console.log(el(), 'post check 2', (await owner.call(`/links/${id}/check`, 'POST', {})).status);
  let status = '';
  for (let i = 0; i < 90; i++) {
    const h = (await owner.call(`/links/${id}/health-history`)).result.data ?? [];
    status = h[0]?.status ?? '';
    if (h.length >= 2 && status === 'HEALTHY') {
      console.log(el(), 'healthy observed', h[0].httpStatus, h[0].checkedAt);
      break;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  const notes = (await owner.call('/notifications')).result.data ?? [];
  console.log(el(), 'notes', JSON.stringify(notes.slice(0, 4).map((n: any) => n.title)));
} finally {
  await owner.call('/account', 'DELETE', { confirmation: 'DELETE MY ACCOUNT', password });
}
