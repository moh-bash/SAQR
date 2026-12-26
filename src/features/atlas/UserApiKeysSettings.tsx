import {
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {useState} from 'react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {cn} from '@/lib/utils/cn';
import {
  maskApiKey,
  USER_API_KEY_SERVICES,
  useUserApiKeysStore,
  type UserApiKeyService,
  type UserApiKeyServiceMeta,
} from '@/store/useUserApiKeysStore';

function validationErrorText(
  reason: 'whitespace' | 'too-long' | 'control-chars',
  isRtl: boolean,
): string {
  if (reason === 'whitespace') {
    return isRtl
      ? 'لا يجب أن يحتوي المفتاح على مسافات.'
      : 'API key must not contain spaces.';
  }
  if (reason === 'too-long') {
    return isRtl ? 'المفتاح أطول من المسموح.' : 'API key is longer than allowed.';
  }
  return isRtl
    ? 'يحتوي المفتاح على أحرف غير صالحة.'
    : 'API key contains invalid characters.';
}

function ApiKeyRow({
  meta,
  savedKey,
  isRtl,
  onSave,
  onRemove,
}: {
  meta: UserApiKeyServiceMeta;
  savedKey: string;
  isRtl: boolean;
  onSave: (service: UserApiKeyService, raw: string) => {ok: true} | {ok: false; reason: 'whitespace' | 'too-long' | 'control-chars'};
  onRemove: (service: UserApiKeyService) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [reveal, setReveal] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  const isConfigured = savedKey.length > 0;
  const showEditor = !isConfigured || editing;

  const handleSave = () => {
    setErrorMsg(null);
    const trimmed = draft.trim();
    if (!trimmed) {
      if (isConfigured) {
        onRemove(meta.id);
      }
      setDraft('');
      setEditing(false);
      setReveal(false);
      return;
    }
    const res = onSave(meta.id, trimmed);
    if (!res.ok) {
      setErrorMsg(validationErrorText(res.reason, isRtl));
      return;
    }
    setDraft('');
    setEditing(false);
    setReveal(false);
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1800);
  };

  const handleStartEdit = () => {
    setDraft(savedKey);
    setErrorMsg(null);
    setReveal(false);
    setEditing(true);
  };

  const handleCancelEdit = () => {
    setDraft('');
    setErrorMsg(null);
    setReveal(false);
    setEditing(false);
  };

  const handleDelete = () => {
    onRemove(meta.id);
    setDraft('');
    setErrorMsg(null);
    setReveal(false);
    setEditing(false);
  };

  return (
    <div
      className={cn(
        'space-y-2 rounded-lg border p-2.5 transition-colors',
        isConfigured
          ? 'border-emerald-500/35 bg-emerald-500/5'
          : 'border-border/80 bg-background/40',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11.5px] font-semibold leading-snug text-foreground">
            {isRtl ? meta.nameAr : meta.nameEn}
          </p>
          <p className="mt-0.5 text-[10px] text-muted-foreground">
            {isRtl ? meta.limitNoteAr : meta.limitNoteEn}
          </p>
        </div>
        <a
          href={meta.signupUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1 rounded border border-border/80 bg-card px-2 py-1 text-[10px] font-medium text-primary transition-colors hover:border-primary/50 hover:bg-accent"
        >
          <span>{isRtl ? 'الحصول على المفتاح' : 'Get key'}</span>
          <ExternalLink className="h-2.5 w-2.5 rtl:-scale-x-100" aria-hidden="true" />
        </a>
      </div>

      <p className="text-[10.5px] leading-relaxed text-muted-foreground">
        {isRtl ? meta.instructionsAr : meta.instructionsEn}
      </p>

      {isConfigured && !showEditor ? (
        <div className="flex items-center justify-between gap-2 rounded-md border border-border/70 bg-card/80 px-2.5 py-1.5">
          <span
            dir="ltr"
            className="flex min-w-0 items-center gap-1.5 font-mono text-[10.5px] text-emerald-700 dark:text-emerald-300"
          >
            {justSaved ? (
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <KeyRound className="h-3 w-3 shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{maskApiKey(savedKey)}</span>
          </span>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={handleStartEdit}
              className="rounded px-2 py-0.5 text-[10px] font-medium text-foreground/85 transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
            >
              {isRtl ? 'تعديل' : 'Edit'}
            </button>
            <button
              type="button"
              onClick={handleDelete}
              title={isRtl ? 'حذف المفتاح' : 'Delete key'}
              aria-label={isRtl ? `حذف مفتاح ${meta.nameAr}` : `Delete ${meta.nameEn} key`}
              className="rounded p-1 text-muted-foreground transition-colors hover:bg-rose-500/15 hover:text-rose-500 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <div className="relative min-w-0 flex-1">
              <Input
                type={reveal ? 'text' : 'password'}
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSave();
                  } else if (e.key === 'Escape' && editing) {
                    handleCancelEdit();
                  }
                }}
                placeholder={meta.placeholder}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                dir="ltr"
                name={`saqr_byok_${meta.id}`}
                aria-label={isRtl ? `مفتاح ${meta.nameAr}` : `${meta.nameEn} API key`}
                className="h-8 pe-8 font-mono text-[11px]"
              />
              <button
                type="button"
                onClick={() => setReveal((v) => !v)}
                aria-label={
                  reveal
                    ? isRtl
                      ? 'إخفاء المفتاح'
                      : 'Hide key'
                    : isRtl
                      ? 'إظهار المفتاح'
                      : 'Show key'
                }
                className="absolute end-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                {reveal ? (
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              disabled={!editing && !draft.trim()}
              className="h-8 shrink-0 px-2.5 text-[11px]"
            >
              {isRtl ? 'حفظ' : 'Save'}
            </Button>
          </div>

          {errorMsg && (
            <p role="alert" className="text-[10px] font-medium text-rose-600 dark:text-rose-400">
              {errorMsg}
            </p>
          )}

          {editing && (
            <div className="flex items-center justify-between pt-0.5 text-[10px]">
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1 text-rose-600 hover:underline dark:text-rose-400 cursor-pointer"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                <span>{isRtl ? 'حذف المفتاح' : 'Delete key'}</span>
              </button>
              <button
                type="button"
                onClick={handleCancelEdit}
                className="text-muted-foreground hover:text-foreground hover:underline cursor-pointer"
              >
                {isRtl ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function UserApiKeysSettings({isRtl}: {isRtl: boolean}) {
  const keys = useUserApiKeysStore((s) => s.keys);
  const setKey = useUserApiKeysStore((s) => s.setKey);
  const removeKey = useUserApiKeysStore((s) => s.removeKey);
  const clearAllKeys = useUserApiKeysStore((s) => s.clearAllKeys);

  const configuredCount = USER_API_KEY_SERVICES.reduce(
    (acc, meta) => acc + (keys[meta.id]?.length > 0 ? 1 : 0),
    0,
  );

  return (
    <section
      id="settings-user-api-keys"
      className="space-y-2.5 border-t border-border pt-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <KeyRound className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          <p className="text-xs font-semibold text-foreground">
            {isRtl ? 'مفاتيح API الخاصة بك' : 'Your API Keys'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            dir="ltr"
            className="font-mono text-[10px] font-medium text-muted-foreground tabular-nums"
          >
            {configuredCount}/{USER_API_KEY_SERVICES.length}
          </span>
          {configuredCount > 0 && (
            <button
              type="button"
              onClick={clearAllKeys}
              className="text-[10px] font-medium text-rose-600 hover:underline dark:text-rose-400 cursor-pointer"
            >
              {isRtl ? 'حذف الكل' : 'Clear all'}
            </button>
          )}
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-lg border border-sky-500/30 bg-sky-500/8 px-2.5 py-2 text-[10px] leading-relaxed text-sky-900 dark:text-sky-200">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
        <p>
          {isRtl
            ? 'تُحفظ هذه المفاتيح محلياً في متصفحك فقط (localStorage) وتُرسل مباشرة إلى المزوّد الرسمي عند تفعيل الطبقة، ولا تمر عبر أي خادم أو ملفات .env. لا يُنصح بإدخالها على أجهزة عامة أو مشتركة.'
            : 'Keys are saved only locally in your browser (localStorage), sent directly to each official provider when enabled, and never sent to any backend or .env file. Avoid entering keys on shared or public computers.'}
        </p>
      </div>

      <div className="space-y-2">
        {USER_API_KEY_SERVICES.map((meta) => (
          <ApiKeyRow
            key={meta.id}
            meta={meta}
            savedKey={keys[meta.id] ?? ''}
            isRtl={isRtl}
            onSave={setKey}
            onRemove={removeKey}
          />
        ))}
      </div>
    </section>
  );
}
