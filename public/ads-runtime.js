/* Only injected by the server when ADS_ENABLED=true. Nothing here runs when off. */
(() => {
  'use strict';
  const mode = document.currentScript.dataset.mode;
  const mock = mode === 'mock';
  const isGame = location.pathname === '/' || location.pathname === '/index.html';
  const denied = {
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    analytics_storage: 'denied', functionality_storage: 'denied',
    personalization_storage: 'denied', security_storage: 'denied'
  };
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('consent', 'default', { ...denied });
  window.gtag('set', 'ads_data_redaction', true);
  let ready = false, allowed = false, running = false, configured = false;
  const listeners = new Set();
  const notify = () => listeners.forEach(fn => fn());
  const setAllowed = value => {
    allowed = value;
    if (value && !mock && isGame && !configured && typeof window.adConfig === 'function') {
      configured = true;
      window.adConfig({sound:'off', preloadAdBreaks:'auto', onReady: () => { ready = true; notify(); }});
    }
    notify();
  };

  // Test-only UI, never used as a substitute for a certified CMP.
  const mockKey = 'wv-ads-test-consent';
  function testConsent() {
    if (document.getElementById('wv-test-consent')) return;
    const d = document.createElement('dialog');
    d.id = 'wv-test-consent'; d.className = 'wv-ad-dialog';
    d.innerHTML = '<p class="wv-ad-tag">LOCAL TEST • NOT GOOGLE CMP</p><h2>Your privacy choices</h2><p>Word Vomit! may show adverts between rounds. This test dialog does not contact Google, set cookies or request real ads.</p><div class="wv-ad-actions"><button data-choice="yes">Consent (test)</button><button data-choice="no">Do not consent (test)</button><button data-choice="manage">Manage options (test)</button></div><div class="wv-ad-manage" hidden><p>For this local test, allow a simulated advert or continue without ads. No real advertising preferences are collected.</p><button data-choice="yes">Allow test ads</button><button data-choice="no">Decline test ads</button></div>';
    d.addEventListener('click', e => {
      const choice = e.target.closest('button')?.dataset.choice;
      if (choice === 'manage') { d.querySelector('.wv-ad-manage').hidden = false; return; }
      if (!choice) return;
      try { sessionStorage.setItem(mockKey, choice); } catch {}
      window.gtag('consent', 'update', { ...denied, ad_storage: choice === 'yes' ? 'granted' : 'denied', ad_user_data: choice === 'yes' ? 'granted' : 'denied' });
      setAllowed(choice === 'yes'); d.close();
    });
    d.addEventListener('close', () => d.remove());
    document.body.append(d); d.showModal();
  }
  function showTestAd(done) {
    const d = document.createElement('dialog');
    d.className = 'wv-ad-dialog wv-test-ad';
    d.innerHTML = '<p class="wv-ad-tag">TEST AD • SIMULATED</p><div class="wv-test-creative"><span>ABSOLUTE</span><span>ADVERT</span><h2>Intermission.</h2><p>Example creative only — no advertiser, no clicks, no revenue.</p></div><button class="wv-ad-dismiss">Continue to game</button>';
    d.querySelector('button').addEventListener('click', () => d.close());
    d.addEventListener('close', () => { d.remove(); done(); }, { once: true });
    document.body.append(d); d.showModal();
  }
  const canBreak = () => isGame && ready && allowed && !running && document.visibilityState === 'visible';
  document.addEventListener('visibilitychange', notify);
  window.WVAds = {
    canBreak,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    requestBreak(done) {
      if (!canBreak()) { done(); return; }
      running = true; notify();
      let finished = false;
      const finish = () => { if (finished) return; finished = true; running = false; notify(); done(); };
      if (mock) { showTestAd(finish); return; }
      try {
        // The game has already moved this player to a local intermission screen.
        // Do not stop polling, hold the host, or make any game API calls here.
        window.adBreak({type: 'next', name: 'between-rounds',
          beforeAd: () => {}, afterAd: finish, adBreakDone: finish});
      } catch { finish(); }
    }
  };
  document.addEventListener('click', event => {
    const link = event.target.closest('[data-privacy-choices]');
    if (!link) return;
    if (mock) { event.preventDefault(); testConsent(); return; }
    if (typeof window.googlefc?.showRevocationMessage === 'function') {
      event.preventDefault();
      setAllowed(false); // fail closed while preferences are reconsidered
      window.googlefc.callbackQueue.push(window.googlefc.showRevocationMessage);
    }
    // If CMP is blocked or uninitialised, the privacy policy link still works.
  });

  if (mock) {
    ready = true;
    let consent;
    try { consent = sessionStorage.getItem(mockKey); } catch {}
    setAllowed(consent === 'yes');
    if (consent === 'yes') window.gtag('consent', 'update', { ...denied, ad_storage: 'granted', ad_user_data: 'granted' });
    if (!consent) document.addEventListener('DOMContentLoaded', testConsent, { once: true });
    return;
  }
  // Google's published Privacy & messaging TCF message is served by the AdSense tag.
  // Production consent updates are made by Google's CMP, not inferred by our code.
  // Enable Consent Mode for advertising purposes in the dashboard before enabling this flag.
  window.googlefc = window.googlefc || {};
  window.googlefc.callbackQueue = window.googlefc.callbackQueue || [];
  window.googlefc.callbackQueue.push({ CONSENT_DATA_READY: () => {
    if (typeof window.__tcfapi !== 'function') return;
    window.__tcfapi('addEventListener', 2, (data, success) => {
      // Strict opt-in: require an actual completed TCF choice, storage permission
      // and consent for Google Advertising Products (GVL vendor ID 755).
      // No TCF signal, non-TCF regions, declined consent or CMP errors => no ad.
      setAllowed(Boolean(success && data?.cmpStatus === 'loaded' &&
        ['tcloaded','useractioncomplete'].includes(data.eventStatus) &&
        data.gdprApplies === true && data.tcString &&
        data.purpose?.consents?.[1] && data.vendor?.consents?.[755]));
    });
  }});
  window.adsbygoogle = window.adsbygoogle || [];
  window.adBreak = window.adConfig = function (options) { window.adsbygoogle.push(options); };
  const script = document.createElement('script');
  script.async = true; script.crossOrigin = 'anonymous';
  script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5849109170099503';
  script.dataset.adClient = 'ca-pub-5849109170099503';
  if (mode === 'google') script.dataset.adbreakTest = 'on';
  script.onerror = () => { ready = false; setAllowed(false); };
  document.head.append(script);
})();
