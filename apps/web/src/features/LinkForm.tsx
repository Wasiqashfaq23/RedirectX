import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { statuses } from '@scalelink/shared';
import { httpUrl, alias } from '@scalelink/validation';
import { useState, useEffect } from 'react';
import { localDateInput } from '../lib/utils';
import { useData } from '../hooks/data';
import { api } from '../services/api';
import { Button } from '../components/ui/button';
import type { LinkRecord, Row } from '../types';
const schema = z.object({
  destination: httpUrl,
  title: z.string().max(200),
  description: z.string().max(2000),
  code: z.union([alias, z.literal('')]),
  domainId: z.string(),
  folderId: z.string(),
  campaignId: z.string(),
  status: z.enum(statuses),
  startsAt: z.string(),
  expiresAt: z.string(),
  maxClicks: z.string(),
  password: z.string(),
  oneTime: z.boolean(),
  preview: z.boolean(),
  conversionTracking: z.boolean(),
  fallbackUrl: z.union([httpUrl, z.literal('')]),
  tags: z.array(z.string()),
  pinned: z.boolean(),
  allowedCountries: z.string(),
  blockedCountries: z.string(),
  ipAllowlist: z.string(),
  ipBlocklist: z.string(),
  useUnhealthyFallback: z.boolean(),
});
type Values = z.infer<typeof schema>;
export function LinkForm({
  link,
  onSaved,
  prefill,
}: {
  link?: LinkRecord;
  onSaved: () => void;
  prefill?: string;
}) {
  const domains = useData<Row[]>('/domains');
  const folders = useData<Row[]>('/folders');
  const tags = useData<Row[]>('/tags');
  const [campaignSearch, setCampaignSearch] = useState('');
  const campaigns = useData<Row[]>(`/campaigns?limit=100&search=${encodeURIComponent(campaignSearch)}`);
  const [advanced, setAdvanced] = useState(false);
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      destination: link?.destination ?? prefill ?? '',
      title: link?.title ?? '',
      description: link?.description ?? '',
      code: link?.code ?? '',
      domainId: link?.domainId ?? '',
      folderId: link?.folderId ?? '',
      campaignId: link?.campaignId ?? '',
      status: link ? (link.status as Values['status']) : 'ACTIVE',
      startsAt: localDateInput(link?.startsAt),
      expiresAt: localDateInput(link?.expiresAt),
      maxClicks: link?.maxClicks ? String(link.maxClicks) : '',
      password: '',
      oneTime: link?.oneTime ?? false,
      preview: link?.preview ?? false,
      conversionTracking: link?.conversionTracking ?? false,
      fallbackUrl: link?.fallbackUrl ?? '',
      tags: link?.tags.map((t) => t.tagId) ?? [],
      pinned: link?.pinned ?? false,
      allowedCountries: link?.allowedCountries.join(', ') ?? '',
      blockedCountries: link?.blockedCountries.join(', ') ?? '',
      ipAllowlist: link?.ipAllowlist.join(', ') ?? '',
      ipBlocklist: link?.ipBlocklist.join(', ') ?? '',
      useUnhealthyFallback: link?.useUnhealthyFallback ?? false,
    },
  });
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (isDirty) e.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);
  const field = (name: keyof Values, label: string, type = 'text', hint?: string) => (
    <div className="field">
      <label htmlFor={`link-${name}`}>{label}</label>
      <input id={`link-${name}`} type={type} {...register(name)} aria-invalid={!!errors[name]} />
      {hint && <small className="muted">{hint}</small>}
      {errors[name] && <small className="error">{errors[name]?.message}</small>}
    </div>
  );
  return (
    <form
      className="form"
      data-dirty={isDirty}
      onSubmit={handleSubmit(async (values) => {
        try {
          setError('');
          const body = {
            ...values,
            ...(!link ? { code: values.code || undefined, domainId: values.domainId || undefined } : {}),
            folderId: values.folderId || null,
            campaignId: values.campaignId || null,
            startsAt: values.startsAt ? new Date(values.startsAt).toISOString() : null,
            expiresAt: values.expiresAt ? new Date(values.expiresAt).toISOString() : null,
            maxClicks: values.maxClicks ? Number(values.maxClicks) : null,
            password: values.password || undefined,
            fallbackUrl: values.fallbackUrl || null,
            ...Object.fromEntries(
              ['allowedCountries', 'blockedCountries', 'ipAllowlist', 'ipBlocklist'].map((k) => [
                k,
                String(values[k as keyof Values])
                  .split(',')
                  .map((v) => v.trim())
                  .filter(Boolean),
              ]),
            ),
          };
          if (link) await api.patch(`/links/${link.id}`, body);
          else await api.post('/links', body);
          onSaved();
        } catch (e) {
          setError(e instanceof Error ? e.message : 'Unable to save link');
        }
      })}
    >
      {field('destination', 'Destination URL', 'url', 'HTTP and HTTPS destinations only.')}
      {field('title', 'Title')}
      {!link && (
        <div className="equal-columns">
          <div className="field">
            <label htmlFor="link-domain">Domain</label>
            <select id="link-domain" {...register('domainId')}>
              <option value="">Workspace default</option>
              {domains.data?.data
                .filter((d) => !!d.verifiedAt)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {String(d.hostname)}
                  </option>
                ))}
            </select>
          </div>
          {field('code', 'Custom alias', 'text', 'Leave empty to generate a code.')}
        </div>
      )}
      <div className="field">
        <label htmlFor="link-description">Internal description</label>
        <textarea id="link-description" {...register('description')} />
      </div>
      <div className="equal-columns">
        {[
          ['folderId', 'Folder', folders],
          ['campaignId', 'Campaign', campaigns],
        ].map(([name, label, data]) => (
          <div key={String(name)} className="field">
            <label>{String(label)}</label>
            {name === 'campaignId' && (
              <input
                aria-label="Search campaigns"
                placeholder="Search campaigns"
                value={campaignSearch}
                onChange={(e) => setCampaignSearch(e.target.value)}
              />
            )}
            <select aria-label={String(label)} {...register(name as 'folderId' | 'campaignId')}>
              <option value="">None</option>
              {(data as typeof folders).data?.data.map((r) => (
                <option key={r.id} value={r.id}>
                  {String(r.name)}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
      <div className="field">
        <label htmlFor="link-tags">Tags</label>
        <select id="link-tags" multiple {...register('tags')}>
          {tags.data?.data.map((t) => (
            <option key={t.id} value={t.id}>
              {String(t.name)}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="link-status">Status</label>
        <select id="link-status" {...register('status')}>
          {link && !['ACTIVE', 'DRAFT', 'SCHEDULED', 'PENDING'].includes(link.status) && (
            <option value={link.status}>{link.status}</option>
          )}
          <option value="ACTIVE">Active (subject to approval policy)</option>
          <option value="DRAFT">Draft</option>
          <option value="SCHEDULED">Scheduled</option>
          <option value="PENDING">Submit for approval</option>
        </select>
      </div>
      <Button type="button" variant="outline" onClick={() => setAdvanced((v) => !v)}>
        {advanced ? 'Hide' : 'Show'} protection and scheduling
      </Button>
      {advanced && (
        <>
          {field('startsAt', 'Activation date (local time)', 'datetime-local')}
          {field('expiresAt', 'Expiration date (local time)', 'datetime-local')}
          {field('maxClicks', 'Maximum clicks', 'number')}
          {field(
            'password',
            link?.passwordProtected ? 'Replace password (leave blank to keep)' : 'Link password',
            'password',
            'At least 12 characters.',
          )}
          {field('fallbackUrl', 'Fallback URL', 'url')}
          {field(
            'allowedCountries',
            'Allowed countries',
            'text',
            'Comma-separated ISO codes. Unknown geography is denied when this is set.',
          )}
          {field(
            'blockedCountries',
            'Blocked countries',
            'text',
            'Comma-separated ISO codes, for example US, GB.',
          )}
          {field(
            'ipAllowlist',
            'Allowed IPs / CIDRs',
            'text',
            'Comma-separated IP addresses or CIDR ranges.',
          )}
          {field('ipBlocklist', 'Blocked IPs / CIDRs')}
          {[
            ['oneTime', 'One-time use'],
            ['preview', 'Show destination preview'],
            ['conversionTracking', 'Pass click ID to destination for conversion tracking'],
            ['pinned', 'Pin link'],
            ['useUnhealthyFallback', 'Use fallback when destination is unhealthy'],
          ].map(([name, label]) => (
            <label key={name} className="field-checkbox">
              <input type="checkbox" {...register(name as 'oneTime')} />
              {label}
            </label>
          ))}
        </>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Saving…' : link ? 'Save changes' : 'Create short link'}
      </Button>
    </form>
  );
}
