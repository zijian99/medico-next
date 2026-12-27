import { useState, type FormEvent } from 'react';
import { LocateFixed, MapPin, Phone, Search } from 'lucide-react';
import {
  findNearestPolyclinics,
  getAllPolyclinics,
  lookupPostalCode,
} from '@/services/gpService';
import type { GPClinic, GPClinicWithDistance } from '@/types/models';

export function FindGPPage() {
  const [postal, setPostal] = useState('');
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(
    null
  );
  const [results, setResults] = useState<GPClinicWithDistance[]>([]);
  const [selectedClinic, setSelectedClinic] = useState<GPClinic>(getAllPolyclinics()[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
        const nearest = findNearestPolyclinics(next.latitude, next.longitude, 5);
        setResults(nearest);
        if (nearest[0]) {
          setSelectedClinic(nearest[0]);
        }
        setLoading(false);
      },
      () => {
        setError('Unable to access your location. Please enter a 6-digit postal code instead.');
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
        setResults([]);
        return;
      }
      setCoords(match);
      const nearest = findNearestPolyclinics(match.latitude, match.longitude, 5);
      setResults(nearest);
      if (nearest[0]) {
        setSelectedClinic(nearest[0]);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to look up postal code right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${
    selectedClinic.longitude - 0.01
  }%2C${selectedClinic.latitude - 0.008}%2C${selectedClinic.longitude + 0.01}%2C${
    selectedClinic.latitude + 0.008
  }&layer=mapnik&marker=${selectedClinic.latitude}%2C${selectedClinic.longitude}`;

  const displayList: Array<GPClinic & { distanceKm?: number }> =
    results.length > 0 ? results : getAllPolyclinics().slice(0, 6);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Find Nearby Polyclinic / GP</h1>
        <p className="mt-1 text-sm text-slate-600">
          Use your browser location or enter any 6-digit Singapore postal code.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
            >
              <LocateFixed className="h-4 w-4" />
              <span>Use My Current Location</span>
            </button>

            <div className="my-4 flex items-center gap-3 text-xs text-slate-400">
              <div className="h-px flex-1 bg-slate-200" />
              <span>OR</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <form onSubmit={handlePostalSubmit} className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={postal}
                onChange={(e) => setPostal(e.target.value)}
                placeholder="6-digit postal (e.g. 569666)"
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <Search className="h-4 w-4" />
                <span>Search</span>
              </button>
            </form>

            {coords && (
              <p className="mt-3 text-xs text-slate-500">
                Reference coordinates: {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}
              </p>
            )}

            {error && (
              <div
                role="alert"
                className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
              >
                {error}
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <h2 className="text-sm font-semibold text-slate-700">
              {results.length > 0 ? 'Nearest Polyclinics' : 'Singapore Polyclinics'}
            </h2>
            {displayList.map((clinic) => {
              const active = clinic.id === selectedClinic.id;
              return (
                <button
                  key={clinic.id}
                  type="button"
                  onClick={() => setSelectedClinic(clinic)}
                  className={`w-full rounded-xl border p-4 text-left transition-colors ${
                    active
                      ? 'border-teal-600 bg-teal-50/50'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{clinic.name}</h3>
                    {typeof clinic.distanceKm === 'number' && (
                      <span className="shrink-0 rounded-full bg-teal-100 px-2 py-0.5 text-xs font-medium text-teal-800">
                        {clinic.distanceKm.toFixed(2)} km
                      </span>
                    )}
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {clinic.address}, S({clinic.postal})
                    </span>
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                    <Phone className="h-3.5 w-3.5 shrink-0" />
                    <span>{clinic.contact}</span>
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-3">
          <div className="border-b border-slate-200 px-5 py-3">
            <h2 className="text-sm font-semibold text-slate-900">{selectedClinic.name}</h2>
            <p className="text-xs text-slate-500">
              {selectedClinic.address}, Singapore {selectedClinic.postal}
            </p>
          </div>
          <iframe
            title={`Map for ${selectedClinic.name}`}
            src={mapUrl}
            className="h-[480px] w-full border-0"
            loading="lazy"
          />
        </div>
      </div>
    </div>
  );
}
