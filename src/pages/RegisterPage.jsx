import { useState } from 'react';

export function RegisterPage({ onAuthSuccess, onNavigate }) {
  const [form, setForm] = useState({
    nationalId: '',
    firstName: '',
    secondName: '',
    thirdName: '',
    lastName: '',
    birthDate: '',
    gender: 'ذكر',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [avatar, setAvatar] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('كلمة المرور وتأكيد كلمة المرور غير متطابقتين');
      return;
    }

    setLoading(true);

    const formData = new FormData();
    Object.entries(form).forEach(([key, val]) => {
      if (key !== 'confirmPassword') formData.append(key, val);
    });
    if (avatar) formData.append('avatar', avatar);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || 'فشل إنشاء الحساب');
      } else {
        onAuthSuccess({ token: data.token, user: data.user });
      }
    } catch {
      setError('تعذر الاتصال بالسيرفر');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir="rtl" className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <h1 className="text-center text-2xl font-bold text-slate-900">إنشاء حساب وبطاقة هوية</h1>
      <p className="mt-1 text-center text-sm text-slate-500">
        أدخل بياناتك الشخصية الرسمية لإصدار بطاقتك الرقمية
      </p>

      {error && (
        <div className="mt-4 rounded-lg bg-rose-50 p-3 text-center text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">رقم الهوية الشخصية</label>
            <input
              type="text"
              name="nationalId"
              required
              dir="ltr"
              placeholder="9991023456"
              value={form.nationalId}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-right text-sm focus:border-[#0f4c5c] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">الصورة الشخصية</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setAvatar(e.target.files?.[0] || null)}
              className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs file:ml-2 file:rounded file:border-0 file:bg-[#e6f0f2] file:px-2.5 file:py-1 file:font-semibold file:text-[#0f4c5c]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">الاسم الأول</label>
            <input
              type="text"
              name="firstName"
              required
              value={form.firstName}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f4c5c] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">اسم الأب</label>
            <input
              type="text"
              name="secondName"
              required
              value={form.secondName}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f4c5c] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">اسم الجد</label>
            <input
              type="text"
              name="thirdName"
              required
              value={form.thirdName}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f4c5c] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">اسم العائلة</label>
            <input
              type="text"
              name="lastName"
              required
              value={form.lastName}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f4c5c] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">تاريخ الميلاد</label>
            <input
              type="date"
              name="birthDate"
              required
              value={form.birthDate}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f4c5c] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">الجنس</label>
            <select
              name="gender"
              value={form.gender}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0f4c5c] focus:outline-none"
            >
              <option value="ذكر">ذكر</option>
              <option value="أنثى">أنثى</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">البريد الإلكتروني</label>
            <input
              type="email"
              name="email"
              required
              dir="ltr"
              placeholder="name@example.com"
              value={form.email}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-right text-sm focus:border-[#0f4c5c] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">رقم الهاتف</label>
            <input
              type="tel"
              name="phone"
              required
              dir="ltr"
              placeholder="0791234567"
              value={form.phone}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-right text-sm focus:border-[#0f4c5c] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">كلمة المرور</label>
            <input
              type="password"
              name="password"
              required
              dir="ltr"
              placeholder="••••••••"
              value={form.password}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-right text-sm focus:border-[#0f4c5c] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">تأكيد كلمة المرور</label>
            <input
              type="password"
              name="confirmPassword"
              required
              dir="ltr"
              placeholder="••••••••"
              value={form.confirmPassword}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-right text-sm focus:border-[#0f4c5c] focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-[#0f4c5c] py-3 text-sm font-bold text-white transition hover:bg-[#0b3945] disabled:opacity-50"
        >
          {loading ? 'جاري إنشاء الحساب والهوية...' : 'إنشاء الحساب وإصدار الهوية'}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-600">
        لديك حساب بالفعل؟{' '}
        <button
          type="button"
          onClick={() => onNavigate('/login')}
          className="font-bold text-[#0f4c5c] hover:underline"
        >
          تسجيل الدخول
        </button>
      </p>
    </div>
  );
}
