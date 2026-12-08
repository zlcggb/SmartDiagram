import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle,
  ChevronDown,
  ChevronRight,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  Shield,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useT } from '@/app/i18n';
import { useChatStore } from '@/features/diagram/model/chatStore';
import { isAdminSession, isPlatformAdminSession, type AuthSession } from '@/shared/lib/config/auth';
import {
  deleteAdminModel,
  fetchAdminModels,
  fetchAvailableModels,
  fetchUpstreamModels,
  MODELS_UPDATED_EVENT,
  upsertAdminModel,
  type CatalogModelItem,
  type ModelAccessTier,
} from '@/shared/lib/config/modelCatalog';

interface ModelAccessPanelProps {
  authSession: AuthSession | null;
  onClose?: () => void;
}

const TIER_ORDER: readonly ModelAccessTier[] = ['public', 'registered', 'pro', 'admin'];

function tierBadgeClass(tier: ModelAccessTier, isLight: boolean): string {
  switch (tier) {
    case 'public':
      return isLight
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
        : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    case 'registered':
      return isLight
        ? 'bg-sky-50 text-sky-700 border-sky-200/80'
        : 'bg-sky-500/15 text-sky-300 border-sky-500/30';
    case 'pro':
      return isLight
        ? 'bg-amber-50 text-amber-700 border-amber-200/80'
        : 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    case 'admin':
    default:
      return isLight
        ? 'bg-violet-50 text-violet-700 border-violet-200/80'
        : 'bg-violet-500/15 text-violet-300 border-violet-500/30';
  }
}

export default function ModelAccessPanel({ authSession, onClose }: ModelAccessPanelProps) {
  const { modelConfig, setModelConfig, canvasMode } = useChatStore();
  const { t } = useT();
  const isLight = canvasMode === 'light';
  const isAdmin = isAdminSession(authSession) || isPlatformAdminSession(authSession);

  // Available models for current user
  const [availableModels, setAvailableModels] = useState<CatalogModelItem[]>([]);
  const [defaultModel, setDefaultModel] = useState('');
  const [loadingAvailable, setLoadingAvailable] = useState(false);

  // Admin full catalog + upstream discovery
  const [adminModels, setAdminModels] = useState<CatalogModelItem[]>([]);
  const [loadingAdmin, setLoadingAdmin] = useState(false);
  const [adminError, setAdminError] = useState('');
  const [adminNotice, setAdminNotice] = useState('');
  const [upstreamModels, setUpstreamModels] = useState<string[]>([]);
  const [upstreamFilter, setUpstreamFilter] = useState('');
  const [loadingUpstream, setLoadingUpstream] = useState(false);
  const [showUpstreamPicker, setShowUpstreamPicker] = useState(false);

  // Add/update model form (admin only)
  const [newModelId, setNewModelId] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newTier, setNewTier] = useState<ModelAccessTier>('admin');
  const [savingCatalog, setSavingCatalog] = useState(false);
  const [busyModelId, setBusyModelId] = useState('');

  // Collapsible BYOK form
  const hasByok = Boolean(modelConfig?.api_key?.trim());
  const [byokOpen, setByokOpen] = useState(hasByok);
  const [apiKey, setApiKey] = useState(modelConfig?.api_key || '');
  const [baseUrl, setBaseUrl] = useState(modelConfig?.base_url || '');
  const [byokModelId, setByokModelId] = useState(
    hasByok ? modelConfig?.model_id || '' : '',
  );
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [testError, setTestError] = useState('');

  // Sync local draft state when BYOK config changes outside
  const syncedByokSig = `${hasByok}:${modelConfig?.api_key || ''}:${modelConfig?.base_url || ''}:${hasByok ? modelConfig?.model_id || '' : ''}`;
  const [lastSyncedSig, setLastSyncedSig] = useState(syncedByokSig);
  if (syncedByokSig !== lastSyncedSig) {
    setLastSyncedSig(syncedByokSig);
    setApiKey(modelConfig?.api_key || '');
    setBaseUrl(modelConfig?.base_url || '');
    setByokModelId(hasByok ? modelConfig?.model_id || '' : '');
    if (hasByok) setByokOpen(true);
  }

  const refreshData = useCallback(async () => {
    try {
      const avail = await fetchAvailableModels();
      setAvailableModels(avail.models || []);
      setDefaultModel(avail.default_model || '');
    } catch {
      setAvailableModels([]);
    } finally {
      setLoadingAvailable(false);
    }

    if (isAdmin) {
      setAdminError('');
      try {
        const adminRes = await fetchAdminModels();
        setAdminModels(adminRes.models || []);
      } catch (err) {
        setAdminError(err instanceof Error ? err.message : String(err));
      } finally {
        setLoadingAdmin(false);
      }
    }
  }, [isAdmin]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const avail = await fetchAvailableModels();
        if (!active) return;
        setAvailableModels(avail.models || []);
        setDefaultModel(avail.default_model || '');
      } catch {
        if (active) setAvailableModels([]);
      } finally {
        if (active) setLoadingAvailable(false);
      }

      if (isAdmin && active) {
        try {
          const adminRes = await fetchAdminModels();
          if (active) setAdminModels(adminRes.models || []);
        } catch (err) {
          if (active) setAdminError(err instanceof Error ? err.message : String(err));
        } finally {
          if (active) setLoadingAdmin(false);
        }
      }
    };
    void init();
    const handleUpdated = () => {
      void init();
    };
    window.addEventListener(MODELS_UPDATED_EVENT, handleUpdated);
    return () => {
      active = false;
      window.removeEventListener(MODELS_UPDATED_EVENT, handleUpdated);
    };
  }, [isAdmin]);

  const cardClass = isLight ? 'border-slate-200 bg-white' : 'border-slate-800 bg-slate-900/80';
  const fieldClass = `w-full rounded-lg border px-3 py-2 text-xs outline-none transition-colors ${
    isLight
      ? 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:border-blue-400'
      : 'border-slate-800 bg-slate-950 text-slate-100 placeholder:text-slate-600 focus:border-blue-500/60'
  }`;
  const labelClass = `mb-1 block text-[11px] font-semibold ${isLight ? 'text-slate-700' : 'text-slate-300'}`;
  const mutedClass = isLight ? 'text-slate-500' : 'text-slate-400';
  const secondaryButtonClass = `inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border px-3 text-[12px] font-medium transition-colors cursor-pointer ${
    isLight
      ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
      : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
  }`;

  const tierLabel = (tier: ModelAccessTier) => t(`models.tier.${tier}`);

  const activePlatformModelId =
    !hasByok && modelConfig?.model_id ? modelConfig.model_id : defaultModel;

  const handleSelectPlatformModel = (targetId: string) => {
    if (targetId === defaultModel) {
      setModelConfig(null);
    } else {
      setModelConfig({ api_key: '', base_url: '', model_id: targetId });
    }
  };

  const handleLoadUpstream = async () => {
    setLoadingUpstream(true);
    setAdminError('');
    try {
      const res = await fetchUpstreamModels();
      setUpstreamModels(res.models || []);
      setShowUpstreamPicker(true);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoadingUpstream(false);
    }
  };

  const filteredUpstream = useMemo(() => {
    const q = upstreamFilter.trim().toLowerCase();
    const existingIds = new Set(adminModels.map((m) => m.model_id));
    return upstreamModels
      .filter((id) => !q || id.toLowerCase().includes(q))
      .map((id) => ({ id, added: existingIds.has(id) }));
  }, [upstreamModels, upstreamFilter, adminModels]);

  const handleAddOrUpdateModel = async (overrideId?: string, overrideTier?: ModelAccessTier) => {
    const targetId = (overrideId ?? newModelId).trim();
    if (!targetId) return;
    setSavingCatalog(true);
    setAdminError('');
    setAdminNotice('');
    try {
      await upsertAdminModel({
        model_id: targetId,
        display_name: overrideId ? overrideId : newDisplayName.trim() || targetId,
        description: overrideId ? '' : newDescription.trim(),
        access_tier: overrideTier ?? newTier,
        is_default: false,
        enabled: true,
        sort_order: 100,
      });
      if (!overrideId) {
        setNewModelId('');
        setNewDisplayName('');
        setNewDescription('');
      }
      setAdminNotice(t('models.admin.savedNotice', { model: targetId }));
      await refreshData();
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : String(err));
    } finally {
      setSavingCatalog(false);
    }
  };

  const handleUpdateTier = async (item: CatalogModelItem, nextTier: ModelAccessTier) => {
    setBusyModelId(item.model_id);
    setAdminError('');
    setAdminNotice('');
    try {
      await upsertAdminModel({
        model_id: item.model_id,
        display_name: item.display_name,
        description: item.description,
        access_tier: nextTier,
        is_default: nextTier === 'public' ? item.is_default : false,
        enabled: item.enabled,
        sort_order: item.sort_order,
      });
      await refreshData();
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusyModelId('');
    }
  };

  const handleSetDefault = async (item: CatalogModelItem) => {
    setBusyModelId(item.model_id);
    setAdminError('');
    setAdminNotice('');
    try {
      await upsertAdminModel({
        model_id: item.model_id,
        display_name: item.display_name,
        description: item.description,
        access_tier: 'public',
        is_default: true,
        enabled: true,
        sort_order: item.sort_order,
      });
      setAdminNotice(t('models.admin.defaultSetNotice', { model: item.display_name || item.model_id }));
      await refreshData();
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusyModelId('');
    }
  };

  const handleDeleteModel = async (item: CatalogModelItem) => {
    setBusyModelId(item.model_id);
    setAdminError('');
    setAdminNotice('');
    try {
      await deleteAdminModel(item.model_id);
      if (modelConfig?.model_id === item.model_id && !modelConfig.api_key) {
        setModelConfig(null);
      }
      await refreshData();
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusyModelId('');
    }
  };

  const handleTestByok = async () => {
    setTestStatus('testing');
    setTestError('');
    try {
      const url = (baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '');
      const res = await fetch(`${url}/models`, {
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(10000),
      });
      if (res.ok) {
        setTestStatus('success');
      } else {
        setTestStatus('error');
        setTestError(`HTTP ${res.status}: ${res.statusText}`);
      }
    } catch (e: unknown) {
      setTestStatus('error');
      setTestError(e instanceof Error ? e.message : t('settings.connectionFailed'));
    }
  };

  const handleSaveByok = () => {
    setModelConfig({
      api_key: apiKey.trim(),
      base_url: baseUrl.trim(),
      model_id: byokModelId.trim(),
    });
    onClose?.();
  };

  const handleClearByok = () => {
    setApiKey('');
    setBaseUrl('');
    setByokModelId('');
    setTestStatus('idle');
    setTestError('');
    setModelConfig(null);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">{t('settings.modelTitle')}</h2>
        <p className={`mt-1 max-w-2xl text-sm ${mutedClass}`}>{t('models.panelDescription')}</p>
      </div>

      {/* 1. Active Platform Models for Current User */}
      <div className={`rounded-xl border p-4 space-y-3 ${cardClass}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-sky-500" />
            <h3 className="text-sm font-semibold">{t('models.availableSectionTitle')}</h3>
          </div>
          {loadingAvailable && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />}
        </div>

        <p className={`text-xs ${mutedClass}`}>
          {isAdmin ? t('models.availableHintAdmin') : t('models.availableHintUser')}
        </p>

        <div className="grid gap-2 sm:grid-cols-2">
          {availableModels.map((item) => {
            const active = !hasByok && activePlatformModelId === item.model_id;
            return (
              <button
                key={item.model_id}
                type="button"
                onClick={() => handleSelectPlatformModel(item.model_id)}
                className={`flex items-start justify-between gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                  active
                    ? isLight
                      ? 'border-sky-400 bg-sky-50/80 ring-1 ring-sky-400/50'
                      : 'border-sky-500/60 bg-sky-500/15 ring-1 ring-sky-500/40'
                    : isLight
                      ? 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/70'
                      : 'border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold truncate">
                      {item.display_name || item.model_id}
                    </span>
                    {item.is_default && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                          isLight ? 'bg-slate-200/80 text-slate-700' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {t('models.badgeDefault')}
                      </span>
                    )}
                    <span
                      className={`rounded-full border px-1.5 py-0.5 text-[10px] font-medium ${tierBadgeClass(
                        item.access_tier,
                        isLight,
                      )}`}
                    >
                      {tierLabel(item.access_tier)}
                    </span>
                  </div>
                  <p className={`text-[11px] font-mono truncate ${mutedClass}`}>{item.model_id}</p>
                  {item.description && (
                    <p className={`text-[11px] truncate ${mutedClass}`}>{item.description}</p>
                  )}
                </div>
                {active && <Check className="h-4 w-4 text-sky-500 shrink-0 mt-0.5" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Admin-only Model Catalog & Access Tier Management */}
      {isAdmin && (
        <div className={`rounded-xl border p-4 space-y-4 ${cardClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-violet-500" />
              <div>
                <h3 className="text-sm font-semibold">{t('models.admin.title')}</h3>
                <p className={`text-[11px] ${mutedClass}`}>{t('models.admin.subtitle')}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleLoadUpstream()}
                disabled={loadingUpstream}
                className={secondaryButtonClass}
              >
                {loadingUpstream ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                <span>{t('models.admin.probeUpstream')}</span>
              </button>
            </div>
          </div>

          {/* Upstream /models browser */}
          {showUpstreamPicker && (
            <div
              className={`rounded-lg border p-3 space-y-2 ${
                isLight ? 'border-slate-200 bg-slate-50/70' : 'border-slate-800 bg-slate-950/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={upstreamFilter}
                  onChange={(e) => setUpstreamFilter(e.target.value)}
                  placeholder={t('models.admin.filterUpstreamPlaceholder')}
                  className={fieldClass}
                />
                <button
                  type="button"
                  onClick={() => setShowUpstreamPicker(false)}
                  className={secondaryButtonClass}
                >
                  {t('common.close')}
                </button>
              </div>
              <div className="max-h-40 overflow-y-auto flex flex-wrap gap-1.5 pt-1">
                {filteredUpstream.length === 0 ? (
                  <span className={`text-xs ${mutedClass}`}>{t('models.admin.upstreamEmpty')}</span>
                ) : (
                  filteredUpstream.slice(0, 60).map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      disabled={savingCatalog || entry.added}
                      onClick={() => {
                        setNewModelId(entry.id);
                        if (!newDisplayName) setNewDisplayName(entry.id);
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-mono transition-colors cursor-pointer ${
                        entry.added
                          ? isLight
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 opacity-75 cursor-default'
                            : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 opacity-75 cursor-default'
                          : isLight
                            ? 'border-slate-200 bg-white hover:border-sky-400 text-slate-700'
                            : 'border-slate-700 bg-slate-900 hover:border-sky-500 text-slate-200'
                      }`}
                    >
                      <span>{entry.id}</span>
                      {entry.added ? (
                        <Check className="h-3 w-3 text-emerald-500" />
                      ) : (
                        <Plus className="h-3 w-3 text-sky-500" />
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Add new platform model form */}
          <div className="grid gap-2.5 sm:grid-cols-12 items-end">
            <div className="sm:col-span-4">
              <label className={labelClass}>{t('models.admin.modelIdLabel')}</label>
              <input
                type="text"
                value={newModelId}
                onChange={(e) => setNewModelId(e.target.value)}
                placeholder="gpt-5.6-sol / gemini-2.5-pro"
                className={fieldClass}
              />
            </div>
            <div className="sm:col-span-3">
              <label className={labelClass}>{t('models.admin.displayNameLabel')}</label>
              <input
                type="text"
                value={newDisplayName}
                onChange={(e) => setNewDisplayName(e.target.value)}
                placeholder={t('models.admin.displayNamePlaceholder')}
                className={fieldClass}
              />
            </div>
            <div className="sm:col-span-3">
              <label className={labelClass}>{t('models.admin.accessTierLabel')}</label>
              <select
                value={newTier}
                onChange={(e) => setNewTier(e.target.value as ModelAccessTier)}
                className={fieldClass}
              >
                {TIER_ORDER.map((tier) => (
                  <option key={tier} value={tier}>
                    {tierLabel(tier)}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <button
                type="button"
                disabled={!newModelId.trim() || savingCatalog}
                onClick={() => void handleAddOrUpdateModel()}
                className="w-full inline-flex h-[34px] items-center justify-center gap-1 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {savingCatalog ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                <span>{t('models.admin.addButton')}</span>
              </button>
            </div>
          </div>

          {adminError && (
            <div
              className={`flex items-start gap-2 rounded-lg px-3 py-2 text-xs ${
                isLight ? 'bg-rose-50 text-rose-700' : 'bg-rose-500/10 text-rose-200'
              }`}
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{adminError}</span>
            </div>
          )}

          {adminNotice && (
            <div
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs ${
                isLight ? 'bg-emerald-50 text-emerald-700' : 'bg-emerald-500/10 text-emerald-200'
              }`}
            >
              <CheckCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{adminNotice}</span>
            </div>
          )}

          {/* Configured Catalog Table */}
          <div
            className={`overflow-hidden rounded-lg border ${
              isLight ? 'border-slate-200' : 'border-slate-800'
            }`}
          >
            <div className="divide-y divide-slate-200/70 dark:divide-slate-800">
              {loadingAdmin && adminModels.length === 0 ? (
                <div className={`px-3 py-4 text-center text-xs ${mutedClass}`}>
                  <Loader2 className="h-4 w-4 animate-spin inline mr-1.5" />
                  {t('common.loading')}
                </div>
              ) : (
                adminModels.map((item) => {
                  const isBusy = busyModelId === item.model_id;
                  return (
                    <div
                      key={item.model_id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold truncate">
                            {item.display_name || item.model_id}
                          </span>
                          {item.is_default && (
                            <span
                              className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                                isLight
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-emerald-500/20 text-emerald-300'
                              }`}
                            >
                              {t('models.badgeDefault')}
                            </span>
                          )}
                        </div>
                        <p className={`text-[11px] font-mono truncate ${mutedClass}`}>
                          {item.model_id}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          aria-label={t('models.admin.accessTierLabel')}
                          disabled={isBusy || item.is_default}
                          value={item.access_tier}
                          onChange={(e) =>
                            void handleUpdateTier(item, e.target.value as ModelAccessTier)
                          }
                          className={`rounded-md border px-2 py-1 text-[11px] outline-none ${
                            isLight
                              ? 'border-slate-200 bg-white text-slate-700'
                              : 'border-slate-700 bg-slate-900 text-slate-200'
                          } disabled:opacity-60`}
                        >
                          {TIER_ORDER.map((tier) => (
                            <option key={tier} value={tier}>
                              {tierLabel(tier)}
                            </option>
                          ))}
                        </select>

                        {!item.is_default && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleSetDefault(item)}
                              className={`px-2 py-1 rounded-md border text-[11px] transition-colors cursor-pointer ${
                                isLight
                                  ? 'border-slate-200 hover:bg-slate-100 text-slate-600'
                                  : 'border-slate-700 hover:bg-slate-800 text-slate-300'
                              }`}
                            >
                              {t('models.admin.setDefault')}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDeleteModel(item)}
                              aria-label={t('common.delete')}
                              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                                isLight
                                  ? 'text-slate-400 hover:bg-rose-50 hover:text-rose-600'
                                  : 'text-slate-500 hover:bg-rose-500/10 hover:text-rose-300'
                              }`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. Optional Bring-Your-Own-Key (BYOK) Section */}
      <div className={`rounded-xl border overflow-hidden ${cardClass}`}>
        <button
          type="button"
          onClick={() => setByokOpen((prev) => !prev)}
          className={`w-full flex items-center justify-between px-4 py-3 text-left transition-colors cursor-pointer ${
            isLight ? 'hover:bg-slate-50' : 'hover:bg-slate-900'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <KeyRound className="h-4 w-4 text-slate-400 shrink-0" />
            <div>
              <div className="text-xs font-semibold flex items-center gap-2">
                <span>{t('models.byok.title')}</span>
                {hasByok && (
                  <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-[10px] font-medium text-blue-500">
                    {t('models.byok.activeBadge')}
                  </span>
                )}
              </div>
              <p className={`text-[11px] ${mutedClass}`}>{t('models.byok.subtitle')}</p>
            </div>
          </div>
          {byokOpen ? (
            <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
          )}
        </button>

        {byokOpen && (
          <div
            className={`border-t p-4 space-y-3 ${
              isLight ? 'border-slate-100' : 'border-slate-800'
            }`}
          >
            <div>
              <label className={labelClass}>{t('settings.apiKey')}</label>
              <input
                type="password"
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                placeholder="sk-..."
                className={fieldClass}
              />
            </div>
            <div>
              <label className={labelClass}>{t('settings.baseUrl')}</label>
              <input
                type="text"
                value={baseUrl}
                onChange={(event) => setBaseUrl(event.target.value)}
                placeholder="https://api.openai.com/v1"
                className={fieldClass}
              />
            </div>
            <div>
              <label className={labelClass}>{t('settings.modelId')}</label>
              <input
                type="text"
                value={byokModelId}
                onChange={(event) => setByokModelId(event.target.value)}
                placeholder="gpt-4o / claude-sonnet-4-6"
                className={fieldClass}
              />
            </div>

            {testStatus === 'success' && (
              <div
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs ${
                  isLight ? 'bg-emerald-50 text-emerald-700' : 'bg-emerald-500/10 text-emerald-200'
                }`}
              >
                <CheckCircle className="h-4 w-4" />
                {t('settings.connectionSuccess')}
              </div>
            )}
            {testStatus === 'error' && (
              <div
                className={`flex items-start gap-2 rounded-lg px-3 py-2 text-xs ${
                  isLight ? 'bg-rose-50 text-rose-700' : 'bg-rose-500/10 text-rose-200'
                }`}
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{testError}</span>
              </div>
            )}

            <div
              className={`flex flex-wrap items-center justify-between gap-2 border-t pt-3 ${
                isLight ? 'border-slate-100' : 'border-slate-800'
              }`}
            >
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTestByok}
                  disabled={!apiKey.trim() || testStatus === 'testing'}
                  className={`${secondaryButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
                >
                  {testStatus === 'testing' ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      {t('settings.testing')}
                    </span>
                  ) : (
                    t('settings.testConnection')
                  )}
                </button>
                {hasByok && (
                  <button
                    type="button"
                    onClick={handleClearByok}
                    className={secondaryButtonClass}
                  >
                    {t('models.byok.clearButton')}
                  </button>
                )}
              </div>

              <button
                type="button"
                disabled={!apiKey.trim()}
                onClick={handleSaveByok}
                className="inline-flex h-8 items-center justify-center rounded-lg bg-blue-600 px-4 text-[12px] font-semibold text-white shadow-sm shadow-blue-500/20 transition-colors hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {t('models.byok.saveButton')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
