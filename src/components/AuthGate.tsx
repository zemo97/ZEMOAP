import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  ImagePlus,
  Lock,
  LogOut,
  Mail,
  MailCheck,
  Package,
  Palette,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Upload,
  User as UserIcon,
} from 'lucide-react';
import { DEFAULT_CHART_ACCENTS, useZemoap } from '../context/ZemoapContext';
import { compressLogoFile } from '../utils/imageCompress';

export const COLOR_PRESETS: Array<{
  name: string;
  primary: string;
  secondary: string;
  accents: [string, string, string, string];
}> = [
  {
    name: 'Émeraude & Ardoise',
    primary: '#059669',
    secondary: '#0f172a',
    accents: ['#059669', '#0284c7', '#d97706', '#dc2626'],
  },
  {
    name: 'Bleu Saphir',
    primary: '#2563eb',
    secondary: '#1e293b',
    accents: ['#2563eb', '#0d9488', '#f59e0b', '#e11d48'],
  },
  {
    name: 'Indigo & Corail',
    primary: '#4f46e5',
    secondary: '#18181b',
    accents: ['#4f46e5', '#ea580c', '#16a34a', '#be123c'],
  },
  {
    name: 'Ambre & Charbon',
    primary: '#d97706',
    secondary: '#111827',
    accents: ['#d97706', '#059669', '#0284c7', '#dc2626'],
  },
];

type AuthTab = 'login' | 'signup';

export function AuthGate({ children }: { children: React.ReactNode }) {
  const {
    user,
    emailVerified,
    authLoading,
    dataLoading,
    profile,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
    resendVerificationEmail,
    refreshEmailVerification,
    logout,
    completeOnboarding,
    notify,
  } = useZemoap();

  // États de la page d'authentification
  const [authTab, setAuthTab] = useState<AuthTab>('login');
  const [resetMode, setResetMode] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authInfo, setAuthInfo] = useState('');

  // États de vérification d'e-mail
  const [checkingVerification, setCheckingVerification] = useState(false);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  // États d'onboarding boutique
  const [storeName, setStoreName] = useState('ZEMOAP');
  const [ownerName, setOwnerName] = useState('');
  const [logoDataUrl, setLogoDataUrl] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#059669');
  const [secondaryColor, setSecondaryColor] = useState('#0f172a');
  const [chartAccents, setChartAccents] = useState<[string, string, string, string]>(
    DEFAULT_CHART_ACCENTS
  );
  const [initialCash, setInitialCash] = useState('0');
  const [includeExample, setIncludeExample] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user?.displayName && !ownerName) {
      setOwnerName(user.displayName);
    }
  }, [user?.displayName, ownerName]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  if (authLoading || (user && emailVerified && dataLoading)) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-2xl px-8 py-7 text-center space-y-3 max-w-sm w-full shadow-xs">
          <div
            className="w-11 h-11 rounded-xl mx-auto flex items-center justify-center text-white font-display font-bold text-lg"
            style={{ backgroundColor: 'var(--brand-primary, #059669)' }}
          >
            Z
          </div>
          <p className="text-sm font-semibold text-slate-900">Chargement de votre espace ZEMOAP...</p>
          <p className="text-xs text-slate-500">Synchronisation sécurisée de vos données boutique</p>
        </div>
      </div>
    );
  }

  if (!user) {
    const switchTab = (next: AuthTab) => {
      setAuthTab(next);
      setResetMode(false);
      setAuthError('');
      setAuthInfo('');
    };

    const handleAuthSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setAuthError('');
      setAuthInfo('');
      setAuthSubmitting(true);
      try {
        if (resetMode) {
          await sendPasswordReset(email);
          setAuthInfo(
            `Un lien de réinitialisation a été envoyé à ${email.trim()}. Vérifiez votre boîte mail.`
          );
          setResetMode(false);
        } else if (authTab === 'login') {
          await signInWithEmail(email, password);
        } else {
          await signUpWithEmail({
            firstName,
            lastName,
            email,
            password,
          });
        }
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : "Une erreur s'est produite lors de l'opération."
        );
      } finally {
        setAuthSubmitting(false);
      }
    };

    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4 sm:p-6">
        <div className="w-full max-w-4xl bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-xs">
          {/* Colonne gauche : présentation ZEMOAP */}
          <div className="lg:col-span-5 bg-slate-900 text-white p-7 sm:p-9 flex flex-col justify-between gap-8">
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-display font-bold text-xl shrink-0"
                  style={{ backgroundColor: '#059669' }}
                >
                  Z
                </div>
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-white">ZEMOAP</h1>
                  <p className="text-xs text-slate-300 font-normal">
                    Gestion commerciale · Sourcing · FCFA
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <h2 className="text-xl sm:text-2xl font-semibold text-white leading-snug">
                  Pilotez votre boutique et votre rentabilité réelle.
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed font-normal">
                  Suivez vos commandes Chine, Nigeria ou locales, vos stocks, vos ventes et votre
                  bénéfice net après publicité dans un espace privé.
                </p>
              </div>
            </div>

            <div className="space-y-3.5 border-t border-slate-800 pt-6">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                  <Package className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-white">Stock & Coût moyen rendu</p>
                  <p className="text-xs text-slate-400">
                    Entrées, sorties, transit et seuils d’alerte en temps réel.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-white">Caisse & Bénéfice net</p>
                  <p className="text-xs text-slate-400">
                    Distinction claire entre mouvements produits, dépenses et budget Ads.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-white">Compte personnel cloisonné</p>
                  <p className="text-xs text-slate-400">
                    Vos chiffres et votre marque restent strictement privés.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Colonne droite : Connexion / Création de compte */}
          <div className="lg:col-span-7 p-6 sm:p-9 flex flex-col justify-center">
            <div className="space-y-6 max-w-md w-full mx-auto">
              {!resetMode ? (
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80">
                  <button
                    type="button"
                    onClick={() => switchTab('login')}
                    className={`zemoap-tab-btn py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap ${
                      authTab === 'login'
                        ? 'is-active bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    Se connecter
                  </button>
                  <button
                    type="button"
                    onClick={() => switchTab('signup')}
                    className={`zemoap-tab-btn py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap ${
                      authTab === 'signup'
                        ? 'is-active bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    Créer un compte
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setResetMode(false);
                    setAuthError('');
                  }}
                  className="zemoap-btn-secondary inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Retour à la connexion
                </button>
              )}

              <div className="space-y-1">
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                  {resetMode
                    ? 'Mot de passe oublié'
                    : authTab === 'login'
                      ? 'Connexion à votre boutique'
                      : 'Créer votre compte ZEMOAP'}
                </h2>
                <p className="text-sm text-slate-500">
                  {resetMode
                    ? 'Saisissez votre adresse e-mail pour recevoir un lien de réinitialisation.'
                    : authTab === 'login'
                      ? 'Entrez votre adresse e-mail et votre mot de passe.'
                      : 'Renseignez simplement votre nom, prénom, e-mail et mot de passe.'}
                </p>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm text-rose-800 leading-relaxed"
                >
                  {authError}
                </div>
              )}

              {authInfo && (
                <div
                  role="status"
                  className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm text-emerald-800 leading-relaxed"
                >
                  {authInfo}
                </div>
              )}

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {!resetMode && authTab === 'signup' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <label htmlFor="auth-firstname" className="block text-xs font-medium text-slate-700">
                        Prénom
                      </label>
                      <div className="relative">
                        <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="auth-firstname"
                          type="text"
                          required
                          autoComplete="given-name"
                          maxLength={40}
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="Ex. Jean"
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-colors"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="auth-lastname" className="block text-xs font-medium text-slate-700">
                        Nom
                      </label>
                      <div className="relative">
                        <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="auth-lastname"
                          type="text"
                          required
                          autoComplete="family-name"
                          maxLength={40}
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          placeholder="Ex. Hounsou"
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-colors"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700">
                    Adresse e-mail
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nom@entreprise.com"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-colors"
                    />
                  </div>
                </div>

                {!resetMode && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700">
                        Mot de passe
                      </label>
                      {authTab === 'login' && (
                        <button
                          type="button"
                          onClick={() => {
                            setResetMode(true);
                            setAuthError('');
                            setAuthInfo('');
                          }}
                          className="text-xs font-medium text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer whitespace-nowrap"
                        >
                          Mot de passe oublié ?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete={authTab === 'login' ? 'current-password' : 'new-password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={
                          authTab === 'signup' ? 'Minimum 6 caractères' : 'Votre mot de passe'
                        }
                        className="w-full pl-10 pr-10 py-2.5 text-sm border border-slate-200 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword
                            ? 'Masquer le mot de passe'
                            : 'Afficher le mot de passe'
                        }
                        className="zemoap-icon-btn absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="zemoap-btn-primary w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold text-white disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  style={{ backgroundColor: '#059669' }}
                >
                  <span>
                    {authSubmitting
                      ? 'Traitement en cours...'
                      : resetMode
                        ? 'Envoyer le lien de réinitialisation'
                        : authTab === 'login'
                          ? 'Se connecter'
                          : 'Créer mon compte'}
                  </span>
                  {!authSubmitting && <ArrowRight className="w-4 h-4 shrink-0" />}
                </button>
              </form>

              {!resetMode && (
                <p className="text-center text-xs text-slate-500 pt-1">
                  {authTab === 'login' ? (
                    <>
                      Pas encore de boutique ?{' '}
                      <button
                        type="button"
                        onClick={() => switchTab('signup')}
                        className="font-semibold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
                      >
                        Créer un compte
                      </button>
                    </>
                  ) : (
                    <>
                      Déjà inscrit sur ZEMOAP ?{' '}
                      <button
                        type="button"
                        onClick={() => switchTab('login')}
                        className="font-semibold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
                      >
                        Se connecter
                      </button>
                    </>
                  )}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Étape de vérification d'adresse e-mail avant lecture/écriture Firestore
  if (!emailVerified) {
    const handleCheckVerification = async () => {
      setCheckingVerification(true);
      try {
        await refreshEmailVerification();
      } finally {
        setCheckingVerification(false);
      }
    };

    const handleResend = async () => {
      if (resendCooldown > 0) return;
      setResendingEmail(true);
      try {
        await resendVerificationEmail();
        setResendCooldown(30);
      } catch {
        // Notification déjà déclenchée dans le contexte
      } finally {
        setResendingEmail(false);
      }
    };

    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-7 sm:p-8 space-y-6 shadow-xs">
          <div className="flex items-center gap-3.5">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center text-white shrink-0"
              style={{ backgroundColor: '#059669' }}
            >
              <MailCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">Confirmez votre e-mail</h1>
              <p className="text-xs text-slate-500">Sécurisation de votre compte ZEMOAP</p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-2 text-sm text-slate-600 leading-relaxed">
            <p>
              Un lien de validation a été envoyé à{' '}
              <span className="font-semibold text-slate-900">{user.email}</span>.
            </p>
            <p className="text-xs text-slate-500">
              Ouvrez votre boîte de réception (ou dossier spam), cliquez sur le lien de confirmation,
              puis revenez valider ci-dessous pour configurer votre boutique.
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleCheckVerification}
              disabled={checkingVerification}
              className="zemoap-btn-primary w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold text-white disabled:opacity-60 cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: '#059669' }}
            >
              <RefreshCw
                className={`w-4 h-4 shrink-0 ${checkingVerification ? 'animate-spin' : ''}`}
              />
              {checkingVerification
                ? 'Vérification...'
                : "J'ai validé mon e-mail — Continuer"}
            </button>

            <button
              type="button"
              onClick={handleResend}
              disabled={resendingEmail || resendCooldown > 0}
              className="zemoap-btn-secondary w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Mail className="w-4 h-4 shrink-0" />
              {resendCooldown > 0
                ? `Renvoyer dans ${resendCooldown} s`
                : resendingEmail
                  ? 'Envoi en cours...'
                  : "Renvoyer l'e-mail de vérification"}
            </button>
          </div>

          <div className="border-t border-slate-100 pt-4 flex items-center justify-between text-xs text-slate-500">
            <span>Mauvaise adresse ?</span>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-rose-700 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Changer de compte
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!profile || !profile.onboardingCompleted) {
    const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const compressed = await compressLogoFile(file);
        setLogoDataUrl(compressed);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur lors du chargement du logo.', 'error');
      }
    };

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setSubmitting(true);
      try {
        await completeOnboarding(
          {
            storeName: storeName.trim() || 'ZEMOAP',
            ownerName: ownerName.trim() || user.displayName || 'Gérant',
            logoDataUrl,
            primaryColor,
            secondaryColor,
            chartAccents,
            initialCash: Math.max(0, Number(initialCash) || 0),
          },
          includeExample
        );
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 flex items-center justify-center">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <h1 className="text-xl font-bold text-slate-900">Configurer votre boutique ZEMOAP</h1>
              <p className="text-sm text-slate-500 mt-1">
                Personnalisez votre identité visuelle et votre caisse de départ (modifiable à tout
                moment).
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span>{user.email}</span>
              <button
                type="button"
                onClick={logout}
                className="zemoap-btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                Déconnexion
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">Nom de l’entreprise</label>
              <input
                type="text"
                required
                maxLength={80}
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="ZEMOAP"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">Nom du responsable</label>
              <input
                type="text"
                maxLength={80}
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder={user.displayName || 'Votre nom'}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-start">
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-700">
                Logo de l’entreprise
              </label>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                  {logoDataUrl ? (
                    <img
                      src={logoDataUrl}
                      alt="Aperçu logo"
                      className="w-full h-full object-contain p-1"
                    />
                  ) : (
                    <ImagePlus className="w-6 h-6 text-slate-400" />
                  )}
                </div>
                <label className="zemoap-btn-secondary inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg cursor-pointer whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  Importer un logo
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                </label>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">
                Fond de caisse initial (FCFA)
              </label>
              <input
                type="number"
                min={0}
                step={500}
                value={initialCash}
                onChange={(e) => setInitialCash(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono-num border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
              />
              <p className="text-xs text-slate-500">
                Point en caisse = Fond initial + Encaissements − Sorties.
              </p>
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-5">
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-slate-600" />
              <span className="text-sm font-semibold text-slate-900">Couleurs personnalisées</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {COLOR_PRESETS.map((preset) => {
                const active =
                  preset.primary.toLowerCase() === primaryColor.toLowerCase() &&
                  preset.secondary.toLowerCase() === secondaryColor.toLowerCase();
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => {
                      setPrimaryColor(preset.primary);
                      setSecondaryColor(preset.secondary);
                      setChartAccents(preset.accents);
                    }}
                    className={`zemoap-btn-hover inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: preset.primary }}
                    />
                    {preset.name}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 pt-1">
              <label className="flex flex-col gap-1 text-xs text-slate-600">
                <span>Principale</span>
                <input
                  type="color"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="h-9 w-full rounded-md border border-slate-200 cursor-pointer bg-white p-0.5"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-slate-600">
                <span>Secondaire</span>
                <input
                  type="color"
                  value={secondaryColor}
                  onChange={(e) => setSecondaryColor(e.target.value)}
                  className="h-9 w-full rounded-md border border-slate-200 cursor-pointer bg-white p-0.5"
                />
              </label>
              {chartAccents.map((col, idx) => (
                <label key={idx} className="flex flex-col gap-1 text-xs text-slate-600">
                  <span>Graphique {idx + 1}</span>
                  <input
                    type="color"
                    value={col}
                    onChange={(e) => {
                      const next = [...chartAccents] as [string, string, string, string];
                      next[idx] = e.target.value;
                      setChartAccents(next);
                    }}
                    className="h-9 w-full rounded-md border border-slate-200 cursor-pointer bg-white p-0.5"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-5 space-y-2.5">
            <span className="block text-xs font-medium text-slate-700">Données de départ</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIncludeExample(true)}
                className={`zemoap-card-interactive text-left p-3.5 rounded-xl border cursor-pointer ${
                  includeExample
                    ? 'border-slate-900 bg-slate-50'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    Exemple unique pré-rempli
                  </span>
                  {includeExample && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Gilet d’hydratation de sport (20 u à 1 650 F + 32 000 F douane, prix 8 000 F,
                  10 000 F Facebook Ads).
                </p>
              </button>

              <button
                type="button"
                onClick={() => setIncludeExample(false)}
                className={`zemoap-card-interactive text-left p-3.5 rounded-xl border cursor-pointer ${
                  !includeExample
                    ? 'border-slate-900 bg-slate-50'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">Démarrer à zéro</span>
                  {!includeExample && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Boutique entièrement vide pour saisir vos propres articles dès le départ.
                </p>
              </button>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="zemoap-btn-primary inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-60 cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: primaryColor }}
            >
              <Sparkles className="w-4 h-4" />
              {submitting ? 'Initialisation...' : 'Lancer mon espace ZEMOAP'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return <>{children}</>;
}
