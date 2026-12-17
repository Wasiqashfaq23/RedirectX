import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { SmartForm, type Field } from '../components/common';
import { api } from '../services/api';
import { Button } from '../components/ui/button';
export function AuthPage({ mode }: { mode: string }) {
  const nav = useNavigate();
  const client = useQueryClient();
  const [params] = useSearchParams();
  const [two, setTwo] = useState(false);
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const labels: Record<string, string> = {
    login: 'Welcome back',
    register: 'Create your account',
    'forgot-password': 'Reset your password',
    'reset-password': 'Choose a new password',
    'verify-email': 'Verify your email',
    invitation: 'Workspace invitation',
  };
  let fields: Field[] =
    mode === 'register'
      ? [
          { name: 'name', label: 'Full name', required: true },
          { name: 'email', label: 'Email', type: 'email', required: true },
          {
            name: 'password',
            label: 'Password',
            type: 'password',
            required: true,
            hint: 'Use at least 12 characters.',
          },
        ]
      : mode === 'login'
        ? [
            { name: 'email', label: 'Email', type: 'email', required: true },
            { name: 'password', label: 'Password', type: 'password', required: true },
            { name: 'remember', label: 'Remember me for 30 days', type: 'checkbox' },
            ...(two
              ? [{ name: 'code', label: 'Authenticator or recovery code', required: true } as Field]
              : []),
          ]
        : mode === 'forgot-password'
          ? [{ name: 'email', label: 'Email', type: 'email', required: true }]
          : mode === 'reset-password'
            ? [
                {
                  name: 'password',
                  label: 'New password',
                  type: 'password',
                  required: true,
                  hint: 'At least 12 characters.',
                },
              ]
            : [];
  if (mode === 'invitation') fields = [];
  const submit = async (data: Record<string, unknown>) => {
    setPending(true);
    try {
      const path = mode === 'invitation' ? '/workspaces/invitations/respond' : `/auth/${mode}`;
      const result = await api.post<{ requiresTwoFactor?: boolean; message?: string }>(path, {
        ...data,
        ...(['verify-email', 'reset-password', 'invitation'].includes(mode)
          ? { token: params.get('token') }
          : {}),
        ...(mode === 'invitation' ? { accept: true } : {}),
      });
      if (result.data.requiresTwoFactor) {
        setTwo(true);
        return;
      }
      if (['login', 'register'].includes(mode)) {
        await client.invalidateQueries({ queryKey: ['me'] });
        nav('/app');
      } else
        setMessage(
          mode === 'invitation'
            ? 'Invitation accepted. Open your workspace.'
            : (result.data.message ?? 'Your request was completed successfully.'),
        );
    } finally {
      setPending(false);
    }
  };
  return (
    <main id="main" className="auth-card">
      <h1>{labels[mode]}</h1>
      <p className="muted">
        {mode === 'login'
          ? 'Sign in to manage your links and insights.'
          : mode === 'register'
            ? 'A workspace for every link that matters.'
            : 'Complete the form below to continue.'}
      </p>
      {message ? (
        <div role="status">
          <p>{message}</p>
          <Link to={mode === 'invitation' ? '/app' : '/login'}>Continue</Link>
        </div>
      ) : (
        <SmartForm
          fields={fields}
          onSubmit={submit}
          pending={pending}
          label={
            mode === 'login'
              ? 'Sign in'
              : mode === 'register'
                ? 'Create account'
                : mode === 'invitation'
                  ? 'Accept invitation'
                  : 'Continue'
          }
        />
      )}
      <div className="section-gap">
        {mode === 'login' ? (
          <>
            <Link to="/forgot-password">Forgot password?</Link>
            <p>
              New to RedirectX? <Link to="/register">Create an account</Link>
            </p>
          </>
        ) : (
          <Link to="/login">Back to sign in</Link>
        )}
        {mode === 'invitation' && (
          <Button
            variant="outline"
            onClick={async () => {
              await api.post('/workspaces/invitations/respond', {
                token: params.get('token'),
                accept: false,
              });
              setMessage('Invitation declined.');
            }}
          >
            Decline invitation
          </Button>
        )}
      </div>
    </main>
  );
}
