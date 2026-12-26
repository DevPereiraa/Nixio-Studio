import { useState } from 'react';
import { Check, X } from 'lucide-react';
import type { ApprovalRequest } from '@/types';
import { useFeedback } from '@/contexts/FeedbackContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useFormat } from '@/hooks/useFormat';
import { RejectDialog } from '../modals/RejectDialog';
import { Avatar } from '../ui/Avatar';
import { Button, IconButton } from '../ui/Button';
import { DecisionBadge } from '../ui/StatusBadge';

/** One approval request; compact on the dashboard, full in the requests list. */
export function RequestRow({ request, compact }: { request: ApprovalRequest; compact?: boolean }) {
  const { t, tx } = usePreferences();
  const { view, actions } = useWorkspace();
  const { toast } = useFeedback();
  const f = useFormat();
  const [rejecting, setRejecting] = useState(false);
  const employee = view.employee(request.employeeId);
  if (!employee) return null;
  const detail = request.kind === 'adjustment'
    ? `${f.date(request.date!, 'short')}, ${f.time(request.in)} – ${f.time(request.out)}`
    : request.kind === 'overtime'
      ? `${f.date(request.date!, 'short')}, ${f.duration(request.minutes)}`
      : `${t(`leaveKind.${request.leaveKind!}`)}, ${request.from === request.to ? f.date(request.from!, 'short') : f.range(request.from!, request.to!)}`;
  const approve = () => { actions.decideRequest(request.id, 'approved'); toast(t('timesheets.requestApproved'), `${employee.name} · ${t(`requestKind.${request.kind}`)}`); };
  const pending = request.status === 'pending';
  return (
    <li className={`request${compact ? ' is-compact' : ''}`}>
      <Avatar name={employee.name} size={compact ? 36 : 42} />
      <div className="stack grow" style={{ gap: 1 }}>
        <span className="truncate person-name">{employee.name}</span>
        <span className="person-detail">{t(`requestKind.${request.kind}`)} · {detail}</span>
        {!compact && <p className="request-reason">{tx(request.reason)}</p>}
        {!compact && <span className="person-detail">{f.dateTime(request.createdAt)}{request.decisionNote && ` — ${tx(request.decisionNote)}`}</span>}
      </div>
      {!pending ? <DecisionBadge status={request.status} /> : compact ? (
        <span className="row" style={{ gap: 6 }}>
          <IconButton icon={X} size="sm" variant="filled" label={t('common.reject')} onClick={() => setRejecting(true)} />
          <IconButton icon={Check} size="sm" variant="filled" className="is-ink" label={t('common.approve')} onClick={approve} />
        </span>
      ) : (
        <span className="row request-actions">
          <Button size="sm" onClick={() => setRejecting(true)}>{t('common.reject')}</Button>
          <Button size="sm" variant="primary" onClick={approve}>{t('common.approve')}</Button>
        </span>
      )}
      {rejecting && <RejectDialog subject={`${employee.name} · ${t(`requestKind.${request.kind}`)}`} onClose={() => setRejecting(false)}
        onReject={(note) => { actions.decideRequest(request.id, 'rejected', note); toast(t('timesheets.requestRejected'), employee.name, 'info'); }} />}
    </li>
  );
}
