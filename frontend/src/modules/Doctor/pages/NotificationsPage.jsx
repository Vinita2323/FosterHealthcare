import React from 'react';
import { useDoctor } from '../context/DoctorContext';
import { fmtDateTime } from '../utils/time';
import { Btn, Card, Empty, Icon, PageHead } from '../components/ui';

export const NotificationsPage = () => {
  const { notifications, markRead, markAllRead } = useDoctor();
  const unread = notifications.filter((n) => !n.read).length;
  return (
    <div className="max-w-2xl">
      <PageHead title="Notifications" sub={unread ? `${unread} unread` : 'You are all caught up'} action={unread > 0 && <Btn size="sm" variant="soft" icon="done_all" onClick={markAllRead}>Mark all read</Btn>} />
      {notifications.length === 0 ? <Card><Empty icon="notifications_off" title="No notifications yet" hint="Bookings, cancellations and reminders will show up here." /></Card> : (
        <ul className="grid gap-2">{notifications.map((n) => (
          <li key={n.id}><button type="button" onClick={() => markRead(n.id)} className={`w-full text-left flex gap-3 rounded-lg p-3 ring-1 transition ${n.read ? 'bg-white/70 ring-slate-200' : 'bg-white ring-brand-300'}`}>
            <span className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${n.read ? 'bg-slate-100 text-slate-400' : 'bg-brand-100 text-brand-600'}`}><Icon name={n.icon} className="text-[22px]" /></span>
            <span className="min-w-0 flex-1"><span className="flex items-center gap-2"><span className="text-[13.5px] font-bold text-slate-900 truncate">{n.title}</span>{!n.read && <span className="w-2 h-2 rounded-full bg-brand-500 shrink-0" aria-label="Unread" />}</span><span className="block text-[12.5px] text-slate-600 break-words">{n.body}</span><span className="block text-[11px] text-slate-400 mt-0.5">{fmtDateTime(n.at)}</span></span>
          </button></li>))}</ul>
      )}
    </div>
  );
};
