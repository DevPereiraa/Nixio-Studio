import { Link } from 'react-router-dom';
import { MapPinOff } from 'lucide-react';
import { useT } from '@/contexts/PreferencesContext';
import { EmptyState } from '../ui/States';

export function NotFound() {
  const t = useT();
  return (
    <div className="card" style={{ marginTop: 40, minHeight: 380 }}>
      <EmptyState icon={MapPinOff} title={t('errors.notFoundTitle')} body={t('errors.notFoundBody')} action={<Link className="btn btn-primary btn-md" to="/">{t('errors.goHome')}</Link>} />
    </div>
  );
}
