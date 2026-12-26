import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bell, CalendarClock, KeyRound, SlidersHorizontal, Timer, UserRound, type LucideIcon } from 'lucide-react';
import { Card } from '@/components/cards/Card';
import { PageHeader } from '@/components/layout/PageHeader';
import { usePreferences } from '@/contexts/PreferencesContext';
import { AccountSection, NotificationsSection, PreferencesSection, ProfileSection, TrackingSection, WorkingHoursSection } from './sections';

type Section = 'profile' | 'account' | 'notifications' | 'workingHours' | 'tracking' | 'preferences';
const SECTIONS: { id: Section; icon: LucideIcon; content: ReactNode }[] = [
  { id: 'profile', icon: UserRound, content: <ProfileSection /> },
  { id: 'account', icon: KeyRound, content: <AccountSection /> },
  { id: 'notifications', icon: Bell, content: <NotificationsSection /> },
  { id: 'workingHours', icon: CalendarClock, content: <WorkingHoursSection /> },
  { id: 'tracking', icon: Timer, content: <TrackingSection /> },
  { id: 'preferences', icon: SlidersHorizontal, content: <PreferencesSection /> },
];
export default function Settings() {
  const { t } = usePreferences();
  const [params, setParams] = useSearchParams();
  const current = SECTIONS.find((s) => s.id === params.get('section')) ?? SECTIONS[0];
  return (
    <>
      <PageHeader title={t('nav.settings')} description={t('settings.description')} />
      <div className="settings">
        <nav className="settings-nav" aria-label={t('settings.sections')}>
          {SECTIONS.map(({ id, icon: Icon }) => <button key={id} type="button" aria-current={id === current.id ? 'page' : undefined} onClick={() => setParams({ section: id }, { replace: true })}><Icon size={18} strokeWidth={1.6} aria-hidden />{t(`settings.${id}`)}</button>)}
        </nav>
        <Card key={current.id} title={t(`settings.${current.id}`)} subtitle={t(`settings.${current.id}Sub`)}>{current.content}</Card>
      </div>
    </>
  );
}
