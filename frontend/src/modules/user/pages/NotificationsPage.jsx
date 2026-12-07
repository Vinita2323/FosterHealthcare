import React, { useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../context/contexts';
import { refreshBookingData, useNotifications } from '../hooks/queries';
import { notificationsApi } from '../services/api';
import { ErrorState, LoadingState } from '../components/feedback/StatusViews';
import { PageShell, TextButton } from '../components/common/PageShell';
import { USER_PATHS } from '../paths';

const dayHeading = (iso) => {
  const d = new Date(iso);
  const a = new Date(); a.setHours(0, 0, 0, 0);
  const b = new Date(d); b.setHours(0, 0, 0, 0);
  const diff = Math.round((a - b) / 86400000);
  return diff === 0 ? 'Today' : diff === 1 ? 'Yesterday' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
};

const ICONS = { appointments: 'event', orders: 'shopping_bag', labs: 'biotech', payments: 'payments', reminders: 'alarm' };

export const NotificationsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data, error, isLoading, reload } = useNotifications();

  useEffect(() => { reload(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const groups = useMemo(() => {
    const map = new Map();
    (data ?? []).forEach((n) => {
      const key = dayHeading(n.at);
      map.set(key, [...(map.get(key) ?? []), n]);
    });
    return [...map.entries()];
  }, [data]);

  const open = async (n) => {
    if (!n.read) { await notificationsApi.markRead(n.id); refreshBookingData(user.id); }
    if (n.link) navigate(n.link);
  };
  const unread = (data ?? []).filter((n) => !n.read).length;

  return (
    <PageShell
      title="Notifications"
      back={{ to: USER_PATHS.home, label: 'Home' }}
    >
      <div className="flex items-center justify-between mb-3">
        <p className="text-[13px] text-on-surface-variant">{!data ? ' ' : unread ? `${unread} unread` : 'You are all caught up'}</p>
        <div className="flex items-center gap-3">
          <Link to={USER_PATHS.settingsNotifications} className="text-[13px] font-semibold text-primary hover:underline">Settings</Link>
          {unread > 0 && <TextButton icon="done_all" onClick={async () => { await notificationsApi.markAllRead(); refreshBookingData(user.id); }}>Mark all read</TextButton>}
        </div>
      </div>
      {error && !data ? <ErrorState error={error} onRetry={reload} title="Couldn't load notifications" />
        : isLoading ? <LoadingState label="Loading notifications…" />
          : groups.length === 0 ? (
            <div className="py-12 text-center bg-surface-container-lowest rounded-2xl border border-surface-container">
              <span className="material-symbols-outlined text-[36px] text-outline">notifications_off</span>
              <p className="text-[15px] font-semibold mt-2">No notifications yet</p>
              <p className="text-[13px] text-on-surface-variant">Booking confirmations and reminders will appear here.</p>
            </div>
          ) : groups.map(([heading, items]) => (
            <section key={heading} className="mb-4">
              <h2 className="text-[12px] uppercase tracking-wide font-bold text-on-surface-variant mb-2">{heading}</h2>
              <ul className="flex flex-col gap-2">
                {items.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => open(n)}
                      className={`w-full text-left p-3 rounded-xl border flex gap-3 ${n.read ? 'bg-surface-container-lowest border-surface-container' : 'bg-primary/5 border-primary/30'}`}
                    >
                      <span className="material-symbols-outlined text-primary mt-0.5">{ICONS[n.category] ?? 'notifications'}</span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className={`text-[14px] truncate ${n.read ? 'font-medium' : 'font-bold'}`}>{n.title}</span>
                          {!n.read && <span className="w-2 h-2 rounded-full bg-primary shrink-0" aria-label="Unread" />}
                        </span>
                        <span className="block text-[13px] text-on-surface-variant break-words">{n.body}</span>
                        <span className="block text-[11px] text-outline mt-0.5">{new Date(n.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
    </PageShell>
  );
};
