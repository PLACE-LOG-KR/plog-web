// 공유 링크 안내 페이지(/g/ /r/ /u/)의 "앱에서 열기" 버튼을 준비한다.
// 카카오톡 인앱 브라우저처럼 OS 에 링크를 넘기지 않는 앱에서는 앱이 깔려 있어도 이 페이지가 뜬다.
(function () {
  // 앱이 없을 때 보내는 스토어 설치 화면.
  var PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.plog.plog_app";
  var APP_STORE_URL = "https://apps.apple.com/kr/app/id6821527496";
  var NUMBER = /^[0-9]+$/;
  var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  // 값을 검사한 뒤에만 앱 주소를 만들어, 주소에 넣은 임의 값이 앱으로 넘어가지 않게 한다.
  function appPath(page, id, groupId) {
    if (page === "g" && NUMBER.test(id)) return "group/detail?groupId=" + id;
    if (page === "r" && NUMBER.test(id) && NUMBER.test(groupId)) {
      return "review/detail?reviewId=" + id + "&groupId=" + groupId;
    }
    if (page === "u" && UUID.test(id)) return "user/detail?userId=" + id;
    return null;
  }

  var query = new URLSearchParams(location.search);
  var path = appPath(location.pathname.split("/")[1], query.get("id"), query.get("g"));
  if (!path) return;

  // 카카오톡 인앱 브라우저는 앱을 열지 못하므로 기본 브라우저로 넘긴다. 넘어간 브라우저에서 다시 이 스크립트가 돈다.
  if (/KAKAOTALK/i.test(navigator.userAgent)) {
    location.href = "kakaotalk://web/openExternal?url=" + encodeURIComponent(location.href);
    return;
  }

  var ua = navigator.userAgent;
  var isAndroid = /Android/i.test(ua);
  // iPadOS 는 데스크톱 Safari 처럼 Macintosh 로 보이므로 터치 지원으로 구분한다.
  var isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);

  var button = document.getElementById("open-app");
  var notice = document.getElementById("app-missing");
  button.hidden = false;

  var openApp;
  if (isAndroid) {
    // 앱이 있으면 앱이 열리고, 없으면 Chrome 이 browser_fallback_url(Play 스토어)로 보낸다.
    button.href = "intent://" + path + "#Intent;scheme=plog;package=com.plog.plog_app;" +
      "S.browser_fallback_url=" + encodeURIComponent(PLAY_STORE_URL) + ";end";
    openApp = function () { location.href = button.href; };
  } else {
    // iOS 는 앱이 없어도 알려 주지 않는다. 앱이 있으면 Safari 가 "앱에서 열겠습니까?" 확인창을 띄워 페이지가 포커스를 잃고,
    // 앱이 없으면 포커스가 그대로다. 그래서 일정 시간 뒤에도 포커스가 있을 때만 App Store 로 보낸다.
    // (타이머는 확인창이 떠 있어도 돌기 때문에 숨김 여부만으로는 앱이 열리는 중인지 알 수 없다.)
    button.href = "plog://" + path;
    var timer;
    var cancel = function () { clearTimeout(timer); };
    openApp = function () {
      cancel();
      location.href = button.href;
      if (!isIOS) return;
      timer = setTimeout(function () {
        if (document.hidden || !document.hasFocus()) return;
        notice.hidden = false;
        location.href = APP_STORE_URL;
      }, 800);
    };
    window.addEventListener("blur", cancel);
    window.addEventListener("pagehide", cancel);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) cancel();
    });
  }

  button.addEventListener("click", function (event) {
    event.preventDefault();
    openApp();
  });

  // 휴대폰에서는 페이지가 뜨자마자 한 번 시도한다. 스토어에서 뒤로 돌아왔을 때 다시 보내지 않도록 주소마다 한 번만.
  if (!isAndroid && !isIOS) return;
  var key = "plog-auto-open:" + location.pathname + location.search;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch (e) { /* 저장소를 못 쓰면 매번 시도한다 */ }
  openApp();
})();
