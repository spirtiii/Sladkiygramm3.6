/* Sladkiygramm — secure sessions.
 *
 * Every device signs in to Firebase Auth: anonymously by default, or with Google.
 * sessions/{authUid} = { id } says which Sladkiygramm account that device is logged into.
 * The database rules create a session only when
 *   - the access code matches the hidden secrets/{id}/code (rate-limited through loginThrottle), or
 *   - the account is brand new, or
 *   - the account owner issued a one-time link token (used to connect Google).
 * Nobody can read access codes, and every other path is checked against the session.
 * Nickname + access code stays the main way to log in.
 */
(function () {
    'use strict';

    const L = {
        en: {
            sec_wait: 'Too many attempts. Try again in {s} s',
            sec_relogin: 'Security update: enter your access code once more',
            sec_recovery: 'Your code is shown in Profile on any device where you are logged in. If you connected Google, just sign in with Google.',
            sec_offline: 'Sign-in is unavailable right now, try again later',
            sec_reserved: 'This nickname is reserved'
        },
        ru: {
            sec_wait: 'Слишком много попыток. Попробуйте через {s} с',
            sec_relogin: 'Обновление безопасности: введите код доступа ещё раз',
            sec_recovery: 'Код виден в Профиле на любом устройстве, где вы уже вошли. Если вы подключили Google — просто войдите через Google.',
            sec_offline: 'Вход сейчас недоступен, попробуйте позже',
            sec_reserved: 'Этот ник занят системой'
        },
        de: {
            sec_wait: 'Zu viele Versuche. Versuche es in {s} s erneut',
            sec_relogin: 'Sicherheitsupdate: gib deinen Zugangscode noch einmal ein',
            sec_recovery: 'Dein Code steht im Profil auf jedem Gerät, auf dem du angemeldet bist. Wenn du Google verbunden hast, melde dich einfach mit Google an.',
            sec_offline: 'Anmeldung gerade nicht möglich, versuche es später',
            sec_reserved: 'Dieser Nickname ist reserviert'
        }
    };
    Object.keys(L).forEach(lang => { langData[lang] = Object.assign({}, L[lang], langData[lang] || {}); });
    const tr = k => (langData[currentLang] && langData[currentLang][k]) || L.en[k] || k;

    const RESERVED = /^(null|undefined|true|false|group|favorites)$/;
    const TS = () => firebase.database.ServerValue.TIMESTAMP;
    let pendingLogin = null;   // { id, nick } waiting for the access code
    let authWait = null;

    function authApi() {
        try { return (window.firebase && typeof firebase.auth === 'function') ? firebase.auth() : null; }
        catch (e) { return null; }
    }

    /* Resolves with the Firebase Auth uid (anonymous sign-in if needed), or null when Auth is unavailable. */
    function ensureAuth() {
        const a = authApi();
        if (!a) return Promise.resolve(null);
        if (a.currentUser) return Promise.resolve(a.currentUser.uid);
        if (!authWait) {
            authWait = new Promise(resolve => {
                const off = a.onAuthStateChanged(u => {
                    off();
                    if (u) return resolve(u.uid);
                    try {
                        a.signInAnonymously()
                            .then(r => resolve(r.user.uid))
                            .catch(err => { console.warn('anonymous auth', err && err.code); resolve(null); });
                    } catch (err) { resolve(null); }
                });
            }).then(uid => { authWait = null; return uid; });
        }
        return authWait;
    }

    // undefined = no access (rules), null = empty
    async function readOrNull(path) {
        try { return (await db.ref(path).once('value')).val(); }
        catch (e) { return undefined; }
    }

    function syncServerTime() {
        try { db.ref('.info/serverTimeOffset').once('value', s => { serverTimeOffset = Number(s.val()) || 0; }); } catch (e) {}
    }

    function randomCode() {
        const a = new Uint32Array(1); crypto.getRandomValues(a);
        return String(1000 + (a[0] % 9000));
    }
    function randomToken() {
        const a = new Uint8Array(18); crypto.getRandomValues(a);
        return Array.from(a, b => (b % 36).toString(36)).join('') + Date.now().toString(36);
    }

    async function sessionAccount(uid) {
        if (!uid) return null;
        const v = await readOrNull(`sessions/${uid}/id`);
        return v || null;
    }

    /* Who owns a nickname: an account renamed to it (nickOwners), else the account with that id. */
    async function resolveNick(id) {
        const owner = await readOrNull(`nickOwners/${id}`);
        return (typeof owner === 'string' && /^[a-z0-9]{1,32}$/.test(owner)) ? owner : id;
    }

    async function createAccount(uid, id, extra) {
        if (await resolveNick(id) !== id) throw new Error('nick-taken');
        const code = randomCode();
        await db.ref().update({
            [`secrets/${id}`]: { code },
            [`sessions/${uid}`]: Object.assign({ id }, extra || {})
        });
        return code;
    }

    function throttleWait(th) {
        if (!th) return 0;
        const n = Number(th.n) || 0;
        const gap = n < 5 ? 2000 : n < 15 ? 20000 : 120000;
        if (Number(th.since || 0) < serverNow() - 3600000) return 0;
        return Math.max(0, Number(th.at || 0) + gap - serverNow());
    }

    /* Moves an old users/{id}/loginCode into the hidden secrets/{id}/code. */
    async function migrateLegacyCode(id) {
        const legacy = await readOrNull(`users/${id}/loginCode`);
        if (!legacy) return;
        const has = await readOrNull(`secrets/${id}/code`);
        const upd = { [`users/${id}/loginCode`]: null };
        if (!has) upd[`secrets/${id}/code`] = String(legacy);
        db.ref().update(upd).catch(() => {});
    }

    async function codeLogin(uid, id, code) {
        // Before the database rules are published the code is still readable: check it here as well
        const known = await readOrNull(`secrets/${id}/code`);
        const legacy = known ? null : await readOrNull(`users/${id}/loginCode`);
        const expected = known || legacy;
        if (expected && String(expected) !== String(code)) return { error: 'wrong' };
        const th = await readOrNull(`loginThrottle/${id}`);
        const wait = throttleWait(th);
        if (wait > 0) return { error: 'wait', wait };
        const fresh = !th || Number(th.since || 0) < serverNow() - 3600000;
        try {
            await db.ref().update({
                [`loginThrottle/${id}`]: { at: TS(), n: fresh ? 1 : (Number(th.n) || 0) + 1, since: fresh ? TS() : th.since },
                [`loginTry/${id}`]: { by: uid, code: String(code) }
            });
        } catch (e) {
            const th2 = await readOrNull(`loginThrottle/${id}`);
            return { error: 'wait', wait: Math.max(2000, throttleWait(th2)) };
        }
        try { await db.ref(`sessions/${uid}`).set({ id }); }
        catch (e) { return { error: 'wrong' }; }
        migrateLegacyCode(id);
        return { ok: true };
    }

    async function enterAccount(id, fallbackNick) {
        const nick = await readOrNull(`users/${id}/nick`);
        myId = id;
        myNick = nick || fallbackNick || ('$' + id);
        startApp();
    }

    function setAuthBusy(v) {
        document.querySelectorAll('#auth-screen button[data-key="login_btn"], #login-code-modal .btn').forEach(b => {
            b.disabled = v; b.style.opacity = v ? '.6' : '';
        });
    }

    function openCodeModal(id, nick) {
        pendingLogin = { id, nick };
        document.querySelectorAll('.code-digit').forEach(i => { i.value = ''; });
        openModal('login-code-modal');
        focusSecurityCodeInput();
    }

    function shakeCode() {
        const box = document.querySelector('.code-input-container');
        if (box) { box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); }
        navigator.vibrate?.([30, 40, 30]);
        document.querySelectorAll('.code-digit').forEach(i => { i.value = ''; });
        focusSecurityCodeInput();
    }

    /* ---------- Login screen ---------- */
    window.checkAuthFlow = async function () {
        if (isRateLimited('auth', 6, 60000)) { showToast(langData[currentLang].auth_rate_limited); return; }
        if (document.getElementById('bot-field')?.value) return;
        const input = document.getElementById('nick-input');
        const nick = input.value.trim();
        if (!/^[a-zA-Z0-9]{1,32}$/.test(nick)) {
            input.animate?.([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 300 });
            return showToast(currentLang === 'ru' ? 'Только английские буквы и цифры!' : (currentLang === 'de' ? 'Nur englische Buchstaben und Zahlen!' : 'English letters & numbers only!'));
        }
        const typed = nick.toLowerCase();
        if (RESERVED.test(typed)) return showToast(tr('sec_reserved'));
        setAuthBusy(true);
        try {
            const uid = await ensureAuth();
            // A changed nickname logs into the same account
            const id = await resolveNick(typed);
            if (!uid) return legacyAuthFlow(id, '$' + nick);
            syncServerTime();
            if (await sessionAccount(uid) === id) return enterAccount(id, '$' + nick);
            const legacyCode = await readOrNull(`users/${id}/loginCode`);
            const secret = legacyCode ? null : await readOrNull(`secrets/${id}/code`);
            if (!legacyCode && !secret) {
                // New nickname (or an old account that never had a code): the rules decide
                try { await createAccount(uid, id); return enterAccount(id, '$' + nick); }
                catch (e) { /* the account has a code */ }
            }
            openCodeModal(id, '$' + nick);
        } catch (e) {
            console.warn('auth flow', e);
            showToast(tr('sec_offline'));
        } finally { setAuthBusy(false); }
    };

    window.verifyLoginCode = async function () {
        if (!pendingLogin) return;
        const entered = Array.from(document.querySelectorAll('.code-digit')).map(i => i.value).join('');
        if (!/^[0-9]{4,8}$/.test(entered)) { shakeCode(); return; }
        setAuthBusy(true);
        try {
            const uid = await ensureAuth();
            if (!uid) return legacyVerify(entered);
            const r = await codeLogin(uid, pendingLogin.id, entered);
            if (r.ok) {
                const { id, nick } = pendingLogin;
                pendingLogin = null;
                closeModal('login-code-modal');
                return enterAccount(id, nick);
            }
            if (r.error === 'wait') showToast(tr('sec_wait').replace('{s}', Math.ceil(r.wait / 1000)));
            else showToast(t('wrong_code'));
            shakeCode();
        } catch (e) {
            console.warn('code login', e);
            showToast(tr('sec_offline'));
        } finally { setAuthBusy(false); }
    };

    window.openRecovery = function () {
        closeModal('login-code-modal');
        openModal('recovery-modal');
    };
    window.checkRecovery = function () {
        closeModal('recovery-modal');
        if (window.SGGoogle) SGGoogle.login();
    };

    /* A device that was logged in before: check its Firebase session, migrate old ones once. */
    window.resumeSavedSession = async function (saved) {
        const savedNick = localStorage.getItem('sladkiy_session_nick') || ('$' + saved);
        const uid = await ensureAuth();
        if (!uid) { myId = saved; myNick = savedNick; startApp(); return; }
        syncServerTime();
        if (await sessionAccount(uid) === saved) { myId = saved; myNick = savedNick; startApp(); return; }
        // Logged in before secure sessions existed: the old code is still readable until the rules are published
        const code = await readOrNull(`secrets/${saved}/code`) || await readOrNull(`users/${saved}/loginCode`);
        if (code) {
            const r = await codeLogin(uid, saved, code);
            if (r.ok) { myId = saved; myNick = savedNick; startApp(); return; }
        }
        localStorage.removeItem('sladkiy_session_user');
        document.getElementById('nick-input').value = savedNick.replace(/^\$/, '');
        hideSplash?.();
        showToast(tr('sec_relogin'));
        openCodeModal(saved, savedNick);
    };

    /* Logout: an anonymous device forgets its session; a Google session stays for the next Google login. */
    window.sgSignOut = async function () {
        const a = authApi();
        const u = a && a.currentUser;
        if (!u) return;
        if (u.isAnonymous) { try { await db.ref(`sessions/${u.uid}`).remove(); } catch (e) {} }
        try { await a.signOut(); } catch (e) {}
    };

    /* One-time token that lets another Firebase user (a Google account) join this account. */
    window.sgCreateLinkToken = async function () {
        const token = randomToken();
        await db.ref(`linkTokens/${myId}/${token}`).set({ at: TS() });
        return token;
    };

    /* Custom access code (4–8 digits). */
    window.sgChangeCode = async function (code) {
        code = String(code);
        if (!/^[0-9]{4,8}$/.test(code)) throw new Error('format');
        const uid = await ensureAuth();
        if (uid && await sessionAccount(uid) === myId) {
            await db.ref(`secrets/${myId}`).set({ code });
            db.ref(`users/${myId}/loginCode`).remove().catch(() => {});
        } else {
            // Firebase Auth not enabled yet: the old place for the code
            await db.ref(`users/${myId}/loginCode`).set(code);
        }
        return code;
    };
    window.sgResolveNick = resolveNick;
    window.sgEnsureAuth = ensureAuth;
    window.sgAuthUid = () => { const a = authApi(); return (a && a.currentUser && a.currentUser.uid) || null; };
    window.sgSessionAccount = sessionAccount;
    window.sgCreateAccount = createAccount;
    window.sgReadOrNull = readOrNull;
    window.sgIsReserved = id => RESERVED.test(id);

    /* ---------- Fallback while Firebase Auth is not enabled (old behaviour) ---------- */
    function legacyAuthFlow(id, nick) {
        myNick = nick; myId = id;
        if (localStorage.getItem('sladkiy_trusted_' + myId) === 'true') { startApp(); return; }
        db.ref(`users/${myId}/loginCode`).once('value', s => {
            if (s.exists() && s.val()) {
                correctCode = String(s.val());
                openCodeModal(id, nick);
            } else {
                db.ref(`users/${myId}`).update({ loginCode: randomCode() });
                localStorage.setItem('sladkiy_trusted_' + myId, 'true');
                startApp();
            }
        }, () => showToast(tr('sec_offline')));
    }
    function legacyVerify(entered) {
        if (correctCode && entered === correctCode) {
            localStorage.setItem('sladkiy_trusted_' + myId, 'true');
            pendingLogin = null;
            closeModal('login-code-modal');
            startApp();
        } else { showToast(t('wrong_code')); shakeCode(); }
    }
})();
