import { Download, FileText, Search } from 'lucide-react';
import { useEffect, useState } from 'react';

function formatSize(bytes) {
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} Bytes`;
}

export function LibraryPage({ token, onUnauthorized }) {
  const [files, setFiles] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);

  useEffect(() => {
    async function loadFiles() {
      try {
        const res = await fetch('/api/library', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          onUnauthorized();
          return;
        }
        const data = await res.json();
        setFiles(data.files || []);
      } catch (err) {
        console.error('فشل جلب الملفات:', err);
      } finally {
        setLoading(false);
      }
    }
    loadFiles();
  }, [token, onUnauthorized]);

  const handleDownload = async (file) => {
    setDownloadingId(file.id);
    try {
      const res = await fetch(`/api/library/download/${file.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;

      // تحويل الملف القادم من السيرفر إلى رابط تحميل مؤقت في المتصفح
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.originalName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } finally {
      setDownloadingId(null);
    }
  };

  const filteredFiles = files.filter(
    (f) =>
      f.title.toLowerCase().includes(search.toLowerCase()) ||
      (f.description && f.description.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div dir="rtl" className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">المكتبة الرقمية</h1>
          <p className="mt-1 text-sm text-slate-600">تصفّح وحمّل الملفات والمراجع المتاحة</p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-2.5 right-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="بحث في المكتبة..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-9 pl-3 text-sm focus:border-[#0f4c5c] focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <p className="text-center text-sm text-slate-500 py-10">جاري تحميل المكتبة...</p>
      ) : filteredFiles.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          لا توجد ملفات متاحة في المكتبة حالياً.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filteredFiles.map((file) => (
            <div
              key={file.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-[#e6f0f2] p-2.5 text-[#0f4c5c]">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-bold text-slate-900">{file.title}</h2>
                    <p className="mt-0.5 text-xs text-slate-500" dir="ltr">
                      {file.originalName} • {formatSize(file.fileSize)}
                    </p>
                  </div>
                </div>
                {file.description && (
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {file.description}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => handleDownload(file)}
                disabled={downloadingId === file.id}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0f4c5c] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#0b3945] disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                <span>{downloadingId === file.id ? 'جاري التحميل...' : 'تحميل الملف'}</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
