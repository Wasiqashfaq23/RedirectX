import { Outlet, Link, useParams } from 'react-router-dom';
import {
  Link2,
  ArrowRight,
  Shield,
  BarChart3,
  Globe,
  QrCode,
  Users,
  GitBranch,
  Activity,
  Check,
  ArrowUpRight,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '../components/ui/button';
import { SmartForm, Loading, ErrorState } from '../components/common';
import { useData } from '../hooks/data';
import { api } from '../services/api';
import { AnalyticsCharts } from './Dashboard';
import type { Analytics } from '../types';
export function PublicLayout() {
  return (
    <>
      <header className="public-nav">
        <Link className="brand" to="/">
          <span className="brand-icon">
            <Link2 size={22} />
          </span>
          RedirectX
        </Link>
        <nav className="actions" aria-label="Public navigation">
          <Link to="/features">Features</Link>
          <Link to="/help">Help</Link>
          <Button variant="outline" asChild>
            <Link to="/login">Sign in</Link>
          </Button>
        </nav>
      </header>
      <Outlet />
      <footer className="footer">
        <span className="muted">RedirectX · Links with a purpose</span>
        <Link to="/privacy">Privacy</Link>
        <Link to="/terms">Terms</Link>
        <Link to="/abuse">Report abuse</Link>
        <a href="/docs">API docs</a>
      </footer>
    </>
  );
}
const features = [
  [
    'One home for your links',
    'Organize destinations with folders, tags, campaigns, and a shared workspace.',
    Link2,
  ],
  [
    'Routing that adapts',
    'Send visitors to the right destination with ordered rules and weighted experiments.',
    GitBranch,
  ],
  [
    'Understand your traffic',
    'Explore real clicks and conversions, with privacy-conscious visitor estimates.',
    BarChart3,
  ],
  [
    'Designed for teams',
    'Give each teammate the access they need and review links before publication.',
    Users,
  ],
  [
    'Your own domains',
    'Use verified custom domains with infrastructure managed by your hosting team.',
    Globe,
  ],
  ['Connect with QR codes', 'Create dynamic, attributed QR codes and measure visits from each code.', QrCode],
] as const;
export function Landing({ featuresOnly = false }: { featuresOnly?: boolean }) {
  return (
    <main id="main" className="public-content">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">REDIRECTX / LINK INFRASTRUCTURE</p>
          <h1>{featuresOnly ? 'Every destination, in one connected workspace.' : 'Links that keep moving.'}</h1>
          <p className="hero-lede">
            Create recognizable links, route every visitor with intent, and see the signal behind each click.
            A calm control plane for teams who care where the web leads.
          </p>
          <div className="actions">
            <Button asChild>
              <Link to="/register">
                Create your workspace <ArrowRight size={17} />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/features">See how it works</Link>
            </Button>
          </div>
          <div className="hero-proof" aria-label="RedirectX capabilities">
            <span><Check size={14} /> No credit card</span>
            <span><Check size={14} /> Built for teams</span>
            <span><Check size={14} /> API-first</span>
          </div>
        </div>
        <div className="hero-console" aria-label="RedirectX workspace preview">
          <div className="console-topline">
            <span className="console-dot" aria-hidden="true" />
            <span>Workspace / Overview</span>
            <span className="console-live"><Activity size={13} /> Live</span>
          </div>
          <div className="console-heading">
            <div>
              <span className="console-kicker">THIS MONTH</span>
              <strong>Traffic, in context.</strong>
            </div>
            <ArrowUpRight size={18} aria-hidden="true" />
          </div>
          <div className="console-metrics">
            <div><span>Clicks</span><strong>24,892</strong><small>+18.4%</small></div>
            <div><span>Active links</span><strong>1,284</strong><small>+6.2%</small></div>
          </div>
          <div className="console-chart" aria-hidden="true">
            <span style={{ height: '35%' }} /><span style={{ height: '54%' }} /><span style={{ height: '42%' }} />
            <span style={{ height: '72%' }} /><span style={{ height: '61%' }} /><span style={{ height: '84%' }} />
            <span style={{ height: '69%' }} /><span style={{ height: '96%' }} />
          </div>
          <div className="console-row"><span><Link2 size={14} /> go.redirectx.io/summer</span><strong>8,420</strong></div>
          <div className="console-row"><span><Link2 size={14} /> go.redirectx.io/onboarding</span><strong>5,104</strong></div>
        </div>
      </section>
      <section className="feature-section" aria-label="RedirectX features">
        <div className="section-intro">
          <p className="eyebrow">THE CONTROL PLANE</p>
          <h2>Less dashboard. More direction.</h2>
          <p className="muted">The essentials are close at hand, so your team can move from signal to action without hunting through a maze of settings.</p>
        </div>
        <div className="feature-list">
          {features.map(([title, body, Icon], index) => (
            <article className="feature-item" key={title}>
              <span className="feature-number">0{index + 1}</span>
              <Icon size={20} aria-hidden="true" />
              <div><h3>{title}</h3><p className="muted">{body}</p></div>
              <ArrowUpRight size={17} className="feature-arrow" aria-hidden="true" />
            </article>
          ))}
        </div>
      </section>
      <section className="security-band section-gap">
        <div className="security-mark"><Shield size={24} /></div>
        <div>
          <p className="eyebrow">BUILT FOR TRUST</p>
          <h2>Control, without guesswork.</h2>
          <p className="muted">
            Use password protection, expiration, approval workflows, scoped API keys, and activity logs.
            RedirectX labels unavailable geographic and reputation integrations honestly.
          </p>
        </div>
        <Link to="/help" className="text-link">Read the docs <ArrowRight size={15} /></Link>
      </section>
    </main>
  );
}
export function Help() {
  return (
    <main id="main" className="public-content">
      <h1>Help center</h1>
      <p className="muted">Practical answers for managing your workspace.</p>
      {[
        [
          'How do I create a link?',
          'Open Links, choose Create link, enter an HTTP or HTTPS destination, and save. Workspace policy may require an administrator to approve it.',
        ],
        [
          'Can I edit a destination later?',
          'Yes. Open the link and edit its destination. Its domain and short code remain unchanged. Approval policy may require another review.',
        ],
        [
          'Why is a country unknown?',
          'Geography requires a trusted configured source. Without one, RedirectX leaves the value unknown. Allowlist restrictions deny unknown regions.',
        ],
        [
          'Are unique visitors exact?',
          'No. Visitor identifiers are pseudonymous and rotate daily; visitors can be counted again across days or devices.',
        ],
        [
          'How are QR visits measured?',
          'Each saved QR code adds a distinct identifier to its managed short URL. Ordinary link visits are not automatically counted as QR scans.',
        ],
        [
          'How do custom domains work?',
          'Add a domain, publish the specified DNS ownership record, and retry verification. Your infrastructure administrator must also configure hostname routing and TLS.',
        ],
        [
          'How do I track conversions?',
          'Send authenticated conversion events to the management API with a unique event key and goal. No conversion rate is inferred from clicks alone.',
        ],
        [
          'Where do local emails go?',
          'In local development, Mailpit captures verification emails. Public deployments send them through the configured SMTP provider.',
        ],
        [
          'Why did my link stop working?',
          'Check its status, activation and expiration, approval, click cap, protection rules, workspace restrictions, and domain verification.',
        ],
      ].map(([q, a]) => (
        <details className="card" key={q}>
          <summary>
            <strong>{q}</strong>
          </summary>
          <p className="section-gap muted">{a}</p>
        </details>
      ))}
    </main>
  );
}
export function Legal({ kind }: { kind: 'privacy' | 'terms' }) {
  return (
    <main id="main" className="public-content">
      <h1>{kind === 'privacy' ? 'Privacy policy template' : 'Terms of service template'}</h1>
      <div className="notice">
        Deployment template — requires operator details and qualified legal review before public deployment.
        This is not a finalized legal policy.
      </div>
      {kind === 'privacy' ? (
        <>
          <h2>Information the application processes</h2>
          <p>
            Account names, email addresses, password hashes, encrypted two-factor credentials, workspace
            membership, managed URLs, invitation details, notifications, security events, and audit records
            are stored to provide the service. API secrets and account tokens are stored as hashes; webhook
            signing secrets are encrypted.
          </p>
          <h2>Link traffic</h2>
          <p>
            Click records may contain time, destination, referrer hostname, device, operating system, browser,
            language, attribution, and approximate geography when configured. Raw visitor IP addresses are not
            stored in click events. Daily HMAC identifiers estimate repeat visits; estimates are not exact
            counts of people. Network addresses are processed transiently for restrictions, rate limits,
            health requests, and variant assignment.
          </p>
          <h2>Cookies and storage</h2>
          <p>
            HttpOnly cookies maintain login sessions and unlock protected links. A readable CSRF cookie
            protects state changes. Local storage remembers workspace selection and theme. The application
            does not intentionally use advertising cookies.
          </p>
          <h2>Retention and controls</h2>
          <p>
            Workspace administrators configure analytics retention. Account and workspace deletion remove
            associated records according to database relations. Operators must separately document backup
            retention, server/proxy logs, SMTP handling, and applicable legal retention. Account holders can
            export personal records and revoke sessions.
          </p>
          <h2>Operator disclosures to complete</h2>
          <p>
            Before launch, identify the operator and privacy contact; explain legal bases, processing regions,
            subprocessors, international transfers, children’s data policy, breach response, and applicable
            rights and complaint procedures. Review any external reputation, geographic, hosting, and mail
            providers.
          </p>
        </>
      ) : (
        <>
          <h2>Service</h2>
          <p>
            RedirectX provides URL management, redirection, QR configuration, workspace collaboration, and
            traffic reporting. The deploying operator must identify itself and publish contact information,
            applicable jurisdiction, and effective dates.
          </p>
          <h2>Acceptable use</h2>
          <p>
            Do not use the service for phishing, malware, fraud, unlawful content, privacy violations, or
            attempts to access unauthorized systems. You are responsible for your destinations and for having
            the necessary rights and permissions.
          </p>
          <h2>Accounts and collaboration</h2>
          <p>
            Keep credentials secure, use appropriate workspace roles, and review shared reports and API
            credentials. Workspace owners control members, data, and ownership transfer. Public links may be
            disabled, expired, quarantined, or removed under the operator’s policies.
          </p>
          <h2>Analytics and integrations</h2>
          <p>
            Visitor and geographic metrics are estimates. External DNS, TLS, SMTP, geographic, and reputation
            services require configuration and may be unavailable. The operator must define availability,
            support commitments, and incident procedures.
          </p>
          <h2>Review before deployment</h2>
          <p>
            Have qualified counsel review termination, moderation and appeals, disclaimers, liability
            limitations, indemnities, dispute resolution, governing law, content responsibilities, and any
            jurisdiction-specific consumer protections. No payments or subscriptions are implemented.
          </p>
        </>
      )}
    </main>
  );
}
export function Abuse() {
  const [sent, setSent] = useState(false);
  return (
    <main id="main" className="public-content">
      <div className="auth-card">
        <h1>Report a link</h1>
        <p className="muted">Help the workspace administrators review a potentially harmful short link.</p>
        {sent ? (
          <p role="status">Your report was submitted for review.</p>
        ) : (
          <SmartForm
            fields={[
              { name: 'url', label: 'RedirectX short URL', type: 'url', required: true },
              {
                name: 'reason',
                label: 'Reason',
                type: 'select',
                required: true,
                options: ['phishing', 'malware', 'spam', 'other'].map((v) => ({ value: v, label: v })),
              },
              {
                name: 'details',
                label: 'What happened?',
                type: 'textarea',
                required: true,
                hint: 'At least 10 characters.',
              },
              { name: 'reporterEmail', label: 'Contact email (optional)', type: 'email' },
            ]}
            label="Submit report"
            onSubmit={async (d) => {
              await api.post('/abuse', { ...d, reporterEmail: d.reporterEmail || undefined });
              setSent(true);
            }}
          />
        )}
      </div>
    </main>
  );
}
export function SharedReport() {
  const { token } = useParams();
  const query = useData<Analytics & { name: string }>(`/shared/${token}`);
  return (
    <main id="main" className="public-content">
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <ErrorState error={query.error} />
      ) : (
        <>
          <h1>{query.data!.data.name}</h1>
          <p className="muted">Shared read-only analytics report</p>
          <div className="stats-grid">
            {[
              ['Clicks', query.data!.data.clicks],
              ['Estimated visitors', query.data!.data.uniqueVisitors],
              ['Failed attempts', query.data!.data.failures],
              ['Conversions', query.data!.data.conversions?.count ?? 'Unavailable'],
            ].map(([name, value]) => (
              <div className="stat" key={String(name)}>
                <span className="stat-label">{name}</span>
                <strong className="stat-value">{value}</strong>
              </div>
            ))}
          </div>
          <AnalyticsCharts data={query.data!.data} />
        </>
      )}
    </main>
  );
}
export function NotFound() {
  return (
    <main id="main" className="public-content">
      <h1>Page not found</h1>
      <p>The address may have changed or the resource is unavailable.</p>
      <Button asChild>
        <Link to="/app">Open your workspace</Link>
      </Button>
    </main>
  );
}
