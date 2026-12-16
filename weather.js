/* Sladkiygramm — weather widget.
 * Stable: one request with timeout and retries, the last forecast is cached and shown instantly
 * (also offline), and if geolocation is denied the approximate location by IP is used.
 * Pretty: day/night icons, card tinted by the weather, panel with "feels like", wind, humidity,
 * 12-hour strip and a 4-day forecast. Overrides the core's initWeather / renderWeather / toggleWeatherPanel.
 */
(function () {
    'use strict';
    const L = {
        en: { wx_feels: 'Feels like', wx_wind: 'Wind', wx_hum: 'Humidity', wx_ms: 'm/s', wx_today: 'Today', wx_tomorrow: 'Tomorrow',
              wx_updated: 'Updated', wx_ago: 'min ago', wx_now: 'just now', wx_na: 'Weather unavailable', wx_retry: 'Retry',
              wx_loading: 'Loading weather…', wx_approx: 'approximate location', wx_rain: 'rain' },
        ru: { wx_feels: 'Ощущается как', wx_wind: 'Ветер', wx_hum: 'Влажность', wx_ms: 'м/с', wx_today: 'Сегодня', wx_tomorrow: 'Завтра',
              wx_updated: 'Обновлено', wx_ago: 'мин назад', wx_now: 'только что', wx_na: 'Погода недоступна', wx_retry: 'Обновить',
              wx_loading: 'Загружаю погоду…', wx_approx: 'примерное место', wx_rain: 'осадки' },
        de: { wx_feels: 'Gefühlt', wx_wind: 'Wind', wx_hum: 'Luftfeuchte', wx_ms: 'm/s', wx_today: 'Heute', wx_tomorrow: 'Morgen',
              wx_updated: 'Aktualisiert', wx_ago: 'Min. her', wx_now: 'gerade eben', wx_na: 'Wetter nicht verfügbar', wx_retry: 'Neu laden',
              wx_loading: 'Wetter wird geladen…', wx_approx: 'ungefährer Ort', wx_rain: 'Niederschlag' }
    };
    Object.keys(L).forEach(lang => { langData[lang] = Object.assign({}, L[lang], langData[lang] || {}); });
    const tr = k => (langData[currentLang] && langData[currentLang][k]) || L.en[k] || k;
    const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    const KEY = 'sladkiy_wx_v2';
    const FRESH = 15 * 60 * 1000;          // don't refetch more often than this
    const STALE = 6 * 60 * 60 * 1000;      // older cached data is shown dimmed
    let st = load();
    let loading = false, failCount = 0, retryTimer = null, tickTimer = null;

    function load() { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && v.cur ? v : null; } catch (e) { return null; } }
    function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }

    /* ---------- weather codes ---------- */
    function kind(code) {
        if (code === 0 || code === 1) return 'clear';
        if (code === 2 || code === 3) return 'cloud';
        if (code === 45 || code === 48) return 'fog';
        if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
        if (code >= 95) return 'storm';
        if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
        return 'cloud';
    }
    function icon(code, isDay) {
        if (!isDay && (code === 0 || code === 1)) return '🌙';
        if (!isDay && code === 2) return '☁️';
        return ((typeof WEATHER_CODE_MAP !== 'undefined' && WEATHER_CODE_MAP[code]) || { icon: '🌤️' }).icon;
    }
    function label(code) {
        const m = (typeof WEATHER_CODE_MAP !== 'undefined' && WEATHER_CODE_MAP[code]) || { ru: 'Погода', en: 'Weather', de: 'Wetter' };
        return m[currentLang] || m.en;
    }
    function greeting() {
        try { return getGreetingText(); } catch (e) { return ''; }
    }

    /* ---------- network ---------- */
    async function fetchJson(url, ms) {
        const ctl = new AbortController();
        const t = setTimeout(() => ctl.abort(), ms);
        try {
            const r = await fetch(url, { cache: 'no-store', signal: ctl.signal });
            if (!r.ok) throw new Error('http ' + r.status);
            return await r.json();
        } finally { clearTimeout(t); }
    }

    function geolocate() {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) return reject(new Error('no geo'));
            let done = false;
            const t = setTimeout(() => { if (!done) { done = true; reject(new Error('geo timeout')); } }, 10000);
            navigator.geolocation.getCurrentPosition(
                p => { if (done) return; done = true; clearTimeout(t); resolve({ lat: p.coords.latitude, lon: p.coords.longitude, approx: false }); },
                e => { if (done) return; done = true; clearTimeout(t); reject(e); },
                { enableHighAccuracy: false, maximumAge: 30 * 60 * 1000, timeout: 9000 });
        });
    }

    async function position() {
        try { return await geolocate(); }
        catch (e) {
            // Location denied or slow: last known place, else approximate location by IP
            if (st && Number.isFinite(st.lat)) return { lat: st.lat, lon: st.lon, approx: !!st.approx, place: st.place };
            const g = await fetchJson('https://get.geojs.io/v1/ip/geo.json', 6000);
            const lat = parseFloat(g.latitude), lon = parseFloat(g.longitude);
            if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new Error('no ip geo');
            return { lat, lon, approx: true, place: g.city || '' };
        }
    }

    async function placeName(lat, lon) {
        // Keep the old name if we haven't moved far (~5 km)
        if (st && st.place && Math.abs(st.lat - lat) < 0.05 && Math.abs(st.lon - lon) < 0.05) return st.place;
        try {
            const lang = currentLang === 'de' ? 'de' : (currentLang === 'ru' ? 'ru' : 'en');
            const g = await fetchJson(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=${lang}`, 6000);
            return g.city || g.locality || g.principalSubdivision || '';
        } catch (e) { return (st && st.place) || ''; }
    }

    function parse(d) {
        const c = d.current || {};
        const ht = (d.hourly && d.hourly.time) || [];
        const nowKey = String(c.time || '').slice(0, 13);   // "2026-12-16T14" in the place's own time zone
        let start = ht.findIndex(t => String(t).slice(0, 13) >= nowKey);
        if (start < 0) start = 0;
        const hourly = [];
        for (let i = start; i < ht.length && hourly.length < 12; i++) {
            hourly.push({ h: String(ht[i]).slice(11, 13), temp: Math.round(d.hourly.temperature_2m[i]), code: d.hourly.weather_code[i],
                          pp: (d.hourly.precipitation_probability || [])[i] || 0, day: (d.hourly.is_day || [])[i] !== 0 });
        }
        const dt = (d.daily && d.daily.time) || [];
        const daily = dt.map((t, i) => ({ d: t, max: Math.round(d.daily.temperature_2m_max[i]), min: Math.round(d.daily.temperature_2m_min[i]),
                                          code: d.daily.weather_code[i], pp: (d.daily.precipitation_probability_max || [])[i] || 0 }));
        return {
            cur: { t: Math.round(c.temperature_2m), feels: Math.round(c.apparent_temperature), code: c.weather_code,
                   day: c.is_day !== 0, wind: Math.round((c.wind_speed_10m || 0) * 10) / 10, hum: Math.round(c.relative_humidity_2m || 0) },
            hourly, daily
        };
    }

    async function refresh(force) {
        if (loading) return;
        if (!force && st && Date.now() - st.at < FRESH) return;
        if (!navigator.onLine && st) { render(); return; }
        loading = true;
        renderPanel();
        try {
            const pos = await position();
            const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + pos.lat.toFixed(3) + '&longitude=' + pos.lon.toFixed(3) +
                '&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day' +
                '&hourly=temperature_2m,weather_code,precipitation_probability,is_day' +
                '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
                '&forecast_days=4&timezone=auto&wind_speed_unit=ms';
            let data;
            try { data = await fetchJson(url, 10000); }
            catch (e) { await new Promise(r => setTimeout(r, 1500)); data = await fetchJson(url, 12000); }  // one quick retry
            const parsed = parse(data);
            if (!Number.isFinite(parsed.cur.t)) throw new Error('bad data');
            const place = pos.place || await placeName(pos.lat, pos.lon);
            st = Object.assign({ at: Date.now(), lat: pos.lat, lon: pos.lon, approx: pos.approx, place }, parsed);
            save();
            failCount = 0;
        } catch (e) {
            failCount++;
            clearTimeout(retryTimer);
            // Back off: 30 s, 1 min, 2 min … up to 10 min
            retryTimer = setTimeout(() => refresh(true), Math.min(30000 * Math.pow(2, failCount - 1), 600000));
        } finally {
            loading = false;
            // Keep the core's own bookkeeping in sync (visibilitychange uses it)
            try { weatherState.fetchedAt = Date.now(); if (st) { weatherState.code = st.cur.code; weatherState.temp = st.cur.t; } } catch (e) {}
            try { currentWeatherCode = st ? st.cur.code : 3; } catch (e) {}
            render();
        }
    }

    /* ---------- rendering ---------- */
    function ago() {
        if (!st) return '';
        const m = Math.round((Date.now() - st.at) / 60000);
        return m < 1 ? tr('wx_now') : m + ' ' + tr('wx_ago');
    }

    function renderCard() {
        const card = document.getElementById('weather-card');
        const ic = document.getElementById('weather-icon');
        const temp = document.getElementById('weather-temp');
        const gr = document.getElementById('weather-greeting');
        if (!card || !ic || !temp || !gr) return;
        card.classList.remove('wx-clear', 'wx-cloud', 'wx-fog', 'wx-rain', 'wx-snow', 'wx-storm', 'wx-night', 'wx-stale', 'wx-empty');
        if (!st) {
            ic.textContent = loading ? '⏳' : '🌤️';
            ic.className = 'weather-icon';
            temp.textContent = '--°';
            gr.textContent = greeting() + ' • ' + (loading ? tr('wx_loading') : tr('wx_na'));
            card.classList.add('wx-empty');
            return;
        }
        const c = st.cur;
        const k = kind(c.code);
        card.classList.add('wx-' + k);
        if (!c.day) card.classList.add('wx-night');
        if (Date.now() - st.at > STALE) card.classList.add('wx-stale');
        ic.textContent = icon(c.code, c.day);
        ic.className = 'weather-icon wx-anim-' + (k === 'clear' ? (c.day ? 'sun' : 'moon') : k);
        temp.textContent = (c.t > 0 ? '+' : '') + c.t + '°';
        gr.textContent = greeting() + ' • ' + label(c.code);
    }

    function dayName(dateStr, i) {
        if (i === 0) return tr('wx_today');
        if (i === 1) return tr('wx_tomorrow');
        try {
            const s = new Date(dateStr + 'T12:00:00').toLocaleDateString(currentLang === 'de' ? 'de-DE' : currentLang === 'ru' ? 'ru-RU' : 'en-GB', { weekday: 'short' });
            return s.charAt(0).toUpperCase() + s.slice(1);
        } catch (e) { return dateStr.slice(5); }
    }

    function renderPanel() {
        const box = document.querySelector('#weather-details .weather-content');
        if (!box) return;
        if (!st) {
            box.innerHTML = '<div class="wx-empty-panel"><div class="wx-big-ic">' + (loading ? '⏳' : '🌤️') + '</div><div>' +
                esc(loading ? tr('wx_loading') : tr('wx_na')) + '</div>' +
                (loading ? '' : '<button type="button" class="btn btn-tonal wx-retry">' + esc(tr('wx_retry')) + '</button>') + '</div>';
            box.querySelector('.wx-retry')?.addEventListener('click', e => { e.stopPropagation(); refresh(true); });
            return;
        }
        const c = st.cur;
        const sign = n => (n > 0 ? '+' : '') + n + '°';
        const all = st.daily.length ? st.daily : [];
        const lo = Math.min(...all.map(d => d.min)), hi = Math.max(...all.map(d => d.max));
        const span = Math.max(1, hi - lo);
        const hours = st.hourly.map(h =>
            '<div class="wx-hour"><div class="wx-h">' + esc(h.h) + ':00</div><div class="wx-hi">' + icon(h.code, h.day) + '</div>' +
            '<div class="wx-ht">' + sign(h.temp) + '</div>' + (h.pp >= 20 ? '<div class="wx-pp">💧' + h.pp + '%</div>' : '<div class="wx-pp"></div>') + '</div>').join('');
        const days = all.map((d, i) =>
            '<div class="wx-day"><span class="wx-dn">' + esc(dayName(d.d, i)) + '</span><span class="wx-di">' + icon(d.code, true) + '</span>' +
            '<span class="wx-dp">' + (d.pp >= 20 ? '💧' + d.pp + '%' : '') + '</span>' +
            '<span class="wx-dmin">' + sign(d.min) + '</span><span class="wx-bar"><i style="left:' + ((d.min - lo) / span * 100).toFixed(1) + '%;right:' + ((hi - d.max) / span * 100).toFixed(1) + '%"></i></span>' +
            '<span class="wx-dmax">' + sign(d.max) + '</span></div>').join('');
        box.innerHTML =
            '<div class="wx-now">' +
                '<div class="wx-big-ic wx-anim-' + (kind(c.code) === 'clear' ? (c.day ? 'sun' : 'moon') : kind(c.code)) + '">' + icon(c.code, c.day) + '</div>' +
                '<div class="wx-now-main"><div class="wx-big-t">' + sign(c.t) + '</div><div class="wx-now-d">' + esc(label(c.code)) + '</div>' +
                (st.place ? '<div class="wx-place"><i class="fas fa-location-dot"></i> ' + esc(st.place) + (st.approx ? ' · ' + esc(tr('wx_approx')) : '') + '</div>' : '') +
                '</div>' +
                '<button type="button" class="wx-refresh' + (loading ? ' spin' : '') + '" aria-label="' + esc(tr('wx_retry')) + '"><i class="fas fa-rotate-right"></i></button>' +
            '</div>' +
            '<div class="wx-stats">' +
                '<span><i class="fas fa-temperature-half"></i> ' + esc(tr('wx_feels')) + ' ' + sign(c.feels) + '</span>' +
                '<span><i class="fas fa-wind"></i> ' + c.wind + ' ' + esc(tr('wx_ms')) + '</span>' +
                '<span><i class="fas fa-droplet"></i> ' + c.hum + '%</span>' +
            '</div>' +
            '<div class="wx-hours">' + hours + '</div>' +
            '<div class="wx-days">' + days + '</div>' +
            '<div class="wx-upd">' + esc(tr('wx_updated')) + ' ' + esc(ago()) + '</div>';
        box.querySelector('.wx-refresh')?.addEventListener('click', e => { e.stopPropagation(); refresh(true); });
    }

    function render() { renderCard(); renderPanel(); }

    /* ---------- hook into the app ---------- */
    window.renderWeather = render;
    window.updateWeatherCard = renderCard;
    window.renderWeatherDetails = renderPanel;
    window.fetchWeatherDetails = function () {};
    window.initWeather = function (force) {
        try { if (greetingTimer) clearInterval(greetingTimer); } catch (e) {}
        render();
        clearInterval(tickTimer);
        // Every minute: refresh the greeting/"updated N min ago", refetch when the data is old
        tickTimer = setInterval(() => {
            render();
            if (!document.hidden && (!st || Date.now() - st.at > 30 * 60 * 1000)) refresh(true);
        }, 60000);
        refresh(!!force);
    };
    window.toggleWeatherPanel = function (e) {
        e?.stopPropagation?.();
        const panel = document.getElementById('weather-details');
        if (!panel) return;
        const open = !panel.classList.contains('active');
        panel.classList.toggle('active', open);
        try { weatherExpanded = open; } catch (err) {}
        if (open) { renderPanel(); if (!st || Date.now() - st.at > FRESH) refresh(true); }
    };
    window.addEventListener('online', () => refresh(!st || Date.now() - st.at > FRESH));
    // Show the cached forecast immediately, before the app even logs in
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderCard);
    else renderCard();
})();
