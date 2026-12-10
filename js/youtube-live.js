/* HungryGen Spokane — YouTube live detection and UI.
   Homepage card: latest public video by default (baked from the channel RSS
   feed). When the channel is live, the card switches to that stream's
   thumbnail, a LIVE badge, and "Watch live now".

   Site-wide, when live only: a slim top bar ("We're live now" / "Join the
   livestream") on every page, and a "Watch live" button in the home hero.
   Both are hidden and take no space when the channel is not live.

   Detection is keyless: a CORS request to YouTube's oEmbed endpoint for
   https://www.youtube.com/channel/CHANNEL_ID/live
   returns JSON (with thumbnail + embed URL) only while a stream is live,
   and 404 otherwise. No API key is required. One check is shared by the
   bar, hero button, and card; the result is cached in sessionStorage for
   a few minutes so later pages in the same tab do not hit the network again.

   Optional: set YT_API_KEY below to a YouTube Data API v3 key if you ever
   want the official search?eventType=live fallback. Leave empty to stay
   keyless. Do not put a paid key here.

   Preview the live appearance on any page with ?livetest=VIDEO_ID
   (any public 11-char id).
*/
(function () {
  var YT_API_KEY = "";
  var CACHE_MS = 3 * 60 * 1000;
  var CACHE_KEY = "hgs-yt-live";
  var DEFAULT_CHANNEL_ID = "UChFwo86txxc6ecOEaR-aGgw";
  var CHANNEL_URL = "https://www.youtube.com/@HungryGenSpokane";

  var cardRoot = document.querySelector("[data-yt-live]");
  var bar = document.querySelector("[data-yt-bar]");
  var hero = document.querySelector("[data-yt-hero]");

  var channelId =
    (cardRoot && cardRoot.getAttribute("data-yt-channel-id")) ||
    (bar && bar.getAttribute("data-yt-channel-id")) ||
    DEFAULT_CHANNEL_ID;
  var fallbackId = (cardRoot && cardRoot.getAttribute("data-yt-fallback-id")) || "";
  var fallbackTitle = (cardRoot && cardRoot.getAttribute("data-yt-fallback-title")) || "";
  var fallbackThumb = (cardRoot && cardRoot.getAttribute("data-yt-fallback-thumb")) || "";

  var img = cardRoot && cardRoot.querySelector("[data-yt-thumb]");
  var badge = cardRoot && cardRoot.querySelector("[data-yt-badge]");
  var eyebrow = cardRoot && cardRoot.querySelector("[data-yt-eyebrow]");
  var heading = cardRoot && cardRoot.querySelector("[data-yt-heading]");
  var titleEl = cardRoot && cardRoot.querySelector("[data-yt-title]");
  var noteEl = cardRoot && cardRoot.querySelector("[data-yt-note]");
  var btn = cardRoot && cardRoot.querySelector("[data-yt-button]");
  var mediaLink = cardRoot && cardRoot.querySelector("[data-yt-media]");
  var card = cardRoot && cardRoot.querySelector("[data-yt-card]");
  var barLink = bar && bar.querySelector("[data-yt-bar-link]");
  var heroLink = hero && hero.querySelector("[data-yt-hero-link]");

  function videoUrl(id) {
    return "https://www.youtube.com/watch?v=" + encodeURIComponent(id);
  }
  function remoteThumb(id) {
    return "https://i.ytimg.com/vi/" + id + "/maxresdefault.jpg";
  }
  function validId(id) {
    return typeof id === "string" && /^[A-Za-z0-9_-]{11}$/.test(id);
  }
  function playIcon() {
    return '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path fill="currentColor" d="M5 3h8v8h-2V6.4L4.7 12.7 3.3 11.3 9.6 5H5V3z"/></svg>';
  }
  function hrefFor(state) {
    if (state && state.live && validId(state.id)) return videoUrl(state.id);
    if (state && validId(state.id)) return videoUrl(state.id);
    return CHANNEL_URL;
  }

  function setThumb(el, primary, fallback) {
    if (!el) return;
    el.onerror = function () {
      el.onerror = function () {
        el.onerror = null;
        if (fallbackThumb && el.src.indexOf(fallbackThumb) === -1) el.src = fallbackThumb;
      };
      if (fallback && el.src !== fallback) el.src = fallback;
    };
    el.src = primary;
  }

  function syncBarHeight() {
    var h = 0;
    if (bar && !bar.hasAttribute("hidden")) {
      h = Math.ceil(bar.getBoundingClientRect().height);
    }
    document.documentElement.style.setProperty("--live-bar-h", h + "px");
  }

  function applyBar(state) {
    if (!bar) return;
    var live = !!(state && state.live);
    var href = live ? hrefFor(state) : CHANNEL_URL + "/live";
    if (barLink) {
      barLink.href = href;
      var title = (state && state.title) || "HungryGen Spokane";
      barLink.setAttribute("aria-label", "Join the livestream: " + title + " (opens in a new tab)");
    }
    if (live) {
      bar.removeAttribute("hidden");
      document.documentElement.classList.add("is-yt-live");
      syncBarHeight();
    } else {
      bar.setAttribute("hidden", "");
      document.documentElement.classList.remove("is-yt-live");
      document.documentElement.style.setProperty("--live-bar-h", "0px");
    }
  }

  function applyHero(state) {
    if (!hero) return;
    var live = !!(state && state.live);
    var href = live ? hrefFor(state) : CHANNEL_URL + "/live";
    if (heroLink) {
      heroLink.href = href;
      var title = (state && state.title) || "HungryGen Spokane";
      heroLink.setAttribute("aria-label", "Watch live: " + title + " (opens in a new tab)");
    }
    if (live) hero.removeAttribute("hidden");
    else hero.setAttribute("hidden", "");
  }

  function applyCard(state) {
    if (!cardRoot || !state) return;
    var id = state.id;
    var title = state.title || "HungryGen Spokane on YouTube";
    var live = !!state.live;
    var href = validId(id) ? videoUrl(id) : CHANNEL_URL;
    var thumb = state.thumb || (validId(id) ? remoteThumb(id) : fallbackThumb);

    if (img) {
      img.alt = live
        ? "Live stream thumbnail: " + title
        : "YouTube thumbnail: " + title;
      setThumb(img, thumb, validId(id) ? "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg" : fallbackThumb);
    }
    if (badge) {
      if (live) badge.removeAttribute("hidden");
      else badge.setAttribute("hidden", "");
    }
    if (eyebrow) eyebrow.textContent = live ? "Happening now" : "Latest on YouTube";
    if (heading) heading.textContent = live ? "We're live" : "Watch on YouTube";
    if (titleEl) titleEl.textContent = title;
    if (noteEl) {
      noteEl.textContent = live
        ? "Sunday Service is at 10:30 AM. Watch with us on YouTube."
        : "Sunday Service is at 10:30 AM. When we go live, this card will open the livestream.";
    }
    if (btn) {
      btn.href = href;
      btn.innerHTML = (live ? "Watch live now" : "Watch on YouTube") + " " + playIcon();
    }
    if (mediaLink) {
      mediaLink.href = href;
      mediaLink.setAttribute("aria-label", (live ? "Watch live now: " : "Watch on YouTube: ") + title + " (opens in a new tab)");
    }
    if (card) card.setAttribute("data-yt-state", live ? "live" : "latest");
  }

  function apply(state) {
    applyBar(state);
    applyHero(state);
    applyCard(state);
    document.documentElement.setAttribute("data-yt-ready", state && state.live ? "live" : "latest");
  }

  function idFromOembed(data) {
    if (!data) return "";
    var thumb = data.thumbnail_url || "";
    var m = thumb.match(/\/vi\/([^/]+)\//);
    if (m && validId(m[1])) return m[1];
    var html = data.html || "";
    var m2 = html.match(/\/embed\/([A-Za-z0-9_-]{11})/);
    return m2 ? m2[1] : "";
  }

  function readCache() {
    try {
      var raw = sessionStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.at || Date.now() - parsed.at > CACHE_MS) return null;
      if (!parsed.state || typeof parsed.state.live !== "boolean") return null;
      return parsed.state;
    } catch (e) {
      return null;
    }
  }
  function writeCache(state) {
    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), state: state }));
    } catch (e) {}
  }

  function livetestId() {
    try {
      var q = new URLSearchParams(window.location.search).get("livetest");
      return validId(q) ? q : "";
    } catch (e) {
      return "";
    }
  }

  function checkLiveOembed() {
    var url = "https://www.youtube.com/oembed?format=json&url=" +
      encodeURIComponent("https://www.youtube.com/channel/" + channelId + "/live");
    return fetch(url, { method: "GET", mode: "cors", credentials: "omit" })
      .then(function (res) {
        if (!res.ok) return null;
        return res.json();
      })
      .then(function (data) {
        if (!data) return null;
        var id = idFromOembed(data);
        if (!id) return null;
        return {
          live: true,
          id: id,
          title: data.title || "Live on YouTube",
          thumb: remoteThumb(id)
        };
      })
      .catch(function () { return null; });
  }

  function checkLiveApi() {
    if (!YT_API_KEY || !channelId) return Promise.resolve(null);
    var url = "https://www.googleapis.com/youtube/v3/search?part=snippet&eventType=live&type=video&maxResults=1&channelId=" +
      encodeURIComponent(channelId) + "&key=" + encodeURIComponent(YT_API_KEY);
    return fetch(url, { method: "GET", mode: "cors", credentials: "omit" })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        var item = data && data.items && data.items[0];
        var id = item && item.id && item.id.videoId;
        if (!validId(id)) return null;
        var sn = item.snippet || {};
        return {
          live: true,
          id: id,
          title: sn.title || "Live on YouTube",
          thumb: (sn.thumbnails && (sn.thumbnails.maxres || sn.thumbnails.high || sn.thumbnails.medium || {}).url) || remoteThumb(id)
        };
      })
      .catch(function () { return null; });
  }

  if (bar) {
    window.addEventListener("resize", function () {
      if (document.documentElement.classList.contains("is-yt-live")) syncBarHeight();
    }, { passive: true });
    if (typeof ResizeObserver === "function") {
      var ro = new ResizeObserver(function () {
        if (document.documentElement.classList.contains("is-yt-live")) syncBarHeight();
      });
      ro.observe(bar);
    }
  }

  var testId = livetestId();
  if (testId) {
    apply({
      live: true,
      id: testId,
      title: fallbackTitle || "Live on YouTube",
      thumb: remoteThumb(testId)
    });
    var watch = "https://www.youtube.com/oembed?format=json&url=" +
      encodeURIComponent(videoUrl(testId));
    fetch(watch, { method: "GET", mode: "cors", credentials: "omit" })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (data && data.title) {
          apply({ live: true, id: testId, title: data.title, thumb: remoteThumb(testId) });
        }
      })
      .catch(function () {});
    return;
  }

  var cached = readCache();
  if (cached) {
    apply(cached);
    return;
  }

  checkLiveOembed().then(function (state) {
    if (state) return state;
    return checkLiveApi();
  }).then(function (state) {
    if (state && state.live) {
      writeCache(state);
      apply(state);
      return;
    }
    var latest = {
      live: false,
      id: fallbackId,
      title: fallbackTitle,
      thumb: fallbackThumb || (validId(fallbackId) ? remoteThumb(fallbackId) : "")
    };
    writeCache(latest);
    apply(latest);
  });
})();
