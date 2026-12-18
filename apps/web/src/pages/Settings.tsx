import { PageHeader, SmartForm } from '../components/common';
import { useMe } from '../hooks/data';
import { useApp } from '../stores/app';
import { api } from '../services/api';

const themes = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
] as const;

export function Settings() {
  const me = useMe();
  const theme = useApp((state) => state.theme);
  const setTheme = useApp((state) => state.setTheme);
  const user = me.data?.data;
  if (!user) return null;
  return (
    <>
      <PageHeader title="Settings" />
      <div className="max-w-5xl divide-y divide-slate-200/90 [&_.form]:mt-3 [&_.form]:max-w-xl">
        <section className="grid gap-3 py-6 sm:grid-cols-[minmax(10rem,0.7fr)_minmax(0,1.3fr)] sm:gap-8 sm:py-7" aria-labelledby="profile">
          <div className="space-y-1">
            <h2 id="profile" className="text-base font-semibold tracking-[-0.01em] text-slate-950">Profile</h2>
            <p className="break-all text-sm text-slate-600">{user.email}</p>
          </div>
          <div>
            <p className="text-sm text-slate-600">Update the name shown across your workspace.</p>
            <SmartForm
              fields={[{ name: 'name', label: 'Display name', required: true }]}
              initial={{ name: user.name }}
              label="Save profile"
              onSubmit={(data) => api.patch('/account', data)}
            />
          </div>
        </section>
        <section className="grid gap-3 py-6 sm:grid-cols-[minmax(10rem,0.7fr)_minmax(0,1.3fr)] sm:gap-8 sm:py-7" aria-labelledby="password">
          <div className="space-y-1">
            <h2 id="password" className="text-base font-semibold tracking-[-0.01em] text-slate-950">Reset password</h2>
            <p className="text-sm text-slate-600">Change your sign-in credentials.</p>
          </div>
          <div>
            <SmartForm
              fields={[
                { name: 'currentPassword', label: 'Current password', type: 'password', required: true },
                {
                  name: 'password',
                  label: 'New password',
                  type: 'password',
                  required: true,
                  hint: 'At least 12 characters.',
                },
                ...(user.twoFactorEnabled ? [{ name: 'code', label: 'Two-factor code', required: true }] : []),
              ]}
              label="Change password"
              clearOnSuccess
              onSubmit={(data) => api.post('/account/password', data)}
            />
          </div>
        </section>
        <section className="grid gap-3 py-6 sm:grid-cols-[minmax(10rem,0.7fr)_minmax(0,1.3fr)] sm:gap-8 sm:py-7" aria-labelledby="appearance">
          <div className="space-y-1">
            <h2 id="appearance" className="text-base font-semibold tracking-[-0.01em] text-slate-950">Appearance</h2>
            <p className="text-sm text-slate-600">Choose how RedirectX looks on this device.</p>
          </div>
          <div>
            <SmartForm
              fields={[{ name: 'theme', label: 'Theme', type: 'select', required: true, options: [...themes] }]}
              initial={{ theme }}
              label="Save appearance"
              onSubmit={async ({ theme: value }) => {
                const next = themes.find((option) => option.value === value)?.value;
                if (next) {
                  await api.put('/account/preferences', { ...user.preference, theme: next });
                  setTheme(next);
                }
              }}
            />
          </div>
        </section>
      </div>
    </>
  );
}
