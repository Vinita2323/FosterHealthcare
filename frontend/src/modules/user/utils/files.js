import { MOCK_FILE_KEEP_BYTES, UPLOAD_RULES } from '../constants/config';

/** Checks a chosen file before upload. Returns an error message, or '' when it is fine. */
export const checkFile = (file) => {
  if (!file) return 'Choose a file to upload.';
  if (!UPLOAD_RULES.types[file.type]) return 'Only PDF, JPG or PNG files can be uploaded.';
  if (file.size === 0) return 'This file is empty.';
  if (file.size > UPLOAD_RULES.maxBytes) return 'This file is larger than 10 MB. Choose a smaller file.';
  return '';
};

const toDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

/** What the API receives for a file. Small files carry their content so they can be opened again after a reload (demo storage). */
export const fileForUpload = async (file) => ({
  name: file.name,
  mime: file.type,
  size: file.size,
  dataUrl: file.size <= MOCK_FILE_KEEP_BYTES ? await toDataUrl(file) : null
});

export const formatSize = (bytes) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

/** Saves a record's file or content to the device. */
export const downloadRecord = ({ title, file, structured }) => {
  let href;
  let name;
  if (file?.dataUrl) {
    href = file.dataUrl;
    name = file.name;
  } else if (structured) {
    const lines = [title, ''];
    if (structured.kind === 'prescription') {
      lines.push(structured.summary, '', ...structured.medicines.map((m) => `- ${m.name}: ${m.dosage}, ${m.duration}`), '', structured.advice, structured.followUp);
    } else {
      lines.push(structured.note, '', ...structured.results.map((r) => `${r.test}: ${r.value} ${r.unit} (range ${r.range})`));
    }
    href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/plain' }));
    name = `${title.replace(/[^\w]+/g, '_')}.txt`;
  } else {
    return false;
  }
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  return true;
};
