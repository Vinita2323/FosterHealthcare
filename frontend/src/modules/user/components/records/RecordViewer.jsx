import React from 'react';

/** Shows a record's content: the file preview, or the structured prescription / lab report. */
export const RecordViewer = ({ record, content }) => {
  const file = content?.file ?? null;
  const structured = content?.structured ?? record.structured;

  if (structured?.kind === 'prescription') {
    return (
      <div className="text-[14px]">
        {record.isSampleData && <p className="text-[12px] text-on-surface-variant mb-2">Sample prescription from the demo consultation – not medical advice.</p>}
        <p className="text-on-surface-variant">{structured.summary}</p>
        <ul className="mt-2 flex flex-col gap-1.5">
          {structured.medicines.map((m) => (
            <li key={m.name} className="rounded-lg bg-surface-container-low px-3 py-2"><strong>{m.name}</strong> · {m.dosage} · {m.duration}</li>
          ))}
        </ul>
        <p className="mt-2">{structured.advice}</p>
        <p className="text-on-surface-variant mt-1">{structured.followUp}</p>
      </div>
    );
  }
  if (structured?.kind === 'lab_report') {
    return (
      <div className="text-[14px]">
        <p className="text-[12px] text-on-surface-variant mb-2">{structured.note}</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead><tr className="text-on-surface-variant"><th className="py-1 pr-2">Test</th><th className="pr-2">Result</th><th className="pr-2">Range</th></tr></thead>
            <tbody>
              {structured.results.map((r) => (
                <tr key={r.test} className="border-t border-surface-container"><td className="py-1.5 pr-2">{r.test}</td><td className="pr-2">{r.value} {r.unit}</td><td className="pr-2">{r.range}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }
  if (file?.dataUrl) {
    return file.mime === 'application/pdf' ? (
      <object data={file.dataUrl} type="application/pdf" aria-label={file.name} className="w-full h-[480px] rounded-xl border border-surface-container">
        <p className="p-3 text-[13px]">Your browser cannot show this PDF here. Use Download to open it.</p>
      </object>
    ) : (
      <img src={file.dataUrl} alt={record.title} className="max-w-full rounded-xl border border-surface-container" />
    );
  }
  if (record.file) {
    return (
      <p className="text-[13px] text-on-surface-variant bg-surface-container-low rounded-xl p-3">
        Preview not available. “{record.file.name}” is kept on this device only (demo) and was too large to keep, or the app was reloaded.
      </p>
    );
  }
  return null;
};
