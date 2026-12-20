import { useEffect, useState } from 'react';
import { ArrowRight, FlaskConical, X } from 'lucide-react';
import type { SampleRequest } from '../engine/types';

interface SamplesModalProps {
  samples: SampleRequest[];
  onClose: () => void;
  onSelectSample: (sample: SampleRequest) => void;
}

export function SamplesModal({ samples, onClose, onSelectSample }: SamplesModalProps) {
  const [category, setCategory] = useState<string>('All');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const categories = ['All', ...Array.from(new Set(samples.map((s) => s.category)))];
  const visible = category === 'All' ? samples : samples.filter((s) => s.category === category);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(19, 18, 16, 0.58)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="samples-modal-title"
    >
      <div
        className="paper-card-elevated animate-modal-in flex max-h-[86vh] w-full max-w-[820px] flex-col overflow-hidden rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-start justify-between gap-3 border-b px-5 py-4"
          style={{
            backgroundColor: 'var(--surface-elevated)',
            borderColor: 'var(--border)',
          }}
        >
          <div>
            <h2 id="samples-modal-title" className="font-serif-editorial text-2xl font-medium">
              15 Synthetic Test Requests
            </h2>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--ink-secondary)' }}>
              Written for automated Vitest evaluation —{' '}
              <strong>not</strong> real client messages or user interviews.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="focus-ring rounded-lg border p-1.5"
            style={{ borderColor: 'var(--border)', color: 'var(--ink-secondary)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div
          className="flex flex-wrap gap-1.5 border-b px-5 py-3"
          style={{ borderColor: 'var(--border)' }}
        >
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className="focus-ring rounded-full border px-2.5 py-1 text-xs font-medium"
              style={{
                backgroundColor: category === cat ? 'var(--accent)' : 'var(--surface)',
                borderColor: category === cat ? 'var(--accent)' : 'var(--border)',
                color: category === cat ? 'var(--accent-fg)' : 'var(--ink-secondary)',
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="subtle-scroll grid flex-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2">
          {visible.map((s) => (
            <article
              key={s.id}
              className="flex flex-col justify-between rounded-xl border p-3.5"
              style={{
                backgroundColor: 'var(--surface-elevated)',
                borderColor: 'var(--border)',
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-mono-meta inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium"
                    style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink-muted)' }}
                  >
                    <FlaskConical className="h-3 w-3" />
                    {s.id} · {s.category}
                  </span>
                </div>
                <h3 className="mt-2 text-sm font-semibold" style={{ color: 'var(--ink)' }}>
                  {s.title}
                </h3>
                <div
                  className="mt-1.5 rounded-lg border px-2.5 py-2 text-xs leading-relaxed"
                  style={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border)',
                    color: 'var(--ink-secondary)',
                  }}
                >
                  <p className="line-clamp-3">{s.text}</p>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                  {s.notes}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onSelectSample(s)}
                className="focus-ring mt-3 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
              >
                <span>Load &amp; review</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
