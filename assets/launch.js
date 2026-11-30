/* Risers launch switch — shared by every page.
 *
 * LAUNCH decides what the site offers:
 *   'waitlist'  the pre-launch site: waitlist forms and referral links.
 *   'live'      App Store and Google Play badges. Phones see only their own
 *               store; desktop sees both plus the QR code.
 *
 * Preview the other state with ?launch=waitlist on any page URL, and add
 * ?platform=ios|android|desktop to force a device version.
 *
 * Loaded as a plain (blocking) script in <head> so the <html> attributes are
 * set before first paint; assets/launch.css does the showing and hiding.
 */
(function () {
  var LAUNCH = 'live';
  var APP_STORE_ID = '6798331472'; // Apple ID from App Store Connect → App Information
  var PLAY_STORE_ID = 'com.dylchuck.risers'; // Android package name

  var q = new URLSearchParams(location.search);
  var launchParam = q.get('launch');
  if (launchParam === 'waitlist' || launchParam === 'live') LAUNCH = launchParam;

  var platform = q.get('platform');
  if (platform !== 'ios' && platform !== 'android' && platform !== 'desktop') {
    var ua = navigator.userAgent;
    // iPadOS Safari reports itself as a Mac; a touchscreen gives it away.
    var iPadOS = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
    platform = /iPhone|iPad|iPod/.test(ua) || iPadOS ? 'ios'
             : /Android/.test(ua) ? 'android'
             : 'desktop';
  }

  var root = document.documentElement;
  root.setAttribute('data-launch', LAUNCH);
  root.setAttribute('data-platform', platform);

  var appStoreUrl = APP_STORE_ID ? 'https://apps.apple.com/app/id' + APP_STORE_ID : '';
  var playStoreUrl = 'https://play.google.com/store/apps/details?id=' + PLAY_STORE_ID;
  // The one store that fits this device ('' on desktop, where both are offered).
  var storeUrl = platform === 'ios' ? appStoreUrl : platform === 'android' ? playStoreUrl : '';

  // Safari's native "Open in App Store" bar at the top of the page.
  if (LAUNCH === 'live' && APP_STORE_ID) {
    var meta = document.createElement('meta');
    meta.name = 'apple-itunes-app';
    meta.content = 'app-id=' + APP_STORE_ID;
    document.head.appendChild(meta);
  }

  window.RISERS_LAUNCH = { state: LAUNCH, platform: platform, storeUrl: storeUrl };
})();
