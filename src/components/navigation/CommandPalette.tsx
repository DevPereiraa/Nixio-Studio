import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { FolderKanban } from 'lucide-react';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { matches } from '@/utils/misc';
import { SearchInput } from '../forms/fields';
import { Avatar } from '../ui/Avatar';
import { Overlay } from '../ui/Overlay';
import { EmptyState } from '../ui/States';
import { routes } from './routes';

interface Result { id: string; group: string; title: string; detail?: string; icon: ReactNode; to: string }

export function CommandPalette({ onClose }: { onClose: () => void }) {
  const { t, tx } = usePreferences();
  const { data } = useWorkspace();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const all: Result[] = [
    ...routes.map((r) => ({ id: r.path, group: t('nav.searchPages'), title: t(r.label), icon: <r.icon size={18} strokeWidth={1.6} />, to: r.path })),
    ...data.employees.map((e) => ({ id: e.id, group: t('nav.searchPeople'), title: e.name, detail: tx(e.role), icon: <Avatar name={e.name} size={32} />, to: `/team/${e.id}` })),
    ...data.projects.map((p) => ({ id: p.id, group: t('nav.projects'), title: tx(p.name), detail: t(`projectStatus.${p.status}`), icon: <FolderKanban size={18} strokeWidth={1.6} />, to: `/projects/${p.id}` })),
  ];
  const results = query.trim() ? all.filter((r) => matches(`${r.title} ${r.detail ?? ''}`, query)).slice(0, 12) : all.slice(0, routes.length);
  const go = (result?: Result) => { if (result) { onClose(); navigate(result.to); } };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown') { event.preventDefault(); setActive((i) => Math.min(results.length - 1, i + 1)); }
    if (event.key === 'ArrowUp') { event.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    if (event.key === 'Enter' && (event.target as HTMLElement).tagName === 'INPUT') { event.preventDefault(); go(results[active]); }
  };
  return (
    <Overlay title={t('nav.searchTitle')} onClose={onClose}>
      <div className="palette" onKeyDown={onKey} style={{ minHeight: 380 }}>
        <SearchInput value={query} onChange={(v) => { setQuery(v); setActive(0); }} placeholder={t('nav.searchPlaceholder')} />
        {results.map((r, i) => (
          <div key={r.id}>
            {(i === 0 || results[i - 1].group !== r.group) && <p className="palette-group">{r.group}</p>}
            <button type="button" className="palette-item" data-active={i === active || undefined} onPointerMove={() => setActive(i)} onClick={() => go(r)}>
              {r.icon}<span className="stack grow" style={{ gap: 0 }}><span className="truncate">{r.title}</span>{r.detail && <span className="muted truncate">{r.detail}</span>}</span>
            </button>
          </div>
        ))}
        {!results.length && <EmptyState title={t('nav.searchEmpty', { q: query })} body={t('nav.searchEmptyBody')} />}
      </div>
    </Overlay>
  );
}
