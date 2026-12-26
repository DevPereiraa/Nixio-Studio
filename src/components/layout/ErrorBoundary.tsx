import { Component, type ReactNode } from 'react';
import { TriangleAlert } from 'lucide-react';
import { useT } from '@/contexts/PreferencesContext';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/States';

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <CrashNotice /> : this.props.children; }
}
function CrashNotice() {
  const t = useT();
  return (
    <div className="card" style={{ marginTop: 40 }}>
      <EmptyState icon={TriangleAlert} title={t('errors.crashTitle')} body={t('errors.crashBody')} action={<Button variant="primary" onClick={() => location.reload()}>{t('errors.reload')}</Button>} />
    </div>
  );
}
