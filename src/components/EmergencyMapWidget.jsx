import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Navigation, Play, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

function formatDirection(type, modifier, streetName) {
  const dirs = {
    left: 'انعطف يساراً',
    'slight left': 'اتجه قليلاً لليسار',
    'sharp left': 'انعطف بحدة لليسار',
    right: 'انعطف يميناً',
    'slight right': 'اتجه قليلاً لليمين',
    'sharp right': 'انعطف بحدة لليمين',
    straight: 'استمر في السير للأمام',
    uturn: 'استدر للخلف',
  };
  if (type === 'arrive') return 'لقد وصلت إلى موقع المصاب!';
  const action = dirs[modifier] || 'تابع السير';
  return streetName ? `${action} نحو ${streetName}` : action;
}

export function EmergencyMapWidget({ token, patientLat, patientLng }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const patientMarkerRef = useRef(null);
  const teamMarkerRef = useRef(null);
  const routeLayerRef = useRef(null);

  const pLat = Number(patientLat) || 31.9950;
  const pLng = Number(patientLng) || 35.8550;

  const [teamPos, setTeamPos] = useState({ lat: 32.0250, lng: 35.8420 });
  const [routeInfo, setRouteInfo] = useState(null);
  const [routeCoords, setRouteCoords] = useState([]);
  const [isNavigating, setIsNavigating] = useState(false);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current).setView([pLat, pLng], 14);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap Jordan (OSRM Local)',
    }).addTo(map);

    patientMarkerRef.current = L.circleMarker([pLat, pLng], {
      radius: 9,
      color: '#be123c',
      fillColor: '#e11d48',
      fillOpacity: 0.95,
    })
      .addTo(map)
      .bindPopup('موقع المصاب');

    teamMarkerRef.current = L.circleMarker([teamPos.lat, teamPos.lng], {
      radius: 10,
      color: '#0f4c5c',
      fillColor: '#0284c7',
      fillOpacity: 0.95,
    })
      .addTo(map)
      .bindPopup('سيارة الإسعاف / الفريق الطبي');

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    patientMarkerRef.current?.setLatLng([pLat, pLng]);
    teamMarkerRef.current?.setLatLng([teamPos.lat, teamPos.lng]);

    fetch(
      `/api/identity/route?teamLat=${teamPos.lat}&teamLng=${teamPos.lng}&patientLat=${pLat}&patientLng=${pLng}`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
      .then((res) => res.json())
      .then((data) => {
        if (data.geometry) {
          const nextStep = data.steps?.[1] || data.steps?.[0];
          setRouteInfo({
            distanceKm: data.distanceKm,
            durationMin: data.durationMin,
            instruction: nextStep
              ? formatDirection(nextStep.type, nextStep.modifier, nextStep.name)
              : 'تابع المسار الأزرق',
          });

          if (data.geometry.coordinates?.length) {
            setRouteCoords(data.geometry.coordinates);
          }

          if (routeLayerRef.current) {
            routeLayerRef.current.remove();
          }
          routeLayerRef.current = L.geoJSON(data.geometry, {
            style: { color: '#0284c7', weight: 6, opacity: 0.9 },
          }).addTo(map);

          if (isNavigating) {
            map.setView([teamPos.lat, teamPos.lng], 16);
          }
        }
      })
      .catch(() => {});
  }, [token, pLat, pLng, teamPos, isNavigating]);

  useEffect(() => {
    if (!isNavigating || routeCoords.length < 2) return;

    const timer = setInterval(() => {
      const nextPoint = routeCoords[Math.min(3, routeCoords.length - 1)];
      if (nextPoint) {
        const [lng, lat] = nextPoint;
        setTeamPos({ lat, lng });
      }
    }, 2000);

    return () => clearInterval(timer);
  }, [isNavigating, routeCoords]);
  return (
    <div className="mt-3 space-y-3 rounded-xl border border-emerald-200 bg-white p-3.5">
      <div className="rounded-xl bg-[#0f4c5c] p-3 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Navigation className="h-5 w-5 text-sky-300" />
            <div>
              <p className="text-sm font-bold">
                {routeInfo ? routeInfo.instruction : 'جاهز للانطلاق نحو موقع المصاب'}
              </p>
              <p className="text-xs text-sky-200">
                {routeInfo ? (
                  <>
                    المتبقي: <strong>{routeInfo.distanceKm} كم</strong> ({routeInfo.durationMin} دقيقة)
                  </>
                ) : (
                  'جاري حساب المسار الفعلي عبر شوارع الأردن...'
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsNavigating((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold shadow transition ${
              isNavigating
                ? 'bg-rose-600 text-white hover:bg-rose-700'
                : 'bg-emerald-500 text-white hover:bg-emerald-600'
            }`}
          >
            {isNavigating ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{isNavigating ? 'إيقاف السير' : 'بدء السير على المسار'}</span>
          </button>
        </div>
      </div>

      <div ref={mapContainerRef} className="z-0 h-72 w-full rounded-lg border border-slate-200" />
    </div>
  );
}
