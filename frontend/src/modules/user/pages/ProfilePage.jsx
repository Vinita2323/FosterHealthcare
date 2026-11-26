import React, { useState } from 'react';
import { useHealth } from '../context/HealthContext';
import { UserAvatar } from '../../../components/common/UserAvatar';
import { useBodyScrollLock } from '../../../hooks/useBodyScrollLock';
import { Link } from 'react-router';
import { USER_PATHS } from '../paths';
import { formatOrderDay } from '../utils/orders';

export const ProfilePage = () => {
  const { user, family, selectedPatient, setSelectedPatient, setIsSosModalOpen, showToast, logout, orders } = useHealth();
  const [showQrCode, setShowQrCode] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  useBodyScrollLock(showLogoutConfirm);

  const abhaAddress = `${user.email.split('@')[0]}@abdm`;

  const vitals = [
    { label: 'Heart rate', value: `${user.vitals.restingBpm}`, unit: 'bpm', icon: 'favorite', tone: 'text-red-500 bg-red-500/10', fill: true },
    { label: 'Blood pressure', value: user.vitals.bp.replace(' mmHg', ''), unit: 'mmHg', icon: 'monitor_heart', tone: 'text-sky-600 bg-sky-500/10' },
    { label: 'SpO₂', value: user.vitals.spo2, unit: '', icon: 'air', tone: 'text-emerald-600 bg-emerald-500/10' },
    { label: 'Sleep', value: user.vitals.sleep, unit: '', icon: 'bedtime', tone: 'text-indigo-600 bg-indigo-500/10' }
  ];

  const cardClass = 'bg-surface-container-lowest rounded-2xl border border-surface-container';
  const sectionTitle = 'text-[15px] lg:text-base font-bold text-on-surface';

  return (
    <div className="flex flex-col w-full px-4 pt-4 pb-28 lg:px-0 lg:pt-8 lg:pb-0">
      {/* Desktop heading (mobile header already shows "My Profile") */}
      <div className="hidden lg:block mb-6">
        <h1 className="text-[34px] leading-tight font-bold text-on-surface">My Profile</h1>
        <p className="text-[15px] text-on-surface-variant mt-1">Your details, health ID, vitals and family members</p>
      </div>

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-12 lg:gap-8 lg:items-start">
        {/* ---------- Left column ---------- */}
        <div className="flex flex-col gap-4 lg:col-span-5 lg:sticky lg:top-24">
          {/* User */}
          <section className={`${cardClass} p-3.5 flex items-center gap-3`}>
            <div className="relative shrink-0">
              <UserAvatar user={user} className="w-14 h-14 text-lg ring-2 ring-primary/15" />
              <span
                className="material-symbols-outlined absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-primary text-on-primary flex items-center justify-center text-[13px] ring-2 ring-surface-container-lowest"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                verified
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-[16px] font-bold text-on-surface truncate">{user.name}</h2>
              <p className="text-[12px] text-on-surface-variant truncate">{user.phone}</p>
              <p className="text-[12px] text-on-surface-variant truncate">{user.email}</p>
            </div>
            <button
              type="button"
              aria-label="Edit profile"
              onClick={() => showToast('Profile editing is coming soon')}
              className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]">edit</span>
            </button>
          </section>

          {/* ABHA health ID */}
          <section className="rounded-2xl bg-gradient-to-br from-[#004e49] via-[#006861] to-[#003834] text-white p-3.5 lg:p-4 relative overflow-hidden">
            <div className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-white/5 pointer-events-none" />
            <div className="relative flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="material-symbols-outlined text-[18px] text-primary-fixed" style={{ fontVariationSettings: "'FILL' 1" }}>
                  health_and_safety
                </span>
                <span className="text-[12px] font-semibold uppercase tracking-wide truncate">ABHA Health ID</span>
              </div>
              <button
                type="button"
                onClick={() => setShowQrCode(!showQrCode)}
                className="h-7 px-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-semibold flex items-center gap-1 transition-colors shrink-0"
              >
                <span className="material-symbols-outlined text-[14px]">{showQrCode ? 'badge' : 'qr_code_2'}</span>
                {showQrCode ? 'Details' : 'QR'}
              </button>
            </div>

            {showQrCode ? (
              <div className="relative flex items-center gap-3 mt-3">
                <div className="w-20 h-20 bg-white p-1.5 rounded-lg shrink-0">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`ABHA:${user.abhaId}`)}`}
                    alt="ABHA QR code"
                    className="w-full h-full object-contain"
                  />
                </div>
                <p className="text-[12px] text-white/80">Show this QR at the hospital for one-tap check-in.</p>
              </div>
            ) : (
              <div className="relative mt-2">
                <p className="text-[19px] font-mono font-bold tracking-wider">{user.abhaId}</p>
                <p className="text-[12px] text-white/75 truncate">{abhaAddress}</p>
              </div>
            )}

            <div className="relative flex items-center justify-between mt-3 pt-2.5 border-t border-white/15 text-[11px]">
              <span className="flex items-center gap-1 text-white/80">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-300" />
                Active & linked
              </span>
              <button
                type="button"
                onClick={() => showToast('ABHA card downloaded')}
                className="flex items-center gap-0.5 font-semibold text-primary-fixed hover:underline"
              >
                <span className="material-symbols-outlined text-[14px]">download</span>
                Download
              </button>
            </div>
          </section>
        </div>

        {/* ---------- Right column ---------- */}
        <div className="flex flex-col gap-4 lg:col-span-7">
          {/* My orders — opens its own page */}
          <Link
            to={USER_PATHS.orders}
            className={`${cardClass} px-3 py-3 flex items-center gap-3 hover:shadow-md transition-shadow`}
          >
            <span className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">package_2</span>
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[15px] font-semibold text-on-surface">My orders</span>
              <span className="block text-[12px] text-on-surface-variant truncate">
                {orders.length === 0
                  ? 'No orders yet'
                  : `${orders.length} ${orders.length === 1 ? 'order' : 'orders'} · last on ${formatOrderDay(orders[0].placedAt)}`}
              </span>
            </span>
            <span className="material-symbols-outlined text-[20px] text-outline shrink-0">chevron_right</span>
          </Link>

          {/* Vitals */}
          <section>
            <div className="flex items-baseline justify-between gap-2 mb-2">
              <h2 className={sectionTitle}>Vitals</h2>
              <span className="text-[11px] text-on-surface-variant truncate">
                {user.vitals.source} · {user.vitals.syncedAt}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2 lg:gap-3">
              {vitals.map((v) => (
                <div key={v.label} className={`${cardClass} p-2 lg:p-3 flex flex-col items-center text-center`}>
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${v.tone}`}>
                    <span
                      className="material-symbols-outlined text-[16px]"
                      style={v.fill ? { fontVariationSettings: "'FILL' 1" } : undefined}
                    >
                      {v.icon}
                    </span>
                  </span>
                  <p className="text-[14px] lg:text-[16px] font-bold text-on-surface mt-1 leading-tight whitespace-nowrap">{v.value}</p>
                  <p className="text-[10px] lg:text-[11px] text-on-surface-variant leading-tight">{v.unit || v.label}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Insurance */}
          <section className={`${cardClass} p-3 flex items-center gap-3`}>
            <span className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">health_and_safety</span>
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[14px] font-semibold text-on-surface truncate">{user.insurance.provider}</p>
              <p className="text-[12px] text-on-surface-variant truncate">
                {user.insurance.coverAmount} cover · {user.insurance.policyNumber}
              </p>
            </div>
            <button
              type="button"
              onClick={() => showToast('Connecting to TPA Cashless Helpdesk...')}
              className="h-8 px-3 rounded-lg border border-primary text-primary text-[12px] font-semibold shrink-0 hover:bg-primary hover:text-on-primary transition-colors"
            >
              Claim
            </button>
          </section>

          {/* Family */}
          <section>
            <div className="flex items-center justify-between gap-2 mb-2">
              <h2 className={sectionTitle}>Family members</h2>
              <button
                type="button"
                onClick={() => showToast('Add family member is coming soon')}
                className="text-[13px] font-semibold text-primary flex items-center gap-0.5 hover:underline"
              >
                <span className="material-symbols-outlined text-[16px]">add</span>
                Add
              </button>
            </div>
            <ul className={`${cardClass} divide-y divide-surface-container overflow-hidden`}>
              {family.map((mem) => {
                const active = selectedPatient.id === mem.id;
                return (
                  <li key={mem.id}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setSelectedPatient(mem);
                        showToast(`Booking for ${mem.relation === 'Self' ? 'yourself' : mem.name}`);
                      }}
                      className={`w-full px-3 py-2.5 flex items-center gap-3 text-left transition-colors ${
                        active ? 'bg-primary/5' : 'hover:bg-surface-container-low'
                      }`}
                    >
                      <span className="w-8 h-8 rounded-full bg-surface-container text-[11px] font-bold text-on-surface flex items-center justify-center shrink-0">
                        {mem.initials}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-[14px] font-medium text-on-surface truncate">
                          {mem.relation === 'Self' ? `${user.name} (You)` : mem.name}
                        </span>
                        <span className="block text-[12px] text-on-surface-variant">
                          {mem.relation} · {mem.age} yrs · {mem.gender}
                        </span>
                      </span>
                      {active ? (
                        <span className="material-symbols-outlined text-[20px] text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>
                          check_circle
                        </span>
                      ) : (
                        <span className="material-symbols-outlined text-[20px] text-outline-variant">radio_button_unchecked</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="text-[11px] text-on-surface-variant mt-1.5 px-1">
              The selected member is used for new bookings.
            </p>
          </section>

          {/* Account actions */}
          <ul className={`${cardClass} divide-y divide-surface-container overflow-hidden`}>
            <li>
              <button
                type="button"
                onClick={() => setIsSosModalOpen(true)}
                className="w-full h-12 px-3 flex items-center gap-3 text-left hover:bg-error-container/40 transition-colors"
              >
                <span className="material-symbols-outlined text-[20px] text-error" style={{ fontVariationSettings: "'FILL' 1" }}>
                  e911_emergency
                </span>
                <span className="flex-1 text-[14px] font-semibold text-error">Emergency SOS</span>
                <span className="material-symbols-outlined text-[20px] text-outline-variant">chevron_right</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(true)}
                className="w-full h-12 px-3 flex items-center gap-3 text-left hover:bg-surface-container-low transition-colors"
              >
                <span className="material-symbols-outlined text-[20px] text-on-surface-variant">logout</span>
                <span className="flex-1 text-[14px] font-semibold text-on-surface">Log Out</span>
                <span className="material-symbols-outlined text-[20px] text-outline-variant">chevron_right</span>
              </button>
            </li>
          </ul>
        </div>
      </div>

      {showLogoutConfirm && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowLogoutConfirm(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-surface-container-lowest rounded-t-3xl sm:rounded-3xl p-6 pb-safe sm:pb-6 shadow-2xl flex flex-col items-center gap-3 text-center"
          >
            <div className="w-14 h-14 rounded-full bg-error-container text-error flex items-center justify-center">
              <span className="material-symbols-outlined text-[28px]">logout</span>
            </div>
            <h3 id="logout-title" className="font-headline-sm text-headline-sm font-bold text-on-surface">
              Log out of CuraHealth?
            </h3>
            <p className="text-sm text-on-surface-variant">
              You'll need to log in again to see your bookings, reports and health records.
            </p>
            <div className="w-full grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="h-11 rounded-full bg-surface-container text-on-surface font-semibold text-sm hover:bg-surface-container-high transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={logout}
                className="h-11 rounded-full bg-error text-on-error font-bold text-sm hover:opacity-90 transition-opacity"
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
