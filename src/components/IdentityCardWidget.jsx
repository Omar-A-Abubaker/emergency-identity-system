import { Activity, Edit3, ExternalLink, IdCard, MapPin, User } from 'lucide-react';

export function IdentityCardWidget({ card, relationBadge, onOpenMedical, onEdit }) {
  if (!card) return null;

  const fullName = [card.firstName, card.secondName, card.thirdName, card.lastName]
    .filter(Boolean)
    .join(' ');

 const mapsUrl =
  card.latitude && card.longitude
    ? `https://google.com` + `/maps?q=${card.latitude},${card.longitude}`
    : null;

  return (
    <div dir="rtl" className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between bg-[#0f4c5c] px-5 py-3 text-white">
        <div className="flex items-center gap-2">
          <IdCard className="h-5 w-5" />
          <span className="text-sm font-bold">بطاقة الهوية الشخصية</span>
        </div>

        <div className="flex items-center gap-2">
          {relationBadge && (
            <span className="rounded-full bg-white/20 px-3 py-0.5 text-xs font-bold">
              صلة القرابة: {relationBadge}
            </span>
          )}

          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1 text-xs font-bold text-white transition hover:bg-white/25"
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>تعديل البيانات</span>
            </button>
          )}
        </div>
      </div>

      <div className="p-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-slate-200 bg-slate-100">
            {card.avatarUrl ? (
              <img src={card.avatarUrl} alt={fullName} className="h-full w-full object-cover" />
            ) : (
              <User className="h-10 w-10 text-slate-400" />
            )}
          </div>

          <div className="grid flex-1 grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div>
              <span className="text-xs text-slate-500">رقم الهوية الوطنية:</span>
              <p className="text-right font-bold text-[#0f4c5c]" dir="ltr">
                {card.nationalId}
              </p>
            </div>
            <div>
              <span className="text-xs text-slate-500">الاسم الرباعي:</span>
              <p className="font-bold text-slate-900">{fullName}</p>
            </div>
            <div>
              <span className="text-xs text-slate-500">تاريخ الميلاد:</span>
              <p className="font-medium text-slate-800">{card.birthDate}</p>
            </div>
            <div>
              <span className="text-xs text-slate-500">الجنس:</span>
              <p className="font-medium text-slate-800">{card.gender}</p>
            </div>
            <div>
              <span className="text-xs text-slate-500">البريد الإلكتروني:</span>
              <p className="text-right font-medium text-slate-800" dir="ltr">
                {card.email}
              </p>
            </div>
            <div>
              <span className="text-xs text-slate-500">رقم الهاتف:</span>
              <p className="text-right font-bold text-slate-800" dir="ltr">
                {card.phone || 'غير مسجل'}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
          {mapsUrl && (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>الموقع الحالي ({card.country || 'خريطة'})</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}

          {onOpenMedical && (
            <button
              type="button"
              onClick={() => onOpenMedical(card)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
            >
              <Activity className="h-3.5 w-3.5" />
              <span>السجل الصحي والتاريخ المرضي</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
