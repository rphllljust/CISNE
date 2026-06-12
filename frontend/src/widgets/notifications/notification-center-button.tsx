import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, CheckCheck, ChevronDown, ExternalLink, Loader2, Settings2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth/model';
import {
  markAllNotificationsAsRead,
  markNotificationAsRead,
  useNotifications,
  useUnreadNotificationCount
} from '@/features/notifications/api/notifications.api';
import { appRoutes } from '@/shared/constants/routes';
import { formatDateTime } from '@/shared/lib/date';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';

interface NotificationCenterButtonProps {
  className?: string;
}

const priorityClass: Record<string, string> = {
  LOW: 'priority-low',
  MEDIUM: 'priority-medium',
  HIGH: 'priority-high',
  CRITICAL: 'priority-critical'
};

const severityLabel: Record<string, string> = {
  INFO: 'Informativa',
  ATTENTION: 'Atencao',
  ALERT: 'Alerta',
  CRITICAL: 'Critica'
};

function getNotificationAccent(status: string): string {
  if (status === 'READ') {
    return 'notification-state-read';
  }
  if (status === 'ARCHIVED') {
    return 'notification-state-archived';
  }
  if (status === 'RESOLVED') {
    return 'notification-state-resolved';
  }
  return 'notification-state-unread';
}

export function NotificationCenterButton({ className }: NotificationCenterButtonProps): React.JSX.Element {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const hasPermission = useAuthStore((state) => state.hasPermission);
  const canManage = hasPermission('notifications:manage');

  const unreadCountQuery = useUnreadNotificationCount();
  const notificationsQuery = useNotifications({ page: 1, limit: 5, sort: 'createdAt:desc' });

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = unreadCountQuery.data?.unreadCount ?? 0;
  const items = useMemo(() => notificationsQuery.data?.items ?? [], [notificationsQuery.data?.items]);

  const refreshNotifications = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['notifications'] }),
      unreadCountQuery.refetch(),
      notificationsQuery.refetch()
    ]);
  };

  return (
    <div className={cn('notification-center', className)} ref={ref}>
      <button
        type="button"
        className={cn('notification-center-trigger', open && 'notification-center-trigger-open')}
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label="Abrir centro de notificacoes"
      >
        <Bell size={17} />
        {unreadCount > 0 ? <span className="notification-center-badge">{unreadCount > 99 ? '99+' : unreadCount}</span> : null}
        <ChevronDown size={14} className={cn('notification-center-chevron', open && 'notification-center-chevron-open')} />
      </button>

      {open ? (
        <div className="notification-center-panel">
          <div className="notification-center-header">
            <div>
              <p className="notification-center-title">Centro de Notificacoes</p>
              <p className="notification-center-subtitle">Atualizacoes operacionais em tempo real</p>
            </div>
            <div className="notification-center-actions">
              {canManage ? (
                <Link to={appRoutes.settings} className="notification-center-link">
                  <Settings2 size={14} />
                  Config
                </Link>
              ) : null}
              <Button
                size="sm"
                variant="secondary"
                onClick={() => void markAllNotificationsAsRead().then(refreshNotifications)}
                disabled={unreadCount === 0}
              >
                <CheckCheck size={14} />
                Ler todas
              </Button>
            </div>
          </div>

          <div className="notification-center-list">
            {notificationsQuery.isLoading ? (
              <div className="notification-center-loading">
                <Loader2 size={16} className="spin" />
                Carregando notificacoes
              </div>
            ) : items.length === 0 ? (
              <div className="notification-center-empty">
                <Bell size={18} />
                <p>Nenhuma notificacao recente.</p>
              </div>
            ) : (
              items.map((item) => {
                const isUnread = item.status === 'UNREAD' || item.status === 'ACTION_PENDING';
                return (
                  <article key={item.id} className={cn('notification-center-item', getNotificationAccent(item.status))}>
                    <div className={cn('notification-center-dot', priorityClass[item.priority] ?? 'priority-medium')} />
                    <div className="notification-center-content">
                      <div className="notification-center-row">
                        <strong className="notification-center-item-title">{item.title}</strong>
                        <span className={cn('priority-badge', priorityClass[item.priority] ?? 'priority-medium')}>
                          {item.priority}
                        </span>
                      </div>
                      <p className="notification-center-message">{item.message}</p>
                      <div className="notification-center-meta">
                        <span>{item.module ?? 'Sistema'}</span>
                        <span>{severityLabel[item.severity] ?? item.severity}</span>
                        <span>{formatDateTime(item.createdAt)}</span>
                      </div>
                    </div>
                    <div className="notification-center-item-actions">
                      {isUnread ? (
                        <Button size="sm" variant="secondary" onClick={() => void markNotificationAsRead(item.id).then(refreshNotifications)}>
                          Marcar lida
                        </Button>
                      ) : null}
                      {item.actionUrl ? (
                        <a className="notification-center-link" href={item.actionUrl}>
                          <ExternalLink size={14} />
                          Abrir
                        </a>
                      ) : null}
                    </div>
                  </article>
                );
              })
            )}
          </div>

          <div className="notification-center-footer">
            <Link to={appRoutes.notifications} className="notification-center-footer-link">
              Ver todas as notificacoes
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
