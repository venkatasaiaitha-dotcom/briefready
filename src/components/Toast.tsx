import { Check, AlertCircle } from 'lucide-react';

interface ToastProps {
  message: string;
  tone?: 'ok' | 'error';
}

export function Toast({ message, tone = 'ok' }: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium animate-fade-in-up"
      style={{
        backgroundColor: tone === 'ok' ? 'var(--ink)' : 'var(--missing-fg)',
        color: tone === 'ok' ? 'var(--bg)' : '#ffffff',
        boxShadow: 'var(--shadow-lg)',
      }}
    >
      {tone === 'ok' ? (
        <Check className="h-4 w-4 shrink-0" />
      ) : (
        <AlertCircle className="h-4 w-4 shrink-0" />
      )}
      <span>{message}</span>
    </div>
  );
}
