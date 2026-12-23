import { Check, MessageSquare, Mic, Phone, Search, Square, Trash2, UserCheck, UserPlus, Users } from 'lucide-react';
import { useRef, useState } from 'react';
import { IdentityCardWidget } from './IdentityCardWidget.jsx';

export function RelativesWidget({
  relatives = [],
  availableUsers = [],
  onSearchUsers,
  myLocation,
  onAddRelative,
  onDeleteRelative,
  onOpenMedical,
}) {
  const [hasRelatives, setHasRelatives] = useState(null);
  const [hasAccount, setHasAccount] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [relation, setRelation] = useState('أخ');

  const [customName, setCustomName] = useState('');
  const [phone, setPhone] = useState('');
  const [customRelation, setCustomRelation] = useState('أخ');

  const [recordingId, setRecordingId] = useState(null);
  const [audioUrls, setAudioUrls] = useState({});
  const mediaRecorderRef = useRef(null);

  const handleConfirmAccountUser = (e) => {
    e.preventDefault();
    if (!selectedUser) return;
    onAddRelative({
      relativeNationalId: selectedUser.nationalId,
      customName: null,
      phone: selectedUser.phone || '',
      relation,
    });
    setSelectedUser(null);
    setSearchQuery('');
  };

  const handleConfirmGuestUser = (e) => {
    e.preventDefault();
    if (!customName.trim() || !phone.trim()) return;
    onAddRelative({
      relativeNationalId: null,
      customName: customName.trim(),
      phone: phone.trim(),
      relation: customRelation,
    });
    setCustomName('');
    setPhone('');
  };

  const mapsLink = myLocation
    ? `https://google.com{myLocation.lat},${myLocation.lng}`
    : 'https://google.com';

  const toggleRecordAudio = async (relId) => {
    if (recordingId === relId) {
      mediaRecorderRef.current?.stop();
      setRecordingId(null);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setAudioUrls((prev) => ({ ...prev, [relId]: URL.createObjectURL(blob) }));
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordingId(relId);
    } catch {
      alert('يرجى السماح للمتصفح باستخدام الميكروفون');
    }
  };
  return (
    <div dir="rtl" className="space-y-6">
      <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        {/* السؤال الأول */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 text-[#0f4c5c]" />
            <span className="font-bold text-slate-900">هل لديك أقارب لإضافتهم؟</span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setHasRelatives(true)}
              className={`rounded-lg px-5 py-2 text-xs font-bold ${hasRelatives === true ? 'bg-[#0f4c5c] text-white' : 'bg-slate-100 text-slate-700'}`}
            >
              نعم
            </button>
            <button
              type="button"
              onClick={() => { setHasRelatives(false); setHasAccount(null); }}
              className={`rounded-lg px-5 py-2 text-xs font-bold ${hasRelatives === false ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-700'}`}
            >
              لا
            </button>
          </div>
        </div>

        {/* السؤال الثاني */}
        {hasRelatives === true && (
          <div className="space-y-4 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="text-sm font-bold text-slate-800">هل قريبك لديه حساب في النظام؟</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setHasAccount(true)}
                  className={`rounded-lg px-4 py-1.5 text-xs font-bold ${hasAccount === true ? 'bg-[#0f4c5c] text-white' : 'bg-slate-100 text-slate-700'}`}
                >
                  نعم، لديه حساب
                </button>
                <button
                  type="button"
                  onClick={() => setHasAccount(false)}
                  className={`rounded-lg px-4 py-1.5 text-xs font-bold ${hasAccount === false ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-700'}`}
                >
                  لا، ليس لديه حساب
                </button>
              </div>
            </div>

            {/* خيار البحث لمن لديه حساب */}
            {hasAccount === true && (
              <div className="space-y-3 rounded-xl bg-slate-50 p-4">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-2.5 right-3 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="ابحث بالاسم أو رقم الهوية..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-9 pl-3 text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => onSearchUsers?.(searchQuery)}
                    className="rounded-lg bg-[#0f4c5c] px-5 py-2 text-xs font-bold text-white hover:bg-[#0b3945]"
                  >
                    بحث
                  </button>
                </div>

                <div className="max-h-40 space-y-1.5 overflow-y-auto">
                  {availableUsers.length === 0 ? (
                    <p className="py-2 text-center text-xs text-slate-400">
                      اكتب الاسم أو رقم الهوية واضغط على زر بحث
                    </p>
                  ) : (
                    availableUsers.map((u) => (
                      <button
                        key={u.nationalId}
                        type="button"
                        onClick={() => setSelectedUser(u)}
                        className={`flex w-full items-center justify-between rounded-lg border bg-white p-2.5 text-right text-xs ${
                          selectedUser?.nationalId === u.nationalId
                            ? 'border-[#0f4c5c] ring-1 ring-[#0f4c5c]'
                            : 'border-slate-200'
                        }`}
                      >
                        <span>
                          <strong>{u.firstName} {u.secondName} {u.lastName}</strong> ({u.nationalId})
                        </span>
                        {selectedUser?.nationalId === u.nationalId && (
                          <Check className="h-4 w-4 text-[#0f4c5c]" />
                        )}
                      </button>
                    ))
                  )}
                </div>

                {selectedUser && (
                  <form onSubmit={handleConfirmAccountUser} className="flex items-center gap-3 pt-2">
                    <UserCheck className="h-4 w-4 text-[#0f4c5c]" />
                    <input
                      type="text"
                      required
                      value={relation}
                      onChange={(e) => setRelation(e.target.value)}
                      placeholder="صلة القرابة"
                      className="rounded-lg border px-3 py-1.5 text-xs"
                    />
                    <button
                      type="submit"
                      className="mr-auto rounded-lg bg-[#0f4c5c] px-4 py-1.5 text-xs font-bold text-white"
                    >
                      إضافة القريب
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* خيار الإدخال لمن ليس لديه حساب */}
            {hasAccount === false && (
              <form onSubmit={handleConfirmGuestUser} className="flex flex-wrap gap-3 rounded-xl bg-slate-50 p-4">
                <UserPlus className="h-5 w-5 text-[#0f4c5c]" />
                <input
                  type="text"
                  required
                  placeholder="اسم القريب"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="flex-1 rounded-lg border bg-white px-3 py-1.5 text-sm"
                />
                <input
                  type="tel"
                  required
                  dir="ltr"
                  placeholder="رقم الهاتف"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-36 rounded-lg border bg-white px-3 py-1.5 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="صلة القرابة"
                  value={customRelation}
                  onChange={(e) => setCustomRelation(e.target.value)}
                  className="w-28 rounded-lg border bg-white px-3 py-1.5 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#0f4c5c] px-4 py-1.5 text-xs font-bold text-white"
                >
                  حفظ
                </button>
              </form>
            )}
          </div>
        )}
      </div>

      {/* عرض بطاقات الأقارب */}
      <div className="space-y-4">
        {relatives.map((rel) => {
          const smsBody = encodeURIComponent(`نداء طوارئ! موقعي الحالي: ${mapsLink}`);
          return (
            <div key={rel.id} className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              {rel.card ? (
                <IdentityCardWidget card={rel.card} relationBadge={rel.relation} onOpenMedical={onOpenMedical} />

              ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <p className="font-bold text-slate-900">{rel.customName}</p>
                  <p className="text-xs text-slate-500">صلة القرابة: <strong>{rel.relation}</strong> • الهاتف: <span dir="ltr">{rel.phone}</span></p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap gap-2">
                  {rel.phone && (
                    <>
                      <a href={`tel:${rel.phone}`} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"><Phone className="h-3.5 w-3.5" /> اتصال</a>
                      <a href={`sms:${rel.phone}?body=${smsBody}`} className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white"><MessageSquare className="h-3.5 w-3.5" /> رسالة مع الموقع</a>
                    </>
                  )}
                  <button type="button" onClick={() => toggleRecordAudio(rel.id)} className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold text-white ${recordingId === rel.id ? 'bg-rose-600 animate-pulse' : 'bg-amber-600'}`}>
                    {recordingId === rel.id ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                    {recordingId === rel.id ? 'إيقاف' : 'تسجيل صوت'}
                  </button>
                </div>
                <button type="button" onClick={() => onDeleteRelative(rel.id)} className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs text-rose-700"><Trash2 className="h-3.5 w-3.5" /> حذف</button>
              </div>

              {audioUrls[rel.id] && (
                <div className="flex items-center gap-3 rounded-lg bg-white p-2.5">
                  <audio controls src={audioUrls[rel.id]} className="h-8 flex-1" />
                  <a href={audioUrls[rel.id]} download={`sos-${rel.id}.webm`} className="text-xs font-bold text-[#0f4c5c]">تحميل الصوت</a>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
