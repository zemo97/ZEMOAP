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
  Palette,
  RefreshCw,
  Sparkles,
  Upload,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useZemoap } from '../context/ZemoapContext';
import { compressLogoFile } from '../utils/imageCompress';
import { LandingCarousel } from './LandingCarousel';

export const COLOR_PRESETS: Array<{
  name: string;
  primary: string;
  secondary: string;
  accents: [string, string, string, string];
}> = [
  {
    name: 'ZEMO Officiel',
    primary: '#f54f1b',
    secondary: '#1e223d',
    accents: ['#f54f1b', '#1e223d', '#e6d5b7', '#059669'],
  },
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

  // États de la page d'authentification (formulaire masqué par défaut, ouvert au clic)
  const [authModalOpen, setAuthModalOpen] = useState(false);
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
  const [primaryColor, setPrimaryColor] = useState('#f54f1b');
  const [secondaryColor, setSecondaryColor] = useState('#1e223d');
  const [chartAccents, setChartAccents] = useState<[string, string, string, string]>([
    '#f54f1b',
    '#1e223d',
    '#e6d5b7',
    '#059669',
  ]);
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

  useEffect(() => {
    if (!authModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAuthModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authModalOpen]);

  if (authLoading || (user && emailVerified && dataLoading)) {
    return (
      <div className="min-h-screen bg-[#1e223d] flex items-center justify-center px-5 py-8 zemoap-page-container">
        <div className="bg-white rounded-2xl px-8 py-7 text-center space-y-3 max-w-sm w-full shadow-2xl border border-[#e6d5b7]/40 zemoap-card-pad">
          <div className="w-12 h-12 rounded-xl mx-auto overflow-hidden shadow-md shadow-[#f54f1b]/25 ring-1 ring-[#e6d5b7]/40">
            <img src="/icon-192x192.png" alt="ZEMOAP" className="w-full h-full object-cover" />
          </div>
          <p className="text-sm font-semibold text-[#1e223d]">Chargement de ZEMOAP...</p>
          <p className="text-xs text-slate-500">Synchronisation en cours</p>
        </div>
      </div>
    );
  }

  if (!user) {
    const openModal = (tab: AuthTab) => {
      setAuthTab(tab);
      setResetMode(false);
      setAuthError('');
      setAuthInfo('');
      setAuthModalOpen(true);
    };

    const switchTab = (next: AuthTab) => {
      setAuthTab(next);
      setResetMode(false);
      setAuthError('');
      setAuthInfo('');
    };

    const closeModal = () => {
      setAuthModalOpen(false);
      setResetMode(false);
      setAuthError('');
    };

    const handleAuthSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setAuthError('');
      setAuthInfo('');
      setAuthSubmitting(true);
      try {
        if (resetMode) {
          await sendPasswordReset(email);
          setAuthInfo(`Lien envoyé à ${email.trim()}.`);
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

    const renderAuthCard = (isModal: boolean) => {
      const idPrefix = isModal ? 'modal-auth' : 'desktop-auth';
      const titleId = isModal ? 'auth-modal-title' : 'auth-panel-title';

      return (
        <div
          className={`bg-white rounded-2xl p-6 sm:p-7 lg:p-8 shadow-2xl border border-[#e6d5b7]/45 space-y-5 w-full text-left ${
            isModal ? 'max-w-md max-h-[92vh] overflow-y-auto zemoap-modal-panel' : 'max-w-md mx-auto md:ml-auto md:mr-0'
          }`}
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
            {resetMode ? (
              <button
                type="button"
                onClick={() => {
                  setResetMode(false);
                  setAuthError('');
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-[#1e223d] hover:bg-[#e6d5b7]/20 cursor-pointer whitespace-nowrap transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Retour
              </button>
            ) : (
              <h2 id={titleId} className="text-lg font-bold text-[#1e223d] tracking-tight">
                {authTab === 'login' ? 'Connexion' : 'Créer un compte'}
              </h2>
            )}

            {resetMode && (
              <h2 id={titleId} className="text-base font-bold text-[#1e223d] tracking-tight">
                Mot de passe oublié
              </h2>
            )}

            {isModal && (
              <button
                type="button"
                onClick={closeModal}
                aria-label="Fermer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-[#1e223d] hover:bg-slate-100 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
                <span className="hidden sm:inline">Fermer</span>
              </button>
            )}
          </div>

          {!resetMode && (
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => switchTab('login')}
                className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  authTab === 'login'
                    ? 'bg-white text-[#1e223d] shadow-xs'
                    : 'text-slate-600 hover:text-[#1e223d]'
                }`}
              >
                Se connecter
              </button>
              <button
                type="button"
                onClick={() => switchTab('signup')}
                className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  authTab === 'signup'
                    ? 'bg-white text-[#1e223d] shadow-xs'
                    : 'text-slate-600 hover:text-[#1e223d]'
                }`}
              >
                Créer un compte
              </button>
            </div>
          )}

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
              className="rounded-xl border border-[#e6d5b7] bg-[#e6d5b7]/25 px-4 py-3 text-xs sm:text-sm text-[#1e223d] leading-relaxed"
            >
              {authInfo}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {!resetMode && authTab === 'signup' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor={`${idPrefix}-firstname`} className="block text-xs font-medium text-[#1e223d]">
                    Prénom
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-[#1e223d]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id={`${idPrefix}-firstname`}
                      type="text"
                      required
                      autoComplete="given-name"
                      maxLength={40}
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Jean"
                      className="w-full pl-10 pr-3.5 py-3 text-sm border border-slate-200 rounded-xl bg-slate-50/60 text-[#1e223d] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#f54f1b] focus:ring-2 focus:ring-[#f54f1b]/15 transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor={`${idPrefix}-lastname`} className="block text-xs font-medium text-[#1e223d]">
                    Nom
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-[#1e223d]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id={`${idPrefix}-lastname`}
                      type="text"
                      required
                      autoComplete="family-name"
                      maxLength={40}
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Hounsou"
                      className="w-full pl-10 pr-3.5 py-3 text-sm border border-slate-200 rounded-xl bg-slate-50/60 text-[#1e223d] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#f54f1b] focus:ring-2 focus:ring-[#f54f1b]/15 transition-colors"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor={`${idPrefix}-email`} className="block text-xs font-medium text-[#1e223d]">
                Adresse e-mail
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#1e223d]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id={`${idPrefix}-email`}
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nom@entreprise.com"
                  className="w-full pl-10 pr-3.5 py-3 text-sm border border-slate-200 rounded-xl bg-slate-50/60 text-[#1e223d] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#f54f1b] focus:ring-2 focus:ring-[#f54f1b]/15 transition-colors"
                />
              </div>
            </div>

            {!resetMode && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor={`${idPrefix}-password`} className="block text-xs font-medium text-[#1e223d]">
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
                      className="text-xs font-semibold text-[#d43d0e] hover:text-[#f54f1b] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      Mot de passe oublié ?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#1e223d]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id={`${idPrefix}-password`}
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={authTab === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      authTab === 'signup' ? '6 caractères minimum' : 'Votre mot de passe'
                    }
                    className="w-full pl-10 pr-11 py-3 text-sm border border-slate-200 rounded-xl bg-slate-50/60 text-[#1e223d] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#f54f1b] focus:ring-2 focus:ring-[#f54f1b]/15 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? 'Masquer le mot de passe'
                        : 'Afficher le mot de passe'
                    }
                    className="zemoap-icon-btn absolute right-2.5 top-1/2 -translate-y-1/2 p-2 rounded-lg text-[#1e223d]/50 hover:text-[#1e223d] hover:bg-[#e6d5b7]/25 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full flex items-center justify-center gap-2 px-5 py-3.5 mt-2 rounded-xl text-sm font-semibold text-white bg-[#f54f1b] hover:bg-[#df4212] active:bg-[#c8390e] shadow-md shadow-[#f54f1b]/25 hover:shadow-lg hover:shadow-[#f54f1b]/35 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-150 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <span>
                {authSubmitting
                  ? 'Chargement...'
                  : resetMode
                    ? 'Envoyer le lien'
                    : authTab === 'login'
                      ? 'Se connecter'
                      : 'Créer mon compte'}
              </span>
              {!authSubmitting && <ArrowRight className="w-4 h-4 shrink-0" />}
            </button>
          </form>

          {!resetMode && (
            <div className="pt-3 border-t border-slate-100 text-center text-xs text-slate-600">
              {authTab === 'login' ? (
                <>
                  Pas encore de compte ?{' '}
                  <button
                    type="button"
                    onClick={() => switchTab('signup')}
                    className="font-semibold text-[#d43d0e] hover:text-[#f54f1b] hover:underline cursor-pointer"
                  >
                    Créer un compte
                  </button>
                </>
              ) : (
                <>
                  Déjà inscrit ?{' '}
                  <button
                    type="button"
                    onClick={() => switchTab('login')}
                    className="font-semibold text-[#d43d0e] hover:text-[#f54f1b] hover:underline cursor-pointer"
                  >
                    Se connecter
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      );
    };

    return (
      <div className="min-h-screen bg-[#1e223d] relative overflow-hidden flex items-center justify-center px-5 py-10 md:px-8 md:py-12 zemoap-page-container">
        {/* Halos ZEMO (#f54f1b & #e6d5b7) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_55%_at_50%_0%,rgba(245,79,27,0.24),transparent_68%),radial-gradient(ellipse_65%_50%_at_50%_100%,rgba(230,213,183,0.12),transparent_70%)]"
        />

        {/* Mobile (<768px) : colonne unique centrée | Tablette/PC (>=768px) : 2 colonnes équilibrées */}
        <div className="relative z-10 w-full max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Colonne gauche : présentation éditoriale + carrousel */}
          <div className="md:col-span-6 lg:col-span-7 text-center md:text-left space-y-7 md:space-y-8 text-white">
            <div className="inline-flex items-center justify-center md:justify-start gap-3.5 mx-auto md:mx-0">
              <div className="w-11 h-11 rounded-xl overflow-hidden shadow-lg shadow-[#f54f1b]/25 ring-1 ring-[#e6d5b7]/30 shrink-0">
                <img
                  src="/icon-192x192.png"
                  alt="Logo ZEMO"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold tracking-tight text-white">ZEMOAP</span>
              </div>
            </div>

            <div className="space-y-3 mx-auto md:mx-0 max-w-xl">
              <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-white leading-[1.15]">
                Votre commerce,{' '}
                <span className="text-[#e6d5b7]">chiffré au franc près.</span>
              </h1>
              <p className="text-xs sm:text-base text-[#e6d5b7]/85 font-normal max-w-md mx-auto md:mx-0">
                Stock, coût rendu et bénéfice net FCFA dans un espace privé.
              </p>
            </div>

            <LandingCarousel />

            {/* Mobile uniquement (<=767px) : boutons d'ouverture sans formulaire visible par défaut */}
            <div className="flex flex-col sm:flex-row md:hidden items-center justify-center gap-3.5 max-w-md mx-auto pt-1">
              <button
                type="button"
                onClick={() => openModal('login')}
                className="w-full sm:w-auto sm:min-w-[190px] px-7 py-3.5 rounded-xl text-sm font-semibold text-white bg-[#f54f1b] hover:bg-[#df4212] active:bg-[#c8390e] shadow-lg shadow-[#f54f1b]/25 hover:shadow-xl hover:shadow-[#f54f1b]/35 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-150 cursor-pointer whitespace-nowrap"
              >
                Se connecter
              </button>

              <button
                type="button"
                onClick={() => openModal('signup')}
                className="w-full sm:w-auto sm:min-w-[190px] px-7 py-3.5 rounded-xl text-sm font-semibold text-[#e6d5b7] hover:text-white bg-white/[0.06] hover:bg-[#e6d5b7]/15 border border-[#e6d5b7]/35 hover:border-[#e6d5b7]/65 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-150 cursor-pointer whitespace-nowrap"
              >
                Créer un compte
              </button>
            </div>
          </div>

          {/* Colonne droite (PC & tablette >=768px) : formulaire directement visible */}
          <div className="hidden md:block md:col-span-6 lg:col-span-5">
            {renderAuthCard(false)}
          </div>
        </div>

        {/* Modale mobile (<=767px) ouverte uniquement au clic */}
        <AnimatePresence>
          {authModalOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 z-50 md:hidden flex items-center justify-center p-5 bg-[#0f1224]/70 backdrop-blur-xs zemoap-modal-backdrop"
              onClick={closeModal}
              role="dialog"
              aria-modal="true"
              aria-labelledby="auth-modal-title"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 12 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md"
              >
                {renderAuthCard(true)}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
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
      <div className="min-h-screen bg-[#1e223d] flex items-center justify-center px-5 py-8 zemoap-page-container">
        <div className="w-full max-w-md bg-white rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl border border-[#e6d5b7]/40 zemoap-card-pad">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white bg-[#f54f1b] shrink-0 shadow-md shadow-[#f54f1b]/25">
              <MailCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#1e223d]">Vérifiez votre e-mail</h1>
              <p className="text-xs text-slate-500">{user.email}</p>
            </div>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            Cliquez sur le lien reçu par e-mail (vérifiez aussi les spams), puis validez ci-dessous.
          </p>

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleCheckVerification}
              disabled={checkingVerification}
              className="w-full flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-semibold text-white bg-[#f54f1b] hover:bg-[#df4212] transition-all duration-150 shadow-md shadow-[#f54f1b]/25 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw
                className={`w-4 h-4 shrink-0 ${checkingVerification ? 'animate-spin' : ''}`}
              />
              {checkingVerification ? 'Vérification...' : "J'ai validé mon e-mail"}
            </button>

            <button
              type="button"
              onClick={handleResend}
              disabled={resendingEmail || resendCooldown > 0}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium text-[#1e223d] hover:bg-[#e6d5b7]/20 hover:border-[#e6d5b7] transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Mail className="w-4 h-4 shrink-0" />
              {resendCooldown > 0
                ? `Renvoyer dans ${resendCooldown} s`
                : resendingEmail
                  ? 'Envoi...'
                  : "Renvoyer l'e-mail"}
            </button>
          </div>

          <div className="border-t border-slate-100 pt-4 flex items-center justify-between text-xs text-slate-500">
            <span>Autre compte ?</span>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 font-semibold text-[#1e223d] hover:text-[#f54f1b] cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Se déconnecter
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
      <div className="min-h-screen bg-slate-50 py-8 px-5 sm:px-8 flex items-center justify-center zemoap-page-container">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-2xl bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs zemoap-card-pad"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <h1 className="text-xl font-bold text-slate-900">Configurer votre boutique</h1>
              <p className="text-xs text-slate-500 mt-1">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="zemoap-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Déconnexion
            </button>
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
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#f54f1b]"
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
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#f54f1b]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-start">
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-700">Logo (optionnel)</label>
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
                <label className="zemoap-btn-secondary inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer whitespace-nowrap">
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
                className="w-full px-3.5 py-2.5 text-sm font-mono-num border border-slate-200 rounded-xl focus:outline-none focus:border-[#f54f1b]"
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-5">
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-slate-600" />
              <span className="text-sm font-semibold text-slate-900">Couleurs du thème</span>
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
                    className={`zemoap-btn-hover inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer whitespace-nowrap ${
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
                  className="h-9 w-full rounded-lg border border-slate-200 cursor-pointer bg-white p-0.5"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-slate-600">
                <span>Secondaire</span>
                <input
                  type="color"
                  value={secondaryColor}
                  onChange={(e) => setSecondaryColor(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-200 cursor-pointer bg-white p-0.5"
                />
              </label>
              {chartAccents.map((col, idx) => (
                <label key={idx} className="flex flex-col gap-1 text-xs text-slate-600">
                  <span>Graph. {idx + 1}</span>
                  <input
                    type="color"
                    value={col}
                    onChange={(e) => {
                      const next = [...chartAccents] as [string, string, string, string];
                      next[idx] = e.target.value;
                      setChartAccents(next);
                    }}
                    className="h-9 w-full rounded-lg border border-slate-200 cursor-pointer bg-white p-0.5"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-5 space-y-3">
            <span className="block text-xs font-medium text-slate-700">Données de départ</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setIncludeExample(true)}
                className={`zemoap-card-interactive text-left p-4 rounded-xl border cursor-pointer ${
                  includeExample
                    ? 'border-slate-900 bg-slate-50'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">Exemple pré-rempli</span>
                  {includeExample && <Check className="w-4 h-4 text-[#f54f1b] shrink-0" />}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Gilet d’hydratation de sport (20 u, coût rendu + pub).
                </p>
              </button>

              <button
                type="button"
                onClick={() => setIncludeExample(false)}
                className={`zemoap-card-interactive text-left p-4 rounded-xl border cursor-pointer ${
                  !includeExample
                    ? 'border-slate-900 bg-slate-50'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">Démarrer à zéro</span>
                  {!includeExample && <Check className="w-4 h-4 text-[#f54f1b] shrink-0" />}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Boutique vide prête pour vos propres articles.
                </p>
              </button>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="zemoap-btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white disabled:opacity-60 cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: primaryColor }}
            >
              <Sparkles className="w-4 h-4" />
              {submitting ? 'Initialisation...' : 'Lancer ZEMOAP'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return <>{children}</>;
}
