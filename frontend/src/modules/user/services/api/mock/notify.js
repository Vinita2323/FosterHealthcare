import { userTable, newId } from './db';
import { nowIso } from './accounts';

/** Adds an in-app notification, unless the user switched that category off. */
export const notify = (userId, { category = 'appointments', title, body, link = null }) => {
  const t = userTable(userId);
  const prefs = t.get('notificationPrefs', {});
  if (prefs[category] && prefs[category].inApp === false) return;
  t.set('notifications', [
    { id: newId('ntf'), category, title, body, link, at: nowIso(), read: false },
    ...t.get('notifications', [])
  ].slice(0, 200));
};
