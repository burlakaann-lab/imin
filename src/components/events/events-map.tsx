"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { Map as LeafletMap } from "leaflet";
import { DISTRICT_CENTER, WARSAW_CENTER } from "@/config/districts-geo";
import type { District } from "@/config/taxonomy";

export type MapPoint = {
  district: District;
  label: string;
  events: { id: string; title: string; when: string }[];
};

const escapeHtml = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

/**
 * Карта Варшави (OpenStreetMap). Показуємо кружок району з кількістю подій, а не адресу:
 * точне місце видно лише тим, хто записався.
 */
export function EventsMap({ points, ariaLabel }: { points: MapPoint[]; ariaLabel: string }) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !container.current) return;
      map.current?.remove();
      const instance = L.map(container.current, { scrollWheelZoom: false }).setView(
        WARSAW_CENTER,
        11,
      );
      map.current = instance;
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 17,
        attribution: "© OpenStreetMap",
      }).addTo(instance);
      for (const p of points) {
        const marker = L.circleMarker(DISTRICT_CENTER[p.district], {
          radius: 14 + Math.min(p.events.length, 6) * 2,
          color: "#d9482b",
          fillColor: "#d9482b",
          fillOpacity: 0.55,
          weight: 2,
        }).addTo(instance);
        marker.bindTooltip(String(p.events.length), {
          permanent: true,
          direction: "center",
          className: "imin-map-count",
        });
        marker.bindPopup(
          `<strong>${escapeHtml(p.label)}</strong><ul style="margin:6px 0 0;padding-left:16px">${p.events
            .map(
              (e) =>
                `<li><a href="/events/${encodeURIComponent(e.id)}">${escapeHtml(e.title)}</a><br><small>${escapeHtml(e.when)}</small></li>`,
            )
            .join("")}</ul>`,
        );
      }
    })();
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
  }, [points]);

  return (
    <div
      ref={container}
      role="region"
      aria-label={ariaLabel}
      data-testid="events-map"
      className="border-border h-80 w-full overflow-hidden rounded-2xl border"
    />
  );
}
