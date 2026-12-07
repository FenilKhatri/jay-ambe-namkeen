'use client';

import { useTranslations } from 'next-intl';
import type { Map as LeafletMap, Marker } from 'leaflet';
import { Crosshair, MapPin } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { GeoPoint } from '@jan/shared';
import { Button } from '@/components/ui/button';

interface Props {
  value: GeoPoint | null;
  onChange: (point: GeoPoint | null) => void;
  defaultCenter: GeoPoint;
  provider: 'osm' | 'mapbox';
}

/**
 * Map provider abstraction: tiles come from OpenStreetMap by default, or Mapbox when the
 * API is configured for it and a public token is present. Only the tile source changes.
 */
function tileLayerConfig(provider: Props['provider']) {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  if (provider === 'mapbox' && token) {
    return {
      url: `https://api.mapbox.com/styles/v1/mapbox/light-v11/tiles/{z}/{x}/{y}?access_token=${token}`,
      attribution: '© <a href="https://www.mapbox.com/about/maps/">Mapbox</a> © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      tileSize: 512,
      zoomOffset: -1,
    };
  }
  return { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', tileSize: 256, zoomOffset: 0 };
}

const PIN_HTML = '<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;background:#2e4a3a;transform:rotate(-45deg);border:3px solid #fffdf8;box-shadow:0 4px 10px rgba(0,0,0,.25)"></div>';

export function LocationPicker({ value, onChange, defaultCenter, provider }: Props) {
  const t = useTranslations('components.checkout.locationPicker');
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const placeRef = useRef<((lat: number, lng: number) => void) | null>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  // Initialise Leaflet once on the client (it touches window at import time).
  useEffect(() => {
    let cancelled = false;
    void import('leaflet').then((L) => {
      if (cancelled || !container.current || mapRef.current) return;
      const start = value ?? defaultCenter;
      const map = L.map(container.current, { scrollWheelZoom: false }).setView([start.lat, start.lng], value ? 17 : 14);
      const tiles = tileLayerConfig(provider);
      L.tileLayer(tiles.url, { attribution: tiles.attribution, tileSize: tiles.tileSize, zoomOffset: tiles.zoomOffset, maxZoom: 19 }).addTo(map);
      const icon = L.divIcon({ html: PIN_HTML, className: '', iconSize: [28, 28], iconAnchor: [14, 28] });
      const place = (lat: number, lng: number) => {
        if (markerRef.current) markerRef.current.setLatLng([lat, lng]);
        else {
          markerRef.current = L.marker([lat, lng], { icon, draggable: true, keyboard: true, title: t('deliveryLocation') }).addTo(map);
          markerRef.current.on('dragend', () => {
            const p = markerRef.current?.getLatLng();
            if (p) onChangeRef.current({ lat: Number(p.lat.toFixed(6)), lng: Number(p.lng.toFixed(6)) });
          });
        }
      };
      if (value) place(value.lat, value.lng);
      map.on('click', (e) => {
        place(e.latlng.lat, e.latlng.lng);
        onChangeRef.current({ lat: Number(e.latlng.lat.toFixed(6)), lng: Number(e.latlng.lng.toFixed(6)) });
      });
      mapRef.current = map;
      placeRef.current = place;
    });
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const useMyLocation = () => {
    if (!('geolocation' in navigator)) {
      setGeoError(t('geoUnavailable'));
      return;
    }
    setLocating(true);
    setGeoError(null);
    // Only requested after this explicit tap — the browser shows its own permission prompt.
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const point = { lat: Number(pos.coords.latitude.toFixed(6)), lng: Number(pos.coords.longitude.toFixed(6)) };
        placeRef.current?.(point.lat, point.lng);
        mapRef.current?.setView([point.lat, point.lng], 17);
        onChange(point);
      },
      (err) => {
        setLocating(false);
        setGeoError(err.code === err.PERMISSION_DENIED ? t('geoDenied') : t('geoFailed'));
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-[13px] text-ink-soft">
          <MapPin className="size-4 text-herb" /> {value ? t('pinSetAt', { value: value.lat.toFixed(5), value2: value.lng.toFixed(5) }) : t('tapTheMapToDrop')}
        </p>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" icon={<Crosshair className="size-4" />} loading={locating} onClick={useMyLocation}>
            {t('useMyLocation')}</Button>
          {value && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                markerRef.current?.remove();
                markerRef.current = null;
                onChange(null);
              }}
            >
              {t('clear')}</Button>
          )}
        </div>
      </div>
      <div ref={container} className="h-64 w-full overflow-hidden rounded-2xl border border-line md:h-72" role="application" aria-label={t('mapToChooseYourDelivery')} />
      {geoError && <p role="alert" className="text-[13px] text-danger">{geoError}</p>}
      <p className="text-[12px] text-muted">{t('thePinIsOptionalBut')}</p>
    </div>
  );
}
