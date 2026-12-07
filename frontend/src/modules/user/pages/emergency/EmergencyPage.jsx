import React, { useEffect, useState } from 'react';
import { useAuth, usePatient } from '../../context/contexts';
import { useHospitals } from '../../hooks/queries';
import { emergencyApi, errorMessage } from '../../services/api';
import { EMERGENCY_NUMBERS, EMERGENCY_PARTNERS, FIRST_AID, HEALTH_HELPLINE } from '../../constants/civic';
import { statusLabel } from '../../constants/statuses';
import { USER_PATHS, hospitalPath } from '../../paths';
import { Card, PageShell, PrimaryButton } from '../../components/common/PageShell';
import { FormAlert } from '../../components/auth/FormField';
import { Link } from 'react-router';
import { formatDate } from '../hospitals/hospitalConfig';

const CallButton = ({ number, label, detail, primary }) => (
  <a href={`tel:${number}`} className={`min-h-14 py-2 px-3 rounded-xl flex items-center gap-3 active:scale-[0.98] transition-all ${primary ? 'bg-error text-white' : 'bg-error-container/60 text-on-error-container'}`}>
    <span className="material-symbols-outlined text-[22px] shrink-0" aria-hidden="true">call</span>
    <span className="flex-1 min-w-0"><span className="block text-[14px] font-bold leading-snug">Call {number} · {label}</span><span className={`block text-[12px] leading-snug ${primary ? 'text-white/85' : 'text-on-surface-variant'}`}>{detail}</span></span>
  </a>
);

const messagePreview = (name, loc, phone) => {
  const link = loc.lat != null ? `https://www.google.com/maps?q=${loc.lat},${loc.lng}` : '';
  return `${name} needs urgent help. Location: ${loc.text || (link ? 'shared as a map link' : '…')}${link ? ` ${link}` : ''}. Time: ${new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}. Call back on ${phone}.`;
};

/**
 * /user/emergency — the call buttons, contacts and first-aid text are built into the app and never wait for
 * the network. Location is only read after "Use my location", and nothing is sent until the user presses Share/Send.
 */
export const EmergencyPage = () => {
  const { user } = useAuth();
  const { profile } = usePatient();
  const contacts = profile?.emergencyContacts ?? [];
  const [loc, setLoc] = useState({ text: '', lat: null, lng: null });
  const [geoMsg, setGeoMsg] = useState('');
  const [chosen, setChosen] = useState([]);
  const [alertBusy, setAlertBusy] = useState(false);
  const [alertErr, setAlertErr] = useState('');
  const [alertResult, setAlertResult] = useState(null);
  const [callback, setCallback] = useState(String(user?.phone ?? '').replace(/\D/g, '').slice(-10));
  const [notes, setNotes] = useState('');
  const [reqBusy, setReqBusy] = useState(false);
  const [reqErr, setReqErr] = useState('');
  const [request, setRequest] = useState(null);

  const hasLoc = !!(loc.text.trim() || loc.lat != null);
  const hospitals = useHospitals({ emergency: '1', ...(loc.lat != null ? { lat: loc.lat.toFixed(4), lng: loc.lng.toFixed(4) } : {}) });

  const locate = () => {
    if (!navigator.geolocation) { setGeoMsg('Your browser cannot share a location. Type a landmark instead.'); return; }
    setGeoMsg('Locating…');
    navigator.geolocation.getCurrentPosition(
      (p) => { setLoc((l) => ({ ...l, lat: p.coords.latitude, lng: p.coords.longitude })); setGeoMsg('Location found. Check it, then share only if you want to.'); },
      () => setGeoMsg('We could not get your location. Type an address or landmark instead.'),
      { timeout: 8000 }
    );
  };

  const toggle = (id) => setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  const sendAlert = async () => {
    setAlertBusy(true); setAlertErr('');
    try { setAlertResult(await emergencyApi.alertContacts({ contactIds: chosen, location: loc })); } catch (e) { setAlertErr(`${errorMessage(e)} Please call your contacts directly.`); } finally { setAlertBusy(false); }
  };

  const sendRequest = async (partnerId) => {
    setReqBusy(true); setReqErr('');
    try { setRequest(await emergencyApi.createRequest({ partnerId, location: loc, callback, notes })); } catch (e) { setReqErr(`${errorMessage(e)} Call 108 or 112 now if this is urgent.`); } finally { setReqBusy(false); }
  };
  const requestId = request?.id;
  const requestStatus = request?.status;
  useEffect(() => {
    if (!requestId || ['closed', 'failed'].includes(requestStatus)) return undefined;
    const t = setInterval(async () => { try { setRequest(await emergencyApi.getRequest(requestId)); } catch { /* keep showing the last known status */ } }, 5000);
    return () => clearInterval(t);
  }, [requestId, requestStatus]);

  return (
    <PageShell title="Emergency help" subtitle="Tap a number to call from your phone">
      <p className="text-[13px] text-on-surface-variant mb-3">These buttons open your phone’s dialler. This app does not place the call for you, and it does not send an ambulance on its own.</p>
      <div className="flex flex-col gap-2" data-testid="call-buttons">
        {EMERGENCY_NUMBERS.map((n) => <CallButton key={n.number} {...n} />)}
        <CallButton {...HEALTH_HELPLINE} />
      </div>

      <Card title="Your emergency contacts" className="mt-4">
        {contacts.length === 0 ? (
          <p className="text-[13px] text-on-surface-variant">No contacts saved. <Link to={USER_PATHS.emergencyContacts} className="text-primary font-semibold">Add emergency contacts</Link></p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {contacts.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-surface-container-low text-[13px]">
                <span className="min-w-0 truncate"><strong>{c.name}</strong><span className="text-on-surface-variant"> · {c.relation}</span></span>
                {c.phone ? <a href={`tel:${c.phone}`} className="font-semibold text-primary shrink-0">Call</a> : <span className="text-[12px] text-on-surface-variant">No number</span>}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="What to do while you wait" className="mt-3">
        <div className="flex flex-col gap-1.5">
          {FIRST_AID.map((f) => (
            <details key={f.title} className="rounded-xl bg-surface-container-low px-3 py-2">
              <summary className="text-[14px] font-semibold cursor-pointer">{f.title}</summary>
              <ol className="list-decimal pl-5 mt-1.5 text-[13px] flex flex-col gap-1">{f.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            </details>
          ))}
        </div>
        <p className="text-[11px] text-on-surface-variant mt-2">General first-aid guidance only. It does not replace a doctor or an emergency service.</p>
      </Card>

      <Card title="Where are you?" className="mt-3">
        <p className="text-[12px] text-on-surface-variant mb-2">Your location is only read when you tap the button, and nothing is shared until you press Send below.</p>
        <button type="button" onClick={locate} className="h-10 px-4 rounded-xl bg-surface-container text-[13px] font-semibold">Use my location</button>
        {geoMsg && <p role="status" className="text-[12px] mt-2">{geoMsg}</p>}
        {loc.lat != null && <p className="text-[12px] mt-1">Map point: {loc.lat.toFixed(4)}, {loc.lng.toFixed(4)} <button type="button" onClick={() => setLoc((l) => ({ ...l, lat: null, lng: null }))} className="text-primary font-semibold ml-1">Remove</button></p>}
        <label htmlFor="landmark" className="block text-[13px] font-semibold text-on-surface-variant mt-3">Address or landmark</label>
        <input id="landmark" value={loc.text} maxLength={200} onChange={(e) => setLoc((l) => ({ ...l, text: e.target.value }))} placeholder="For example: near the main bus stand" className="mt-1 w-full h-11 rounded-xl border border-outline-variant bg-white px-3 text-[14px]" />
      </Card>

      <Card title="Alert my contacts" className="mt-3">
        {contacts.length === 0 ? <p className="text-[13px] text-on-surface-variant">Add emergency contacts in your profile to use this.</p> : (
          <>
            <fieldset><legend className="sr-only">Contacts to alert</legend>
              {contacts.map((c) => (
                <label key={c.id} className="flex items-center gap-2 py-1.5 text-[14px]"><input type="checkbox" className="accent-primary w-4 h-4" checked={chosen.includes(c.id)} onChange={() => toggle(c.id)} />{c.name} <span className="text-on-surface-variant text-[12px]">{c.phone ? '' : '(no number)'}</span></label>
              ))}
            </fieldset>
            <p className="text-[12px] font-semibold mt-2">Message preview</p>
            <p className="text-[13px] rounded-xl bg-surface-container-low p-3 mt-1 break-words" data-testid="alert-preview">{messagePreview(user.name, loc, user.phone)}</p>
            <p className="text-[11px] text-on-surface-variant mt-1">It contains your name, location, time and callback number. It does not include any health details.</p>
            {alertErr && <div className="mt-2"><FormAlert message={alertErr} /></div>}
            <div className="mt-2"><PrimaryButton onClick={sendAlert} loading={alertBusy} loadingText="Sending…" disabled={chosen.length === 0 || !hasLoc}>Send alert</PrimaryButton></div>
            {chosen.length === 0 && <p className="text-[12px] text-on-surface-variant mt-1">Choose at least one contact.</p>}
            {!hasLoc && <p className="text-[12px] text-on-surface-variant mt-1">Add your location or a landmark first.</p>}
            {alertResult && (
              <div role="status" className="mt-3">
                <p className="text-[13px] font-semibold">Alert recorded</p>
                <ul className="mt-1 flex flex-col gap-1">{alertResult.deliveries.map((d) => <li key={d.contactId} className="text-[13px]"><strong>{d.name}</strong>: {d.status === 'sent' ? 'Sent' : 'Not sent'} <span className="text-on-surface-variant">– {d.note}</span></li>)}</ul>
                <p className="text-[11px] text-on-surface-variant mt-1">Always call as well if you can.</p>
              </div>
            )}
          </>
        )}
      </Card>

      <Card title="Ambulance partners" className="mt-3">
        <ul className="flex flex-col gap-3">
          {EMERGENCY_PARTNERS.map((p) => (
            <li key={p.id} className="rounded-xl border border-outline-variant p-3">
              <p className="text-[14px] font-semibold">{p.name}</p>
              <p className="text-[12px] text-on-surface-variant">{p.note}</p>
              {p.liveDispatch ? (
                request && request.partnerId === p.id ? (
                  <div role="status" className="mt-2">
                    <p className="text-[13px] font-bold">{statusLabel('emergency', request.status)}</p>
                    {request.status === 'sent' && <p className="text-[12px]">Awaiting provider confirmation. Call 108 or 112 if this is urgent.</p>}
                    <ol className="mt-1 flex flex-col gap-0.5">{request.timeline.map((t, i) => <li key={i} className="text-[12px] text-on-surface-variant">{formatDate(t.at)} · {t.note}</li>)}</ol>
                    {!['closed', 'failed'].includes(request.status) && <button type="button" onClick={async () => setRequest(await emergencyApi.closeRequest(request.id))} className="mt-2 h-9 px-3 rounded-lg border border-outline-variant text-[13px] font-semibold">Close this request</button>}
                  </div>
                ) : (
                  <div className="mt-2 flex flex-col gap-2">
                    <label className="text-[13px] font-semibold text-on-surface-variant" htmlFor={`cb-${p.id}`}>Callback number</label>
                    <input id={`cb-${p.id}`} inputMode="numeric" maxLength={10} value={callback} onChange={(e) => setCallback(e.target.value.replace(/\D/g, ''))} className="h-11 rounded-xl border border-outline-variant bg-white px-3 text-[14px]" />
                    <label className="text-[13px] font-semibold text-on-surface-variant" htmlFor={`nt-${p.id}`}>Notes for the crew (optional, no diagnosis)</label>
                    <input id={`nt-${p.id}`} value={notes} maxLength={200} onChange={(e) => setNotes(e.target.value)} placeholder="For example: second floor, gate on the left" className="h-11 rounded-xl border border-outline-variant bg-white px-3 text-[14px]" />
                    {reqErr && <FormAlert message={reqErr} />}
                    <PrimaryButton onClick={() => sendRequest(p.id)} loading={reqBusy} loadingText="Sending…" disabled={!hasLoc || callback.length !== 10}>Send request</PrimaryButton>
                    {!hasLoc && <p className="text-[12px] text-on-surface-variant">Add your location above first.</p>}
                  </div>
                )
              ) : (
                <p className="mt-2 text-[13px]">{p.phone ? <a className="text-primary font-semibold" href={`tel:${p.phone}`}>Call directly: {p.phone}</a> : 'Call directly. No phone number is set up in this demo.'}</p>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Hospitals with emergency services" className="mt-3">
        {hospitals.error && !hospitals.data ? <p className="text-[13px] text-on-surface-variant">The list could not load. The call buttons above still work.</p>
          : !hospitals.data ? <p className="text-[13px] text-on-surface-variant">Loading…</p> : (
            <ul className="flex flex-col gap-2">
              {hospitals.data.map((h) => (
                <li key={h.id} className="text-[13px] rounded-xl bg-surface-container-low p-3">
                  <Link to={hospitalPath(h.id)} className="font-semibold text-primary">{h.name}</Link> <span className="text-on-surface-variant">· {h.distanceKm} km{h.distanceFromYou ? '' : ' (from a sample centre)'}</span>
                  <p className="text-on-surface-variant">{h.phone ? <a className="text-primary font-semibold" href={`tel:${h.phone}`}>{h.phone}</a> : 'Phone not available'} · {h.lastVerified ? `Last verified ${formatDate(h.lastVerified)}` : 'Not verified (sample)'}</p>
                </li>
              ))}
            </ul>
          )}
        <p className="text-[11px] text-on-surface-variant mt-2">Bed availability is not shown because no source provides it.</p>
      </Card>
    </PageShell>
  );
};
