import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { Clipboard } from '@capacitor/clipboard';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

export const isNative = Capacitor.isNativePlatform();
export const webOrigin = isNative ? 'https://word-vomit-production.up.railway.app' : location.origin;
export const roomStorage = isNative ? localStorage : sessionStorage;

export async function gameRequest(payload: Record<string, unknown>) {
  if (isNative) {
    const reply = await CapacitorHttp.post({
      url: webOrigin + '/api/game',
      headers: { 'Content-Type': 'application/json' },
      data: payload,
      connectTimeout: 10000,
      readTimeout: 15000,
    });
    return typeof reply.data === 'string' ? JSON.parse(reply.data) : reply.data;
  }
  const reply = await fetch('/api/game', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(payload),
  });
  return reply.json();
}

export async function copyText(text: string) {
  if (isNative) await Clipboard.write({string:text});
  else if (navigator.clipboard) await navigator.clipboard.writeText(text);
  else throw Error('Clipboard unavailable');
}

export function tileFeedback() {
  if (isNative) void Haptics.impact({style: ImpactStyle.Light}).catch(()=>{});
}
