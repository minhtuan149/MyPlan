'use strict';
'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Lock, Mail, AlertCircle, ArrowRight } from 'lucide-react';
import { Brand, LanguageSwitcher } from '../components/dashboard-ui';
import { useLocale } from '@/i18n/locale-provider';
import { translateApiError } from '@/i18n/dictionaries';
import styles from '../auth.module.css';

export default function LoginPage() {
  const router = useRouter();
  const { t } = useLocale();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(translateApiError(data.error, t, 'error.loginFailed'));
      }

      // Successful login
      router.push('/');
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('error.generic'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.authGlow} aria-hidden="true" />
      <div className={styles.card}>
        <div className={styles.brandRow}><Brand /><LanguageSwitcher compact /></div>
        <div className={styles.headingGroup}>
          <span className={styles.eyebrow}>{t('auth.personalProductivity')}</span>
          <h1 className={styles.title}>{t('auth.welcomeBack')}</h1>
          <p className={styles.subtitle}>{t('auth.signInDescription')}</p>
        </div>

        {error && (
          <div className={styles.errorAlert}>
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className={styles.formGroup}>
            <label htmlFor="email" className={styles.label}>
              <Mail size={16} /> {t('auth.email')}
            </label>
            <div className={styles.inputWrapper}>
              <Mail className={styles.inputIcon} />
              <input
                id="email"
                type="email"
                className={styles.input}
                placeholder={t('auth.enterEmail')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
              />
            </div>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="password" className={styles.label}>
              <Lock size={16} /> {t('auth.password')}
            </label>
            <div className={styles.inputWrapper}>
              <Lock className={styles.inputIcon} />
              <input
                id="password"
                type="password"
                className={styles.input}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
              />
            </div>
          </div>

          <button type="submit" className={styles.submitBtn} disabled={loading}>
            {loading ? t('auth.signingIn') : <><span>{t('auth.signIn')}</span><ArrowRight size={17} /></>}
          </button>
        </form>

        <p className={styles.footerText}>
          {t('auth.noAccount')}
          <Link href="/signup" className={styles.link}>
            {t('auth.createOne')}
          </Link>
        </p>
      </div>

      {loading && (
        <div className="loading-overlay">
          <div className="spinner" />
          <div className="loading-text">{t('auth.authenticating')}</div>
        </div>
      )}
    </div>
  );
}
