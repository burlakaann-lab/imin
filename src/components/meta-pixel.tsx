"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { META_PIXEL_ID, PIXEL_REQUIRES_CONSENT } from "@/config/analytics";
import { readConsent, subscribeConsent } from "@/lib/consent";

type Fbq = (command: string, ...args: unknown[]) => void;

/** Подія для реклами. Нічого не робить, поки людина не погодилась на рекламні cookie. */
export function trackPixel(event: string) {
  (window as Window & { fbq?: Fbq }).fbq?.("track", event);
}

/** Власна подія (не з типових у Meta): видно в Events Manager під своєю назвою. */
export function trackPixelCustom(event: string) {
  (window as Window & { fbq?: Fbq }).fbq?.("trackCustom", event);
}

const SNIPPET = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${META_PIXEL_ID}');fbq('track','PageView');`;

/** Піксель Meta. Якщо вимкнено режим без згоди, вантажиться лише після «Прийняти всі». Переходи між сторінками теж рахуються. */
export function MetaPixel() {
  const consent = useSyncExternalStore(subscribeConsent, readConsent, () => "none" as const);
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    if (PIXEL_REQUIRES_CONSENT && consent !== "all") return;
    // Перший PageView надсилає сам скрипт, далі лише зміна адреси.
    if (first.current) first.current = false;
    else trackPixel("PageView");
  }, [pathname, consent]);

  if (PIXEL_REQUIRES_CONSENT && consent !== "all") return null;
  return (
    <>
      <Script id="meta-pixel" strategy="afterInteractive">
        {SNIPPET}
      </Script>
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          height="1"
          width="1"
          alt=""
          style={{ display: "none" }}
          src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
        />
      </noscript>
    </>
  );
}
