/* ==========================================================================
   JOYERÍA PICASSO — ANALÍTICA Y ATRIBUCIÓN META ADS / GA4
   ========================================================================== */

import { SITE_CONFIG } from './config.js';

function getAttributionParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    utm_source: params.get('utm_source') || 'direct',
    utm_medium: params.get('utm_medium') || 'organic',
    utm_campaign: params.get('utm_campaign') || '',
    utm_content: params.get('utm_content') || '',
  };
}

/**
 * Registra eventos de embudo comercial para Meta Pixel, GA4 y bitácora local.
 * @param {string} eventName
 * @param {Record<string, unknown>} payload
 */
export function trackEvent(eventName, payload = {}) {
  const entry = {
    event: eventName,
    timestamp: new Date().toISOString(),
    attribution: getAttributionParams(),
    ...payload,
  };

  if (typeof window.fbq === 'function') {
    window.fbq('track', eventName, payload);
  }
  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, payload);
  }

  try {
    const existing = JSON.parse(localStorage.getItem(SITE_CONFIG.storageKeys.analytics) || '[]');
    existing.push(entry);
    localStorage.setItem(SITE_CONFIG.storageKeys.analytics, JSON.stringify(existing.slice(-50)));
  } catch {
    // Almacenamiento opcional; nunca bloquea el flujo de compra
  }
}
