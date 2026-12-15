'use client';
import { useState } from 'react';
import { useGridUi } from '../GridContext';
import { inputClass } from '../../features/filter/filters/shared';
import { IconCheck, IconCopy, IconPencil, IconStar, IconTrash } from '../Icons';

// The same small, muted icon buttons as the header cells' filter and menu buttons.
const iconBtn = 'rounded p-1 text-dg-muted hover:bg-dg-bg hover:text-dg-text';
// The same text buttons as the Columns panel's "Reset columns".
const textBtn = 'shrink-0 rounded-dg px-2 py-1 text-xs text-dg-accent hover:bg-dg-hover';

/** Saved views: switch, save, save as new, rename, duplicate, delete and set default. */
export function ViewsPanel({ onApplied }: { onApplied?: () => void }) {
  const { grid } = useGridUi();
  const { views, locale: t } = grid;
  const [newName, setNewName] = useState('');
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  // Delete takes a second click: the first one arms the button.
  const [armed, setArmed] = useState<string | null>(null);
  const active = views.activeView;

  return (
    <div className="flex flex-col gap-2 p-2">
      <ul className="flex flex-col" aria-label={t.views}>
        {views.state.views.length === 0 ? <li className="px-2 py-3 text-center text-xs text-dg-muted">{t.noView}</li> : null}
        {views.state.views.map((v) => {
          const isActive = v.id === views.state.activeViewId;
          const isDefault = v.id === views.state.defaultViewId;
          return (
            <li key={v.id} className="group/view flex items-center gap-1.5 rounded-dg px-1.5 py-1 hover:bg-dg-hover focus-within:bg-dg-hover">
              <span aria-hidden className="flex w-4 shrink-0 justify-center text-dg-accent">
                {isActive ? <IconCheck /> : null}
              </span>
              {renaming === v.id ? (
                <form
                  className="min-w-0 flex-1"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (renameText.trim()) views.rename(v.id, renameText.trim());
                    setRenaming(null);
                  }}
                >
                  <input
                    autoFocus
                    className={inputClass}
                    aria-label={`${t.renameView} ${v.name}`}
                    value={renameText}
                    onChange={(e) => setRenameText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key !== 'Escape') return;
                      e.preventDefault();
                      e.stopPropagation();
                      setRenaming(null);
                    }}
                    onBlur={(e) => e.currentTarget.form?.requestSubmit()}
                  />
                </form>
              ) : (
                <button
                  type="button"
                  aria-current={isActive || undefined}
                  className={`flex min-w-0 flex-1 items-center gap-1.5 py-0.5 text-start ${isActive ? 'font-semibold' : ''}`}
                  onClick={() => {
                    views.apply(v.id);
                    onApplied?.();
                  }}
                >
                  <span className="truncate">{v.name}</span>
                  {isActive && views.modified ? (
                    <span className="size-2 shrink-0 rounded-full bg-dg-accent" role="img" aria-label={t.viewModified} title={t.viewModified} />
                  ) : null}
                  {isDefault ? (
                    <span className="flex shrink-0 items-center gap-0.5 text-xs font-normal text-dg-muted">
                      <IconStar width={10} height={10} fill="currentColor" />
                      {t.defaultView}
                    </span>
                  ) : null}
                  {v.readOnly ? <span className="shrink-0 text-xs font-normal text-dg-muted">{t.builtIn}</span> : null}
                </button>
              )}
              {renaming === v.id ? null : (
                <span
                  className={`flex shrink-0 items-center opacity-0 group-hover/view:opacity-100 group-focus-within/view:opacity-100 [@media(hover:none)]:opacity-100 ${armed === v.id ? 'opacity-100' : ''}`}
                >
                  {!v.readOnly ? (
                    <button
                      type="button"
                      className={iconBtn}
                      aria-label={`${t.renameView} ${v.name}`}
                      title={t.renameView}
                      onClick={() => {
                        setRenaming(v.id);
                        setRenameText(v.name);
                      }}
                    >
                      <IconPencil />
                    </button>
                  ) : null}
                  <button type="button" className={iconBtn} aria-label={`${t.duplicateView} ${v.name}`} title={t.duplicateView} onClick={() => views.duplicate(v.id)}>
                    <IconCopy />
                  </button>
                  <button
                    type="button"
                    className={iconBtn}
                    aria-label={`${t.setDefaultView} ${v.name}`}
                    aria-pressed={isDefault}
                    title={t.setDefaultView}
                    onClick={() => views.setDefault(isDefault ? null : v.id)}
                  >
                    <IconStar fill={isDefault ? 'currentColor' : 'none'} />
                  </button>
                  {!v.readOnly ? (
                    <button
                      type="button"
                      className={armed === v.id ? 'rounded px-1.5 py-0.5 text-xs font-medium text-dg-danger hover:bg-dg-bg' : `${iconBtn} hover:text-dg-danger`}
                      aria-label={`${t.deleteView} ${v.name}`}
                      title={t.deleteView}
                      onBlur={() => setArmed(null)}
                      onClick={() => {
                        if (armed === v.id) {
                          views.remove(v.id);
                          setArmed(null);
                        } else setArmed(v.id);
                      }}
                    >
                      {armed === v.id ? t.deleteView : <IconTrash />}
                    </button>
                  ) : null}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {active && !active.readOnly && views.modified ? (
        <div className="flex items-center gap-2 border-t border-dg-border ps-2 pt-2">
          <span className="min-w-0 flex-1 truncate text-xs text-dg-muted">{t.viewModified}</span>
          <button type="button" className={textBtn} onClick={() => views.saveActive()}>
            {t.saveView} “{active.name}”
          </button>
        </div>
      ) : null}
      <form
        className="flex gap-1 border-t border-dg-border pt-2"
        onSubmit={(e) => {
          e.preventDefault();
          views.saveAsNew(newName.trim() || t.newViewName);
          setNewName('');
        }}
      >
        <input className={inputClass} aria-label={t.viewName} placeholder={t.newViewName} value={newName} onChange={(e) => setNewName(e.target.value)} />
        <button type="submit" className={textBtn}>
          {t.saveAsNewView}
        </button>
      </form>
    </div>
  );
}
