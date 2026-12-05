import React, { useId, useState } from 'react';

/**
 * Shows an address with a Change/Add button that opens an inline editor.
 * Pass `saved` (from the user's saved addresses) to offer them as quick choices.
 */
export const AddressField = ({ label, value, onChange, saved = [], placeholder = 'House/flat, street, area, city, pincode' }) => {
  const inputId = useId();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value || '');
  const [error, setError] = useState('');

  const startEditing = () => {
    setDraft(value || '');
    setError('');
    setEditing(true);
  };

  const save = () => {
    const text = draft.trim().replace(/\s+/g, ' ');
    if (text.length < 10) {
      setError('Enter the full address, including area and pincode.');
      return;
    }
    if (!/\b\d{6}\b/.test(text)) {
      setError('Include a 6-digit pincode.');
      return;
    }
    onChange(text);
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="flex flex-col gap-1.5">
        <label htmlFor={inputId} className="text-[12px] font-semibold text-on-surface-variant">
          {label}
        </label>
        <textarea
          id={inputId}
          rows={2}
          value={draft}
          maxLength={300}
          placeholder={placeholder}
          aria-invalid={!!error}
          onChange={(e) => {
            setDraft(e.target.value);
            setError('');
          }}
          className="w-full px-3 py-2 rounded-lg border border-[#d5dde3] bg-white text-[14px] text-on-surface placeholder:text-[#9aa6ab] focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
        />
        {error && <p className="text-[12px] text-error">{error}</p>}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={save}
            className="h-9 px-4 rounded-lg bg-primary text-on-primary text-[13px] font-semibold hover:bg-[#005a54] transition-colors"
          >
            Use this address
          </button>
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="h-9 px-4 rounded-lg bg-surface-container text-on-surface text-[13px] font-semibold hover:bg-surface-container-high transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
    <div className="flex items-start gap-2.5">
      <span className="material-symbols-outlined text-[19px] text-outline shrink-0" aria-hidden="true">
        location_on
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">{label}</p>
        <p className={`text-[13px] ${value ? 'text-on-surface' : 'text-error font-medium'}`}>{value || 'No address added yet'}</p>
      </div>
      <button type="button" onClick={startEditing} className="text-[13px] font-semibold text-primary hover:underline shrink-0">
        {value ? 'Change' : 'Add'}
      </button>
    </div>
    {saved.length > 1 && (
      <div className="flex flex-wrap gap-1.5 mt-2" role="group" aria-label="Saved addresses">
        {saved.map((a) => (
          <button
            key={a.id}
            type="button"
            aria-pressed={a.text === value}
            onClick={() => onChange(a.text)}
            className={`h-7 px-3 rounded-full text-[12px] font-semibold border ${a.text === value ? 'bg-primary text-on-primary border-primary' : 'bg-white text-on-surface-variant border-[#d5dde3] hover:bg-surface-container'}`}
          >
            {a.label}
          </button>
        ))}
      </div>
    )}
    </>
  );
};
