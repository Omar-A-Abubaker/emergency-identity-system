import { ArrowLeft, Loader2 } from 'lucide-react';
import { useState } from 'react';

export function ButtonPage({ token, onUnauthorized, onNavigate }) {
  const [pressing, setPressing] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState(null);

  const handlePress = async () => {
    setPressing(true);
    setError(null);
    try {
      const response = await fetch('/api/counter/increment', {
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
      await response.json();
      setFeedback('تم تسجيل الضغطة بنجاح');
    } catch {
      setFeedback(null);
      setError('تعذّر الاتصال بالخادم، حاول مرة أخرى');
    } finally {
      setPressing(false);
    }
  };

  return (
    <section className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-16 text-center sm:px-10 sm:py-20">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        الصفحة الأولى
      </h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-600">
        اضغط على الزر أدناه لإرسال كل ضغطة مباشرة إلى خادم Express وحفظها.
      </p>

      <button
        type="button"
        onClick={handlePress}
        disabled={pressing}
        className="mt-10 inline-flex h-36 w-36 items-center justify-center gap-2 rounded-full bg-[#0f4c5c] text-lg font-semibold whitespace-nowrap text-white shadow-sm transition-transform duration-150 hover:bg-[#0b3945] active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-75"
      >
        {pressing ? <Loader2 className="h-6 w-6 animate-spin" /> : <span>اضغط هنا</span>}
      </button>

      <div className="mt-8 min-h-6">
        {error ? (
          <p className="text-sm font-medium text-rose-700" role="alert">
            {error}
          </p>
        ) : feedback ? (
          <p className="text-sm font-medium text-emerald-700" role="status">
            {feedback}
          </p>
        ) : (
          <p className="text-xs text-slate-400">
            كل ضغطة تُحسب في الصفحة الثانية.
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={() => onNavigate('/count')}
        className="mt-8 inline-flex items-center gap-2 border-b border-transparent pb-0.5 text-sm font-medium whitespace-nowrap text-[#0f4c5c] transition-colors hover:border-[#0f4c5c]"
      >
        <span>عرض عدد الضغطات في الصفحة الثانية</span>
        <ArrowLeft className="h-4 w-4" />
      </button>
    </section>
  );
}
