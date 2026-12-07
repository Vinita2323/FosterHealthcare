import React, { useState } from 'react';
import { Link } from 'react-router';
import { useUi } from '../context/contexts';
import { useNow } from '../hooks/useCountdown';
import { DoctorAvatar } from '../components/doctors/DoctorParts';
import { bookingPath, consultationPath, labBookingPath } from '../paths';
import { bucketOf, canJoin, startOf, timeUntil, isUpcoming } from '../utils/appointments';
import { useAppointments, useLabBookings } from '../hooks/queries';
import { useMemberFilter } from '../hooks/useMemberFilter';
import { MemberFilter } from '../components/common/MemberSwitcher';
import { statusLabel } from '../constants/statuses';
import { ErrorState, LoadingState } from '../components/feedback/StatusViews';

/** Small icon + text line used for booking details. */
const Detail = ({ icon, children, className = '' }) => (
  <div className={`flex items-center gap-1.5 min-w-0 text-[12px] text-on-surface-variant ${className}`}>
    <span className="material-symbols-outlined text-outline shrink-0" style={{ fontSize: 15 }}>{icon}</span>
    <span className="truncate">{children}</span>
  </div>
);

const patientLabel = (patient) => (patient.relation === 'Self' ? 'You' : patient.name);

const EmptyState = ({ icon, text, actionLabel, onAction }) => (
  <div className="md:col-span-2 py-12 px-6 text-center bg-white rounded-lg border border-[#cfd8e3]">
    <span className="material-symbols-outlined text-[36px] text-outline">{icon}</span>
    <p className="text-[15px] font-semibold text-on-surface mt-2">{text}</p>
    <button
      type="button"
      onClick={onAction}
      className="mt-3 h-9 px-5 rounded-lg bg-[#0a5fc0] text-white text-[13px] font-semibold hover:bg-[#084f9f] transition-colors"
    >
      {actionLabel}
    </button>
  </div>
);

export const BookingsPage = () => {
  const { goTo } = useUi();
  const now = useNow(20000);
  const [aptTab, setAptTab] = useState('upcoming'); // 'upcoming' | 'completed' | 'cancelled'
  const appointmentsQuery = useAppointments();
  const labBookingsQuery = useLabBookings();
  const [memberFilter, setMemberFilter, filterByMember] = useMemberFilter();
  const allAppointments = filterByMember(appointmentsQuery.data ?? []);
  const tabOf = (a) => (bucketOf(a, now) === 'pending' ? 'upcoming' : bucketOf(a, now));
  const aptCounts = { upcoming: 0, completed: 0, cancelled: 0 };
  allAppointments.forEach((a) => { aptCounts[tabOf(a)] += 1; });
  const appointments = allAppointments
    .filter((a) => tabOf(a) === aptTab)
    .sort((a, b) => (aptTab === 'upcoming' ? startOf(a) - startOf(b) : startOf(b) - startOf(a)));
  const labBookings = filterByMember(labBookingsQuery.data ?? []);
  const [selectedSubTab, setSelectedSubTab] = useState('doctors'); // 'doctors' | 'labs'
  const activeQuery = selectedSubTab === 'doctors' ? appointmentsQuery : labBookingsQuery;

  const tabs = [
    { id: 'doctors', label: 'Doctors', icon: 'stethoscope', count: allAppointments.length },
    { id: 'labs', label: 'Lab Tests', icon: 'biotech', count: labBookings.length }
  ];

  return (
    <div className="flex flex-col w-full px-margin pt-3 pb-28 lg:px-0 lg:pt-8 lg:pb-0">
      {/* Page heading — desktop only (the mobile header already shows "My Bookings") */}
      <div className="hidden lg:block mb-6">
        <h1 className="text-[28px] leading-tight font-bold text-on-surface">My Bookings</h1>
        <p className="text-[14px] text-on-surface-variant mt-1">Track your consultations and lab tests</p>
      </div>

      <div className="mb-2">
        <MemberFilter value={memberFilter} onChange={setMemberFilter} />
      </div>

      {/* Doctors / Lab Tests switch */}
      <div role="tablist" aria-label="Booking type" className="grid grid-cols-2 p-0.5 rounded-lg bg-[#eaf2fd] md:max-w-sm">
        {tabs.map((tab) => {
          const active = selectedSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedSubTab(tab.id)}
              className={`h-9 rounded-md text-[13px] whitespace-nowrap flex items-center justify-center gap-1.5 transition-all ${
                active ? 'bg-white text-[#0a5fc0] font-bold border border-[#cfe0f7]' : 'text-on-surface-variant font-semibold hover:text-on-surface border border-transparent'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">{tab.icon}</span>
              {tab.label}
              <span
                className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] leading-5 font-bold ${
                  active ? 'bg-[#0a5fc0] text-white' : 'bg-white text-on-surface-variant'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {selectedSubTab === 'doctors' && (
        <div role="tablist" aria-label="Appointment status" className="flex gap-1.5 mt-2 overflow-x-auto no-scrollbar">
          {[['upcoming', 'Upcoming'], ['completed', 'Completed'], ['cancelled', 'Cancelled']].map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={aptTab === id} onClick={() => setAptTab(id)}
              className={`h-6 px-2.5 rounded-md text-[11px] border whitespace-nowrap ${aptTab === id ? 'bg-[#eaf2fd] text-[#0a5fc0] font-semibold border-[#0a5fc0]' : 'bg-white text-on-surface-variant font-normal border-[#dde4ec]'}`}>
              {label} ({aptCounts[id]})
            </button>
          ))}
        </div>
      )}

      {/* Booking cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 lg:gap-5 mt-3 lg:mt-6 items-start">
        {activeQuery.error && !activeQuery.data ? (
          <ErrorState error={activeQuery.error} onRetry={activeQuery.reload} title="Couldn't load your bookings" />
        ) : activeQuery.isLoading ? (
          <LoadingState label="Loading your bookings…" />
        ) : selectedSubTab === 'doctors' ? (
          appointments.length === 0 ? (
            <EmptyState
              icon="event_busy"
              text={aptTab === 'upcoming' ? 'No upcoming consultations' : aptTab === 'completed' ? 'No completed consultations yet' : 'No cancelled consultations'}
              actionLabel="Find a Doctor"
              onAction={() => goTo('doctors')}
            />
          ) : (
            appointments.map((apt) => {
              const joinable = canJoin(apt, now);
              const modeIcon = apt.mode === 'video' ? 'videocam' : apt.mode === 'audio' ? 'call' : 'apartment';
              return (
                <article
                  key={apt.id}
                  className="bg-white rounded-lg p-3 border border-[#cfd8e3] flex flex-col gap-2"
                >
                  {/* Doctor */}
                  <div className="flex items-center gap-3">
                    <DoctorAvatar doctor={apt.doctor} size={40} className="!rounded-full" />
                    <div className="flex-1 min-w-0">
                      <h3 className="text-[14px] font-bold text-on-surface truncate">{apt.doctor.name}</h3>
                      <p className="text-[12px] text-on-surface-variant truncate">
                        {apt.doctor.specialty} · {apt.doctor.hospital}
                      </p>
                    </div>
                  </div>

                  {/* Status */}
                  <div className="flex items-center gap-1.5 self-start max-w-full px-2 py-0.5 rounded-md bg-[#eaf2fd] text-[#0a5fc0] text-[11px] font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0a5fc0] shrink-0" />
                    <span className="truncate">{statusLabel('appointment', apt.status)}{isUpcoming(apt, now) ? ` · ${timeUntil(apt, now)}` : ''}</span>
                  </div>

                  {/* Details */}
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                    <Detail icon={modeIcon}>{apt.type}</Detail>
                    <Detail icon="person">Patient: {patientLabel(apt.patient)}</Detail>
                    <Detail icon="payments">
                      {apt.sponsored ? 'Free (sponsored)' : `₹${apt.fee} · ${apt.paymentStatus ? statusLabel('payment', apt.paymentStatus) : 'not paid'}`}
                    </Detail>
                  </div>

                  {/* Actions */}
                  <div className={`grid gap-2 pt-0.5 ${joinable ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    <Link
                      to={bookingPath(apt.id)}
                      className="h-9 rounded-lg bg-[#eaf2fd] text-[#0a5fc0] text-[13px] font-semibold whitespace-nowrap flex items-center justify-center hover:bg-[#dbe9fb] transition-colors"
                    >
                      {apt.status === 'pending_payment' ? 'Complete payment' : apt.status === 'completed' ? 'View summary' : 'View details'}
                    </Link>
                    {joinable && (
                      <Link
                        to={consultationPath(apt.id)}
                        className="h-9 rounded-lg bg-[#0a5fc0] text-white text-[13px] font-semibold whitespace-nowrap flex items-center justify-center gap-1.5 hover:bg-[#084f9f] transition-colors"
                      >
                        <span className="material-symbols-outlined text-[18px]">{modeIcon}</span>
                        Join
                      </Link>
                    )}
                  </div>
                </article>
              );
            })
          )
        ) : labBookings.length === 0 ? (
          <EmptyState
            icon="science"
            text="No lab tests booked"
            actionLabel="Book a Lab Test"
            onAction={() => goTo('labs')}
          />
        ) : (
          labBookings.map((b) => (
            <article
              key={b.id}
              className="bg-white rounded-lg p-3 border border-[#cfd8e3] flex flex-col gap-2"
            >
              {/* Test */}
              <div className="flex items-start gap-2.5">
                <div className="w-10 h-10 rounded-full bg-[#eaf6e8] flex items-center justify-center text-[#2f8f2a] shrink-0">
                  <span className="material-symbols-outlined text-[20px]">biotech</span>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-[14px] font-bold text-on-surface leading-snug line-clamp-2">{(b.items ?? []).map((i) => i.name).join(', ') || b.testTitle}</h3>
                  <p className="text-[12px] text-on-surface-variant">₹{b.total ?? b.price} · {b.mode === 'home' ? 'Home collection' : 'Branch visit'}</p>
                </div>
              </div>

              {/* Status */}
              <div className="flex items-center gap-1.5 self-start max-w-full px-2 py-0.5 rounded-md bg-[#eaf6e8] text-[#2f8f2a] text-[11px] font-semibold">
                <span className="material-symbols-outlined text-[14px] shrink-0">home_health</span>
                <span className="truncate">{statusLabel('lab', b.status)}</span>
              </div>

              {/* Details */}
              <div className="flex flex-col gap-1">
                <Detail icon="schedule">{b.slot ?? b.dateSlot}</Detail>
                <Detail icon="person">Patient: {patientLabel(b.patient)}</Detail>
                {b.paymentStatus !== 'success' && b.status !== 'cancelled' && !b.legacy && <Detail icon="payments">Payment pending</Detail>}
                {b.address && <Detail icon="location_on">{b.address}</Detail>}
              </div>

              {/* Actions */}
              <Link to={labBookingPath(b.id)} className="h-9 rounded-lg bg-[#eaf2fd] text-[#0a5fc0] text-[13px] font-semibold whitespace-nowrap flex items-center justify-center gap-1.5 hover:bg-[#dbe9fb] transition-colors">
                <span className="material-symbols-outlined text-[18px]">timeline</span>
                {b.paymentStatus === 'success' || b.legacy ? 'Track booking' : 'View and pay'}
              </Link>
            </article>
          ))
        )}
      </div>
    </div>
  );
};
