export const DOCTOR_BASE = '/doctor';
const p = (s = '') => `${DOCTOR_BASE}${s}`;

export const DOCTOR_PATHS = {
  login: p('/login'),
  onboarding: p('/onboarding'),
  status: p('/status'),
  home: p(''),
  appointments: p('/appointments'),
  patients: p('/patients'),
  earnings: p('/earnings'),
  profile: p('/profile'),
  availability: p('/availability'),
  prescriptions: p('/prescriptions'),
  notifications: p('/notifications'),
  support: p('/support')
};

export const appointmentPath = (id) => p(`/appointments/${id}`);
export const consultPath = (id) => p(`/consult/${id}`);
export const writeRxPath = (apptId) => p(`/prescriptions/new/${apptId}`);
export const rxPath = (id) => p(`/prescriptions/${id}`);
