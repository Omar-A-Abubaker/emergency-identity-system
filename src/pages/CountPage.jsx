import { ArrowRight, Loader2, RefreshCw, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

export function CountPage({ token, onUnauthorized, onNavigate }) {
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState(null);

  const fetchCount = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/counter', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.status === 401) {
        onUnauthorized();
        return;
      }
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      setCount(typeof data.count === 'number' ? data.count : 0);
    } catch {
      setError('تعذّر قراءة عدد الضغطات من الخادم');
    } finally {
      setLoading(false);
    }
  }, [token, onUnauthorized]);

  useEffect(() => {
    fetchCount();
  }, [fetchCount]);

  const handleReset = async () => {
    setResetting(true);
    setError(null);
    try {
      const response = await fetch('/api/counter/reset', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.status === 401) {
        onUnauthorized();
        return;
      }
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      setCount(typeof data.count === 'number' ? data.count : 0);
    } catch {
      setError('تعذّر تصفير العداد على الخادم');
    } finally {
      setResetting(false);
    }
  };

  return (
    <section className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-16 text-center sm:px-10 sm:py-20">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        عدد الضغطات
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        إجمالي المرات التي تم فيها الضغط على الزر في الصفحة الأولى.
      </p>

      <div className="my-10 flex min-h-24 items-center justify-center">
        {loading ? (
          <Loader2 className="h-8 w-8 animate-spin text-slate-400" aria-label="جاري التحميل" />
        ) : (
          <span
            className="font-mono text-7xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-8xl"
            aria-live="polite"
          >
            {count}
          </span>
        )}
      </div>

      {error && (
        <p className="mb-6 text-sm font-medium text-rose-700" role="alert">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={fetchCount}
          disabled={loading || resetting}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw className="h-4 w-4" />
          <span>تحديث</span>
        </button>

        <button
          type="button"
          onClick={handleReset}
          disabled={loading || resetting || count === 0}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium whitespace-nowrap text-rose-700 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RotateCcw className="h-4 w-4" />
          <span>تصفير العداد</span>
        </button>
      </div>

      <button
        type="button"
        onClick={() => onNavigate('/')}
        className="mt-10 inline-flex items-center gap-2 border-b border-transparent pb-0.5 text-sm font-medium whitespace-nowrap text-[#0f4c5c] transition-colors hover:border-[#0f4c5c]"
      >
        <ArrowRight className="h-4 w-4" />
        <span>العودة إلى الصفحة الأولى</span>
      </button>
    </section>
  );
}
