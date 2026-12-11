import { db } from '@scalelink/database';
import { Router } from 'express';
import { z } from 'zod';
import { asyncRoute, AppError, token, hash } from '../lib/core.js';
import { redirect, resolveLink, unlock } from '../services/redirect.js';
import { redis } from '../lib/redis.js';
import { rateLimit } from '../middleware/auth.js';
import { env } from '../config/env.js';
const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
function page(title: string, content: string) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/_scalelink/visitor.css"><title>${escape(title)} · ScaleLink</title><body><main><div class="brand">ScaleLink</div><h1>${escape(title)}</h1>${content}<p>Powered by ScaleLink · <a href="${escape(env.APP_ORIGIN)}/abuse">Report abuse</a> · <a href="https://db-ip.com">IP Geolocation by DB-IP</a></p></main></body></html>`;
}
export const redirects = Router();
redirects.get('/_scalelink/visitor.css', (_req, res) =>
  res
    .type('text/css')
    .send(
      'body{margin:0;background:#f8fafc;color:#172033;font:16px/1.6 system-ui,sans-serif;display:grid;place-items:center;min-height:100vh}main{background:#fff;border:1px solid #dbe1e9;border-radius:12px;padding:36px;width:min(480px,calc(100vw - 100px));overflow-wrap:anywhere}.brand{color:#1e40af;font-weight:700;margin-bottom:28px}h1{font-size:25px;line-height:1.3}p{color:#59677b}a{color:#1e40af}label{display:grid;gap:8px}input,button{font:inherit;border-radius:6px;padding:10px 12px;border:1px solid #ccd4df}button{background:#1e40af;color:#fff;cursor:pointer;margin-top:16px}',
    ),
);

redirects.post(
  '/:code/unlock',
  rateLimit('link-password', 10, 600),
  asyncRoute(async (req, res) => {
    const { password, challenge } = z
      .object({ password: z.string().max(128), challenge: z.string() })
      .parse(req.body);
    const key = `challenge:${hash(challenge)}`;
    const expected = await redis.getdel(key);
    if (expected !== req.cookies.sl_challenge || !expected)
      throw new AppError(403, 'CSRF', 'The challenge expired. Reload the protected link.');
    const result = await unlock(req, password);
    const access = token();
    await redis.set(`protected:${hash(access)}`, `${result.linkId}:${hash(result.passwordHash)}`, 'EX', 900);
    res.cookie(`sl_link_${result.linkId}`, access, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.NODE_ENV === 'production',
      path: `/${req.params.code}`,
      maxAge: 900000,
    });
    res.redirect(
      303,
      `/${encodeURIComponent(req.params.code)}${req.originalUrl.includes('?') ? '?' + req.originalUrl.split('?').slice(1).join('?') : ''}`,
    );
  }),
);
redirects.get(
  '/:code',
  asyncRoute(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    try {
      const result = await redirect(req);
      if (result.preview) {
        const target = new URL(result.destination);
        const continuation = new URL(req.originalUrl, 'http://local');
        continuation.searchParams.set('continue', '1');
        res.send(
          page(
            'Destination preview',
            `<p>You are about to visit <strong>${escape(target.hostname)}</strong>.</p><p>${escape(result.destination)}</p><a href="${escape(continuation.pathname + continuation.search)}">Continue to destination</a>`,
          ),
        );
      } else res.redirect(302, result.destination);
    } catch (error) {
      if (error instanceof AppError) {
        if (error.status === 429) res.setHeader('Retry-After', '60');
        if (error.code === 'NOT_FOUND') {
          const domain = await db.customDomain.findFirst({
            where: {
              hostname: new URL(`http://${req.headers.host}`).hostname.toLowerCase(),
              verifiedAt: { not: null },
              fallbackUrl: { not: null },
              OR: [{ platform: true }, { workspace: { suspendedAt: null } }],
            },
          });
          if (domain?.fallbackUrl) {
            res.redirect(302, domain.fallbackUrl);
            return;
          }
        }
        if (error.code === 'PASSWORD_REQUIRED') {
          await resolveLink(req);
          const raw = token();
          const cookie = token();
          await redis.set(`challenge:${hash(raw)}`, cookie, 'EX', 600);
          res.cookie('sl_challenge', cookie, {
            httpOnly: true,
            sameSite: 'strict',
            secure: env.NODE_ENV === 'production',
            maxAge: 600000,
            path: '/',
          });
          res
            .status(401)
            .send(
              page(
                'Protected link',
                `<form method="post" action="${escape(req.path)}/unlock${escape(req.originalUrl.includes('?') ? '?' + req.originalUrl.split('?').slice(1).join('?') : '')}"><input type="hidden" name="challenge" value="${raw}"><label>Password <input type="password" name="password" autocomplete="current-password" required></label><button type="submit">Continue</button></form>`,
              ),
            );
        } else
          res
            .status(error.status)
            .send(
              page(
                error.code === 'QUARANTINED' ? 'Suspicious-link warning' : error.code.replaceAll('_', ' '),
                `<p>${escape(error.message)}</p>`,
              ),
            );
        return;
      }
      throw error;
    }
  }),
);
