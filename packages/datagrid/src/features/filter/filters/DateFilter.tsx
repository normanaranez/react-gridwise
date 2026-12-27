'use client';
import { useGridUi } from '../../../components/GridContext';
import { useLocale } from '../../i18n/LocaleProvider';
import { dateFilterOps, dateFilterTexts, dateOpNeedsValue, datePresets, type DateFilterOp, type DateFilterValue } from '@gridwise/core';
import { Field, inputClass, type FilterEditorProps } from './shared';

/** `presets={false}` leaves out the preset buttons; the menu still has them. */
export function DateFilter({ value, onChange, label, presets = true }: FilterEditorProps<DateFilterValue> & { presets?: boolean }) {
  const t = useLocale();
  const op = value?.op ?? 'on';
  const texts = dateFilterTexts(t);
  const offered = datePresets(useGridUi().props.dateFilterPresets);
  const set = (patch: Partial<DateFilterValue>) => onChange({ kind: 'date', op, ...value, ...patch });
  return (
    <div className="flex flex-col gap-2">
      {presets && offered.length ? (
        <div className="flex flex-wrap gap-1" role="group" aria-label={label}>
          {offered.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={op === p}
              onClick={() => onChange({ kind: 'date', op: p })}
              className={`rounded-dg border px-2 py-0.5 text-xs ${op === p ? 'border-dg-accent bg-dg-accent text-dg-accent-text' : 'border-dg-input-border'}`}
            >
              {texts[p]}
            </button>
          ))}
        </div>
      ) : null}
      <Field label={t.filterOperator}>
        <select
          className={inputClass}
          value={op}
          aria-label={`${label} ${t.filterOperator}`}
          onChange={(e) => set({ op: e.target.value as DateFilterOp })}
        >
          {dateFilterOps(offered, op).map((o) => (
            <option key={o} value={o}>
              {texts[o]}
            </option>
          ))}
        </select>
      </Field>
      {dateOpNeedsValue(op) ? (
        <Field label={t.filterValue}>
          <input
            type="date"
            className={inputClass}
            value={value?.value ?? ''}
            aria-label={`${label} ${t.filterValue}`}
            onChange={(e) => set({ value: e.target.value || undefined })}
          />
        </Field>
      ) : null}
      {op === 'between' ? (
        <Field label={t.filterValueTo}>
          <input
            type="date"
            className={inputClass}
            value={value?.valueTo ?? ''}
            aria-label={`${label} ${t.filterValueTo}`}
            onChange={(e) => set({ valueTo: e.target.value || undefined })}
          />
        </Field>
      ) : null}
    </div>
  );
}
