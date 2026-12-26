import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, Moon, Search, Settings2, SlidersHorizontal, Sun, UserRound } from 'lucide-react';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { LANGS, type MessageKey } from '@/i18n';
import { useFormat } from '@/hooks/useFormat';
import { Avatar, Person } from '../ui/Avatar';
import { Button, IconButton } from '../ui/Button';
import { Menu } from '../ui/Menu';
import { Popover } from '../ui/Popover';
import { EmptyState } from '../ui/States';
import { StatusMark } from '../ui/StatusBadge';
import { CommandPalette } from './CommandPalette';
import { Logo } from './Logo';
import { routes } from './routes';

export function Topbar() {
  const { t, tx, prefs, update, resolvedTheme } = usePreferences();
  const { view, data } = useWorkspace();
  const navigate = useNavigate();
  const [searching, setSearching] = useState(false);
  const dark = resolvedTheme === 'dark';

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setSearching(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="topbar">
      <Link to="/" className="mobile-brand" aria-label="Nixio"><Logo /></Link>
      <Breadcrumbs />
      <button type="button" className="topbar-search" onClick={() => setSearching(true)} aria-label={t('nav.searchTitle')}>
        <Search size={16} strokeWidth={1.75} aria-hidden /><span>{t('common.search')}</span><kbd>Ctrl K</kbd>
      </button>
      <Menu label={t('nav.language')}
        items={LANGS.map((l) => ({ label: l.label, hint: l.code.toUpperCase(), selected: l.code === prefs.language, onSelect: () => update({ language: l.code }) }))}
        trigger={(props) => <button type="button" className="lang-btn" aria-label={`${t('nav.language')}: ${prefs.language.toUpperCase()}`} {...props}>{prefs.language.toUpperCase()}<ChevronDown size={14} aria-hidden /></button>} />
      <IconButton className="topbar-theme" icon={dark ? Sun : Moon} label={t(dark ? 'nav.toLight' : 'nav.toDark')} onClick={() => update({ theme: dark ? 'light' : 'dark' })} />
      <Notifications />
      <Menu label={t('nav.profileMenu')}
        header={<div className="menu-profile">{data.organization.logo && <img src={data.organization.logo} alt="" />}<Person name={view.me.name} detail={tx(view.me.role)} size={40} /></div>}
        items={[
          { label: t('nav.myProfile'), icon: UserRound, onSelect: () => navigate(`/team/${view.me.id}`) },
          { label: t('nav.preferences'), icon: SlidersHorizontal, onSelect: () => navigate('/settings?section=preferences') },
          { label: t('nav.settings'), icon: Settings2, onSelect: () => navigate('/settings') },
        ]}
        trigger={(props) => <button type="button" className="profile-btn" aria-label={t('nav.profileMenu')} {...props}><Avatar name={view.me.name} size={40} /></button>} />
      {searching && <CommandPalette onClose={() => setSearching(false)} />}
    </div>
  );
}

function Breadcrumbs() {
  const { t, tx } = usePreferences();
  const { view, data } = useWorkspace();
  const [, section, id] = useLocation().pathname.split('/');
  const route = routes.find((r) => r.path === `/${section}`);
  const leaf = id ? (section === 'team' ? view.employee(id)?.name : tx(view.project(id)?.name)) : undefined;
  return (
    <nav className="crumbs" aria-label={t('nav.breadcrumbs')}>
      <ol className="crumbs">
        <li><Link to="/">{data.organization.name}</Link></li>
        {route && <li>{leaf ? <Link to={route.path}>{t(route.label)}</Link> : <span aria-current="page">{t(route.label)}</span>}</li>}
        {leaf && <li><span aria-current="page" className="truncate">{leaf}</span></li>}
      </ol>
    </nav>
  );
}

function Notifications() {
  const { t, tx } = usePreferences();
  const { data, actions } = useWorkspace();
  const f = useFormat();
  const navigate = useNavigate();
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const unread = data.notifications.filter((n) => !n.read).length;
  return (
    <>
      <IconButton ref={anchor} icon={Bell} badge={unread > 0} aria-expanded={open} label={unread ? `${t('nav.notifications')}: ${t('nav.unread', { n: unread })}` : t('nav.notifications')} onClick={() => setOpen(!open)} />
      <Popover anchor={anchor} open={open} onClose={() => setOpen(false)} align="end" className="notif">
        <div className="row between notif-head">
          <h2>{t('nav.notifications')}</h2>
          <span className="muted">{unread ? t('nav.unread', { n: unread }) : t('nav.allRead')}</span>
        </div>
        {data.notifications.length ? (
          <>
            <div className="notif-list">
              {data.notifications.map((n) => (
                <button key={n.id} type="button" className={`notif-item${n.read ? ' is-read' : ''}`} onClick={() => { actions.readNotification(n.id); setOpen(false); navigate(n.link); }}>
                  <StatusMark mark={n.read ? 'ring' : 'solid'} />
                  <span className="stack grow"><span>{t(`notify.${n.message}` as MessageKey, { name: tx(n.target) })}</span><span className="muted">{f.relative(n.at)}</span></span>
                </button>
              ))}
            </div>
            <div className="row between notif-foot">
              <Button variant="ghost" size="sm" disabled={!unread} onClick={actions.readAllNotifications}>{t('nav.markAll')}</Button>
              <Button variant="ghost" size="sm" onClick={actions.clearNotifications}>{t('nav.clearAll')}</Button>
            </div>
          </>
        ) : <EmptyState icon={Bell} title={t('nav.noNotifications')} body={t('nav.noNotificationsBody')} />}
      </Popover>
    </>
  );
}
