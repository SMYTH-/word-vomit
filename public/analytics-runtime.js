/* Optional analytics only; loaded by the server when ANALYTICS_ENABLED=true. */
(() => {
  'use strict';
  const id = 'GTM-K7DB6G6Q';
  const measurement = 'G-KX6B40CHY8';
  const key = 'wv-analytics-consent-v1';
  const disableKey = 'ga-disable-' + measurement;
  const maxAge = 180 * 24 * 60 * 60 * 1000;
  const cleanUrl = value => {
    try { const u = new URL(value); return u.origin + u.pathname; }
    catch { return ''; }
  };
  function readChoice() {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      if (value && ['yes','no'].includes(value.choice) && Date.now() - value.at < maxAge) return value.choice;
    } catch {}
    return null;
  }
  function saveChoice(choice) {
    try { localStorage.setItem(key, JSON.stringify({choice, at: Date.now()})); } catch {}
  }
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('consent', 'default', {
    analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'
  });
  let loaded = false;
  const allowedPage = () => {
    const params = new URLSearchParams(location.search);
    if (params.has('room') || params.has('screen')) return false;
    // A referrer from a room may expose its invite code. Do not load there either.
    try {
      const ref = new URL(document.referrer);
      if (ref.searchParams.has('room') || ref.searchParams.has('screen')) return false;
    } catch {}
    return true;
  };
  function load() {
    if (loaded || !allowedPage()) return;
    loaded = true;
    window[disableKey] = false;
    window.gtag('consent', 'update', {analytics_storage:'granted'});
    window.gtag('set', {page_location:cleanUrl(location.href), page_referrer:cleanUrl(document.referrer), allow_google_signals:false, allow_ad_personalization_signals:false});
    window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtm.js?id=' + id;
    script.referrerPolicy = 'no-referrer';
    document.head.append(script);
  }
  // Fixed event names only. Never accept arbitrary parameters or game state.
  const events = new Set(['game_hosted','game_joined','game_started','round_completed','game_completed','practice_started','play_again']);
  window.WVAnalytics = {
    track(event) {
      if (!loaded || readChoice() !== 'yes' || !allowedPage() || window[disableKey] || !events.has(event)) return;
      window.gtag('event', event, {send_to:measurement});
    }
  };
  function clearCookies() {
    for (const part of document.cookie.split(';')) {
      const name = part.split('=')[0].trim();
      if (name === '_ga' || name.startsWith('_ga_') || name === '_gid' || name.startsWith('_gat')) {
        for (const domain of ['', '; Domain=' + location.hostname, '; Domain=wordvomit.co.uk'])
          document.cookie = name + '=; Max-Age=0; Path=/' + domain + '; SameSite=Lax';
      }
    }
  }
  function deny() {
    window[disableKey] = true;
    clearCookies();
    // A loaded container cannot be unloaded reliably: restart without it.
    if (loaded) location.reload();
  }
  function choose(value) {
    saveChoice(value);
    document.getElementById('wv-analytics-notice')?.remove();
    if (value === 'yes') load(); else deny();
    updateStatus();
  }
  function updateStatus() {
    const status = document.getElementById('wv-analytics-status');
    if (status) status.textContent = readChoice() === 'yes' ? 'Analytics allowed' : 'Analytics not allowed';
  }
  function notice() {
    if (document.getElementById('wv-analytics-notice')) return;
    const panel = document.createElement('aside');
    panel.id = 'wv-analytics-notice';
    panel.setAttribute('aria-label','Optional analytics');
    panel.innerHTML = '<div><strong>Help improve Word Vomit!</strong><p>Optional analytics tell us how the site is used. Allow or decline. The game works either way. <a href="/privacy.html#analytics">Privacy information</a></p></div><div class="wv-analytics-actions"><button type="button" data-choice="no">Decline</button><button type="button" data-choice="yes">Allow analytics</button></div>';
    panel.addEventListener('click', e => {
      const button = e.target.closest('button[data-choice]');
      if (button) choose(button.dataset.choice);
    });
    document.body.append(panel);
  }
  document.addEventListener('DOMContentLoaded', () => {
    const controls = document.getElementById('wv-analytics-controls');
    if (controls) {
      controls.hidden = false;
      controls.addEventListener('click', e => {
        const button = e.target.closest('button[data-choice]');
        if (button) choose(button.dataset.choice);
      });
      updateStatus();
    }
    const choice = readChoice();
    if (choice === 'yes') load();
    else {
      window[disableKey] = true;
      clearCookies();
      if (!choice && allowedPage()) notice();
    }
  }, {once:true});
  window.addEventListener('storage', e => {
    if (e.key === key || e.key === null) {
      if (readChoice() !== 'yes') deny();
      updateStatus();
    }
  });
})();
