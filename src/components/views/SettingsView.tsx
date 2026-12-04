import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ImagePlus,
  Palette,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { DEFAULT_CHART_ACCENTS, useZemoap } from '../../context/ZemoapContext';
import { compressLogoFile } from '../../utils/imageCompress';
import { COLOR_PRESETS } from '../AuthGate';

export function SettingsView() {
  const {
    profile,
    products,
    actionHistory,
    updateProfile,
    undoLastAction,
    resetAllData,
    loadSingleExample,
    notify,
  } = useZemoap();

  const [storeName, setStoreName] = useState(profile?.storeName || 'ZEMOAP');
  const [ownerName, setOwnerName] = useState(profile?.ownerName || '');
  const [logoDataUrl, setLogoDataUrl] = useState(profile?.logoDataUrl || '');
  const [primaryColor, setPrimaryColor] = useState(profile?.primaryColor || '#059669');
  const [secondaryColor, setSecondaryColor] = useState(profile?.secondaryColor || '#0f172a');
  const [chartAccents, setChartAccents] = useState<[string, string, string, string]>(
    profile?.chartAccents || DEFAULT_CHART_ACCENTS
  );
  const [initialCash, setInitialCash] = useState(String(profile?.initialCash ?? 0));
  const [saving, setSaving] = useState(false);

  // Double confirmation Reset
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetStep, setResetStep] = useState<1 | 2>(1);
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [resetBrandingAlso, setResetBrandingAlso] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setStoreName(profile.storeName);
    setOwnerName(profile.ownerName);
    setLogoDataUrl(profile.logoDataUrl);
    setPrimaryColor(profile.primaryColor);
    setSecondaryColor(profile.secondaryColor);
    setChartAccents(profile.chartAccents);
    setInitialCash(String(profile.initialCash));
  }, [profile]);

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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        storeName: storeName.trim() || 'ZEMOAP',
        ownerName: ownerName.trim() || 'Gérant',
        logoDataUrl,
        primaryColor,
        secondaryColor,
        chartAccents,
        initialCash: Math.max(0, Number(initialCash) || 0),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmReset = async () => {
    if (resetConfirmText.trim().toUpperCase() !== 'ZEMOAP') return;
    setResetting(true);
    try {
      await resetAllData(resetBrandingAlso);
      setResetModalOpen(false);
      setResetStep(1);
      setResetConfirmText('');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Identité visuelle & Caisse */}
      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200/80 rounded-xl p-5 sm:p-7 space-y-6 zemoap-card-hover zemoap-card-pad"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Identité de l’entreprise & Couleurs
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Le logo et les couleurs choisis s’appliquent à toute l’interface.
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-60 zemoap-btn-primary"
            style={{ backgroundColor: primaryColor }}
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Enregistrement...' : 'Enregistrer les paramètres'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 zemoap-grid-gap">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nom de l’entreprise
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nom du gérant
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Fond de caisse initial (FCFA)
            </label>
            <input
              type="number"
              min={0}
              value={initialCash}
              onChange={(e) => setInitialCash(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg"
            />
          </div>
        </div>

        {/* Logo */}
        <div className="flex flex-wrap items-center gap-4 pt-2">
          <div className="w-16 h-16 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
            {logoDataUrl ? (
              <img src={logoDataUrl} alt="Logo" className="w-full h-full object-contain p-1" />
            ) : (
              <ImagePlus className="w-6 h-6 text-slate-400" />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5" />
              Changer le logo
              <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
            </label>
            {logoDataUrl && (
              <button
                type="button"
                onClick={() => setLogoDataUrl('')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Retirer le logo
              </button>
            )}
          </div>
        </div>

        {/* Couleurs */}
        <div className="space-y-3 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
            <Palette className="w-4 h-4 text-slate-500" />
            <span>Palettes rapides & Couleurs libres</span>
          </div>

          <div className="flex flex-wrap gap-2">
            {COLOR_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => {
                  setPrimaryColor(preset.primary);
                  setSecondaryColor(preset.secondary);
                  setChartAccents(preset.accents);
                }}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 cursor-pointer zemoap-btn-secondary"
              >
                <span
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: preset.primary }}
                />
                {preset.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
            <label className="flex flex-col gap-1 text-xs text-slate-600">
              <span>Principale</span>
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="h-9 w-full rounded-md border border-slate-200 cursor-pointer p-0.5 bg-white"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-slate-600">
              <span>Secondaire</span>
              <input
                type="color"
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
                className="h-9 w-full rounded-md border border-slate-200 cursor-pointer p-0.5 bg-white"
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
                  className="h-9 w-full rounded-md border border-slate-200 cursor-pointer p-0.5 bg-white"
                />
              </label>
            ))}
          </div>
        </div>
      </form>

      {/* Pile des 5 dernières actions annulables */}
      <section className="bg-white border border-slate-200/80 rounded-xl p-5 sm:p-7 space-y-4 zemoap-card-hover zemoap-card-pad">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Annulation des 5 dernières actions
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Revenez en arrière sur vos dernières opérations.
            </p>
          </div>
          <button
            type="button"
            disabled={actionHistory.length === 0}
            onClick={undoLastAction}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 disabled:opacity-45 cursor-pointer zemoap-btn-secondary"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Annuler la dernière action
          </button>
        </div>

        {actionHistory.length === 0 ? (
          <p className="text-xs text-slate-500 py-3">
            Aucune action récente enregistrée dans la pile d’annulation.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
            {actionHistory.map((item, idx) => (
              <div key={item.id} className="px-4 py-2.5 flex items-center justify-between text-xs zemoap-row-hover">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono-num text-[11px] text-slate-400">#{idx + 1}</span>
                  <span className="font-medium text-slate-800">{item.label}</span>
                </div>
                <span className="text-[11px] text-slate-500">
                  {idx === 0 ? 'Prête à annuler' : 'Dans la file'}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Exemple & Réinitialisation sécurisée */}
      <section className="bg-white border border-slate-200/80 rounded-xl p-5 sm:p-7 space-y-4 zemoap-card-hover zemoap-card-pad">
        <h2 className="text-base font-bold text-slate-900">
          Gestion des données & Réinitialisation complète
        </h2>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
          {products.length === 0 && (
            <button
              type="button"
              onClick={loadSingleExample}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 cursor-pointer zemoap-btn-secondary"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Charger l’exemple « Gilet d’hydratation de sport »
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setResetStep(1);
              setResetConfirmText('');
              setResetModalOpen(true);
            }}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-600 hover:text-white hover:border-rose-600 cursor-pointer zemoap-btn-hover"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Réinitialiser toutes les données à zéro
          </button>
        </div>
      </section>

      {/* Modale Double Confirmation Réinitialisation */}
      {resetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-900/50 backdrop-blur-[2px] zemoap-modal-backdrop">
          <div className="w-full max-w-md bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-7 space-y-5 shadow-xl zemoap-modal-panel">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 text-rose-600">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <h3 className="text-base font-bold text-slate-900">
                  Réinitialisation sécurisée ({resetStep}/2)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {resetStep === 1 ? (
              <>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Cette action supprimera définitivement tous vos produits, commandes en transit,
                  entrées stock, sorties/ventes, dépenses publicitaires et l’historique d’annulation
                  de ce compte.
                </p>
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={resetBrandingAlso}
                    onChange={(e) => setResetBrandingAlso(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Réinitialiser aussi le logo et les couleurs par défaut
                </label>
                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setResetModalOpen(false)}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetStep(2)}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                  >
                    Continuer vers la confirmation
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Dernière vérification : saisissez <strong>ZEMOAP</strong> ci-dessous pour effacer
                  toutes les données et repartir à zéro.
                </p>
                <input
                  type="text"
                  value={resetConfirmText}
                  onChange={(e) => setResetConfirmText(e.target.value)}
                  placeholder="Tapez ZEMOAP"
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-lg"
                />
                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setResetStep(1)}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    Retour
                  </button>
                  <button
                    type="button"
                    disabled={resetConfirmText.trim().toUpperCase() !== 'ZEMOAP' || resetting}
                    onClick={handleConfirmReset}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-45 cursor-pointer"
                  >
                    {resetting ? 'Suppression...' : 'Confirmer la suppression totale'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
