import { DEFAULT_CONFIG } from '@digdug/config';
import type { User } from '@digdug/protocol';
import { useState } from 'react';

import { Choice } from '../Choice.tsx';
import { enter } from './api.ts';
import { Header } from './parts.tsx';

const { username_length, password_min_length, login_days } = DEFAULT_CONFIG.play;
const { password_max_characters } = DEFAULT_CONFIG.engineering.online;

/** Log in, register, or play on this device without an account (GDD §11.3). The server holds the rules and says what is wrong. */
export function LoginScreen({ onIn }: { readonly onIn: (user: User) => void }) {
  const [way, setWay] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const registering = way === 'register';

  const submit = (): void => {
    setBusy(true);
    setProblem(null);
    enter(way, username.trim(), password).then(onIn, (error: Error) => {
      setBusy(false);
      setProblem(error.message);
    });
  };

  return (
    <main className="login">
      <Header />
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!busy) submit();
        }}
      >
        <Choice
          legend="Play online"
          offered={['login', 'register']}
          words={['Log in', 'Register']}
          chosen={way}
          onChoose={(chosen) => {
            setWay(chosen);
            setProblem(null);
          }}
        />
        <label className="field">
          Username
          <input
            name="username"
            value={username}
            maxLength={username_length.max}
            onChange={({ target }) => setUsername(target.value)}
            autoCapitalize="none"
            autoComplete="username"
            spellCheck={false}
            required
          />
        </label>
        {registering && (
          <p className="note">
            {username_length.min} to {username_length.max} letters, digits or underscores. Other players see it.
          </p>
        )}
        <label className="field">
          Password
          <input
            name="password"
            type="password"
            value={password}
            maxLength={password_max_characters}
            onChange={({ target }) => setPassword(target.value)}
            autoComplete={registering ? 'new-password' : 'current-password'}
            required
          />
        </label>
        {registering && <p className="note">At least {password_min_length} characters. A forgotten password cannot be reset.</p>}
        {problem !== null && (
          <p className="problem" role="alert">
            {problem}
          </p>
        )}
        <button type="submit" className="main" disabled={busy}>
          {registering ? 'Register' : 'Log in'}
        </button>
        <p className="note">You stay logged in on this browser for {login_days} days.</p>
      </form>
      <h2>Without an account</h2>
      <a className="button" href="./">
        Play on one device
      </a>
    </main>
  );
}
