import { useFeedback } from '@/contexts/FeedbackContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { downloadCsv } from '@/utils/csv';

/** Exports rows as CSV with feedback, refusing empty lists. */
export function useExport() {
  const { t } = usePreferences();
  const { toast } = useFeedback();
  return (name: string, headers: string[], rows: (string | number | null)[][]) => {
    if (!rows.length) { toast(t('common.exportEmpty'), t('common.exportEmptyBody'), 'error'); return; }
    downloadCsv(name, headers, rows);
    toast(t('common.exported'), t('common.exportedBody', { name, n: rows.length }));
  };
}
