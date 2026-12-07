/**
 * Consultation room service. The screen talks only to this interface:
 *
 *   createSession(appointmentId)      -> session  (server checks the join window and ownership)
 *   join(session, { audioOnly })      -> room     (starts the call; statuses arrive through onStatusChange)
 *   leave(room)                       -> Promise  (ends the call and tells the server)
 *   onStatusChange(room, callback)    -> unsubscribe
 *
 * Statuses: waiting · connecting · connected · reconnecting · completed · failed
 *
 * >>> REAL PROVIDER GOES HERE <<<
 * Replace `provider` below with an adapter for a video service (Twilio, Agora, Daily, Jitsi…) that
 * has the same four methods. Nothing in the screen needs to change.
 *
 * The mock provider connects to no one: it shows no doctor video and no fake vitals. It has test
 * controls (`simulate`) so every state of the room can be tried without a doctor.
 */
import { consultationsApi } from './api';

const mockProvider = {
  join(session, { audioOnly = false } = {}) {
    const listeners = new Set();
    const room = { session, audioOnly, status: 'waiting', timers: [], listeners };
    const set = (status, detail = null) => {
      room.status = status;
      room.detail = detail;
      listeners.forEach((fn) => fn(status, detail));
    };
    room.set = set;
    set('connecting');
    room.timers.push(setTimeout(() => set('waiting'), 1200));
    return room;
  },

  /** Test controls — only the mock has these. */
  simulate(room, what) {
    room.timers.forEach(clearTimeout);
    room.timers = [];
    if (what === 'doctor-joined') room.set('connected');
    else if (what === 'weak-connection') {
      room.set('reconnecting');
      room.timers.push(setTimeout(() => room.set(room.status === 'reconnecting' ? 'connected' : room.status), 4000));
    } else if (what === 'failure') room.set('failed', 'The connection to the room was lost.');
    else if (what === 'doctor-left') room.set('completed');
  },

  leave(room) {
    room.timers.forEach(clearTimeout);
    room.listeners.clear();
  }
};

const provider = mockProvider; // <- swap for the real provider adapter

export const consultations = {
  isMock: provider === mockProvider,

  createSession: (appointmentId) => consultationsApi.createSession(appointmentId),

  join: (session, options) => provider.join(session, options),

  onStatusChange(room, callback) {
    room.listeners.add(callback);
    return () => room.listeners.delete(callback);
  },

  /** Ends the call. `connected` is true only if the doctor was actually in the room. */
  async leave(room, { connected }) {
    provider.leave(room);
    return consultationsApi.end(room.session.appointmentId, { connected });
  },

  /** Mock-only test controls. */
  simulate: (room, what) => provider.simulate?.(room, what)
};
