import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useT } from '@/contexts/PreferencesContext';
import { IconButton } from './Button';

export function DateNavigator({ label, onPrevious, onNext, onToday, nextDisabled }: { label: string; onPrevious: () => void; onNext: () => void; onToday?: () => void; nextDisabled?: boolean }) {
  const t = useT();
  return (
    <div className="date-nav">
      <IconButton icon={ChevronLeft} label={t('common.previous')} size="sm" onClick={onPrevious} />
      <span className="date-nav-label" aria-live="polite">{label}</span>
      <IconButton icon={ChevronRight} label={t('common.next')} size="sm" onClick={onNext} disabled={nextDisabled} />
      {onToday && <button type="button" className="date-nav-today" onClick={onToday}>{t('common.today')}</button>}
    </div>
  );
}
