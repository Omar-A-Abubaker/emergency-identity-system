import { ExternalLink, MapPin, User, X } from 'lucide-react';

export function UserProfileModal({ user, onClose }) {
  if (!user) return null;

  const mapUrl =
    user.latitude && user.longitude
      ? `https://google.com` + `/maps?q=${user.latitude},${user.longitude}`
      : null;

  return (
    <div dir="rtl" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2 text-[#0f4c5c]">
            <User className="h-5 w-5" />
            <h2 className="text-base font-bold">بطاقة معلومات المستخدم</h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex flex-col items-center text-center">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.name}
              className="h-20 w-20 rounded-full border-2 border-[#0f4c5c] object-cover"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-100 text-2xl font-bold text-[#0f4c5c]">
              {user.name?.[0] || 'م'}
            </div>
          )}
          <h3 className="mt-3 text-lg font-bold text-slate-900">{user.name}</h3>
          <span className="mt-1 rounded-full bg-sky-50 px-3 py-0.5 text-xs font-bold text-sky-700">
            {user.role === 'admin' ? 'مدير النظام' : 'مستخدم مسجل'}
          </span>
        </div>

        <div className="mt-5 space-y-2.5 rounded-xl bg-slate-50 p-4 text-xs text-slate-700">
          <div className="flex justify-between border-b border-slate-200/70 pb-2">
            <span className="text-slate-500">الرقم الوطني:</span>
            <span className="font-mono font-bold text-slate-900">{user.nationalId || 'غير مسجل'}</span>
          </div>
          <div className="flex justify-between border-b border-slate-200/70 pb-2">
            <span className="text-slate-500">البريد الإلكتروني:</span>
            <span className="font-semibold text-slate-900">{user.email}</span>
          </div>
          <div className="flex justify-between border-b border-slate-200/70 pb-2">
            <span className="text-slate-500">تاريخ الميلاد / الجنس:</span>
            <span className="font-semibold text-slate-900">
              {user.birthDate || '—'} • {user.gender || '—'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">الدولة:</span>
            <span className="font-semibold text-slate-900">{user.country || 'الأردن'}</span>
          </div>
        </div>

        {mapUrl && (
          <a
            href={mapUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
          >
            <MapPin className="h-4 w-4" />
            <span>عرض موقع المستخدم على الخريطة</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    </div>
  );
}
