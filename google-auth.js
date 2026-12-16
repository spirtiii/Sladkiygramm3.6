/* Sladkiygramm — Google sign-in as a second way to log in.
 * The nickname + access code login stays the primary one.
 * Mapping:  googleLinks/{googleUid} = accountId
 *           users/{accountId}/google = { uid, email, name, linkedAt }
 */
(function () {
    'use strict';

    const L = {
        en: {
            g_login: 'Sign in with Google', g_or: 'or',
            g_title: 'Google account', g_not_linked: 'Not connected',
            g_hint: 'Sign in with Google without the access code.',
            g_connect: 'Connect Google', g_change: 'Change', g_unlink: 'Disconnect',
            g_linked_ok: 'Google connected', g_unlinked_ok: 'Google disconnected',
            g_unlink_confirm: 'Disconnect Google? You will need the access code to sign in.',
            g_taken: 'This Google account is already connected to {nick}',
            g_no_account: 'This Google account isn\'t connected yet. Sign in with your nickname, then connect Google in Settings. Or type a new nickname above and press Google again to create an account.',
            g_created: 'Account created and connected to Google',
            g_popup_blocked: 'Allow pop-ups for this site and try again',
            g_domain: 'Google sign-in is not enabled for this site yet',
            g_failed: 'Google sign-in failed',
            g_cancelled: 'Sign-in cancelled'
        },
        ru: {
            g_login: 'Войти через Google', g_or: 'или',
            g_title: 'Аккаунт Google', g_not_linked: 'Не подключён',
            g_hint: 'Входите через Google без кода доступа.',
            g_connect: 'Подключить Google', g_change: 'Сменить', g_unlink: 'Отключить',
            g_linked_ok: 'Google подключён', g_unlinked_ok: 'Google отключён',
            g_unlink_confirm: 'Отключить Google? Для входа понадобится код доступа.',
            g_taken: 'Этот Google уже подключён к {nick}',
            g_no_account: 'Этот Google ещё не подключён. Войдите по нику и подключите Google в Настройках. Или впишите новый ник выше и снова нажмите Google, чтобы создать аккаунт.',
            g_created: 'Аккаунт создан и подключён к Google',
            g_popup_blocked: 'Разрешите всплывающие окна для сайта и попробуйте ещё раз',
            g_domain: 'Вход через Google для этого сайта ещё не включён',
            g_failed: 'Не удалось войти через Google',
            g_cancelled: 'Вход отменён'
        },
        de: {
            g_login: 'Mit Google anmelden', g_or: 'oder',
            g_title: 'Google-Konto', g_not_linked: 'Nicht verbunden',
            g_hint: 'Mit Google ohne Zugangscode anmelden.',
            g_connect: 'Google verbinden', g_change: 'Ändern', g_unlink: 'Trennen',
            g_linked_ok: 'Google verbunden', g_unlinked_ok: 'Google getrennt',
            g_unlink_confirm: 'Google trennen? Zum Anmelden brauchst du dann den Zugangscode.',
            g_taken: 'Dieses Google-Konto ist bereits mit {nick} verbunden',
            g_no_account: 'Dieses Google-Konto ist noch nicht verbunden. Melde dich mit deinem Nickname an und verbinde Google in den Einstellungen. Oder gib oben einen neuen Nickname ein und tippe erneut auf Google.',
            g_created: 'Konto erstellt und mit Google verbunden',
            g_popup_blocked: 'Erlaube Pop-ups für diese Seite und versuche es erneut',
            g_domain: 'Google-Anmeldung ist für diese Seite noch nicht aktiviert',
            g_failed: 'Google-Anmeldung fehlgeschlagen',
            g_cancelled: 'Anmeldung abgebrochen'
        }
    };
    Object.keys(L).forEach(lang => { langData[lang] = Object.assign({}, L[lang], langData[lang] || {}); });

    const tr = k => (langData[currentLang] && langData[currentLang][k]) || L.en[k] || k;
    const INTENT_KEY = 'sg_google_intent';
    let busy = false;
    let linkRef = null;

    function auth() {
        if (!window.firebase || typeof firebase.auth !== 'function') return null;
        try { return firebase.auth(); } catch (e) { return null; }
    }

    function provider() {
        const p = new firebase.auth.GoogleAuthProvider();
        p.setCustomParameters({ prompt: 'select_account' });
        return p;
    }

    function errorText(err) {
        const code = err && err.code || '';
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request' || code === 'auth/user-cancelled') return tr('g_cancelled');
        if (code === 'auth/popup-blocked') return tr('g_popup_blocked');
        if (code === 'auth/unauthorized-domain' || code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') return tr('g_domain');
        return tr('g_failed');
    }

    function setBusy(v) {
        busy = v;
        document.querySelectorAll('.g-btn').forEach(b => { b.classList.toggle('loading', v); b.disabled = v; });
    }

    /* Popup first; if the browser blocks it (or we run as an installed iOS app), fall back to redirect. */
    async function googleSignIn(intent) {
        const a = auth();
        if (!a) { showToast(tr('g_failed')); return null; }
        const standaloneIOS = navigator.standalone === true;
        if (!standaloneIOS) {
            try {
                const res = await a.signInWithPopup(provider());
                return res.user;
            } catch (err) {
                if (err && err.code !== 'auth/popup-blocked' && err.code !== 'auth/operation-not-supported-in-this-environment') throw err;
            }
        }
        sessionStorage.setItem(INTENT_KEY, JSON.stringify(intent));
        await a.signInWithRedirect(provider());
        return null; // page navigates away
    }

    function googleInfo(user) {
        return { uid: user.uid, email: user.email || '', name: user.displayName || '', linkedAt: firebase.database.ServerValue.TIMESTAMP };
    }

    /* ---------- Login ---------- */
    async function finishLogin(user, newNick) {
        const linked = await db.ref('googleLinks/' + user.uid).once('value');
        let accountId = linked.val();
        if (accountId) {
            // A stale link (account unlinked or relinked elsewhere) must not log anyone in
            const g = await db.ref('users/' + accountId + '/google/uid').once('value');
            if (g.val() !== user.uid) accountId = null;
        }
        if (!accountId) {
            if (newNick && /^[a-zA-Z0-9]+$/.test(newNick)) {
                const id = newNick.toLowerCase();
                const [code0, nick0] = await Promise.all(['loginCode', 'nick'].map(f => db.ref('users/' + id + '/' + f).once('value')));
                if (!code0.exists() && !nick0.exists()) {
                    const code = Math.floor(1000 + Math.random() * 9000).toString();
                    await db.ref('users/' + id).update({ loginCode: code, nick: '$' + newNick, google: googleInfo(user) });
                    await db.ref('googleLinks/' + user.uid).set(id);
                    showToast(tr('g_created'));
                    return enter(id, '$' + newNick);
                }
            }
            showNoAccount();
            try { await auth().signOut(); } catch (e) {}
            return;
        }
        const nick = await db.ref('users/' + accountId + '/nick').once('value');
        enter(accountId, nick.val() || ('$' + accountId));
    }

    function enter(id, nick) {
        myId = id;
        myNick = nick;
        localStorage.setItem('sladkiy_trusted_' + myId, 'true');
        startApp();
    }

    function showNoAccount() {
        const box = document.getElementById('g-auth-note');
        if (box) { box.textContent = tr('g_no_account'); box.hidden = false; }
        const nickInput = document.getElementById('nick-input');
        nickInput?.focus();
    }

    async function loginWithGoogle() {
        if (busy) return;
        if (typeof isRateLimited === 'function' && isRateLimited('auth', 6, 60000)) { showToast(t('auth_rate_limited')); return; }
        const newNick = document.getElementById('nick-input')?.value.trim() || '';
        setBusy(true);
        try {
            const user = await googleSignIn({ type: 'login', nick: newNick });
            if (user) await finishLogin(user, newNick);
        } catch (err) {
            console.warn('google login', err);
            showToast(errorText(err));
        } finally { setBusy(false); }
    }

    /* ---------- Link / change / unlink from Settings ---------- */
    async function finishLink(user, accountId) {
        if (!accountId || accountId !== myId) return;
        const owner = (await db.ref('googleLinks/' + user.uid).once('value')).val();
        if (owner && owner !== myId) {
            const ownerGoogle = (await db.ref('users/' + owner + '/google/uid').once('value')).val();
            if (ownerGoogle === user.uid) {
                const nick = (await db.ref('users/' + owner + '/nick').once('value')).val() || ('$' + owner);
                showToast(tr('g_taken').replace('{nick}', nick));
                return;
            }
        }
        const prev = (await db.ref('users/' + myId + '/google/uid').once('value')).val();
        const updates = {};
        if (prev && prev !== user.uid) {
            const prevOwner = (await db.ref('googleLinks/' + prev).once('value')).val();
            if (prevOwner === myId) updates['googleLinks/' + prev] = null;
        }
        updates['googleLinks/' + user.uid] = myId;
        updates['users/' + myId + '/google'] = googleInfo(user);
        await db.ref().update(updates);
        showToast(tr('g_linked_ok'));
    }

    async function connectGoogle() {
        if (busy || !myId) return;
        setBusy(true);
        try {
            const user = await googleSignIn({ type: 'link', id: myId });
            if (user) await finishLink(user, myId);
        } catch (err) {
            console.warn('google link', err);
            showToast(errorText(err));
        } finally { setBusy(false); }
    }

    async function unlinkGoogle() {
        if (busy || !myId) return;
        if (!confirm(tr('g_unlink_confirm'))) return;
        setBusy(true);
        try {
            const prev = (await db.ref('users/' + myId + '/google/uid').once('value')).val();
            const updates = { ['users/' + myId + '/google']: null };
            if (prev) {
                const owner = (await db.ref('googleLinks/' + prev).once('value')).val();
                if (owner === myId) updates['googleLinks/' + prev] = null;
            }
            await db.ref().update(updates);
            try { await auth()?.signOut(); } catch (e) {}
            showToast(tr('g_unlinked_ok'));
        } catch (err) {
            console.warn('google unlink', err);
            showToast(tr('g_failed'));
        } finally { setBusy(false); }
    }

    /* ---------- UI ---------- */
    const G_ICON = '<svg class="g-logo" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

    function buildAuthButton() {
        const fly = document.querySelector('#auth-screen button[data-key="login_btn"]');
        if (!fly || document.getElementById('g-login-btn')) return;
        const wrap = document.createElement('div');
        wrap.className = 'g-auth';
        wrap.innerHTML =
            '<div class="g-or"><span data-key="g_or">' + tr('g_or') + '</span></div>' +
            '<button type="button" class="btn g-btn" id="g-login-btn">' + G_ICON + '<span data-key="g_login">' + tr('g_login') + '</span></button>' +
            '<p class="g-note" id="g-auth-note" hidden></p>';
        fly.after(wrap);
        wrap.querySelector('#g-login-btn').addEventListener('click', loginWithGoogle);
    }

    function buildSettingsCard() {
        if (document.getElementById('g-settings-card')) return;
        const container = document.querySelector('#settings-screen .settings-container');
        if (!container) return;
        const card = document.createElement('div');
        card.className = 'settings-card';
        card.id = 'g-settings-card';
        card.innerHTML =
            '<h3><i class="fab fa-google"></i> <span data-key="g_title">' + tr('g_title') + '</span></h3>' +
            '<div class="g-account">' +
                '<div class="g-account-info"><div class="g-account-email" id="g-account-email"></div>' +
                '<div class="g-account-sub" id="g-account-sub" data-key="g_hint">' + tr('g_hint') + '</div></div>' +
            '</div>' +
            '<div class="g-actions">' +
                '<button type="button" class="btn btn-tonal g-btn" id="g-connect-btn">' + G_ICON + '<span id="g-connect-label"></span></button>' +
                '<button type="button" class="btn btn-tonal g-unlink" id="g-unlink-btn" data-key="g_unlink">' + tr('g_unlink') + '</button>' +
            '</div>';
        const languageCard = container.querySelector('.settings-card');
        (languageCard ? languageCard.after(card) : container.prepend(card));
        card.querySelector('#g-connect-btn').addEventListener('click', connectGoogle);
        card.querySelector('#g-unlink-btn').addEventListener('click', unlinkGoogle);
        renderSettings(null);
    }

    let currentLink = null;
    function renderSettings(g) {
        currentLink = g;
        const email = document.getElementById('g-account-email');
        if (!email) return;
        const linked = !!(g && g.uid);
        email.textContent = linked ? (g.email || g.name || 'Google') : tr('g_not_linked');
        email.classList.toggle('muted', !linked);
        document.getElementById('g-connect-label').textContent = linked ? tr('g_change') : tr('g_connect');
        document.getElementById('g-unlink-btn').style.display = linked ? '' : 'none';
        document.getElementById('g-settings-card').classList.toggle('linked', linked);
    }

    function watchLink() {
        if (!myId || !db) return;
        if (linkRef) linkRef.off();
        linkRef = db.ref('users/' + myId + '/google');
        linkRef.on('value', s => renderSettings(s.val()));
    }

    /* ---------- Redirect fallback ---------- */
    async function handleRedirect() {
        const raw = sessionStorage.getItem(INTENT_KEY);
        if (!raw) return;
        sessionStorage.removeItem(INTENT_KEY);
        const a = auth();
        if (!a) return;
        let intent = {};
        try { intent = JSON.parse(raw) || {}; } catch (e) {}
        try {
            const res = await a.getRedirectResult();
            if (!res || !res.user) return;
            if (intent.type === 'link') {
                const wait = () => myId === intent.id ? finishLink(res.user, intent.id) : setTimeout(wait, 300);
                wait();
            } else if (!localStorage.getItem('sladkiy_session_user')) {
                await finishLogin(res.user, intent.nick || '');
            }
        } catch (err) {
            console.warn('google redirect', err);
            showToast(errorText(err));
        }
    }

    function init() {
        buildAuthButton();
        buildSettingsCard();
        if (typeof setLang === 'function' && !init.wrapped) {
            init.wrapped = true;
            const prev = window.setLang;
            window.setLang = function () {
                const r = prev.apply(this, arguments);
                renderSettings(currentLink);
                const note = document.getElementById('g-auth-note');
                if (note && !note.hidden) note.textContent = tr('g_no_account');
                return r;
            };
        }
        // The core's onload runs after this script; wait for the Firebase app before touching auth
        const ready = () => {
            if (!db) return setTimeout(ready, 100);
            const pendingRedirect = !!sessionStorage.getItem(INTENT_KEY);
            handleRedirect();
            // Logged out of the app (or never logged in) → don't keep a Google session around
            if (!pendingRedirect && !localStorage.getItem('sladkiy_session_user')) {
                const a = auth();
                const off = a && a.onAuthStateChanged(u => { off && off(); if (u && !busy && !localStorage.getItem('sladkiy_session_user')) a.signOut().catch(() => {}); });
            }
            if (myId) watchLink();
        };
        ready();
        // startApp runs on login: hook it to start watching the link
        if (typeof window.startApp === 'function' && !window.startApp.__g) {
            const coreStart = window.startApp;
            window.startApp = function () {
                const r = coreStart.apply(this, arguments);
                watchLink();
                return r;
            };
            window.startApp.__g = true;
        }
    }

    window.SGGoogle = { login: loginWithGoogle, connect: connectGoogle, unlink: unlinkGoogle };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
