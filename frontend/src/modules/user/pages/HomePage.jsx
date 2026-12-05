import React, { useState } from 'react';
import { Link } from 'react-router';
import { useCart, useUi } from '../context/contexts';
import { useAppointments, useProducts, useSpecialties } from '../hooks/queries';
import { statusLabel } from '../constants/statuses';
import { USER_PATHS } from '../paths';

export const HomePage = () => {
  const { goTo, setIsSosModalOpen, setIsPrescriptionModalOpen, joinVideoRoom, showToast } = useUi();
  const { updateCartQuantity, cart } = useCart();
  const { data: appointments = [] } = useAppointments();
  const { data: doctorSpecialties = [] } = useSpecialties();
  const { data: pharmacyProducts = [] } = useProducts();

  const [searchQuery, setSearchQuery] = useState('');

  const upcomingApt = appointments[0];
  const upcomingIsVideo = upcomingApt?.mode === 'video';

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    const q = searchQuery.toLowerCase();
    if (q.includes('doctor') || q.includes('cardio') || q.includes('physician') || q.includes('fever')) {
      goTo('doctors');
    } else if (q.includes('test') || q.includes('blood') || q.includes('body') || q.includes('lab')) {
      goTo('labs');
    } else {
      goTo('pharmacy');
    }
  };

  return (
    <div className="flex flex-col w-full pb-28 lg:pb-0">
      {/* Top: search, then the upcoming appointment */}
      <div className="flex flex-col lg:gap-6 lg:pt-8">
      {/* Global Health Omni-Search Bar */}
      <section className="px-margin pt-space-md lg:px-0 lg:pt-0">
        <form onSubmit={handleSearch} className="flex items-center gap-space-xs bg-surface-container-lowest rounded-full shadow-sm p-1.5 lg:p-2 lg:border lg:border-surface-container focus-within:shadow-md transition-shadow">
          <div className="w-10 h-10 rounded-full flex items-center justify-center text-primary shrink-0">
            <span className="material-symbols-outlined text-[22px]">search</span>
          </div>
          <input
            className="w-full bg-transparent text-on-surface font-body-md text-body-md placeholder:text-outline outline-none px-1"
            placeholder="Search doctors, medicines, lab tests..."
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button
            type="button"
            aria-label="Voice Search"
            onClick={() => showToast('Voice search is not available yet', 'info')}
            className="w-10 h-10 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]">mic</span>
          </button>
          <button
            type="submit"
            aria-label="Filters"
            className="w-10 h-10 rounded-full flex items-center justify-center bg-primary text-on-primary shadow-sm hover:bg-primary-container transition-colors shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">tune</span>
          </button>
        </form>
      </section>

      {/* Live Upcoming Appointment Card (Urgent context) */}
      {upcomingApt && (
        <section className="px-margin pt-space-md lg:px-0 lg:pt-0">
          <div className="relative overflow-hidden rounded-2xl bg-surface-container-lowest shadow-md p-space-md lg:p-6 flex flex-col gap-space-sm lg:grid lg:grid-cols-[1fr_360px] lg:items-center lg:gap-x-10 lg:gap-y-3 border border-surface-container">
            <div className="flex items-center justify-between lg:col-span-2">
              <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed font-label-sm text-label-sm font-semibold">
                <span className="w-2 h-2 rounded-full bg-primary"></span>
                <span>{statusLabel('appointment', upcomingApt.status)}</span>
              </div>
              <span className="font-label-sm text-label-sm text-on-surface-variant font-medium">
                {upcomingApt.scheduledTime}
              </span>
            </div>
            <div className="flex items-center gap-space-md">
              <div className="relative shrink-0">
                <img
                  className="w-14 h-14 rounded-full object-cover shadow-inner"
                  src={upcomingApt.doctor.avatar}
                  alt={upcomingApt.doctor.name}
                />
                <span className="absolute bottom-0 right-0 w-4 h-4 rounded-full bg-primary flex items-center justify-center text-on-primary">
                  <span
                    className="material-symbols-outlined text-[11px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    check
                  </span>
                </span>
              </div>
              <div className="flex flex-col min-w-0 flex-1">
                <h3 className="font-headline-sm text-headline-sm text-on-surface font-semibold truncate">
                  {upcomingApt.doctor.name}
                </h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant truncate">
                  {upcomingApt.doctor.specialty} • {upcomingApt.doctor.hospital}
                </p>
                <div className="flex items-center gap-1 mt-0.5 text-primary font-label-sm text-[12px]">
                  <span className="material-symbols-outlined text-[14px]">{upcomingIsVideo ? 'videocam' : 'apartment'}</span>
                  <span>{upcomingApt.type}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-space-sm pt-1 lg:pt-0">
              {upcomingIsVideo ? (
                <button
                  type="button"
                  onClick={() => joinVideoRoom(upcomingApt)}
                  className="flex-1 h-11 rounded-full bg-primary text-on-primary font-label-lg text-label-lg font-semibold flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition-transform hover:bg-primary-container"
                >
                  <span className="material-symbols-outlined text-[18px]">video_call</span>
                  <span>Join Video Room</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => goTo('bookings')}
                  className="flex-1 h-11 rounded-full bg-primary text-on-primary font-label-lg text-label-lg font-semibold flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition-transform hover:bg-primary-container"
                >
                  <span className="material-symbols-outlined text-[18px]">event</span>
                  <span>View booking</span>
                </button>
              )}
              <button
                aria-label="Appointment details"
                onClick={() => goTo('bookings')}
                className="w-11 h-11 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center shrink-0 active:scale-95 transition-transform hover:bg-surface-container-high"
              >
                <span className="material-symbols-outlined text-[20px]">more_vert</span>
              </button>
            </div>
          </div>
        </section>
      )}
      </div>

      {/* Primary Services (3 Core Pillars) */}
      <section className="px-margin pt-space-lg lg:px-0 lg:pt-12">
        <div className="flex items-center justify-between mb-space-sm">
          <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
            Medical Care Services
          </h3>
          <span
            onClick={() => goTo('doctors')}
            className="font-label-md text-label-md text-primary font-semibold cursor-pointer"
          >
            All Services
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-space-sm lg:gap-6">
          {/* 1. Consult Doctor Hero Card */}
          <div
            onClick={() => goTo('doctors')}
            className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-surface-container-high to-surface-container-lowest p-space-md shadow-sm flex items-center justify-between cursor-pointer group hover:shadow-md transition-shadow"
          >
            <div className="flex flex-col max-w-[62%] z-10">
              <div className="flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary font-label-sm text-[11px] font-semibold">
                  Video & Clinic
                </span>
              </div>
              <h4 className="font-headline-sm text-headline-sm text-on-surface font-bold mt-1">
                Consult Doctor
              </h4>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5 line-clamp-2">
                Book a video consultation or an in-clinic visit
              </p>
              <button className="mt-space-sm self-start h-9 px-4 rounded-full bg-primary text-on-primary font-label-md text-label-md font-semibold flex items-center gap-1 shadow-sm group-hover:bg-primary-container transition-colors">
                <span>Book Doctor</span>
                <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
              </button>
            </div>
            <div className="w-28 h-28 shrink-0 relative">
              <img
                className="w-full h-full object-contain"
                alt="3D stethoscope and medical cross"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuBZDFJtB-CYBAH7KEVCsPCMcNKj3yHkALoVdKdoQxAZxuR8grU-0LgdHQddR19v8z10oY-35ldh2hOmuZ7Up1Nm_2OoDshmoc0f6ddTxRGYaLPptCmJFh98NPqPzOkPmw1gCvYTQ91Oacy_FQsX449WItOELsbSHAeJzzvobEUt0wn8b8x0Q0cJtdHR3EqSKTvAhb-VzMs515ghYwGfiwYD8pjyPr6WRhCGsJG-ZDs"
              />
            </div>
          </div>

          {/* 2. Order Medicines Hero Card */}
          <div
            onClick={() => goTo('pharmacy')}
            className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-surface-container to-surface-container-lowest p-space-md shadow-sm flex items-center justify-between cursor-pointer group hover:shadow-md transition-shadow"
          >
            <div className="flex flex-col max-w-[62%] z-10">
              <div className="flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-fixed-variant font-label-sm text-[11px] font-semibold">
                  Pharmacy
                </span>
              </div>
              <h4 className="font-headline-sm text-headline-sm text-on-surface font-bold mt-1">
                Order Medicines
              </h4>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5 line-clamp-2">
                Browse medicines and track your orders
              </p>
              <button className="mt-space-sm self-start h-9 px-4 rounded-full bg-primary text-on-primary font-label-md text-label-md font-semibold flex items-center gap-1 shadow-sm group-hover:bg-primary-container transition-colors">
                <span>Order Now</span>
                <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
              </button>
            </div>
            <div className="w-28 h-28 shrink-0 relative">
              <img
                className="w-full h-full object-contain"
                alt="3D pharmacy delivery pack and capsules"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuDtbK47tjCPyFS3mRVuvk0In4RNtaj4NemHjqOT27Ic1SF7he944SlZRg-uw2WVdYuNWfKQBie_9KiBN-mqPGApqKIKcNG3TOJieiUd070XsQvLNhvZB0ZDL4q8sBcMOodJFMkG4n20lp-ac-3k-IES1IBYZ6IiQj12tmpDgpGFeVLAep1_xh7zXAjJ3X_GfG3dFwz8L_ygk47ibhzEvkgNkMsAbJBDw7td7gCzSHs"
              />
            </div>
          </div>

          {/* 3. Book Lab Tests Hero Card */}
          <div
            onClick={() => goTo('labs')}
            className="md:col-span-2 lg:col-span-1 relative overflow-hidden rounded-2xl bg-gradient-to-r from-surface-container-low to-surface-container-lowest p-space-md shadow-sm flex items-center justify-between cursor-pointer group hover:shadow-md transition-shadow"
          >
            <div className="flex flex-col max-w-[62%] z-10">
              <div className="flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-surface-container text-primary font-label-sm text-[11px] font-semibold">
                  Home Pickup
                </span>
              </div>
              <h4 className="font-headline-sm text-headline-sm text-on-surface font-bold mt-1">
                Book Lab Tests
              </h4>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5 line-clamp-2">
                Home sample collection or a visit to the lab
              </p>
              <button className="mt-space-sm self-start h-9 px-4 rounded-full bg-primary text-on-primary font-label-md text-label-md font-semibold flex items-center gap-1 shadow-sm group-hover:bg-primary-container transition-colors">
                <span>Book Test</span>
                <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
              </button>
            </div>
            <div className="w-28 h-28 shrink-0 relative">
              <img
                className="w-full h-full object-contain"
                alt="3D diagnostic lab tests microscope and blood vials"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuCUlvmpajxuX1gQmnvd6TwOav84511MBskR5iQSrY90lyofvJxlIIIH4CzfmcY0LnyVdgqZgEPor2fZLDo5k4F5mXjdKO0vTIPjwSI4axpcMQVRBMupbI5F-xIxn86ciLWMfDL5ljgSP3ReiHrxltz2mW7tdonYB4rpekJgMQmvBBPpfgK-0yFiOPKVI9-mONj2CVymDVciG9bKGqeCvqD0dgJU4pm6579P3oIz8AA"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="lg:grid lg:grid-cols-2 lg:gap-6">
      {/* Quick Action Badges & Digital Health Tools */}
      <section className="px-margin pt-space-lg lg:px-0 lg:pt-12">
        <div className="grid grid-cols-4 gap-space-xs text-center lg:h-full lg:content-center lg:gap-4 lg:rounded-2xl lg:bg-surface-container-lowest lg:border lg:border-surface-container lg:shadow-sm lg:p-6">
          {/* Rx Upload */}
          <button
            type="button"
            onClick={() => setIsPrescriptionModalOpen(true)}
            className="flex flex-col items-center gap-1.5 group"
          >
            <div className="w-14 h-14 rounded-2xl bg-surface-container-high flex items-center justify-center text-primary shadow-sm group-active:scale-95 transition-transform hover:bg-surface-container">
              <span className="material-symbols-outlined text-[24px]">document_scanner</span>
            </div>
            <span className="font-label-sm text-label-sm text-on-surface font-medium leading-tight">
              Upload Rx
            </span>
          </button>

          {/* ABHA Health Card */}
          <button
            type="button"
            onClick={() => goTo('profile')}
            className="flex flex-col items-center gap-1.5 group"
          >
            <div className="w-14 h-14 rounded-2xl bg-surface-container-high flex items-center justify-center text-primary shadow-sm group-active:scale-95 transition-transform relative hover:bg-surface-container">
              <span className="material-symbols-outlined text-[24px]">badge</span>
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary-fixed-dim"></span>
            </div>
            <span className="font-label-sm text-label-sm text-on-surface font-medium leading-tight">
              ABHA ID
            </span>
          </button>

          {/* 24x7 Ambulance */}
          <button
            type="button"
            onClick={() => setIsSosModalOpen(true)}
            className="flex flex-col items-center gap-1.5 group"
          >
            <div className="w-14 h-14 rounded-2xl bg-surface-container-high flex items-center justify-center text-primary shadow-sm group-active:scale-95 transition-transform hover:bg-surface-container">
              <span className="material-symbols-outlined text-[24px]">ambulance</span>
            </div>
            <span className="font-label-sm text-label-sm text-on-surface font-medium leading-tight">
              Ambulance
            </span>
          </button>

          {/* Health Insurance */}
          <button
            type="button"
            onClick={() => goTo('profile')}
            className="flex flex-col items-center gap-1.5 group"
          >
            <div className="w-14 h-14 rounded-2xl bg-surface-container-high flex items-center justify-center text-primary shadow-sm group-active:scale-95 transition-transform hover:bg-surface-container">
              <span className="material-symbols-outlined text-[24px]">health_and_safety</span>
            </div>
            <span className="font-label-sm text-label-sm text-on-surface font-medium leading-tight">
              Insurance
            </span>
          </button>
        </div>
      </section>

      {/* Promotional Wellness Banner */}
      <section className="px-margin pt-space-lg lg:px-0 lg:pt-12">
        <div className="rounded-2xl bg-primary text-on-primary p-space-md lg:p-6 shadow-md relative overflow-hidden flex flex-col justify-between min-h-[140px] lg:h-full">
          <div className="absolute -right-8 -bottom-8 w-36 h-36 rounded-full bg-primary-fixed/20 pointer-events-none"></div>
          <div className="flex items-center justify-between z-10">
            <span className="px-2.5 py-0.5 rounded-full bg-on-primary/20 backdrop-blur-md font-label-sm text-[11px] font-bold uppercase tracking-wider text-on-primary">
              Lab package
            </span>
          </div>
          <div className="z-10 mt-2">
            <h4 className="font-headline-sm text-headline-sm font-bold leading-tight">
              Full Body Health Checkup
            </h4>
            <p className="font-body-sm text-[12px] opacity-90">
              Liver, lipid, thyroid and more in one package. See what&apos;s included and the price.
            </p>
          </div>
          <div className="flex items-center justify-end pt-2 z-10">
            <button
              type="button"
              onClick={() => goTo('labs')}
              className="h-8 px-3 rounded-full bg-surface-container-lowest text-primary font-label-md text-label-md font-bold shadow-sm active:scale-95 transition-transform hover:bg-surface-container"
            >
              View package
            </button>
          </div>
        </div>
      </section>
      </div>

      {/* Popular Doctor Specializations */}
      <section className="pt-space-lg lg:pt-12">
        <div className="px-margin lg:px-0 flex items-center justify-between mb-space-sm lg:mb-4">
          <div>
            <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
              Find Specialists
            </h3>
            <p className="font-body-sm text-[12px] text-on-surface-variant">
              Browse doctors by specialty (sample data)
            </p>
          </div>
          <button
            onClick={() => goTo('doctors')}
            className="font-label-md text-label-md text-primary font-semibold"
          >
            See All
          </button>
        </div>

        {/* Horizontal Scrolling Specializations */}
        <div className="flex overflow-x-auto gap-space-sm px-margin pb-1 scrollbar-none lg:grid lg:grid-cols-7 lg:gap-4 lg:px-0 lg:overflow-visible">
          {doctorSpecialties.filter(s => s.id !== 'all').map(spec => (
            <Link
              key={spec.id}
              to={`${USER_PATHS.doctors}?specialty=${spec.id}`}
              className="shrink-0 w-32 lg:w-auto p-space-sm lg:py-5 rounded-2xl bg-surface-container-lowest shadow-sm flex flex-col items-center text-center cursor-pointer hover:shadow-md transition-all active:scale-95 border border-surface-container/40"
            >
              <div className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center text-primary mb-2">
                <span className="material-symbols-outlined text-[24px]">{spec.icon}</span>
              </div>
              <span className="font-label-md text-label-md text-on-surface font-semibold truncate w-full">
                {spec.label}
              </span>
              <span className="font-label-sm text-[11px] text-primary font-bold mt-1.5">
                View doctors
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Popular Medicines / Daily Health Essentials */}
      <section className="px-margin pt-space-lg lg:px-0 lg:pt-12">
        <div className="flex items-center justify-between mb-space-sm">
          <div>
            <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
              Pharmacy Essentials
            </h3>
            <p className="font-body-sm text-[12px] text-on-surface-variant">
              Sample products for demonstration
            </p>
          </div>
          <button
            onClick={() => goTo('pharmacy')}
            className="font-label-md text-label-md text-primary font-semibold"
          >
            View Store
          </button>
        </div>

        <div className="grid grid-cols-3 md:grid-cols-5 gap-space-sm lg:gap-5">
          {pharmacyProducts.slice(0, 5).map((med, idx) => {
            const qty = cart[med.id] || 0;
            return (
              <div
                key={med.id}
                className={`rounded-2xl bg-surface-container-lowest p-space-sm lg:p-4 shadow-sm flex-col justify-between border border-surface-container/60 hover:shadow-md transition-shadow ${idx >= 3 ? 'hidden md:flex' : 'flex'}`}
              >
                <div className="w-full h-20 lg:h-32 rounded-xl bg-surface-container flex items-center justify-center p-2 mb-2">
                  <img className="h-full object-contain" src={med.image} alt={med.name} />
                </div>
                <div>
                  <span className="font-label-sm text-[10px] text-tertiary uppercase font-bold">
                    {med.pack}
                  </span>
                  <h5 className="font-label-md text-label-md text-on-surface font-bold truncate">
                    {med.name}
                  </h5>
                  <div className="flex items-center justify-between mt-1">
                    <span className="font-label-md text-label-md text-on-surface font-bold">
                      ₹{med.price}
                    </span>
                    <span className="font-label-sm text-[10px] line-through text-outline">
                      ₹{med.mrp}
                    </span>
                  </div>
                </div>

                {qty > 0 ? (
                  <div className="mt-2 w-full h-8 rounded-lg bg-primary text-on-primary font-label-sm text-label-sm font-bold flex items-center justify-between px-1">
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(med.id, -1)}
                      className="w-6 h-6 flex items-center justify-center hover:bg-on-primary/10 rounded"
                    >
                      -
                    </button>
                    <span>{qty}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(med.id, 1)}
                      className="w-6 h-6 flex items-center justify-center hover:bg-on-primary/10 rounded"
                    >
                      +
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => updateCartQuantity(med.id, 1)}
                    className="mt-2 w-full h-8 rounded-lg bg-surface-container text-primary font-label-sm text-label-sm font-bold flex items-center justify-center gap-1 active:bg-primary active:text-on-primary transition-colors"
                  >
                    <span className="material-symbols-outlined text-[14px]">add</span>
                    <span>Add</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Daily Health Tip & Article */}
      <section className="px-margin pt-space-lg mb-space-md lg:px-0 lg:pt-12 lg:mb-0">
        <div
          onClick={() => showToast('Health articles are coming in a later update', 'info')}
          className="rounded-2xl bg-surface-container-lowest p-space-md shadow-sm flex gap-space-md items-center cursor-pointer hover:shadow-md transition-shadow border border-surface-container/60"
        >
          <div className="flex flex-col flex-1 min-w-0">
            <div className="flex items-center gap-1 text-primary font-label-sm text-[11px] font-semibold mb-1">
              <span className="material-symbols-outlined text-[14px]">lightbulb</span>
              <span>HEALTH TIP</span>
            </div>
            <h4 className="font-label-lg text-label-lg text-on-surface font-bold leading-snug">
              5 simple ways to manage seasonal allergy flare-ups
            </h4>
            <p className="font-body-sm text-[12px] text-on-surface-variant mt-1 line-clamp-2">
              Sample content — not yet medically reviewed
            </p>
          </div>
          <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 shadow-inner">
            <img
              className="w-full h-full object-cover"
              alt="Woman drinking herbal tea"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuDAduTrmOYV22Y0xj3dSnQNl8-jJqwbYaM7IgZT4j81BWXeRerADeivGcTonv9KCTBuzG_LYIOX4aGA8Yo-GehDnUgvqWS06MTxbbISZ0xaotzjLl1YAdDyom6u60y_v-3LATM9PA72odnO9KPoxRNu9-RabPaCBb89EhiQBpJ6I-ToonNibEjO1kJEQPU5WC05utLalS3_KVmBKnSg1biFN2JLdZByQTeb73MvQrM"
            />
          </div>
        </div>
      </section>
    </div>
  );
};
