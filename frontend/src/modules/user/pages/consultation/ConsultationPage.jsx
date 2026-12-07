import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useAuth } from '../../context/contexts';
import { refreshBookingData, useAppointment } from '../../hooks/queries';
import { useNow } from '../../hooks/useCountdown';
import { consultations } from '../../services/consultations';
import { errorMessage } from '../../services/api';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';
import { Card, PageShell, PrimaryButton } from '../../components/common/PageShell';
import { FormAlert } from '../../components/auth/FormField';
import { statusLabel } from '../../constants/statuses';
import { JOIN_WINDOW_MINUTES } from '../../constants/config';
import { USER_PATHS, bookingPath } from '../../paths';
import { canJoin, endOf, startOf, timeUntil } from '../../utils/appointments';
import { formatSlot } from '../../utils/slots';

/** Plain-language reason for a camera / microphone problem. */
const mediaProblem = (e) => {
  switch (e?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Camera or microphone access is blocked. Allow it in your browser (the icon next to the web address), then try again.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No camera or microphone was found. Connect one, or join with audio only.';
    case 'NotReadableError':
    case 'AbortError':
      return 'Your camera or microphone is being used by another app. Close that app and try again.';
    default:
      return 'We could not start your camera or microphone. You can still join with audio only or ask the doctor to call you.';
  }
};

const networkHint = () => {
  if (!navigator.onLine) return { ok: false, text: 'You appear to be offline. Connect to the internet to join.' };
  const c = navigator.connection;
  if (c?.effectiveType && ['slow-2g', '2g'].includes(c.effectiveType)) return { ok: false, text: 'Your connection looks slow. Video may not work well – audio only is recommended.' };
  if (c?.downlink && c.downlink < 1) return { ok: false, text: 'Your connection looks weak. Audio only is recommended.' };
  return { ok: true, text: c?.effectiveType ? `Connection looks fine (${c.effectiveType}).` : 'You are online. We cannot measure your speed in this browser.' };
};

const STATE_COPY = {
  waiting: { icon: 'hourglass_top', title: 'Waiting for the doctor', body: 'You are in the room. The doctor will join at the scheduled time.' },
  connecting: { icon: 'sync', title: 'Connecting…', body: 'Setting up your call.' },
  connected: { icon: 'check_circle', title: 'Connected', body: 'You are connected with the doctor.' },
  reconnecting: { icon: 'wifi_find', title: 'Reconnecting…', body: 'Your connection dropped. Hold on while we reconnect – you do not need to rejoin.' },
  completed: { icon: 'task_alt', title: 'Consultation completed', body: 'Thank you. Your summary and prescription will appear in your booking.' },
  failed: { icon: 'error', title: 'Call failed', body: '' }
};

export const ConsultationPage = () => {
  const { appointmentId } = useParams();
  const { user } = useAuth();
  const { data: apt, error, isLoading, reload } = useAppointment(appointmentId);
  const now = useNow(15000);

  const [phase, setPhase] = useState('precheck'); // precheck | room | ended
  const [stream, setStream] = useState(null);
  const [mediaError, setMediaError] = useState('');
  const [audioOnly, setAudioOnly] = useState(false);
  const [checking, setChecking] = useState(false);
  const [problem, setProblem] = useState('');
  const [roomStatus, setRoomStatus] = useState('connecting');
  const [roomDetail, setRoomDetail] = useState('');
  const [callRequested, setCallRequested] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const roomRef = useRef(null);
  const connectedRef = useRef(false);
  const videoRef = useRef(null);
  const net = networkHint();

  const stopStream = useCallback((s) => s?.getTracks().forEach((t) => t.stop()), []);
  useEffect(() => () => stopStream(stream), [stream, stopStream]);
  useEffect(() => { if (videoRef.current && stream) videoRef.current.srcObject = stream; }, [stream, phase]);
  useEffect(() => { reload(); }, [appointmentId]); // eslint-disable-line react-hooks/exhaustive-deps
  // Leaving the page tears the call down
  useEffect(() => () => { if (roomRef.current) { roomRef.current.listeners?.clear(); } }, []);

  const checkDevices = async (wantVideo) => {
    setChecking(true);
    setMediaError('');
    stopStream(stream);
    setStream(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('unsupported'), { name: 'NotFoundError' });
      const s = await navigator.mediaDevices.getUserMedia({ audio: true, video: wantVideo });
      setStream(s);
    } catch (e) {
      setMediaError(mediaProblem(e));
    } finally {
      setChecking(false);
    }
  };

  if (error && !apt) return <PageShell title="Consultation" back={{ to: USER_PATHS.bookings, label: 'My bookings' }}><ErrorState error={error} onRetry={reload} title="We couldn't find this appointment" /></PageShell>;
  if (isLoading || !apt) return <LoadingState label="Loading consultation…" />;

  const remote = apt.mode === 'video' || apt.mode === 'audio';
  const wantVideo = apt.mode === 'video' && !audioOnly;
  const open = canJoin(apt, now);
  const back = bookingPath(apt.id);

  const join = async () => {
    setProblem('');
    try {
      const session = await consultations.createSession(apt.id);
      const room = consultations.join(session, { audioOnly: !wantVideo });
      roomRef.current = room;
      connectedRef.current = false;
      setRoomStatus(room.status);
      consultations.onStatusChange(room, (status, detail) => {
        if (status === 'connected') connectedRef.current = true;
        setRoomStatus(status);
        setRoomDetail(detail || '');
        if (status === 'completed') finish(true);
      });
      setPhase('room');
      refreshBookingData(user.id);
    } catch (e) {
      setProblem(errorMessage(e));
    }
  };

  const finish = async (connected) => {
    const room = roomRef.current;
    if (!room) return;
    roomRef.current = null;
    stopStream(stream);
    setStream(null);
    try { await consultations.leave(room, { connected: connected ?? connectedRef.current }); } catch { /* the booking page shows the real status */ }
    refreshBookingData(user.id);
    setRoomStatus(connected ?? connectedRef.current ? 'completed' : 'left');
    setPhase('ended');
  };

  const retry = async () => {
    const room = roomRef.current;
    if (room) { consultations.leave(room, { connected: false }).catch(() => {}); roomRef.current = null; }
    setPhase('precheck');
    setProblem('');
  };

  // --- Not joinable ---
  if (!remote || (!open && phase === 'precheck')) {
    const early = remote && now < startOf(apt);
    const over = remote && now >= endOf(apt);
    return (
      <PageShell title="Consultation" back={{ to: back, label: 'Booking details' }}>
        <Card>
          <div className="flex flex-col items-center text-center gap-2 py-4">
            <span className="material-symbols-outlined text-[40px] text-outline">{!remote ? 'apartment' : early ? 'schedule' : 'event_busy'}</span>
            <p className="text-[16px] font-bold">
              {!remote ? 'This is a clinic visit' : early ? `You can join ${JOIN_WINDOW_MINUTES} minutes before the start` : over ? 'This appointment time is over' : `This appointment is ${statusLabel('appointment', apt.status).toLowerCase()}`}
            </p>
            <p className="text-[13px] text-on-surface-variant">
              {!remote ? 'There is no online room for a clinic visit.' : early ? `Your appointment is ${formatSlot(apt.date, apt.time)} (${timeUntil(apt, now)}).` : 'Only confirmed video or audio appointments can be joined.'}
            </p>
            <Link to={back} className="mt-2 h-11 px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold flex items-center">Back to booking</Link>
          </div>
        </Card>
      </PageShell>
    );
  }

  // --- Ended ---
  if (phase === 'ended') {
    const done = roomStatus === 'completed';
    return (
      <PageShell title="Consultation" back={{ to: back, label: 'Booking details' }}>
        <Card>
          <div role="status" className="flex flex-col items-center text-center gap-2 py-4">
            <span className="material-symbols-outlined text-[40px] text-primary">{done ? 'task_alt' : 'logout'}</span>
            <p className="text-[16px] font-bold">{done ? 'Consultation completed' : 'You left the room'}</p>
            <p className="text-[13px] text-on-surface-variant">{done ? 'Your prescription (sample) is on the booking page and will be in your records.' : 'The doctor had not joined yet. You can come back until the end of your slot.'}</p>
            <Link to={back} className="mt-2 h-11 px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold flex items-center">View booking</Link>
          </div>
        </Card>
      </PageShell>
    );
  }

  // --- Pre-join checks ---
  if (phase === 'precheck') {
    return (
      <PageShell title="Before you join" subtitle={`${apt.doctor.name} · ${formatSlot(apt.date, apt.time)}`} back={{ to: back, label: 'Booking details' }}>
        {problem && <div className="mb-3"><FormAlert message={problem} /></div>}
        <Card title="Check your camera and microphone">
          {apt.mode === 'video' && (
            <div className="aspect-video max-h-[320px] w-full rounded-xl bg-[#0b1d26] overflow-hidden flex items-center justify-center mb-3">
              {stream && wantVideo ? (
                <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover [transform:scaleX(-1)]" />
              ) : (
                <p className="text-white/70 text-[13px] px-4 text-center">{wantVideo ? 'Your camera preview appears here' : 'Camera is off (audio only)'}</p>
              )}
            </div>
          )}
          {mediaError && <p role="alert" className="text-[13px] text-error mb-2">{mediaError}</p>}
          {stream && <p role="status" className="text-[13px] text-primary font-semibold mb-2">{wantVideo ? 'Camera and microphone are working.' : 'Microphone is working.'}</p>}
          <p className={`text-[13px] mb-3 flex items-center gap-1.5 ${net.ok ? 'text-on-surface-variant' : 'text-error'}`}>
            <span className="material-symbols-outlined text-[16px]">{net.ok ? 'wifi' : 'wifi_off'}</span>{net.text}
          </p>
          <PrimaryButton variant="secondary" onClick={() => checkDevices(wantVideo)} loading={checking} loadingText="Checking…">
            {stream ? 'Check again' : 'Allow & test devices'}
          </PrimaryButton>
          {apt.mode === 'video' && (
            <label className="flex items-center gap-2 text-[14px] mt-3">
              <input type="checkbox" className="w-4 h-4 accent-primary" checked={audioOnly} onChange={(e) => { setAudioOnly(e.target.checked); stopStream(stream); setStream(null); }} />
              Join with audio only (uses less data)
            </label>
          )}
        </Card>

        <p className="text-[12px] text-on-surface-variant mt-3 flex items-center gap-1.5"><span className="material-symbols-outlined text-[16px]">shield</span>This consultation is not recorded.</p>

        <div className="mt-3 flex flex-col gap-2">
          <PrimaryButton onClick={join}>Join now</PrimaryButton>
          {!net.ok && (
            <p className="text-[12px] text-on-surface-variant">You can still join; if it does not work use the options in the room.</p>
          )}
        </div>
      </PageShell>
    );
  }

  // --- In the room ---
  const copy = STATE_COPY[roomStatus] ?? STATE_COPY.waiting;
  const poor = roomStatus === 'reconnecting' || roomStatus === 'failed';
  return (
    <PageShell title="Consultation room" subtitle={apt.doctor.name} back={{ to: back, label: 'Booking details' }}>
      <div role="status" aria-live="polite" className="rounded-2xl bg-[#0b1d26] text-white p-5 mb-3 flex flex-col items-center text-center gap-2 min-h-[200px] justify-center">
        <span className={`material-symbols-outlined text-[44px] ${roomStatus === 'connecting' || roomStatus === 'reconnecting' ? 'animate-pulse' : ''}`}>{copy.icon}</span>
        <p className="text-[18px] font-bold">{copy.title}</p>
        <p className="text-[13px] text-white/75 max-w-sm">{roomStatus === 'failed' ? roomDetail || 'The call could not continue.' : copy.body}</p>
        {consultations.isMock && (
          <p className="text-[11px] text-white/60 mt-1 max-w-sm">Prototype room: no real video call is connected here, so no doctor video is shown.</p>
        )}
        {roomStatus === 'failed' && <PrimaryButton variant="secondary" onClick={retry}>Try again</PrimaryButton>}
      </div>

      {stream && wantVideo && (
        <div className="w-32 aspect-video rounded-lg overflow-hidden bg-black mb-3">
          <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover [transform:scaleX(-1)]" />
        </div>
      )}
      <p className="text-[12px] text-on-surface-variant mb-3">This consultation is not recorded.</p>

      {poor && (
        <Card title="Connection trouble?" className="mb-3">
          <div className="flex flex-col gap-2">
            {wantVideo && <PrimaryButton variant="secondary" onClick={() => { setAudioOnly(true); stopStream(stream); setStream(null); }}>Switch to audio only</PrimaryButton>}
            <PrimaryButton variant="secondary" disabled={callRequested} onClick={() => setCallRequested(true)}>{callRequested ? 'Request sent – the doctor will call you' : 'Ask the doctor to call me'}</PrimaryButton>
            <button type="button" onClick={() => setShowSteps(!showSteps)} className="text-[13px] font-semibold text-primary text-left hover:underline" aria-expanded={showSteps}>Steps to improve your connection</button>
            {showSteps && (
              <ol className="list-decimal pl-5 text-[13px] text-on-surface-variant flex flex-col gap-1">
                <li>Move closer to your Wi-Fi router, or switch to mobile data.</li>
                <li>Close other apps and browser tabs that use the internet.</li>
                <li>Turn your camera off and use audio only.</li>
                <li>If it still fails, leave and rejoin before your slot ends.</li>
              </ol>
            )}
          </div>
        </Card>
      )}

      <PrimaryButton variant="danger" onClick={() => finish(undefined)}>Leave consultation</PrimaryButton>

      {consultations.isMock && (
        <details className="mt-4 rounded-xl border border-dashed border-outline-variant p-3">
          <summary className="text-[12px] font-semibold text-on-surface-variant cursor-pointer">Test controls (prototype only)</summary>
          <div className="flex flex-wrap gap-2 mt-2">
            {[['doctor-joined', 'Doctor joins'], ['weak-connection', 'Weak connection'], ['failure', 'Call fails'], ['doctor-left', 'Doctor ends call']].map(([k, label]) => (
              <button key={k} type="button" onClick={() => roomRef.current && consultations.simulate(roomRef.current, k)} className="h-8 px-3 rounded-lg bg-surface-container text-[12px] font-semibold">{label}</button>
            ))}
          </div>
        </details>
      )}
    </PageShell>
  );
};
