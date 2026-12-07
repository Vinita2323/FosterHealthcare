export const SERVICE_LABELS = { opd: 'OPD', emergency: 'Emergency', imaging: 'Imaging', inpatient: 'Inpatient' };

export const formatDate = (iso) => new Date(iso).toLocaleDateString('en-IN', { dateStyle: 'medium' });
