import { Activity, AlertTriangle, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';

const INJURY_CATEGORIES = ['حرق', 'كسر', 'جرح', 'بتر', 'نزيف', 'اختناق', 'إصابة أخرى'];

export function MedicalModalWidget({
  personName,
  records,
  isOwnCard,
  isEmergency = false,
  onAddRecord,
  onClose,
}) {
  const [bloodType, setBloodType] = useState('O+');
  const [injuryDate, setInjuryDate] = useState(new Date().toISOString().split('T')[0]);

  // الكومبو بوكس ووصف الإصابة الحالية
  const [selectedCategory, setSelectedCategory] = useState('حرق');
  const [injuryDesc, setInjuryDesc] = useState('');

  // قائمة الإصابات المضافة في هذا البلاغ
  const [addedInjuries, setAddedInjuries] = useState([]);

  // حقل الأمراض المزمنة والحساسية
  const [chronicNotes, setChronicNotes] = useState('');

  // إضافة إصابة للقائمة المؤقتة وإعادة تفريغ الوصف لاختيار إصابة أخرى
  const handleAddInjuryItem = () => {
    if (!injuryDesc.trim()) return;
    setAddedInjuries((prev) => [
      ...prev,
      { id: Date.now(), category: selectedCategory, desc: injuryDesc.trim() },
    ]);
    setInjuryDesc('');
  };

  const handleRemoveInjuryItem = (id) => {
    setAddedInjuries((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // دمج أي إصابة مكتوبة حالياً ولم تُضغط كبسة الإضافة لها بعد
    const finalList = [...addedInjuries];
    if (injuryDesc.trim()) {
      finalList.push({ id: Date.now(), category: selectedCategory, desc: injuryDesc.trim() });
    }

    // توزيع الإصابات على أعمدة الجدول الحالية بذكاء
    const burns = finalList.filter((i) => i.category === 'حرق').map((i) => i.desc).join(' | ');
    const amputations = finalList.filter((i) => i.category === 'بتر').map((i) => i.desc).join(' | ');
    const wounds = finalList.filter((i) => i.category === 'جرح').map((i) => i.desc).join(' | ');
    const otherInjuries = finalList
      .filter((i) => !['حرق', 'بتر', 'جرح'].includes(i.category))
      .map((i) => `${i.category}: ${i.desc}`)
      .join(' | ');

    const combinedInjuryType = [
      otherInjuries,
      chronicNotes.trim() ? `أمراض مزمنة/حساسية: ${chronicNotes.trim()}` : '',
    ]
      .filter(Boolean)
      .join(' — ');

    onAddRecord({
      bloodType,
      injuryDate,
      injuryType: combinedInjuryType,
      burnDegree: burns,
      amputationDetails: amputations,
      woundDetails: wounds,
    });

    // تفريغ الحقول بعد الحفظ
    setAddedInjuries([]);
    setInjuryDesc('');
    setChronicNotes('');
  };
  return (
    <div dir="rtl" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        {/* ترويسة النافذة */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2 text-rose-700">
            {isEmergency ? <AlertTriangle className="h-6 w-6 animate-pulse" /> : <Activity className="h-5 w-5" />}
            <h2 className="text-lg font-bold">
              {isEmergency ? `نداء استغاثة طبي عاجل: ${personName}` : `السجل الصحي: ${personName}`}
            </h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* نموذج إدخال الحالة الصحية */}
        {isOwnCard && (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4 rounded-xl border border-rose-100 bg-rose-50/60 p-4">
            {/* 1. زمرة الدم والتاريخ (ثابتين كما طلبت) */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">زمرة الدم</label>
                <select
                  value={bloodType}
                  onChange={(e) => setBloodType(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold"
                >
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">تاريخ الإصابة</label>
                <input
                  type="date"
                  value={injuryDate}
                  onChange={(e) => setInjuryDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>

            {/* 2. كومبو بوكس نوع الإصابة + الوصف + زر إضافة إصابة */}
            <div className="space-y-2 rounded-lg border border-rose-200/70 bg-white p-3">
              <label className="block text-xs font-bold text-slate-700">
                اختر نوع الإصابة وأضف وصفها (يمكنك إضافة أكثر من إصابة):
              </label>
              <div className="flex flex-wrap gap-2">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-32 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-sm font-bold text-slate-800"
                >
                  {INJURY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>

                <input
                  type="text"
                  placeholder={`وصف حالة الـ (${selectedCategory})...`}
                  value={injuryDesc}
                  onChange={(e) => setInjuryDesc(e.target.value)}
                  className="min-w-[180px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />

                <button
                  type="button"
                  onClick={handleAddInjuryItem}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0f4c5c] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0b3945]"
                >
                  <Plus className="h-4 w-4" />
                  <span>إضافة إصابة</span>
                </button>
              </div>

              {/* عرض الإصابات المضافة قبل الإرسال */}
              {addedInjuries.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2 pt-1">
                  {addedInjuries.map((item) => (
                    <span
                      key={item.id}
                      className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-900"
                    >
                      <span>{item.category}: {item.desc}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveInjuryItem(item.id)}
                        className="text-rose-600 hover:text-rose-900"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* 3. حقل الأمراض المزمنة أو الحساسية */}
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                ملاحظات إضافية (أمراض مزمنة، سكري، ضغط، حساسية أدوية...):
              </label>
              <textarea
                rows={2}
                placeholder="اكتب هنا إن كنت تعاني من أي أمراض مزمنة أو حساسية..."
                value={chronicNotes}
                onChange={(e) => setChronicNotes(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-rose-800"
            >
              <Plus className="h-4 w-4" />
              <span>{isEmergency ? 'إرسال البلاغ للفريق الطبي الآن' : 'حفظ في السجل الصحي'}</span>
            </button>
          </form>
        )}

        {/* التاريخ المرضي السابق (يظهر دائماً ليطلع عليه الفريق الطبي) */}
        <div className="mt-6 space-y-3 border-t border-slate-100 pt-4">
          <h3 className="text-xs font-bold text-slate-700">
            التاريخ المرضي والسجلات الصحية السابقة ({records.length}):
          </h3>

          {records.length === 0 ? (
            <p className="rounded-lg border border-slate-200 p-6 text-center text-sm text-slate-500">
              لا توجد سجلات مرضية سابقة مسجلة.
            </p>
          ) : (
            records.map((rec, idx) => (
              <div key={rec.id || idx} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="rounded bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800">
                    زمرة الدم: {rec.bloodType}
                  </span>
                  <span className="text-xs text-slate-500">{rec.injuryDate}</span>
                </div>
                <div className="mt-2 space-y-1 text-xs text-slate-700">
                  {rec.injuryType && <p><strong>التفاصيل والملاحظات:</strong> {rec.injuryType}</p>}
                  {rec.burnDegree && <p><strong>الحرق:</strong> {rec.burnDegree}</p>}
                  {rec.amputationDetails && <p><strong>البتر:</strong> {rec.amputationDetails}</p>}
                  {rec.woundDetails && <p><strong>الجرح:</strong> {rec.woundDetails}</p>}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
