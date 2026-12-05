import React, { useRef, useState } from 'react';
import { useAuth, usePatient, useUi } from '../../context/contexts';
import { useBodyScrollLock } from '../../../../hooks/useBodyScrollLock';
import { appointmentsApi, newIdempotencyKey, errorMessage } from '../../services/api';
import { refreshUserData } from '../../hooks/queries';
import {
  availableSlots,
  defaultSlotFor,
  doctorTime,
  formatSlot,
  isValidBookingDate,
  maxBookingISO,
  todayISO
} from '../../utils/slots';

export const DoctorBookingSheet = () => {
  const { isBookingModalOpen, setIsBookingModalOpen, selectedDoctorForBooking, showToast } = useUi();
  const { user } = useAuth();
  const { family, selectedPatient, setSelectedPatient } = usePatient();

  const [mode, setMode] = useState('video'); // 'video' | 'clinic'
  // User's date/time choice, remembered per doctor; defaults to the doctor's next available slot.
  const [slotChoice, setSlotChoice] = useState({ doctorId: null, date: null, time: null });
  const [showSlotPicker, setShowSlotPicker] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [showPatientSelect, setShowPatientSelect] = useState(false);
  // One key per booking attempt, so a double tap can't create two bookings.
  const idempotencyKey = useRef(null);

  useBodyScrollLock(isBookingModalOpen && !!selectedDoctorForBooking);

  if (!isBookingModalOpen || !selectedDoctorForBooking) return null;

  const doctor = selectedDoctorForBooking;
  const chosen = slotChoice.doctorId === doctor.id ? slotChoice : defaultSlotFor(doctor);
  const slotsForDate = availableSlots(chosen.date, undefined, [doctorTime(doctor)]);
  const slotTime = chosen.time && slotsForDate.includes(chosen.time) ? chosen.time : null;
  const selectedSlot = slotTime ? formatSlot(chosen.date, slotTime) : null;

  // Any change to the booking details starts a new attempt.
  const resetAttempt = () => {
    idempotencyKey.current = null;
    setBookingError('');
  };
  const chooseDate = (iso) => {
    if (!isValidBookingDate(iso)) return;
    resetAttempt();
    setSlotChoice({ doctorId: doctor.id, date: iso, time: slotTime });
  };
  const chooseTime = (time) => {
    resetAttempt();
    setSlotChoice({ doctorId: doctor.id, date: chosen.date, time });
  };
  // Fall back to a mode this doctor actually offers.
  const effectiveMode = doctor.modes.includes(mode) ? mode : doctor.modes[0];
  const totalAmount = doctor.fee;

  const handleConfirmBooking = async () => {
    setIsProcessing(true);
    setBookingError('');
    idempotencyKey.current ??= newIdempotencyKey();
    try {
      await appointmentsApi.create({
        doctorId: doctor.id,
        memberId: selectedPatient.id,
        date: chosen.date,
        time: slotTime,
        mode: effectiveMode,
        idempotencyKey: idempotencyKey.current
      });
      idempotencyKey.current = null;
      refreshUserData(user.id, 'appointments');
      setIsBookingModalOpen(false);
      showToast(`Appointment booked with ${doctor.name}`);
    } catch (err) {
      setBookingError(errorMessage(err, 'Could not book this appointment. Please try again.'));
      if (err?.code === 'slot_taken') {
        idempotencyKey.current = null;
        setShowSlotPicker(true);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const close = () => {
    resetAttempt();
    setIsBookingModalOpen(false);
  };
  const patientLabel = selectedPatient.relation === 'Self' ? 'You' : selectedPatient.name;
  const patientDetails = [selectedPatient.age != null && `${selectedPatient.age} yrs`, selectedPatient.gender]
    .filter(Boolean)
    .join(' · ');
  const modes = [
    { id: 'video', label: 'Video call', icon: 'videocam', note: 'Video calls are not connected yet in this version' },
    { id: 'clinic', label: 'Clinic visit', icon: 'apartment', note: `Visit at ${doctor.hospital}` }
  ];
  const activeMode = modes.find((m) => m.id === effectiveMode);

  return (
    <div
      className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-sm flex flex-col justify-end sm:justify-center sm:items-center sm:p-6"
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-[440px] bg-surface-container-lowest rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 pt-2.5 pb-3 border-b border-surface-container">
          <div className="w-10 h-1 rounded-full bg-surface-container-highest mx-auto mb-3 sm:hidden" />
          <div className="flex items-center gap-3">
            <img src={doctor.avatar} alt="" className="w-11 h-11 rounded-xl object-cover shrink-0" />
            <div className="flex-1 min-w-0">
              <h3 id="booking-title" className="text-[16px] font-bold text-on-surface truncate">
                {doctor.name}
              </h3>
              <p className="text-[12px] text-on-surface-variant truncate">
                {doctor.specialty} · {doctor.hospital}
              </p>
            </div>
            <button
              type="button"
              aria-label="Close booking sheet"
              onClick={close}
              className="w-9 h-9 rounded-full flex items-center justify-center bg-surface-container text-on-surface hover:bg-surface-container-high transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="px-4 py-3 overflow-y-auto overscroll-contain flex flex-col gap-3">
          {/* Mode */}
          <div>
            <div role="radiogroup" aria-label="Consultation type" className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-surface-container">
              {modes.map((m) => {
                const available = doctor.modes.includes(m.id);
                const active = effectiveMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={!available}
                    title={available ? undefined : 'Not offered by this doctor'}
                    onClick={() => {
                      resetAttempt();
                      setMode(m.id);
                    }}
                    className={`h-9 rounded-lg text-[13px] whitespace-nowrap flex items-center justify-center gap-1.5 transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                      active ? 'bg-surface-container-lowest text-primary font-semibold shadow-sm' : 'text-on-surface-variant font-medium'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[17px]">{m.icon}</span>
                    {m.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[12px] text-on-surface-variant mt-1.5 px-0.5 truncate">{activeMode.note}</p>
          </div>

          {/* Slot + patient */}
          <div className="rounded-xl border border-surface-container divide-y divide-surface-container">
            <div className="px-3 py-2.5">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[19px] text-outline shrink-0">event</span>
                <p className={`flex-1 min-w-0 text-[13px] font-medium truncate ${selectedSlot ? 'text-on-surface' : 'text-error'}`}>
                  {selectedSlot || `${formatSlot(chosen.date)} • choose a time`}
                </p>
                <button
                  type="button"
                  aria-expanded={showSlotPicker}
                  onClick={() => setShowSlotPicker(!showSlotPicker)}
                  className="text-[13px] font-semibold text-primary hover:underline shrink-0"
                >
                  {showSlotPicker ? 'Done' : 'Change'}
                </button>
              </div>

              {showSlotPicker && (
                <div className="mt-3 flex flex-col gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="text-[12px] font-semibold text-on-surface-variant">Date</span>
                    <input
                      type="date"
                      value={chosen.date}
                      min={todayISO()}
                      max={maxBookingISO()}
                      onChange={(e) => chooseDate(e.target.value)}
                      className="h-10 px-3 rounded-lg border border-[#d5dde3] bg-white text-[14px] text-on-surface focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                    />
                  </label>

                  <div className="flex flex-col gap-1">
                    <span className="text-[12px] font-semibold text-on-surface-variant">Time</span>
                    {slotsForDate.length === 0 ? (
                      <p className="text-[12px] text-on-surface-variant py-1">
                        No more slots today. Please pick another date.
                      </p>
                    ) : (
                      <div role="radiogroup" aria-label="Time" className="grid grid-cols-3 gap-1.5">
                        {slotsForDate.map((t) => {
                          const active = t === slotTime;
                          return (
                            <button
                              key={t}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => chooseTime(t)}
                              className={`h-8 rounded-lg text-[12px] font-medium whitespace-nowrap border transition-colors ${
                                active
                                  ? 'bg-primary text-on-primary border-primary'
                                  : 'bg-white text-on-surface border-[#d5dde3] hover:border-primary'
                              }`}
                            >
                              {t}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="px-3 py-2.5">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[19px] text-outline shrink-0">person</span>
                <p className="flex-1 min-w-0 text-[13px] text-on-surface truncate">
                  <span className="font-medium">{patientLabel}</span>
                  {patientDetails && <span className="text-on-surface-variant"> · {patientDetails}</span>}
                </p>
                <button
                  type="button"
                  aria-expanded={showPatientSelect}
                  onClick={() => setShowPatientSelect(!showPatientSelect)}
                  className="text-[13px] font-semibold text-primary hover:underline shrink-0"
                >
                  {showPatientSelect ? 'Done' : 'Change'}
                </button>
              </div>

              {showPatientSelect && (
                <div className="mt-2 flex flex-col gap-1 p-1 rounded-lg bg-surface-container-low">
                  {family.map((member) => {
                    const active = selectedPatient.id === member.id;
                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => {
                          resetAttempt();
                          setSelectedPatient(member);
                          setShowPatientSelect(false);
                        }}
                        className={`px-2.5 py-2 rounded-md flex items-center justify-between gap-2 text-left text-[13px] ${
                          active ? 'bg-surface-container-lowest text-primary font-semibold shadow-sm' : 'text-on-surface hover:bg-surface-container'
                        }`}
                      >
                        <span className="truncate">
                          {member.relation === 'Self' ? 'You' : member.name}
                          {member.age != null && ` · ${member.age} yrs`}
                        </span>
                        {active && <span className="material-symbols-outlined text-[16px]">check</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Bill */}
          <div className="rounded-xl bg-surface-container-low px-3 py-2.5 flex flex-col gap-1.5 text-[13px]">
            <div className="flex items-center justify-between">
              <span className="text-on-surface-variant">Consultation fee</span>
              <span className="text-on-surface font-medium">₹{doctor.fee}</span>
            </div>
          </div>

          <p className="text-[12px] text-on-surface-variant flex items-start gap-1.5 px-0.5">
            <span className="material-symbols-outlined text-[15px] text-outline shrink-0">info</span>
            Test mode: no payment is taken. Cancelling and rescheduling will be available in a later update.
          </p>

          {bookingError && (
            <p role="alert" className="text-[13px] text-error font-medium px-0.5">
              {bookingError}
            </p>
          )}
        </div>

        {/* Pay bar */}
        <div className="px-4 pt-3 pb-safe sm:pb-4 border-t border-surface-container flex items-center gap-3">
          <div className="leading-tight">
            <p className="text-[11px] text-on-surface-variant">Total</p>
            <p className="text-[20px] font-bold text-on-surface">₹{totalAmount}</p>
          </div>
          <button
            type="button"
            disabled={!selectedSlot || isProcessing}
            onClick={handleConfirmBooking}
            className={`flex-1 h-12 rounded-xl text-[15px] font-semibold whitespace-nowrap flex items-center justify-center gap-2 transition-colors ${
              selectedSlot
                ? 'bg-primary text-on-primary hover:bg-[#005a54] disabled:opacity-90'
                : 'bg-surface-container-high text-on-surface-variant cursor-not-allowed'
            }`}
          >
            {isProcessing ? (
              <>
                <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>
                Booking slot...
              </>
            ) : selectedSlot ? (
              <>Confirm booking</>
            ) : (
              <>Choose a time</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
