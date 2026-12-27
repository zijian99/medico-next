import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import L from 'leaflet';
import { ExternalLink, LocateFixed, MapPin, Phone, Search } from 'lucide-react';
import {
  findNearestPolyclinics,
  getAllPolyclinics,
  lookupPostalCode,
} from '@/services/gpService';
import type { GPClinic, GPClinicWithDistance } from '@/types/models';

const SINGAPORE_CENTER: [number, number] = [1.3521, 103.8198];

export function FindGPPage() {
  const [postal, setPostal] = useState('');
  const [clusterFilter, setClusterFilter] = useState<'All' | 'NHG' | 'SingHealth'>('All');
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [ranked, setRanked] = useState<GPClinicWithDistance[] | null>(null);
  const [selectedClinic, setSelectedClinic] = useState<GPClinic>(getAllPolyclinics()[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const clinics = useMemo<Array<GPClinic & { distanceKm?: number }>>(() => {
    const base = ranked ?? getAllPolyclinics();
    if (clusterFilter === 'All') return base;
    return base.filter((c) => c.cluster === clusterFilter);
  }, [ranked, clusterFilter]);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const map = L.map(mapContainerRef.current, {
      center: SINGAPORE_CENTER,
      zoom: 12,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    if (coords) {
      L.circleMarker([coords.latitude, coords.longitude], {
        radius: 8,
        color: '#1d4ed8',
        fillColor: '#3b82f6',
        fillOpacity: 0.9,
        weight: 2,
      })
        .bindPopup('Your Reference Location')
        .addTo(layer);
    }

    clinics.forEach((clinic) => {
      const isSelected = clinic.id === selectedClinic.id;
      const marker = L.circleMarker([clinic.latitude, clinic.longitude], {
        radius: isSelected ? 10 : 7,
        color: isSelected ? '#0b7e78' : '#334155',
        fillColor: isSelected ? '#0fa098' : '#4bc7be',
        fillOpacity: isSelected ? 1 : 0.85,
        weight: isSelected ? 3 : 1.5,
      });

      const popupEl = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = clinic.name;
      const addr = document.createElement('div');
      addr.style.fontSize = '12px';
      addr.style.marginTop = '4px';
      addr.textContent = `${clinic.address}, S(${clinic.postal})`;
      popupEl.appendChild(title);
      popupEl.appendChild(addr);

      marker.bindPopup(popupEl);
      marker.on('click', () => setSelectedClinic(clinic));
      marker.addTo(layer);

      if (isSelected) {
        marker.openPopup();
      }
    });
  }, [clinics, selectedClinic, coords]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo([selectedClinic.latitude, selectedClinic.longitude], 14, {
      duration: 0.6,
    });
  }, [selectedClinic]);

  const handleUseMyLocation = () => {
    setError(null);
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const next = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        setCoords(next);
        const nearest = findNearestPolyclinics(next.latitude, next.longitude, 18);
        setRanked(nearest);
        if (nearest[0]) setSelectedClinic(nearest[0]);
        setLoading(false);
      },
      () => {
        setError('Unable to access your location. Please search with a 6-digit Singapore postal code.');
        setLoading(false);
      }
    );
  };

  const handlePostalSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const match = await lookupPostalCode(postal);
      if (!match) {
        setError('No Singapore location matched that postal code.');
        return;
      }
      setCoords(match);
      const nearest = findNearestPolyclinics(match.latitude, match.longitude, 18);
      setRanked(nearest);
      if (nearest[0]) setSelectedClinic(nearest[0]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to search postal code.');
    } finally {
      setLoading(false);
    }
  };

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${selectedClinic.latitude},${selectedClinic.longitude}`
  )}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-teal-700 uppercase">
            In-Person Care Locator
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Singapore Polyclinic & GP Map
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Compare distances across all 18 NHG and SingHealth polyclinics with interactive map pins.
          </p>
        </div>

        <div className="flex gap-1.5">
          {(['All', 'NHG', 'SingHealth'] as const).map((cluster) => (
            <button
              key={cluster}
              type="button"
              onClick={() => setClusterFilter(cluster)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                clusterFilter === cluster
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {cluster}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-5">
          <div className="card-surface p-5">
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
            >
              <LocateFixed className="h-4 w-4" />
              <span>Use My Current Location</span>
            </button>

            <form onSubmit={handlePostalSubmit} className="mt-3 flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={postal}
                onChange={(e) => setPostal(e.target.value.replace(/\D/g, ''))}
                placeholder="6-digit postal (e.g. 569666)"
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <Search className="h-4 w-4" />
                <span>Find</span>
              </button>
            </form>

            {error && (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
              >
                {error}
              </div>
            )}
          </div>

          <div className="max-h-[calc(100vh-20rem)] min-h-[460px] space-y-2.5 overflow-y-auto pr-1">
            {clinics.map((clinic) => {
              const active = clinic.id === selectedClinic.id;
              return (
                <button
                  key={clinic.id}
                  type="button"
                  onClick={() => setSelectedClinic(clinic)}
                  className={`w-full rounded-2xl border p-4 text-left transition-all duration-200 ${
                    active
                      ? 'border-teal-600 bg-teal-50/70 shadow-sm'
                      : 'border-slate-200 bg-white hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold tracking-wider text-teal-700 uppercase">
                        {clinic.cluster}
                      </span>
                      <h2 className="text-sm font-bold text-slate-900">{clinic.name}</h2>
                    </div>
                    {typeof clinic.distanceKm === 'number' && (
                      <span className="shrink-0 rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-bold text-teal-800">
                        {clinic.distanceKm.toFixed(2)} km
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-600">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>
                      {clinic.address}, S({clinic.postal})
                    </span>
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{clinic.contact}</span>
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="card-surface flex flex-col overflow-hidden lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
            <div>
              <h2 className="text-sm font-bold text-slate-900">{selectedClinic.name}</h2>
              <p className="text-xs text-slate-500">
                {selectedClinic.address}, Singapore {selectedClinic.postal}
              </p>
            </div>
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-50"
            >
              <span>Directions</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          <div ref={mapContainerRef} className="z-0 h-[calc(100vh-15rem)] min-h-[580px] w-full flex-1" />
        </div>
      </div>
    </div>
  );
}
