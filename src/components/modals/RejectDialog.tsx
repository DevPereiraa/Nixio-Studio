import { useState } from 'react';
import { usePreferences } from '@/contexts/PreferencesContext';
import { Field, Textarea } from '../forms/fields';
import { Button } from '../ui/Button';
import { Overlay } from '../ui/Overlay';

/** Rejections always carry a written justification. */
export function RejectDialog({ subject, onReject, onClose }: { subject: string; onReject: (note: string) => void; onClose: () => void }) {
  const { t } = usePreferences();
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const submit = () => {
    if (note.trim().length < 5) { setError(t('validation.minLength', { n: 5 })); return; }
    onReject(note.trim());
    onClose();
  };
  return (
    <Overlay size="sm" title={t('timesheets.rejectTitle')} subtitle={subject} onClose={onClose} onSubmit={submit}
      footer={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" variant="primary">{t('common.reject')}</Button></>}>
      <Field label={t('timesheets.justification')} error={error}>{(p) => <Textarea {...p} data-autofocus value={note} placeholder={t('timesheets.justificationPlaceholder')} onChange={(e) => setNote(e.target.value)} />}</Field>
    </Overlay>
  );
}
