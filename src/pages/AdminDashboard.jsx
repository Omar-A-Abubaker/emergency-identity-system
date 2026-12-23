import { FilePlus2, Trash2, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';

function formatSize(bytes) {
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} Bytes`;
}

export function AdminDashboard({ token, onUnauthorized }) {
  const [files, setFiles] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const fetchFiles = async () => {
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
      console.error(err);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, [token]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setMessage({ type: 'error', text: 'يرجى اختيار ملف أولاً' });
      return;
    }

    setUploading(true);
    setMessage({ type: '', text: '' });

    // تجهيز FormData لإرسال الملف والنصوص معاً إلى Multer
    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('title', title || selectedFile.name);
    formData.append('description', description);

    try {
      const res = await fetch('/api/library/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }, // بدون Content-Type لأن المتصفح يضبطه تلقائياً لـ FormData
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: 'error', text: data.message || 'فشل رفع الملف' });
      } else {
        setMessage({ type: 'success', text: 'تم رفع الملف وحفظه في قاعدة البيانات بنجاح!' });
        setTitle('');
        setDescription('');
        setSelectedFile(null);
        e.target.reset();
        fetchFiles();
      }
    } catch {
      setMessage({ type: 'error', text: 'خطأ في الاتصال بالسيرفر' });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا الملف نهائياً؟')) return;

    try {
      const res = await fetch(`/api/library/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setFiles((prev) => prev.filter((f) => f.id !== id));
      }
    } catch {
      alert('تعذر حذف الملف');
    }
  };

  return (
    <div dir="rtl" className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">لوحة تحكم الأدمن</h1>
        <p className="mt-1 text-sm text-slate-600">
          إضافة ملفات جديدة للمكتبة أو إدارة وحذف الملفات الموجودة
        </p>
      </div>

      {/* قسم رفع ملف جديد */}
      <form
        onSubmit={handleUpload}
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3 font-bold text-slate-800">
          <FilePlus2 className="h-5 w-5 text-[#0f4c5c]" />
          <span>رفع ملف جديد إلى المكتبة</span>
        </div>

        {message.text && (
          <div
            className={`rounded-lg px-4 py-2.5 text-sm font-medium ${
              message.type === 'error'
                ? 'bg-rose-50 text-rose-700'
                : 'bg-emerald-50 text-emerald-700'
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">عنوان الملف</label>
            <input
              type="text"
              required
              placeholder="مثال: ملخص قواعد البيانات"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f4c5c] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">اختر الملف (حتى 20MB)</label>
            <input
              type="file"
              required
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm file:ml-3 file:rounded file:border-0 file:bg-[#e6f0f2] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-[#0f4c5c]"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">وصف مختصر (اختياري)</label>
          <textarea
            rows="2"
            placeholder="نبذة قصيرة عن محتوى الملف..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f4c5c] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={uploading}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0f4c5c] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#0b3945] disabled:opacity-50"
        >
          <Upload className="h-4 w-4" />
          <span>{uploading ? 'جاري الرفع...' : 'رفع الملف الآن'}</span>
        </button>
      </form>

      {/* جدول إدارة الملفات المرفوعة */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4 font-bold text-slate-800">
          الملفات المرفوعة حالياً ({files.length})
        </div>

        {files.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">لم يتم رفع أي ملفات بعد.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {files.map((file) => (
              <div
                key={file.id}
                className="flex items-center justify-between gap-4 px-6 py-4 hover:bg-slate-50"
              >
                <div>
                  <p className="font-bold text-slate-900">{file.title}</p>
                  <p className="text-xs text-slate-500" dir="ltr">
                    {file.originalName} ({formatSize(file.fileSize)})
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(file.id)}
                  title="حذف الملف"
                  className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>حذف</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
