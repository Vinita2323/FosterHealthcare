import React, { useEffect, useState } from 'react';
import { useAvailability } from '../../hooks/queries';
import { LoadingState, ErrorState } from '../feedback/StatusViews';
import { fromISODate, toISODate, addDays } from '../../utils/slots';

const dayLabel = (iso, todayIso) => {
  const d = fromISODate(iso);
  const diff = Math.round((d - fromISODate(todayIso)) / 86400000);
  return {
    top: diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : d.toLocaleDateString('en-IN', { weekday: 'short' }),
    bottom: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
  };
};

/**
 * Real slots from the doctors.getAvailability service. Booked or held slots are shown as unavailable.
 * `value` is { date, time } or null.
 */
export const SlotPicker = ({ doctorId, value, onChange, days = 7, startOffset = 0, ignore = null }) => {
  const [today] = useState(() => new Date());
  const todayIso = toISODate(today);
  const from = toISODate(addDays(today, startOffset));
  const { data, error, isLoading, reload } = useAvailability(doctorId, from, days);

  // Cached slots can be out of date (someone may have taken one), so refresh when the picker opens.
  useEffect(() => { reload(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const selectedDay = value?.date ?? data?.find((d) => d.slots.some((s) => s.available))?.date ?? data?.[0]?.date;
  const day = data?.find((d) => d.date === selectedDay);

  if (error && !data) return <ErrorState error={error} onRetry={reload} title="Couldn't load time slots" />;
  if (isLoading || !data) return <LoadingState label="Loading time slots…" />;

  return (
    <div>
      <div role="tablist" aria-label="Choose a date" className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
        {data.map((d) => {
          const free = d.slots.filter((s) => s.available).length;
          const lab = dayLabel(d.date, todayIso);
          const active = d.date === selectedDay;
          return (
            <button
              key={d.date}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={free === 0}
              onClick={() => onChange({ date: d.date, time: null })}
              className={`shrink-0 w-[76px] py-2 rounded-xl border text-center transition-colors ${
                active ? 'bg-primary text-on-primary border-primary' : free ? 'bg-surface-container-lowest border-outline-variant hover:bg-surface-container' : 'bg-surface-container-low border-transparent text-outline opacity-60'
              }`}
            >
              <span className="block text-[12px] font-semibold">{lab.top}</span>
              <span className="block text-[11px]">{lab.bottom}</span>
              <span className="block text-[10px] mt-0.5">{free ? `${free} slots` : 'None'}</span>
            </button>
          );
        })}
      </div>
      {day && (
        day.slots.length === 0 ? (
          <p className="text-[13px] text-on-surface-variant py-3">The doctor does not take appointments on this day.</p>
        ) : (
          <div role="group" aria-label="Choose a time" className="grid grid-cols-3 sm:grid-cols-4 gap-2 mt-1">
            {day.slots.map((s) => {
              const selected = value?.date === day.date && value?.time === s.time;
              const isCurrent = ignore && ignore.date === day.date && ignore.time === s.time;
              const disabled = !s.available || isCurrent;
              return (
                <button
                  key={s.time}
                  type="button"
                  aria-pressed={selected}
                  disabled={disabled}
                  onClick={() => onChange({ date: day.date, time: s.time })}
                  title={disabled ? (isCurrent ? 'Your current time' : 'Already booked') : undefined}
                  className={`h-10 rounded-lg text-[13px] font-medium border transition-colors ${
                    selected ? 'bg-primary text-on-primary border-primary' : disabled ? 'bg-surface-container-low text-outline border-transparent line-through cursor-not-allowed' : 'bg-surface-container-lowest border-outline-variant hover:bg-primary/5'
                  }`}
                >
                  {s.time}
                </button>
              );
            })}
          </div>
        )
      )}
    </div>
  );
};
