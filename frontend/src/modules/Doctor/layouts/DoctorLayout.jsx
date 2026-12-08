import React from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useDoctor } from '../context/DoctorContext';
import { DOCTOR_PATHS } from '../paths';
import { Avatar, Badge, Icon, STATUS, Toast } from '../components/ui';

const MAIN = [
  ['home', 'Home', 'space_dashboard', DOCTOR_PATHS.home, true],
  ['appointments', 'Appointments', 'event_note', DOCTOR_PATHS.appointments],
  ['patients', 'Patients', 'groups', DOCTOR_PATHS.patients],
  ['earnings', 'Earnings', 'account_balance_wallet', DOCTOR_PATHS.earnings],
  ['profile', 'Profile', 'badge', DOCTOR_PATHS.profile]
];
const MORE = [
  ['availability', 'Availability', 'calendar_clock', DOCTOR_PATHS.availability],
  ['prescriptions', 'Prescriptions', 'prescriptions', DOCTOR_PATHS.prescriptions],
  ['notifications', 'Notifications', 'notifications', DOCTOR_PATHS.notifications],
  ['support', 'Help & safety', 'support_agent', DOCTOR_PATHS.support]
];

export const DoctorLayout = () => {
  const { doctor, notifications, logout, toast } = useDoctor();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const unread = notifications.filter((n) => !n.read).length;
  const st = STATUS[doctor.status];
  const immersive = pathname.startsWith('/doctor/consult');
  const seg = pathname.replace(/^\/doctor\/?/, '').split('/').filter(Boolean);
  const isHome = seg.length === 0;
  const nested = seg.length > 1;
  const TITLES = { appointments: nested ? 'Appointment' : 'Appointments', patients: 'Patients', earnings: 'Earnings', profile: 'Profile', availability: 'Availability', prescriptions: seg[1] === 'new' ? 'New prescription' : nested ? 'Prescription' : 'Prescriptions', notifications: 'Notifications', support: 'Help & safety', status: 'Verification status', onboarding: 'Set up profile' };
  const pageTitle = TITLES[seg[0]] || 'Foster Doctor';

  const link = ({ isActive }) => `flex items-center gap-3 rounded-lg px-3 h-10 text-[13px] font-medium transition ${isActive ? 'bg-brand-50 text-brand-700 font-semibold' : 'text-slate-600 hover:bg-slate-50'}`;

  return (
    <div className="min-h-screen bg-[#f0f4f8] relative overflow-x-clip">

      {/* desktop sidebar */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-60 flex-col bg-white border-r border-[#cfd8e3] p-3 z-30">
        <Link to={DOCTOR_PATHS.home} className="flex items-center gap-2.5 px-2 py-2 border-b border-slate-100 pb-4">
          <img src="/foster-mark.png" alt="" className="w-9 h-9 object-contain" />
          <span className="leading-tight"><span className="block text-[14px] font-bold text-slate-900">Foster Healthcare</span><span className="block text-[11px] text-slate-500">Doctor portal</span></span>
        </Link>
        <nav className="mt-4 flex flex-col gap-0.5" aria-label="Main">
          {MAIN.map(([k, l, i, to, end]) => <NavLink key={k} to={to} end={end} className={link}><Icon name={i} className="text-[20px]" />{l}</NavLink>)}
          <p className="mt-4 mb-1 px-3 text-[11px] font-medium text-slate-400">Workspace</p>
          {MORE.map(([k, l, i, to]) => (
            <NavLink key={k} to={to} className={link}><Icon name={i} className="text-[20px]" />{l}{k === 'notifications' && unread > 0 && <span className="ml-auto rounded-md bg-rose-600 text-white px-1.5 text-[10px] font-bold">{unread}</span>}</NavLink>
          ))}
        </nav>
        <div className="mt-auto rounded-lg border border-[#cfd8e3] p-3">
          <div className="flex items-center gap-2.5">
            <Avatar name={doctor.name || 'Doctor'} size={34} />
            <div className="min-w-0"><p className="text-[12.5px] font-semibold text-slate-900 truncate">{doctor.name || 'New doctor'}</p><p className="text-[11px] text-slate-500 truncate">{doctor.profile.specialty || 'Profile incomplete'}</p></div>
          </div>
          <div className="mt-2.5 flex items-center justify-between"><Badge tone={st.tone} icon={st.icon}>{st.label}</Badge>
            <button type="button" onClick={() => { logout(); nav(DOCTOR_PATHS.login); }} className="text-[12px] font-semibold text-slate-500 hover:text-brand-600">Log out</button></div>
        </div>
      </aside>

      {/* mobile top bar: shows the current page, not the app name */}
      {!immersive && (
        <header className={`lg:hidden sticky top-0 z-30 flex items-center justify-between gap-2 px-3 h-14 border-b ${isHome ? 'bg-white border-[#cfd8e3]' : 'bg-brand-900 border-brand-900'}`}>
          <div className="flex items-center gap-1.5 min-w-0">
            {isHome ? (
              <Link to={DOCTOR_PATHS.home} className="flex items-center gap-2 pl-1"><img src="/foster-mark.png" alt="" className="w-8 h-8 object-contain" /><span className="text-[14px] font-bold text-slate-900">Foster <span className="text-brand-600">Doctor</span></span></Link>
            ) : (
              <>
                <button type="button" onClick={() => (nested ? nav(-1) : nav(DOCTOR_PATHS.home))} aria-label="Go back" className="w-9 h-9 rounded-lg flex items-center justify-center text-white hover:bg-white/10"><Icon name="arrow_back" className="text-[22px]" /></button>
                <h1 className="text-[16px] font-semibold text-white truncate">{pageTitle}</h1>
              </>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Link to={DOCTOR_PATHS.availability} aria-label="Availability" className={`w-9 h-9 rounded-lg flex items-center justify-center ${isHome ? 'text-slate-600 hover:bg-slate-100' : 'text-white hover:bg-white/10'}`}><Icon name="calendar_clock" className="text-[22px]" /></Link>
            <Link to={DOCTOR_PATHS.notifications} aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} className={`relative w-9 h-9 rounded-lg flex items-center justify-center ${isHome ? 'text-slate-600 hover:bg-slate-100' : 'text-white hover:bg-white/10'}`}>
              <Icon name="notifications" className="text-[22px]" />{unread > 0 && <span className="absolute top-1 right-1 min-w-4 h-4 rounded-full bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center px-1">{unread}</span>}
            </Link>
          </div>
        </header>
      )}

      <main className={`relative lg:pl-60 ${immersive ? '' : 'px-4 pt-4 pb-24 lg:px-8 lg:pt-8 lg:pb-12'}`}>
        <div className={immersive ? '' : 'max-w-5xl mx-auto'}><Outlet /></div>
      </main>

      {/* mobile floating tab bar */}
      {!immersive && (
        <nav aria-label="Main" className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#cfd8e3] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1">
          {MAIN.map(([k, l, i, to, end]) => (
            <NavLink key={k} to={to} end={end} className="group flex flex-col items-center justify-center gap-0.5 min-w-0 py-1">
              {({ isActive }) => (
                <>
                  <span className={`h-9 w-9 rounded-lg flex items-center justify-center transition ${isActive ? 'bg-brand-600 text-white' : 'text-slate-500 group-hover:bg-brand-50'}`}><Icon name={i} className="text-[22px]" fill={isActive} /></span>
                  <span className={`text-[10.5px] leading-none truncate max-w-full ${isActive ? 'font-bold text-brand-600' : 'font-medium text-slate-500'}`}>{k === 'appointments' ? 'Schedule' : l}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      )}
      <Toast toast={toast} />
    </div>
  );
};
