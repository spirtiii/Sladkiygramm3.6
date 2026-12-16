/* Sladkiygramm — Google sign-in as a second way to log in.
 * The nickname + access code login stays the primary one.
 * Mapping:  sessions/{googleUid} = { id }  (created with a one-time link token, see session.js)
 *           users/{accountId}/google = { uid, email, name, linkedAt }  (shown in Settings)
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
    async function googleSignIn(a, intent) {
        const standaloneIOS = navigator.standalone === true;
        if (!standaloneIOS || intent.type !== 'login') {
            try {
                const res = await a.signInWithPopup(provider());
                return res.user;
            } catch (err) {
                if (intent.type !== 'login' || (err && err.code !== 'auth/popup-blocked' && err.code !== 'auth/operation-not-supported-in-this-environment')) throw err;
            }
        }
        sessionStorage.setItem(INTENT_KEY, JSON.stringify(intent));
        await a.signInWithRedirect(provider());
        return null; // page navigates away
    }

    function googleInfo(user) {
        return { uid: user.uid, email: user.email || '', name: user.displayName || '', linkedAt: firebase.database.ServerValue.TIMESTAMP };
    }

    /* A second Firebase app, so connecting Google never signs this device out of its own session. */
    function linkerApp() {
        return firebase.apps.find(x => x.name === 'sg-link') || firebase.initializeApp(firebaseConfig, 'sg-link');
    }

    /* ---------- Login ---------- */
    // sessions/{googleUid} = { id } is created when Google is connected in Settings
    async function finishLogin(user, newNick) {
        const accountId = await sgSessionAccount(user.uid);
        if (accountId) {
            const nick = await sgReadOrNull('users/' + accountId + '/nick');
            return enter(accountId, nick || ('$' + accountId));
        }
        if (newNick && /^[a-zA-Z0-9]{1,32}$/.test(newNick) && !sgIsReserved(newNick.toLowerCase())) {
            const id = newNick.toLowerCase();
            const taken = await sgReadOrNull('users/' + id + '/nick');
            if (taken == null) {
                try {
                    await sgCreateAccount(user.uid, id, { email: user.email || '' });
                    await db.ref('users/' + id).update({ nick: '$' + newNick, google: googleInfo(user) });
                    showToast(tr('g_created'));
                    return enter(id, '$' + newNick);
                } catch (e) { console.warn('google create', e); }
            }
        }
        showNoAccount();
        // Back to an anonymous device session
        try { await auth().signOut(); } catch (e) {}
        sgEnsureAuth();
    }

    function enter(id, nick) {
        myId = id;
        myNick = nick;
        startApp();
    }

    function showNoAccount() {
        const box = document.getElementById('g-auth-note');
        if (box) { box.textContent = tr('g_no_account'); box.hidden = false; }
        document.getElementById('nick-input')?.focus();
    }

    async function loginWithGoogle() {
        if (busy) return;
        if (typeof isRateLimited === 'function' && isRateLimited('auth', 6, 60000)) { showToast(t('auth_rate_limited')); return; }
        const a = auth();
        if (!a) { showToast(tr('g_failed')); return; }
        const newNick = document.getElementById('nick-input')?.value.trim() || '';
        setBusy(true);
        try {
            const user = await googleSignIn(a, { type: 'login', nick: newNick });
            if (user) await finishLogin(user, newNick);
        } catch (err) {
            console.warn('google login', err);
            showToast(errorText(err));
        } finally { setBusy(false); }
    }

    /* ---------- Connect / change / disconnect from Settings ---------- */
    async function connectGoogle() {
        if (busy || !myId) return;
        setBusy(true);
        let token = null;
        const app = linkerApp();
        try {
            token = await sgCreateLinkToken();
            const user = await googleSignIn(app.auth(), { type: 'link' });
            if (!user) return;
            const prev = currentLink && currentLink.uid;
            // The rules accept this session because the token was issued by this account
            await app.database().ref('sessions/' + user.uid).set({ id: myId, link: token, email: user.email || '' });
            await db.ref('users/' + myId + '/google').set(googleInfo(user));
            if (prev && prev !== user.uid) {
                await moveDeviceOff(prev);
                db.ref('sessions/' + prev).remove().catch(() => {});
            }
            showToast(tr('g_linked_ok'));
        } catch (err) {
            console.warn('google link', err);
            showToast(errorText(err));
        } finally {
            if (token) db.ref('linkTokens/' + myId + '/' + token).remove().catch(() => {});
            try { await app.auth().signOut(); } catch (e) {}
            setBusy(false);
        }
    }

    /* If this device itself is signed in with that Google account, move it to a fresh anonymous session first. */
    async function moveDeviceOff(googleUid) {
        const a = auth();
        if (!a || !a.currentUser || a.currentUser.uid !== googleUid) return;
        const token = await sgCreateLinkToken();
        await a.signOut();
        const uid = await sgEnsureAuth();
        await db.ref('sessions/' + uid).set({ id: myId, link: token });
        db.ref('linkTokens/' + myId + '/' + token).remove().catch(() => {});
    }

    async function unlinkGoogle() {
        if (busy || !myId) return;
        if (!confirm(tr('g_unlink_confirm'))) return;
        const g = currentLink && currentLink.uid;
        setBusy(true);
        try {
            if (g) await moveDeviceOff(g);
            const updates = { ['users/' + myId + '/google']: null };
            if (g) updates['sessions/' + g] = null;
            await db.ref().update(updates);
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

    /* ---------- Redirect fallback (login only) ---------- */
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
            if (res && res.user && !localStorage.getItem('sladkiy_session_user')) await finishLogin(res.user, intent.nick || '');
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
            handleRedirect();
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
