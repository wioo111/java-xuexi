import { Landscape } from '../components/Landscape';
import { BrandMark } from '../components/Interaction';
import { useState } from 'react';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { api } from '../api';
import { ErrorNotice, Field } from '../components/ui';
import type { Session } from '../types';

export function Auth({
  onSession,
  notice = '',
}: {
  onSession: (session: Session) => void;
  notice?: string;
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      onSession(await api<Session>('/auth/session', { username, password }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-layout">
      <section className="auth-story">
        <Landscape />
        <div className="brand">
          <BrandMark />
          TypeForge
        </div>
        <div>
          <h1>泛型与类型安全</h1>
        </div>
      </section>
      <main className="auth-form">
        <div>
          <h2>登录</h2>
          <form onSubmit={submit} aria-busy={busy}>
            <Field label="用户名">
              <input
                required
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={busy}
              />
            </Field>
            <Field label="密码">
              <div className="password-field">
                <input
                  required
                  aria-label="密码"
                  type={visible ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={busy}
                />
                <button
                  type="button"
                  className="icon-button"
                  aria-label={visible ? '隐藏密码' : '显示密码'}
                  aria-pressed={visible}
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </Field>
            <ErrorNotice error={error || notice} />
            <button className="primary wide" disabled={busy}>
              {busy ? '登录中…' : '进入工作台'}
              <ArrowRight size={17} />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
