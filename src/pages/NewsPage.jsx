import { MapPin, Navigation, Search, Send, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';

export function NewsPage({ token, currentUser, onUnauthorized }) {
  const [location, setLocation] = useState(null);
  const [manualLat, setManualLat] = useState('');
  const [manualLng, setManualLng] = useState('');
  const [activeRadius, setActiveRadius] = useState(5);

  const [country, setCountry] = useState(currentUser?.country || 'الأردن');
  const [locError, setLocError] = useState('');
  const [locSuccess, setLocSuccess] = useState('');
  const [loadingLoc, setLoadingLoc] = useState(false);

  const [posts, setPosts] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [publishing, setPublishing] = useState(false);

  // حالات البحث الفوري عبر Meilisearch
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);

  const handleSearchNews = async (text) => {
    setSearchQuery(text);
    if (!text.trim()) {
      setSearchResults(null);
      return;
    }
    try {
      const res = await fetch(`/api/news/search?q=${encodeURIComponent(text)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setSearchResults(data.hits || []);
    } catch {
      setSearchResults([]);
    }
  };

  const saveLocationToDb = async (lat, lng, selectedCountry) => {
    try {
      const res = await fetch('/api/news/location', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          country: selectedCountry,
          latitude: lat,
          longitude: lng,
        }),
      });

      if (res.ok) {
        setLocSuccess('تم تحديث موقعك في قاعدة البيانات بنجاح!');
        setTimeout(() => setLocSuccess(''), 3000);
      }
    } catch {
      setLocError('تعذر حفظ الموقع في السيرفر');
    }
  };

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setLocError('متصفحك لا يدعم تحديد الموقع الجغرافي');
      return;
    }

    setLoadingLoc(true);
    setLocError('');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setLocation({ lat, lng });
        setManualLat(lat.toFixed(6));
        setManualLng(lng.toFixed(6));
        setLoadingLoc(false);
        await saveLocationToDb(lat, lng, country);
      },
      () => {
        setLoadingLoc(false);
        setLocError('يرجى السماح للمتصفح بالوصول إلى الموقع (Location)');
      },
      { enableHighAccuracy: true }
    );
  };

  const applyManualLocation = async (e) => {
    e.preventDefault();
    const lat = Number(manualLat);
    const lng = Number(manualLng);
    if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      setLocError('يرجى إدخال إحداثيات صحيحة');
      return;
    }
    setLocError('');
    setLocation({ lat, lng });
    await saveLocationToDb(lat, lng, country);
  };

  useEffect(() => {
    detectLocation();
  }, []);

  const fetchNearbyPosts = async () => {
    if (!location) return;
    try {
      const res = await fetch(
        `/api/news/nearby?lat=${location.lat}&lng=${location.lng}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = await res.json();
      setPosts(data.posts || []);
      if (data.radius) setActiveRadius(data.radius);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchNearbyPosts();
  }, [location]);

  const handlePublish = async (e) => {
    e.preventDefault();
    if (!location) {
      setLocError('حدد موقعك أولاً لتتمكن من النشر');
      return;
    }

    setPublishing(true);
    setLocError('');
    try {
      const res = await fetch('/api/news', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title, content }),
      });

      const data = await res.json();
      if (!res.ok) {
        setLocError(data.message || 'فشل نشر الخبر');
      } else {
        setTitle('');
        setContent('');
        fetchNearbyPosts();
      }
    } catch {
      setLocError('تعذر الاتصال بالسيرفر');
    } finally {
      setPublishing(false);
    }
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا المنشور؟')) return;

    try {
      const res = await fetch(`/api/news/${postId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setPosts((prev) => prev.filter((p) => p.id !== postId));
        if (searchResults) {
          setSearchResults((prev) => prev.filter((p) => p.id !== postId));
        }
      } else {
        const data = await res.json();
        alert(data.message || 'تعذر حذف المنشور');
      }
    } catch {
      alert('خطأ في الاتصال بالسيرفر');
    }
  };

  const displayedPosts = searchResults ?? posts;
  return (
    <div dir="rtl" className="space-y-6">
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-[#e6f0f2] p-2.5 text-[#0f4c5c]">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                أخبار ومنشورات منطقتك (نطاق {activeRadius} كم المحدد من الإدارة)
              </h1>
              <p className="text-xs text-slate-500">
                {location
                  ? `موقعك الحالي: ${location.lat.toFixed(4)}, ${location.lng.toFixed(4)} (${country})`
                  : 'بانتظار تحديد موقعك الجغرافي...'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={detectLocation}
            disabled={loadingLoc}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f4c5c] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0b3945]"
          >
            <Navigation className="h-3.5 w-3.5" />
            <span>{loadingLoc ? 'جاري التحديد...' : 'تحديث موقعي (GPS)'}</span>
          </button>
        </div>

        <form
          onSubmit={applyManualLocation}
          className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs"
        >
          <span className="font-semibold text-slate-600">تعديل الموقع يدوياً:</span>
          <input
            type="text"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            placeholder="الدولة"
            className="w-24 rounded border border-slate-300 px-2 py-1 focus:border-[#0f4c5c] focus:outline-none"
          />
          <input
            type="text"
            dir="ltr"
            value={manualLat}
            onChange={(e) => setManualLat(e.target.value)}
            placeholder="Latitude"
            className="w-32 rounded border border-slate-300 px-2 py-1 focus:border-[#0f4c5c] focus:outline-none"
          />
          <input
            type="text"
            dir="ltr"
            value={manualLng}
            onChange={(e) => setManualLng(e.target.value)}
            placeholder="Longitude"
            className="w-32 rounded border border-slate-300 px-2 py-1 focus:border-[#0f4c5c] focus:outline-none"
          />
          <button
            type="submit"
            className="rounded bg-slate-800 px-3 py-1 font-medium text-white hover:bg-slate-700"
          >
            حفظ الموقع
          </button>
        </form>
      </div>

      {locSuccess && (
        <div className="rounded-lg bg-emerald-50 p-3 text-sm font-medium text-emerald-700">
          {locSuccess}
        </div>
      )}

      {locError && (
        <div className="rounded-lg bg-rose-50 p-3 text-sm font-medium text-rose-700">
          {locError}
        </div>
      )}

      <form
        onSubmit={handlePublish}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="font-bold text-slate-800">انشر خبراً أو تنبيهاً لسكان منطقتك</h2>
        <input
          type="text"
          required
          placeholder="عنوان الخبر"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0f4c5c] focus:outline-none"
        />
        <textarea
          rows="3"
          required
          placeholder="اكتب تفاصيل الخبر هنا..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0f4c5c] focus:outline-none"
        />
        <button
          type="submit"
          disabled={publishing || !location}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0f4c5c] px-5 py-2 text-sm font-medium text-white hover:bg-[#0b3945] disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          <span>{publishing ? 'جاري النشر...' : 'نشر الخبر الآن'}</span>
        </button>
      </form>

      {/* شريط البحث الفوري عبر Meilisearch */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative">
          <Search className="pointer-events-none absolute top-3 right-3.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchNews(e.target.value)}
            placeholder="ابحث فوراً في أخبار منطقتك عبر Meilisearch (يدعم البحث السريع والأخطاء الإملائية)..."
            className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pr-10 pl-4 text-sm focus:border-[#0f4c5c] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="font-bold text-slate-800">
          {searchResults !== null
            ? `نتائج البحث الفوري (${displayedPosts.length})`
            : `الأخبار القريبة منك ضمن ${activeRadius} كم (${displayedPosts.length})`}
        </h2>

        {displayedPosts.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            {searchResults !== null
              ? 'لا توجد أخبار مطابقة لعبارة البحث.'
              : `لا توجد أخبار منشورة ضمن نطاق ${activeRadius} كم من موقعك الحالي.`}
          </div>
        ) : (
          displayedPosts.map((post) => {
            const canDelete =
              currentUser?.role === 'admin' || post.authorId === currentUser?.id;

            return (
              <article
                key={post.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{post.title}</h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      بواسطة <strong>{post.authorName || 'مستخدم'}</strong> • {post.country || 'غير محدد'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="shrink-0 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                      على بُعد {Number(post.distanceKm || 0).toFixed(2)} كم
                    </span>

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post.id)}
                        title="حذف المنشور"
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>حذف</span>
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-700">{post.content}</p>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
