import React, { useState } from 'react';
import { useAuth, useUi } from '../../context/contexts';
import { refreshUserData, useNotificationPrefs } from '../../hooks/queries';
import { privacyApi, errorMessage } from '../../services/api';
import { NOTIFICATION_CATEGORIES, NOTIFICATION_CHANNELS } from '../../constants/config';
import { USER_PATHS } from '../../paths';
import { Card, PageShell, PrimaryButton } from '../../components/common/PageShell';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';

const Toggle = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`relative w-10 h-6 rounded-full transition-colors shrink-0 ${checked ? 'bg-primary' : 'bg-outline-variant'}`}
  >
    <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4' : ''}`} />
  </button>
);

/** /user/settings/notifications — saved now; SMS, email and push are sent once those services are connected. */
export const NotificationSettingsPage = () => {
  const { user } = useAuth();
  const { showToast } = useUi();
  const { data: saved, error, isLoading, reload } = useNotificationPrefs();
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [pushMessage, setPushMessage] = useState('');

  if (isLoading) return <LoadingState label="Loading preferences…" />;
  if (error && !saved) {
    return (
      <PageShell title="Notification settings">
        <ErrorState error={error} onRetry={reload} title="Couldn't load your preferences" />
      </PageShell>
    );
  }

  const prefs = draft ?? saved;
  const dirty = draft !== null && JSON.stringify(draft) !== JSON.stringify(saved);

  const toggle = async (category, channel, value) => {
    // The browser's push permission is asked for only when push is switched on.
    if (channel === 'push' && value) {
      if (typeof Notification === 'undefined') {
        setPushMessage('This browser does not support push notifications.');
        return;
      }
      if (Notification.permission === 'default') {
        const result = await Notification.requestPermission();
        if (result !== 'granted') {
          setPushMessage('Push is off because the browser permission was not granted. You can allow it in your browser settings.');
          return;
        }
      } else if (Notification.permission === 'denied') {
        setPushMessage('Push notifications are blocked for this site in your browser settings.');
        return;
      }
      setPushMessage('');
    }
    setDraft({ ...prefs, [category]: { ...prefs[category], [channel]: value } });
  };

  const save = async () => {
    setBusy(true);
    try {
      await privacyApi.saveNotificationPrefs(prefs);
      refreshUserData(user.id, 'notificationPrefs');
      setDraft(null);
      showToast('Notification preferences saved');
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageShell title="Notification settings" subtitle="Choose what you hear about, and how." back={{ to: USER_PATHS.settings, label: 'Settings' }}>
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-[13px] text-amber-900">
          <span className="material-symbols-outlined text-[18px] shrink-0">info</span>
          <span>Your choices are saved. SMS, email and push messages will be sent once those services are connected; for now only in-app notifications are planned.</span>
        </div>

        {NOTIFICATION_CATEGORIES.map((category) => (
          <Card key={category.id}>
            <h2 className="text-[15px] font-bold text-on-surface">{category.label}</h2>
            <p className="text-[12px] text-on-surface-variant mb-2">
              {category.hint}
              {category.id === 'offers' ? ' · Off by default' : ''}
            </p>
            <ul className="divide-y divide-surface-container">
              {NOTIFICATION_CHANNELS.map((channel) => (
                <li key={channel.id} className="flex items-center justify-between py-2.5">
                  <span className="text-[14px] text-on-surface">{channel.label}</span>
                  <Toggle label={`${category.label} by ${channel.label}`} checked={!!prefs[category.id]?.[channel.id]} onChange={(v) => toggle(category.id, channel.id, v)} />
                </li>
              ))}
            </ul>
          </Card>
        ))}

        {pushMessage && <p role="alert" className="text-[13px] text-error">{pushMessage}</p>}

        <div>
          <PrimaryButton onClick={save} loading={busy} disabled={!dirty}>Save preferences</PrimaryButton>
        </div>
      </div>
    </PageShell>
  );
};
