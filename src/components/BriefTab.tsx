import { useState } from 'react';
import {
  CheckSquare,
  ClipboardCopy,
  Download,
  Plus,
  RotateCcw,
  Square,
  Trash2,
} from 'lucide-react';
import { TO_BE_CONFIRMED } from '../engine/briefBuilder';
import type { BriefItem, ChecklistItem } from '../engine/types';

interface BriefTabProps {
  briefItems: BriefItem[];
  checklist: ChecklistItem[];
  includeOriginalInExport: boolean;
  onToggleIncludeOriginal: () => void;
  onUpdateBriefValue: (decisionId: string, value: string) => void;
  onToggleChecklist: (id: string) => void;
  onUpdateChecklistLabel: (id: string, label: string) => void;
  onAddChecklistItem: (label: string) => void;
  onDeleteChecklistItem: (id: string) => void;
  onResetDraft: () => void;
  onCopyBrief: () => void;
  onDownloadBrief: () => void;
}

export function BriefTab({
  briefItems,
  checklist,
  includeOriginalInExport,
  onToggleIncludeOriginal,
  onUpdateBriefValue,
  onToggleChecklist,
  onUpdateChecklistLabel,
  onAddChecklistItem,
  onDeleteChecklistItem,
  onResetDraft,
  onCopyBrief,
  onDownloadBrief,
}: BriefTabProps) {
  const [newItemText, setNewItemText] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newItemText.trim();
    if (!trimmed) return;
    onAddChecklistItem(trimmed);
    setNewItemText('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h3 className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>
            Editable Project Brief &amp; Deliverables Checklist
          </h3>
          <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
            Only confirmed items are filled in. Unresolved fields strictly read{' '}
            <span className="font-mono-meta font-medium">{TO_BE_CONFIRMED}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onResetDraft}
            className="focus-ring inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--ink-secondary)',
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={onDownloadBrief}
            className="focus-ring inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--ink)',
            }}
          >
            <Download className="h-3.5 w-3.5" />
            <span>.md</span>
          </button>
          <button
            type="button"
            onClick={onCopyBrief}
            className="focus-ring inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
          >
            <ClipboardCopy className="h-3.5 w-3.5" />
            <span>Copy Markdown</span>
          </button>
        </div>
      </div>

      <section className="paper-card overflow-hidden rounded-xl" aria-label="Brief fields">
        <div
          className="border-b px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider"
          style={{
            backgroundColor: 'var(--surface-elevated)',
            borderColor: 'var(--border)',
            color: 'var(--ink-muted)',
          }}
        >
          Draft Brief Fields (inline editable)
        </div>

        <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
          {briefItems.map((item) => {
            const isTbc = item.value.trim() === TO_BE_CONFIRMED;
            const statusColor =
              item.status === 'Confirmed'
                ? 'var(--confirmed-fg)'
                : item.status === 'Unclear'
                ? 'var(--unclear-fg)'
                : 'var(--missing-fg)';
            const statusBg =
              item.status === 'Confirmed'
                ? 'var(--confirmed-bg)'
                : item.status === 'Unclear'
                ? 'var(--unclear-bg)'
                : 'var(--missing-bg)';

            return (
              <div key={item.decisionId} className="grid gap-2 px-4 py-3 sm:grid-cols-[190px_1fr] sm:items-start">
                <div>
                  <label
                    htmlFor={`brief-${item.decisionId}`}
                    className="block text-xs font-semibold"
                    style={{ color: 'var(--ink)' }}
                  >
                    {item.heading}
                  </label>
                  <span
                    className="mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                    style={{ backgroundColor: statusBg, color: statusColor }}
                  >
                    {item.status}
                  </span>
                </div>

                <div>
                  <textarea
                    id={`brief-${item.decisionId}`}
                    rows={Math.max(1, Math.min(4, Math.ceil(item.value.length / 62)))}
                    value={item.value}
                    onChange={(e) => onUpdateBriefValue(item.decisionId, e.target.value)}
                    className={`focus-ring w-full resize-none rounded-lg border px-3 py-1.5 text-sm leading-relaxed ${
                      isTbc ? 'font-mono-meta italic' : ''
                    }`}
                    style={{
                      backgroundColor: isTbc ? 'var(--surface-elevated)' : 'var(--surface)',
                      borderColor: isTbc ? 'var(--border-strong)' : 'var(--border)',
                      color: isTbc ? 'var(--ink-muted)' : 'var(--ink)',
                    }}
                  />
                  {item.note && (
                    <p className="mt-1 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                      {item.note}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="paper-card overflow-hidden rounded-xl" aria-label="Deliverables checklist">
        <div
          className="flex items-center justify-between border-b px-4 py-2.5"
          style={{
            backgroundColor: 'var(--surface-elevated)',
            borderColor: 'var(--border)',
          }}
        >
          <span
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--ink-muted)' }}
          >
            Deliverables Checklist
          </span>
          <span className="font-mono-meta text-[11px]" style={{ color: 'var(--ink-muted)' }}>
            {checklist.filter((c) => c.checked).length} / {checklist.length} confirmed
          </span>
        </div>

        <ul className="divide-y" style={{ borderColor: 'var(--border)' }}>
          {checklist.map((chk) => (
            <li key={chk.id} className="flex items-center gap-2.5 px-4 py-2.5">
              <button
                type="button"
                onClick={() => onToggleChecklist(chk.id)}
                className="focus-ring shrink-0 rounded"
                aria-label={chk.checked ? 'Mark unchecked' : 'Mark checked'}
              >
                {chk.checked ? (
                  <CheckSquare className="h-4 w-4" style={{ color: 'var(--confirmed-fg)' }} />
                ) : (
                  <Square className="h-4 w-4" style={{ color: 'var(--ink-muted)' }} />
                )}
              </button>

              <input
                type="text"
                value={chk.label}
                onChange={(e) => onUpdateChecklistLabel(chk.id, e.target.value)}
                aria-label="Checklist item"
                className="focus-ring min-w-0 flex-1 rounded bg-transparent px-1 py-0.5 text-sm"
                style={{
                  color: chk.checked ? 'var(--ink)' : 'var(--ink-secondary)',
                }}
              />

              {chk.isCustom && (
                <button
                  type="button"
                  onClick={() => onDeleteChecklistItem(chk.id)}
                  className="focus-ring rounded p-1"
                  style={{ color: 'var(--ink-muted)' }}
                  aria-label="Remove custom item"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </li>
          ))}
        </ul>

        <form
          onSubmit={handleAdd}
          className="flex items-center gap-2 border-t px-4 py-2.5"
          style={{
            backgroundColor: 'var(--surface-elevated)',
            borderColor: 'var(--border)',
          }}
        >
          <input
            type="text"
            value={newItemText}
            onChange={(e) => setNewItemText(e.target.value)}
            placeholder="Add a custom deliverable or check..."
            className="focus-ring min-w-0 flex-1 rounded-lg border px-3 py-1.5 text-xs"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--ink)',
            }}
          />
          <button
            type="submit"
            disabled={newItemText.trim().length === 0}
            className="focus-ring inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </form>
      </section>

      <label
        className="flex cursor-pointer items-center gap-2 text-xs"
        style={{ color: 'var(--ink-secondary)' }}
      >
        <input
          type="checkbox"
          checked={includeOriginalInExport}
          onChange={onToggleIncludeOriginal}
          className="h-4 w-4 rounded accent-[#1A1916]"
        />
        <span>Append the verbatim original request when copying or downloading Markdown</span>
      </label>
    </div>
  );
}
