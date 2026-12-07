import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useCart, useUi } from '../context/contexts';
import { useAppointments, useLabBookings, useOrders, useProducts, useRecords, useSevaCases, useSpecialties } from '../hooks/queries';
import { useMemberFilter } from '../hooks/useMemberFilter';
import svc_doctor from '../../../assets/services/doctor.svg';
import svc_lab from '../../../assets/services/lab.svg';
import svc_medicine from '../../../assets/services/medicine.svg';
import svc_hospital from '../../../assets/services/hospital.svg';
import svc_emergency from '../../../assets/services/emergency.svg';
import svc_seva from '../../../assets/services/seva.svg';
import svc_schemes from '../../../assets/services/schemes.svg';
import { PromoBanners } from '../components/home/PromoBanners';
import { isOrderActive, orderStatusLabel } from '../utils/orders';
import { USER_PATHS, bookingPath, labBookingPath, orderPath, recordPath, sevaCasePath } from '../paths';

const svc = { doctor: svc_doctor, lab: svc_lab, medicine: svc_medicine, hospital: svc_hospital, emergency: svc_emergency, seva: svc_seva, schemes: svc_schemes };

export const HomePage = () => {
  const navigate = useNavigate();
  const { goTo, showToast } = useUi();
  const { updateCartQuantity, cart } = useCart();
  const { data: appointments = [] } = useAppointments();
  const { data: doctorSpecialties = [] } = useSpecialties();
  const { data: pharmacyProducts = [] } = useProducts();

  const [searchQuery, setSearchQuery] = useState('');

  const [, , filterByMember] = useMemberFilter();
  const orders = filterByMember(useOrders().data ?? []);
  const labBookings = filterByMember(useLabBookings().data ?? []);
  const sevaCases = filterByMember(useSevaCases().data ?? []);
  const reports = (useRecords({ category: 'lab_report' }).data ?? []).filter((r) => filterByMember([r]).length > 0).slice(0, 3);
  const activeOrders = orders.filter((o) => o.paymentStatus === 'success' && isOrderActive(o));

  // Things the user needs to do. Each one links straight to where it can be done.
  const pending = [
    ...filterByMember(appointments).filter((a) => a.status === 'pending_payment').map((a) => ({ id: a.id, icon: 'payments', text: `Complete payment for your appointment with ${a.doctor.name}`, to: bookingPath(a.id) })),
    ...labBookings.filter((b) => !b.legacy && b.status !== 'cancelled' && b.paymentStatus !== 'success').map((b) => ({ id: b.id, icon: 'payments', text: `Complete payment for lab booking ${b.bookingId}`, to: labBookingPath(b.id) })),
    ...orders.filter((o) => !o.legacy && o.status !== 'cancelled' && !o.paymentId).map((o) => ({ id: o.id, icon: 'payments', text: `Complete payment for order ${o.id}`, to: orderPath(o.id) })),
    ...orders.filter((o) => o.status === 'prescription_rejected').map((o) => ({ id: o.id + 'rx', icon: 'upload_file', text: `Upload a new prescription for order ${o.id}`, to: orderPath(o.id) })),
    ...orders.filter((o) => o.proposal?.status === 'pending').map((o) => ({ id: o.id + 'sub', icon: 'swap_horiz', text: `Approve or decline a substitute for order ${o.id}`, to: orderPath(o.id) })),
    ...labBookings.filter((b) => b.status === 'report_ready' && b.reportRecordId).map((b) => ({ id: b.id + 'rep', icon: 'description', text: `Report ready: ${b.testTitle}`, to: recordPath(b.reportRecordId) })),
    ...sevaCases.filter((c) => c.status === 'documents_needed').map((c) => ({ id: c.id, icon: 'folder_open', text: `Documents needed for Seva case ${c.id}`, to: sevaCasePath(c.id) }))
  ];

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    navigate(`${USER_PATHS.search}?q=${encodeURIComponent(q)}`);
  };

  return (
    <div className="flex flex-col w-full pb-28 lg:pb-0">
      {/* Top: search, then the upcoming appointment */}
      <div className="flex flex-col lg:gap-6 lg:pt-8">
      {/* Global Health Omni-Search Bar */}
      <section className="hidden lg:block lg:px-0 lg:pt-0">
        <form onSubmit={handleSearch} className="flex items-center gap-2 bg-white rounded-full border border-surface-container px-2 py-1 lg:p-2 focus-within:border-primary/50 transition-colors">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-primary shrink-0">
            <span className="material-symbols-outlined text-[18px]">search</span>
          </div>
          <input
            className="w-full bg-transparent text-on-surface text-[14px] placeholder:text-outline outline-none px-1"
            placeholder="Search doctors, medicines…"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button
            type="button"
            aria-label="Voice Search"
            onClick={() => showToast('Voice search is not available yet', 'info')}
            className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">mic</span>
          </button>
        </form>
      </section>

      <PromoBanners />

      {/* Service tiles */}
      <section className="px-margin pt-4 lg:px-0 lg:pt-8" aria-label="Services">
        <div className="grid grid-cols-4 gap-x-2 gap-y-2.5 lg:grid-cols-7">
          <Link to={USER_PATHS.doctors} className="flex flex-col items-center gap-1.5 text-center group">
            <img src={svc.doctor} alt="" width="56" height="56" className="w-14 h-14 rounded-full group-active:scale-95 transition-transform" draggable="false" />
            <span className="text-[11px] text-on-surface-variant font-medium leading-tight">Doctor consultation</span>
          </Link>
          <Link to={USER_PATHS.labs} className="flex flex-col items-center gap-1.5 text-center group">
            <img src={svc.lab} alt="" width="56" height="56" className="w-14 h-14 rounded-full group-active:scale-95 transition-transform" draggable="false" />
            <span className="text-[11px] text-on-surface-variant font-medium leading-tight">Lab tests</span>
          </Link>
          <Link to={USER_PATHS.pharmacy} className="flex flex-col items-center gap-1.5 text-center group">
            <img src={svc.medicine} alt="" width="56" height="56" className="w-14 h-14 rounded-full group-active:scale-95 transition-transform" draggable="false" />
            <span className="text-[11px] text-on-surface-variant font-medium leading-tight">Medicines</span>
          </Link>
          <Link to={USER_PATHS.hospitals} className="flex flex-col items-center gap-1.5 text-center group">
            <img src={svc.hospital} alt="" width="56" height="56" className="w-14 h-14 rounded-full group-active:scale-95 transition-transform" draggable="false" />
            <span className="text-[11px] text-on-surface-variant font-medium leading-tight">Hospitals</span>
          </Link>
          <Link to={USER_PATHS.emergency} className="flex flex-col items-center gap-1.5 text-center group">
            <img src={svc.emergency} alt="" width="56" height="56" className="w-14 h-14 rounded-full group-active:scale-95 transition-transform" draggable="false" />
            <span className="text-[11px] text-on-surface-variant font-medium leading-tight">Emergency help</span>
          </Link>
          <Link to={USER_PATHS.seva} className="flex flex-col items-center gap-1.5 text-center group">
            <img src={svc.seva} alt="" width="56" height="56" className="w-14 h-14 rounded-full group-active:scale-95 transition-transform" draggable="false" />
            <span className="text-[11px] text-on-surface-variant font-medium leading-tight">Seva Healthcare</span>
          </Link>
          <Link to={USER_PATHS.schemes} className="flex flex-col items-center gap-1.5 text-center group">
            <img src={svc.schemes} alt="" width="56" height="56" className="w-14 h-14 rounded-full group-active:scale-95 transition-transform" draggable="false" />
            <span className="text-[11px] text-on-surface-variant font-medium leading-tight">Government schemes</span>
          </Link>
        </div>
      </section>

      {/* Pending actions */}
      {pending.length > 0 && (
      <section className="px-margin pt-4 lg:px-0 lg:pt-8" aria-label="Things to do">
        <h3 className="text-[15px] text-on-surface font-bold mb-2">Things to do</h3>
          <ul className="flex flex-col gap-2">
            {pending.map((p) => (
              <li key={p.id}><Link to={p.to} className="flex items-center gap-3 rounded-2xl bg-[#fff4d6] border border-[#f0d58a] p-3 text-[13px] font-semibold text-[#6b4a00]"><span className="material-symbols-outlined text-[20px]">{p.icon}</span><span className="flex-1 min-w-0">{p.text}</span><span className="material-symbols-outlined text-[18px]">chevron_right</span></Link></li>
            ))}
          </ul>
      </section>
      )}

      {/* Active orders and recent reports */}
      {(activeOrders.length > 0 || reports.length > 0) && (
        <section className="px-margin pt-4 lg:px-0 lg:pt-8 grid gap-4 lg:grid-cols-2">
          {activeOrders.length > 0 && (
            <div>
              <h3 className="text-[15px] text-on-surface font-bold mb-2">Active orders</h3>
              <ul className="flex flex-col gap-2">{activeOrders.slice(0, 3).map((o) => <li key={o.id}><Link to={orderPath(o.id)} className="flex justify-between gap-2 rounded-2xl bg-surface-container-lowest border border-surface-container p-3 text-[13px]"><span className="font-semibold truncate">{o.id}</span><span className="text-on-surface-variant shrink-0">{orderStatusLabel(o.status)}</span></Link></li>)}</ul>
            </div>
          )}
          {reports.length > 0 && (
            <div>
              <h3 className="text-[15px] text-on-surface font-bold mb-2">Recent reports</h3>
              <ul className="flex flex-col gap-2">{reports.map((r) => <li key={r.id}><Link to={recordPath(r.id)} className="flex justify-between gap-2 rounded-2xl bg-surface-container-lowest border border-surface-container p-3 text-[13px]"><span className="font-semibold truncate">{r.title}</span><span className="text-on-surface-variant shrink-0">{r.date}</span></Link></li>)}</ul>
            </div>
          )}
        </section>
      )}
      </div>

      {/* Popular Doctor Specializations */}
      <section className="px-margin pt-4 lg:px-0 lg:pt-12">
        <div className="rounded-lg border border-[#cfd8e3] border-t-[3px] border-t-[#2f9e2b] bg-white py-2.5 lg:p-5">
        <div className="px-3 lg:px-0 flex items-center justify-between mb-2 lg:mb-4">
          <div>
            <h3 className="text-[15px] text-on-surface font-bold">
              Find Specialists
            </h3>
            <p className="font-body-sm text-[12px] text-on-surface-variant">
              Browse doctors by specialty (sample data)
            </p>
          </div>
          <button
            onClick={() => goTo('doctors')}
            className="text-[13px] text-[#0a5fc0] font-semibold whitespace-nowrap shrink-0"
          >
            See All
          </button>
        </div>

        {/* Horizontal Scrolling Specializations */}
        <div className="grid grid-cols-2 gap-2 px-3 lg:grid-cols-7 lg:gap-4 lg:px-0">
          {doctorSpecialties.filter(s => s.id !== 'all').slice(0, 7).map((spec, i) => (
            <Link
              key={spec.id}
              to={`${USER_PATHS.doctors}?specialty=${spec.id}`}
              className={`${i >= 2 ? 'hidden lg:flex' : 'flex'} w-full p-2 lg:py-5 rounded-lg bg-white flex-row lg:flex-col items-center gap-2 lg:gap-0 text-left lg:text-center cursor-pointer hover:border-primary transition-all active:scale-95 border border-[#cfd8e3]`}
            >
              <div className="w-9 h-9 lg:w-12 lg:h-12 shrink-0 rounded-full bg-[#eaf2fd] flex items-center justify-center text-[#0a5fc0] lg:mb-2">
                <span className="material-symbols-outlined text-[20px]">{spec.icon}</span>
              </div>
              <span className="min-w-0 flex-1 lg:w-full flex flex-col">
                <span className="text-[12px] text-on-surface font-semibold truncate">{spec.label}</span>
                <span className="text-[11px] text-[#0a5fc0] font-semibold lg:mt-1.5">View doctors</span>
              </span>
            </Link>
          ))}
        </div>
              </div>
      </section>

      {/* Popular Medicines / Daily Health Essentials */}
      <section className="px-margin pt-4 lg:px-0 lg:pt-12">
        <div className="rounded-lg border border-[#cfd8e3] border-t-[3px] border-t-[#2f9e2b] bg-white py-2.5 lg:p-5">
        <div className="flex items-center justify-between mb-2 px-3 lg:px-0">
          <div>
            <h3 className="text-[15px] text-on-surface font-bold">
              Pharmacy Essentials
            </h3>
            <p className="font-body-sm text-[12px] text-on-surface-variant">
              Sample products for demonstration
            </p>
          </div>
          <button
            onClick={() => goTo('pharmacy')}
            className="text-[13px] text-[#0a5fc0] font-semibold whitespace-nowrap shrink-0 ml-2"
          >
            View Store
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 px-3 md:px-0 md:grid-cols-5 lg:gap-5">
          {pharmacyProducts.slice(0, 5).map((med, idx) => {
            const qty = cart[med.id] || 0;
            return (
              <div
                key={med.id}
                className={`rounded-lg bg-white p-1.5 lg:p-4 flex-col justify-between border border-[#cfd8e3] hover:border-primary transition-colors min-w-0 ${idx >= 2 ? 'hidden md:flex' : 'flex'}`}
              >
                <div className="w-full h-11 lg:h-32 rounded-md bg-[#eaf2fd] overflow-hidden mb-1.5">
                  <img className="w-full h-full object-cover" src={med.image} alt={med.name} />
                </div>
                <div>
                  <span className="font-label-sm text-[10px] text-tertiary uppercase font-bold truncate block">
                    {med.pack}
                  </span>
                  <h5 className="text-[12px] text-on-surface font-semibold truncate">
                    {med.name}
                  </h5>
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] text-on-surface font-bold">
                      ₹{med.price}
                    </span>
                    <span className="font-label-sm text-[10px] line-through text-outline">
                      ₹{med.mrp}
                    </span>
                  </div>
                </div>

                {qty > 0 ? (
                  <div className="mt-1 w-full h-6 rounded-md bg-primary text-on-primary text-[12px] font-bold flex items-center justify-between px-1">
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
                    className="mt-1 w-full h-6 rounded-md bg-[#eaf6e8] text-[#2f8f2a] text-[12px] font-bold flex items-center justify-center gap-1 active:bg-[#2f8f2a] active:text-white transition-colors"
                  >
                    <span className="material-symbols-outlined text-[14px]">add</span>
                    <span>Add</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
              </div>
      </section>
    </div>
  );
};
