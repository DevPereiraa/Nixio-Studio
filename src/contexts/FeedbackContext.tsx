import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, CircleAlert, Info, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Overlay } from '@/components/ui/Overlay';
import { storage } from '@/services/storage';
import { usePreferences } from './PreferencesContext';

interface Toast { id: number; title: string; body?: string; tone: 'success' | 'info' | 'error' }
interface ConfirmOptions { title: string; body: string; confirmLabel: string }
interface FeedbackValue {
  toast: (title: string, body?: string, tone?: Toast['tone']) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}
const FeedbackContext = createContext<FeedbackValue | null>(null);
const icons = { success: Check, info: Info, error: CircleAlert };

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const { t } = usePreferences();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [question, setQuestion] = useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null);
  const next = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((x) => x.id !== id)), []);
  const toast = useCallback<FeedbackValue['toast']>((title, body, tone = 'success') => {
    const id = next.current++;
    setToasts((list) => [...list.slice(-2), { id, title, body, tone }]);
    setTimeout(() => dismiss(id), tone === 'error' ? 7000 : 4200);
  }, [dismiss]);
  const confirm = useCallback((options: ConfirmOptions) => new Promise<boolean>((resolve) => setQuestion({ ...options, resolve })), []);
  const answer = (ok: boolean) => { question?.resolve(ok); setQuestion(null); };

  useEffect(() => {
    let warned = false;
    storage.onFailure(() => {
      if (warned) return;
      warned = true;
      toast(t('errors.storageTitle'), t('errors.storageBody'), 'error');
    });
    return () => storage.onFailure(null);
  }, [toast, t]);

  const value = useMemo(() => ({ toast, confirm }), [toast, confirm]);
  return (
    <FeedbackContext.Provider value={value}>
      {children}
      {question && (
        <Overlay size="sm" title={question.title} onClose={() => answer(false)}
          footer={<><Button onClick={() => answer(false)}>{t('common.cancel')}</Button><Button variant="primary" data-autofocus onClick={() => answer(true)}>{question.confirmLabel}</Button></>}>
          <p className="muted">{question.body}</p>
        </Overlay>
      )}
      {createPortal(
        <div className="toasts" role="status" aria-live="polite">
          {toasts.map((item) => {
            const Icon = icons[item.tone];
            return (
              <div key={item.id} className={`toast toast-${item.tone}`}>
                <span className="toast-icon"><Icon size={15} strokeWidth={2} aria-hidden /></span>
                <div className="stack grow"><strong>{item.title}</strong>{item.body && <span>{item.body}</span>}</div>
                <button type="button" aria-label={t('common.close')} onClick={() => dismiss(item.id)}><X size={15} /></button>
              </div>
            );
          })}
        </div>,
        document.body,
      )}
    </FeedbackContext.Provider>
  );
}
export function useFeedback(): FeedbackValue {
  const value = useContext(FeedbackContext);
  if (!value) throw new Error('useFeedback must be used inside FeedbackProvider');
  return value;
}
