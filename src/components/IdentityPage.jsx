import { AlertTriangle, CheckCircle2, ExternalLink, MapPin, Save, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { IdentityCardWidget } from './IdentityCardWidget.jsx';
import { MedicalModalWidget } from './MedicalModalWidget.jsx';
import { RelativesWidget } from './RelativesWidget.jsx';
import { EmergencyMapWidget } from './EmergencyMapWidget.jsx';

export function IdentityPage({ token, onUnauthorized, onStartRelativeChat }) {
  const [myCard, setMyCard] = useState(null);
  const [relatives, setRelatives] = useState([]);
  const [availableUsers, setAvailableUsers] = useState([]);
  const [activeMedicalCard, setActiveMedicalCard] = useState(null);
  const [medicalRecords, setMedicalRecords] = useState([]);
  const [sosAlert, setSosAlert] = useState(null);

  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [editAvatarFile, setEditAvatarFile] = useState(null);

  useEffect(() => {
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };

    fetch('/api/identity/card', { headers })
      .then((res) => {
        if (res.status === 401) {
          onUnauthorized();
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data?.card) setMyCard(data.card);
      });

    fetch('/api/identity/relatives', { headers })
      .then((res) => res.json())
      .then((data) => {
        if (data?.relatives) setRelatives(data.relatives);
      });
  }, [token, onUnauthorized]);

  useEffect(() => {
    if (!navigator.geolocation || !token) return;

    const watchId = navigator.geolocation.watchPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setMyCard((prev) => (prev ? { ...prev, latitude: lat, longitude: lng } : prev));

        await fetch('/api/news/location', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ country: 'الأردن', latitude: lat, longitude: lng }),
        });
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 5000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [token]);
  const handleOpenMedical = async (card, isOwn, isEmergency = false) => {
    setActiveMedicalCard({ card, isOwn, isEmergency });
    const res = await fetch(`/api/identity/medical/${card.nationalId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    setMedicalRecords(data.records || []);
  };

  const handleAddRecord = async (newRec) => {
    const wasEmergency = activeMedicalCard?.isEmergency;

    const res = await fetch('/api/identity/medical', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ nationalId: myCard.nationalId, ...newRec }),
    });

    if (res.ok) {
      if (wasEmergency) {
        setActiveMedicalCard(null);
        setSosAlert({
          lat: myCard.latitude || 32.0200,
          lng: myCard.longitude || 35.8400,
          injury: newRec.injuryType || 'حالة طارئة',
          bloodType: newRec.bloodType,
        });
      } else {
        handleOpenMedical(myCard, true, false);
      }
    }
  };

  const handleSearchUsers = async (query = '') => {
    const res = await fetch(`/api/identity/search?q=${encodeURIComponent(query)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    setAvailableUsers(data.users || []);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('firstName', editForm.firstName || '');
    formData.append('secondName', editForm.secondName || '');
    formData.append('thirdName', editForm.thirdName || '');
    formData.append('lastName', editForm.lastName || '');
    formData.append('birthDate', editForm.birthDate || '');
    formData.append('gender', editForm.gender || 'ذكر');
    if (editAvatarFile) formData.append('avatar', editAvatarFile);

    const res = await fetch('/api/identity/card', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    if (res.ok) {
      const data = await res.json();
      setMyCard(data.card);
      setIsEditing(false);
      setEditAvatarFile(null);
    }
  };

  const handleAddRelative = async (form) => {
    const res = await fetch('/api/identity/relatives', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      const data = await res.json();
      setRelatives(data.relatives || []);
    }
  };

  const handleDeleteRelative = async (id) => {
    await fetch(`/api/identity/relatives/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    setRelatives((prev) => prev.filter((r) => r.id !== id));
  };
  return (
    <div dir="rtl" className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">بطاقة الهوية الرقمية والطوارئ</h1>
          <p className="mt-1 text-sm text-slate-600">
            بطاقتك الشخصية المعتمدة، موقعك المباشر، سجلك الطبي، وبطاقات الأقارب
          </p>
        </div>

        {myCard && (
          <button
            type="button"
            onClick={() => handleOpenMedical(myCard, true, true)}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-rose-700"
          >
            <AlertTriangle className="h-5 w-5" />
            <span>بحاجة لمساعدة طبية (SOS)</span>
          </button>
        )}
      </div>

      {sosAlert && (
        <div className="rounded-2xl border-2 border-emerald-500 bg-emerald-50 p-5 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
              <div className="space-y-2">
                <h2 className="text-base font-bold text-emerald-900">
                  تم التواصل مع الفريق الطبي بنجاح وإرسال بياناتك!
                </h2>
                <p className="text-xs text-emerald-800">
                  الحالة المبلّغ عنها: <strong>{sosAlert.injury}</strong> • زمرة الدم: <strong>{sosAlert.bloodType}</strong>
                </p>
                <div className="pt-1">
                  <a
                    href={`https://google.com` + `/maps?q=${sosAlert.lat},${sosAlert.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                  >
                    <MapPin className="h-4 w-4" />
                    <span>موقع المصاب المباشر ({Number(sosAlert.lat).toFixed(4)}, {Number(sosAlert.lng).toFixed(4)})</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSosAlert(null)}
              className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <EmergencyMapWidget token={token} patientLat={sosAlert.lat} patientLng={sosAlert.lng} />
        </div>
      )}
      {myCard ? (
        <IdentityCardWidget card={myCard} onEdit={() => 

         {
            setEditForm(myCard);
            setIsEditing(true);
          }}
          onOpenMedical={(card) => handleOpenMedical(card, true, false)}
        />
      ) : (
        <p className="text-center text-sm text-slate-500">جاري تحميل بيانات الهوية...</p>
      )}

      <RelativesWidget
        relatives={relatives}
        availableUsers={availableUsers}
        onSearchUsers={handleSearchUsers}
        myLocation={myCard?.latitude ? { lat: myCard.latitude, lng: myCard.longitude } : null}
        onAddRelative={handleAddRelative}
        onDeleteRelative={handleDeleteRelative}
        onOpenMedical={(card) => handleOpenMedical(card, false, false)}
        onStartRelativeChat={onStartRelativeChat}
      />

      {activeMedicalCard && (
        <MedicalModalWidget
          personName={`${activeMedicalCard.card.firstName} ${activeMedicalCard.card.lastName}`}
          records={medicalRecords}
          isOwnCard={activeMedicalCard.isOwn}
          isEmergency={activeMedicalCard.isEmergency}
          onAddRecord={handleAddRecord}
          onClose={() => setActiveMedicalCard(null)}
        />
      )}

      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={handleSaveEdit} className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">تعديل بيانات الهوية</h2>
              <button type="button" onClick={() => setIsEditing(false)} className="rounded-lg p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="الاسم الأول"
                value={editForm.firstName || ''}
                onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="اسم الأب"
                value={editForm.secondName || ''}
                onChange={(e) => setEditForm({ ...editForm, secondName: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="اسم الجد"
                value={editForm.thirdName || ''}
                onChange={(e) => setEditForm({ ...editForm, thirdName: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="اسم العائلة"
                value={editForm.lastName || ''}
                onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                required
                value={editForm.birthDate || ''}
                onChange={(e) => setEditForm({ ...editForm, birthDate: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <select
                value={editForm.gender || 'ذكر'}
                onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="ذكر">ذكر</option>
                <option value="أنثى">أنثى</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">تحديث الصورة الشخصية</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setEditAvatarFile(e.target.files?.[0] || null)}
                className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f4c5c] px-4 py-2 text-xs font-bold text-white"
              >
                <Save className="h-4 w-4" />
                <span>حفظ التعديلات</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
