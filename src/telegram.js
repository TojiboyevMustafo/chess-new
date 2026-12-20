// Telegram Mini App support. Everything here is a no-op outside Telegram.
export const tg = typeof window !== "undefined" ? window.Telegram?.WebApp : null;
export const inTelegram = !!(tg && tg.initData);
export const tgName = () => (tg?.initDataUnsafe?.user?.first_name || "").slice(0, 16);

export function initTelegram() {
  if (!tg) return;
  try {
    tg.ready();                 // tell Telegram the app has loaded
    tg.expand();                // use the full height
    tg.disableVerticalSwipes?.(); // otherwise dragging a piece downwards can minimise the app
    tg.setHeaderColor?.("#2b1d16");
    tg.setBackgroundColor?.("#2b1d16");
  } catch { /* older Telegram versions: ignore */ }
}
