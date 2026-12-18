import React, { useState, useEffect } from 'react';
import { ModelMetadata, RelationOptionDto, validateRecordPayload } from '@craft/contract';
import { ModalFrame } from '../primitives/ModalFrame';

export interface MetadataFormModalProps {
  open: boolean;
  metadata: ModelMetadata;
  relations?: Record<string, RelationOptionDto[]>;
  onClose: () => void;
  onSubmit: (values: Record<string, unknown>) => Promise<void> | void;
}

export const MetadataFormModal: React.FC<MetadataFormModalProps> = ({
  open,
  metadata,
  relations = {},
  onClose,
  onSubmit,
}) => {
  const formFields = metadata.fields.filter(
    (f) => !f.readOnly && f.showInForm !== false && f.type !== 'one2many',
  );

  const buildDefaults = () => {
    const init: Record<string, unknown> = {};
    for (const f of formFields) {
      if (f.type === 'many2many') {
        init[f.name] = Array.isArray(f.defaultValue) ? f.defaultValue : [];
      } else {
        init[f.name] =
          f.defaultValue !== undefined ? String(f.defaultValue) : '';
      }
    }
    return init;
  };

  const [values, setValues] = useState<Record<string, unknown>>(buildDefaults);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setValues(buildDefaults());
      setErrors({});
      setSubmitting(false);
    }
  }, [open, metadata.model]);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateRecordPayload(metadata.fields, values);
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(result.sanitized);
      onClose();
    } catch (err) {
      setErrors({
        _form:
          err instanceof Error ? err.message : 'Unable to save record right now.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalFrame
      open={open}
      title={`New ${metadata.singularTitle}`}
      subtitle={`Metadata-driven form · Addon: ${metadata.addonName} (${metadata.model})`}
      onClose={onClose}
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleFormSubmit} className="space-y-3">
        {errors._form && (
          <div className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/35 rounded px-3 py-2">
            {errors._form}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {formFields.map((field) => {
            const inputId = `meta-field-${metadata.model}-${field.name}`;
            const isFullWidth =
              field.type === 'textarea' ||
              field.type === 'many2many' ||
              formFields.length <= 3;
            const m2mOptions =
              relations[field.name] && relations[field.name].length > 0
                ? relations[field.name]
                : (field.options ?? []).map((o) => ({ id: o.value, label: o.label }));

            return (
              <div
                key={field.name}
                className={isFullWidth ? 'sm:col-span-2' : ''}
              >
                <label
                  htmlFor={inputId}
                  className="block text-xs font-medium text-slate-200 mb-1"
                >
                  {field.label}
                  {field.required && (
                    <span className="text-[#FF3CA6] ml-0.5">*</span>
                  )}
                </label>

                {field.type === 'many2many' ? (
                  <div
                    id={inputId}
                    className="flex flex-wrap gap-1.5 p-2 rounded bg-[#080B12] border border-slate-700"
                  >
                    {m2mOptions.map((opt) => {
                      const selected = Array.isArray(values[field.name])
                        ? (values[field.name] as unknown[]).map(String)
                        : [];
                      const active = selected.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            const next = active
                              ? selected.filter((v) => v !== opt.id)
                              : [...selected, opt.id];
                            setValues((prev) => ({ ...prev, [field.name]: next }));
                          }}
                          className={`px-2 py-1 rounded border text-[11px] font-medium transition-colors ${
                            active
                              ? 'border-[#D4FF00]/70 bg-[#D4FF00]/15 text-[#D4FF00]'
                              : 'border-slate-700 bg-[#0D111C] text-slate-300 hover:border-cyan-400/60'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                ) : field.type === 'many2one' ? (
                  <select
                    id={inputId}
                    value={String(values[field.name] ?? '')}
                    onChange={(e) => {
                      const chosenId = e.target.value;
                      const chosenOpt = (relations[field.name] ?? []).find(
                        (o) => o.id === chosenId,
                      );
                      setValues((prev) => ({
                        ...prev,
                        [field.name]: chosenId,
                        ...(chosenOpt && field.name === 'customerId'
                          ? { counterparty: chosenOpt.label }
                          : {}),
                      }));
                    }}
                    className="w-full px-3 py-2 rounded bg-[#080B12] border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                  >
                    <option value="">-- Select {field.label} --</option>
                    {(relations[field.name] ?? []).map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : field.type === 'select' || field.type === 'status' ? (
                  <select
                    id={inputId}
                    value={String(values[field.name] ?? '')}
                    onChange={(e) =>
                      setValues((prev) => ({
                        ...prev,
                        [field.name]: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded bg-[#080B12] border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                  >
                    {(field.options ?? []).map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : field.type === 'textarea' || field.type === 'html' ? (
                  <textarea
                    id={inputId}
                    rows={3}
                    value={String(values[field.name] ?? '')}
                    placeholder={field.placeholder}
                    onChange={(e) =>
                      setValues((prev) => ({
                        ...prev,
                        [field.name]: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded bg-[#080B12] border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                ) : (
                  <input
                    id={inputId}
                    type={
                      field.type === 'number' ||
                      field.type === 'currency' ||
                      field.type === 'monetary' ||
                      field.type === 'percentage'
                        ? 'number'
                        : field.type === 'date'
                        ? 'date'
                        : 'text'
                    }
                    value={String(values[field.name] ?? '')}
                    placeholder={field.placeholder}
                    onChange={(e) =>
                      setValues((prev) => ({
                        ...prev,
                        [field.name]: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded bg-[#080B12] border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                )}

                {errors[field.name] && (
                  <p className="text-[11px] text-rose-400 mt-1">
                    {errors[field.name]}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded text-xs text-slate-300 hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 chamfer-sm bg-[#D4FF00] hover:bg-[#e1ff4d] disabled:opacity-60 text-[#07090E] text-xs font-bold transition-colors"
          >
            {submitting ? 'Saving...' : `Create ${metadata.singularTitle}`}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
};
