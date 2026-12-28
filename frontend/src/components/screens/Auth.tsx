// src/components/screens/Auth.tsx
import React, { useState } from 'react';
import { AlertCircle, Eye, EyeOff, LogIn, Moon, Sun, UserPlus, Users } from 'lucide-react';
import { loginWithEmail, signUpWithEmail, loginAsGuest } from '../../utils/firebase';
import { useTheme } from '../../context/ThemeContext';

export const Auth: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isSignUp) {
        await signUpWithEmail(email, password);
      } else {
        await loginWithEmail(email, password);
      }
    } catch (err: any) {
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password') {
        setError('メールアドレスかパスワードが間違っています。');
      } else if (err.code === 'auth/email-already-in-use') {
        setError('このメールアドレスは既に登録されています。');
      } else if (err.code === 'auth/weak-password') {
        setError('パスワードは6文字以上で設定してください。');
      } else if (err.code === 'auth/too-many-requests') {
        setError('試行回数が上限に達しました。しばらくしてから再度お試しください。');
      } else {
        setError('認証に失敗しました。入力内容と通信環境を確認してください。');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    setError('');
    setLoading(true);
    try {
      await loginAsGuest();
    } catch {
      setError('ゲストログインに失敗しました。もう一度お試しください。');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="screen-shell">
      <div className="screen-topbar">
        <div />
        <button
          type="button"
          className="btn btn-outline btn-icon"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'ライトモードへ切替' : 'ダークステージモードへ切替'}
          title={theme === 'dark' ? 'ライトモードへ切替' : 'ダークステージモードへ切替'}
        >
          {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
        </button>
      </div>

      <main className="auth-center">
        <header className="auth-brand">
          <h1 className="auth-brand-title">
            <span className="auth-brand-accent">Link! Like!</span> Battle!
          </h1>
          <p className="auth-brand-sub">スクールアイドル楽曲カードバトル</p>
        </header>

        <section className="auth-card" aria-labelledby="auth-heading">
          <h2 id="auth-heading" className="auth-card-title">
            {isSignUp ? '新規アカウント登録' : 'ログイン'}
          </h2>

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-field">
              <label htmlFor="auth-email" className="form-label">
                メールアドレス
              </label>
              <input
                id="auth-email"
                type="email"
                className="form-input"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="auth-password" className="form-label">
                パスワード（6文字以上）
              </label>
              <div className="form-input-wrap">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input form-input-with-action"
                  placeholder="6文字以上で入力"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  className="form-input-action"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'パスワードを隠す' : 'パスワードを表示'}
                >
                  {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                </button>
              </div>
            </div>

            {error && (
              <p className="form-error" role="alert">
                <AlertCircle size={15} aria-hidden="true" />
                <span>{error}</span>
              </p>
            )}

            <button type="submit" disabled={loading} className="btn btn-primary btn-lg">
              {isSignUp ? <UserPlus size={18} aria-hidden="true" /> : <LogIn size={18} aria-hidden="true" />}
              {loading ? '通信中...' : isSignUp ? '登録してはじめる' : 'ログイン'}
            </button>
          </form>

          <div className="auth-switch-row">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setIsSignUp((prev) => !prev);
                setError('');
              }}
            >
              {isSignUp ? 'すでにアカウントをお持ちの方はこちら' : '新しくアカウントを作る方はこちら'}
            </button>
          </div>

          <div className="auth-divider">または</div>

          <button
            type="button"
            onClick={handleGuest}
            disabled={loading}
            className="btn btn-outline btn-lg"
            style={{ width: '100%' }}
          >
            <Users size={18} aria-hidden="true" />
            ログインせずに遊ぶ（ゲスト）
          </button>
        </section>
      </main>
    </div>
  );
};