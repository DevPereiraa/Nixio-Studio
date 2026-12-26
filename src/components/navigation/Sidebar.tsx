import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Ellipsis, Moon, Sun } from 'lucide-react';
import { usePreferences } from '@/contexts/PreferencesContext';
import { Overlay } from '../ui/Overlay';
import { Tooltip } from '../ui/Tooltip';
import { LogoMark } from './Logo';
import { routeGroups, routes } from './routes';

export function Sidebar() {
  const { t, resolvedTheme, update } = usePreferences();
  const dark = resolvedTheme === 'dark';
  const themeLabel = t(dark ? 'nav.toLight' : 'nav.toDark');
  return (
    <aside className="sidebar">
      <NavLink to="/" className="sidebar-logo" aria-label="Nixio"><LogoMark /></NavLink>
      <nav aria-label={t('nav.main')}>
        {routeGroups.map((group) => (
          <div className="sidebar-group" role="group" aria-label={t(group.label)} key={group.label}>
            {group.items.map(({ path, label, icon: Icon }) => (
              <Tooltip key={path} label={t(label)} side="right">
                <NavLink to={path} end={path === '/'} className="sidebar-link" aria-label={t(label)}><Icon size={20} strokeWidth={1.6} aria-hidden /></NavLink>
              </Tooltip>
            ))}
          </div>
        ))}
      </nav>
      <div className="sidebar-foot">
        <Tooltip label={themeLabel} side="right">
          <button type="button" className="sidebar-link" aria-label={themeLabel} onClick={() => update({ theme: dark ? 'light' : 'dark' })}>
            {dark ? <Sun size={20} strokeWidth={1.6} /> : <Moon size={20} strokeWidth={1.6} />}
          </button>
        </Tooltip>
      </div>
    </aside>
  );
}

const TABS = ['/', '/my-time', '/team', '/timesheets'];
export function TabBar() {
  const { t } = usePreferences();
  const [open, setOpen] = useState(false);
  return (
    <>
      <nav className="tabbar" aria-label={t('nav.main')}>
        {routes.filter((r) => TABS.includes(r.path)).map(({ path, label, icon: Icon }) => (
          <NavLink key={path} to={path} end={path === '/'} className="sidebar-link" aria-label={t(label)}><Icon size={21} strokeWidth={1.6} aria-hidden /></NavLink>
        ))}
        <button type="button" className="sidebar-link" aria-label={t('nav.more')} onClick={() => setOpen(true)}><Ellipsis size={21} strokeWidth={1.6} /></button>
      </nav>
      {open && (
        <Overlay title={t('nav.more')} onClose={() => setOpen(false)}>
          <nav className="more-grid" aria-label={t('nav.more')}>
            {routes.filter((r) => !TABS.includes(r.path)).map(({ path, label, icon: Icon }) => (
              <NavLink key={path} to={path} onClick={() => setOpen(false)}><Icon size={20} strokeWidth={1.6} aria-hidden />{t(label)}</NavLink>
            ))}
          </nav>
        </Overlay>
      )}
    </>
  );
}
