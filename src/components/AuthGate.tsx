import React, { useState } from 'react';
import { Check, ImagePlus, Palette, ShieldCheck, Sparkles, Upload } from 'lucide-react';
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

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, authLoading, dataLoading, profile, signInWithGoogle, completeOnboarding, notify } =
    useZemoap();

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

  if (authLoading || (user && dataLoading)) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-xl px-8 py-6 text-center space-y-3 max-w-sm w-full">
          <div
            className="w-10 h-10 rounded-lg mx-auto flex items-center justify-center text-white font-display font-bold text-lg"
            style={{ backgroundColor: 'var(--brand-primary, #059669)' }}
          >
            Z
          </div>
          <p className="text-sm font-medium text-slate-900">Chargement de votre espace ZEMOAP...</p>
          <p className="text-xs text-slate-500">Synchronisation sécurisée de vos données boutique</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-display font-bold text-xl shrink-0"
              style={{ backgroundColor: '#059669' }}
            >
              Z
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">ZEMOAP</h1>
              <p className="text-xs text-slate-500">Gestion commerciale · Sourcing · Rentabilité FCFA</p>
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-5">
            <h2 className="text-base font-semibold text-slate-900">
              Accéder à votre boutique privée
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Connectez-vous avec votre compte Google pour créer ou retrouver votre espace isolé :
              stock, commandes Chine/Nigeria/Bénin, ventes, publicité Ads et trésorerie.
            </p>
          </div>

          <button
            type="button"
            onClick={signInWithGoogle}
            className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-white transition-opacity hover:opacity-95 cursor-pointer"
            style={{ backgroundColor: '#059669' }}
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.98h5.24c-.23 1.24-.92 2.29-1.96 2.99v2.48h3.17c1.85-1.71 2.72-4.23 2.72-7.17 0-.49-.05-.96-.14-1.28z"
              />
              <path
                fill="currentColor"
                opacity="0.85"
                d="M12.18 21c2.65 0 4.88-.88 6.51-2.38l-3.17-2.48c-.88.59-2 .94-3.34.94-2.56 0-4.73-1.73-5.51-4.06H3.39v2.56C5.01 18.81 8.33 21 12.18 21z"
              />
              <path
                fill="currentColor"
                opacity="0.7"
                d="M6.67 13.02A5.86 5.86 0 0 1 6.35 11c0-.7.12-1.38.32-2.02V6.42H3.39A9.93 9.93 0 0 0 2.18 11c0 1.6.39 3.12 1.21 4.58l3.28-2.56z"
              />
              <path
                fill="currentColor"
                opacity="0.9"
                d="M12.18 5.92c1.44 0 2.73.5 3.75 1.47l2.81-2.81C17.05 2.99 14.82 2 12.18 2 8.33 2 5.01 4.19 3.39 7.42l3.28 2.56c.78-2.33 2.95-4.06 5.51-4.06z"
              />
            </svg>
            Continuer avec Google
          </button>

          <div className="flex items-start gap-2.5 pt-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              Données cloisonnées par compte : aucun autre utilisateur ne peut consulter ou modifier
              les chiffres de votre boutique.
            </span>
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
                Personnalisez votre identité visuelle et votre caisse de départ (modifiable à tout moment).
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{user.email}</span>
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
                <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition-colors whitespace-nowrap">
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
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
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
                className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                  includeExample
                    ? 'border-slate-900 bg-slate-50'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    Exemple unique pré-rempli
                  </span>
                  {includeExample && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Gilet d’hydratation de sport (20 u à 1 650 F + 32 000 F douane, prix 8 000 F, 10 000 F Facebook Ads).
                </p>
              </button>

              <button
                type="button"
                onClick={() => setIncludeExample(false)}
                className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                  !includeExample
                    ? 'border-slate-900 bg-slate-50'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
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
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60 cursor-pointer"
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
