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
            sec_recovery: 'Enter your recovery key (saved earlier). Your code is also shown in Profile on a device where you are logged in.',
            sec_offline: 'Sign-in is unavailable right now, try again later',
            sec_reserved: 'This nickname is reserved',
            dev_title: 'Confirm from another device', dev_desc: 'Open Sladkiygramm where you are already logged in as {nick} and tap "Allow". No code needed.',
            dev_send: 'Send a sign-in request', dev_cancel: 'Cancel request', dev_waiting: 'Waiting for confirmation on your other device…',
            dev_ok: 'Signed in. You can set a new code now', dev_denied: 'The request was declined', dev_expired: 'The request expired, send it again',
            rec_key_title: 'I have a recovery key',
            dev_ask_title: 'Sign-in request', dev_ask_desc: 'Someone is signing in to your account on {device}. Allow only if it is you right now.',
            dev_allow: 'Allow', dev_deny: 'Decline', dev_allowed: 'The device is signed in', dev_declined: 'Request declined',
            rec_key_ph: 'Recovery key', rec_login: 'Sign in with key', rec_bad: 'Wrong recovery key',
            rec_none: 'This account has no recovery key yet', rec_ok: 'Signed in. Set a new code so you remember it', rec_or: 'or',
            rec_save_title: 'Save your recovery key', rec_save_hint: 'If you forget your code and have no Google, this key is the only way back in. Save it somewhere safe.',
            rec_copy: 'Copy', rec_copied: 'Recovery key copied', rec_saved_btn: 'I saved it',
            rec_box_title: 'Recovery key', rec_box_hint: 'For "Forgot code". Save it — it is shown in full only here.'
        },
        ru: {
            sec_wait: 'Слишком много попыток. Попробуйте через {s} с',
            sec_relogin: 'Обновление безопасности: введите код доступа ещё раз',
            sec_recovery: 'Введите ключ восстановления (вы сохраняли его раньше). Код также виден в Профиле на устройстве, где вы уже вошли.',
            sec_offline: 'Вход сейчас недоступен, попробуйте позже',
            sec_reserved: 'Этот ник занят системой',
            dev_title: 'Подтвердить с другого устройства', dev_desc: 'Откройте Sladkiygramm там, где вы уже вошли как {nick}, и нажмите «Разрешить». Код не нужен.',
            dev_send: 'Отправить запрос на вход', dev_cancel: 'Отменить запрос', dev_waiting: 'Ждём подтверждения на другом устройстве…',
            dev_ok: 'Вход выполнен. Можете задать новый код', dev_denied: 'Запрос отклонили', dev_expired: 'Время запроса вышло, отправьте ещё раз',
            rec_key_title: 'У меня есть ключ восстановления',
            dev_ask_title: 'Запрос на вход', dev_ask_desc: 'Кто-то входит в ваш аккаунт с устройства {device}. Разрешайте, только если это вы прямо сейчас.',
            dev_allow: 'Разрешить', dev_deny: 'Отклонить', dev_allowed: 'Устройство вошло в аккаунт', dev_declined: 'Запрос отклонён',
            rec_key_ph: 'Ключ восстановления', rec_login: 'Войти по ключу', rec_bad: 'Неверный ключ восстановления',
            rec_none: 'У этого аккаунта ещё нет ключа восстановления', rec_ok: 'Вход выполнен. Задайте новый код, чтобы запомнить', rec_or: 'или',
            rec_save_title: 'Сохраните ключ восстановления', rec_save_hint: 'Если забудете код и не подключили Google — только этот ключ вернёт доступ. Сохраните его в надёжном месте.',
            rec_copy: 'Копировать', rec_copied: 'Ключ восстановления скопирован', rec_saved_btn: 'Я сохранил',
            rec_box_title: 'Ключ восстановления', rec_box_hint: 'Для «Забыли код». Сохраните его — полностью он виден только здесь.'
        },
        de: {
            sec_wait: 'Zu viele Versuche. Versuche es in {s} s erneut',
            sec_relogin: 'Sicherheitsupdate: gib deinen Zugangscode noch einmal ein',
            sec_recovery: 'Gib deinen Wiederherstellungsschlüssel ein (früher gespeichert). Dein Code steht auch im Profil auf einem angemeldeten Gerät.',
            sec_offline: 'Anmeldung gerade nicht möglich, versuche es später',
            sec_reserved: 'Dieser Nickname ist reserviert',
            dev_title: 'Mit anderem Gerät bestätigen', dev_desc: 'Öffne Sladkiygramm dort, wo du schon als {nick} angemeldet bist, und tippe „Erlauben". Kein Code nötig.',
            dev_send: 'Anmeldeanfrage senden', dev_cancel: 'Anfrage abbrechen', dev_waiting: 'Warte auf Bestätigung am anderen Gerät…',
            dev_ok: 'Angemeldet. Du kannst jetzt einen neuen Code festlegen', dev_denied: 'Die Anfrage wurde abgelehnt', dev_expired: 'Anfrage abgelaufen, sende sie erneut',
            rec_key_title: 'Ich habe einen Wiederherstellungsschlüssel',
            dev_ask_title: 'Anmeldeanfrage', dev_ask_desc: 'Jemand meldet sich auf {device} in deinem Konto an. Erlaube es nur, wenn du das gerade bist.',
            dev_allow: 'Erlauben', dev_deny: 'Ablehnen', dev_allowed: 'Das Gerät ist angemeldet', dev_declined: 'Anfrage abgelehnt',
            rec_key_ph: 'Wiederherstellungsschlüssel', rec_login: 'Mit Schlüssel anmelden', rec_bad: 'Falscher Wiederherstellungsschlüssel',
            rec_none: 'Dieses Konto hat noch keinen Wiederherstellungsschlüssel', rec_ok: 'Angemeldet. Lege einen neuen Code fest, den du dir merkst', rec_or: 'oder',
            rec_save_title: 'Wiederherstellungsschlüssel speichern', rec_save_hint: 'Wenn du deinen Code vergisst und kein Google hast, bringt dich nur dieser Schlüssel zurück. Speichere ihn sicher.',
            rec_copy: 'Kopieren', rec_copied: 'Schlüssel kopiert', rec_saved_btn: 'Gespeichert',
            rec_box_title: 'Wiederherstellungsschlüssel', rec_box_hint: 'Für „Code vergessen". Speichere ihn — vollständig nur hier sichtbar.'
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
    /* Human-savable recovery key: 4 groups of 4 chars, no easily confused letters (no O/0/I/1). */
    function randomRecoveryKey() {
        const AL = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        const a = new Uint32Array(16); crypto.getRandomValues(a);
        const ch = Array.from(a, n => AL[n % AL.length]);
        return [ch.slice(0, 4), ch.slice(4, 8), ch.slice(8, 12), ch.slice(12, 16)].map(g => g.join('')).join('-');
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
            [`secrets/${id}`]: { code, recovery: randomRecoveryKey() },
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

    /* Log in with the recovery key instead of the code (same rate limit as codeLogin). */
    async function recoveryLogin(uid, id, key) {
        key = String(key || '').trim().toUpperCase();
        if (!/^[A-Z0-9-]{8,48}$/.test(key)) return { error: 'bad' };
        // While the rules are open the key is readable: check it and tell apart "no key" from "wrong key"
        const known = await readOrNull(`secrets/${id}/recovery`);
        if (known === null) return { error: 'none' };          // readable and absent
        if (typeof known === 'string' && known !== key) return { error: 'bad' };
        const th = await readOrNull(`loginThrottle/${id}`);
        const wait = throttleWait(th);
        if (wait > 0) return { error: 'wait', wait };
        const fresh = !th || Number(th.since || 0) < serverNow() - 3600000;
        try {
            await db.ref().update({
                [`loginThrottle/${id}`]: { at: TS(), n: fresh ? 1 : (Number(th.n) || 0) + 1, since: fresh ? TS() : th.since },
                [`loginTry/${id}`]: { by: uid, key }
            });
        } catch (e) {
            const th2 = await readOrNull(`loginThrottle/${id}`);
            return { error: 'wait', wait: Math.max(2000, throttleWait(th2)) };
        }
        try { await db.ref(`sessions/${uid}`).set({ id }); }
        catch (e) { return { error: 'bad' }; }   // key didn't match server-side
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

    /* Short name of this browser/device for the approval popup, e.g. "Chrome · Android". */
    function deviceName() {
        const ua = navigator.userAgent || '';
        const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows'
            : /Mac OS X/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : '';
        const br = /YaBrowser/i.test(ua) ? 'Yandex' : /Edg\//i.test(ua) ? 'Edge' : /OPR\//i.test(ua) ? 'Opera' : /SamsungBrowser/i.test(ua) ? 'Samsung'
            : /Firefox|FxiOS/i.test(ua) ? 'Firefox' : /Chrome|CriOS/i.test(ua) ? 'Chrome' : /Safari/i.test(ua) ? 'Safari' : 'Browser';
        return (br + (os ? ' · ' + os : '')).slice(0, 80);
    }

    /* ---------- "Forgot code?": confirm from another device / recovery key / Google ---------- */
    let deviceReq = null;   // { id, uid, ref, handler, timer }

    function stopDeviceRequest(removeIt) {
        if (!deviceReq) return;
        const r = deviceReq; deviceReq = null;
        try { r.ref.off('value', r.handler); } catch (e) {}
        clearTimeout(r.timer);
        if (removeIt) r.ref.remove().catch(() => {});
        setDevState('idle');
    }

    function setDevState(state, extra) {
        const box = document.getElementById('rec-dev');
        if (!box) return;
        box.dataset.state = state;
        const status = box.querySelector('.rec-dev-status');
        const btn = box.querySelector('#rec-dev-btn');
        if (state === 'waiting') {
            status.innerHTML = '<span class="rec-pulse"></span>' + tr('dev_waiting');
            btn.textContent = tr('dev_cancel');
        } else {
            status.textContent = extra || '';
            btn.textContent = tr('dev_send');
        }
        btn.disabled = false; btn.style.opacity = '';
    }

    async function sendDeviceRequest() {
        if (deviceReq) { stopDeviceRequest(true); return; }
        if (!pendingLogin) { closeModal('recovery-modal'); return; }
        const btn = document.getElementById('rec-dev-btn');
        if (btn) { btn.disabled = true; btn.style.opacity = '.6'; }
        const id = pendingLogin.id;
        try {
            const uid = await ensureAuth();
            if (!uid) { setDevState('idle'); showToast(tr('sec_offline')); return; }
            syncServerTime();
            const th = await readOrNull(`loginThrottle/${id}`);
            const wait = throttleWait(th);
            if (wait > 0) { setDevState('idle'); showToast(tr('sec_wait').replace('{s}', Math.ceil(wait / 1000))); return; }
            const fresh = !th || Number(th.since || 0) < serverNow() - 3600000;
            await db.ref().update({
                [`loginThrottle/${id}`]: { at: TS(), n: fresh ? 1 : (Number(th.n) || 0) + 1, since: fresh ? TS() : th.since },
                [`loginRequests/${id}/${uid}`]: { at: TS(), device: deviceName() }
            });
            const ref = db.ref(`loginRequests/${id}/${uid}`);
            let seen = false, busyToken = false;
            const tried = new Set();
            const handler = async snap => {
                const v = snap.val();
                if (v) seen = true;
                if (v && v.token && !tried.has(v.token) && !busyToken) {
                    // Approved: the token lets this device into the account.
                    // A token that doesn't work (e.g. a rejected local write) is skipped and we keep waiting.
                    const token = v.token;
                    tried.add(token);
                    busyToken = true;
                    const nick = pendingLogin && pendingLogin.id === id ? pendingLogin.nick : ('$' + id);
                    try {
                        await db.ref(`sessions/${uid}`).set({ id, link: token });
                    } catch (e) { busyToken = false; return; }
                    stopDeviceRequest(false);
                    ref.remove().catch(() => {});
                    pendingLogin = null;
                    closeModal('recovery-modal');
                    enterAccount(id, nick);
                    showToast(tr('dev_ok'));
                    setTimeout(() => { try { window.SGAccount && SGAccount.openCodeEditor && SGAccount.openCodeEditor(); } catch (e) {} }, 900);
                } else if (!v && seen) {
                    stopDeviceRequest(false);
                    setDevState('idle', tr('dev_denied'));
                }
            };
            deviceReq = { id, uid, ref, handler, timer: setTimeout(() => { stopDeviceRequest(true); setDevState('idle', tr('dev_expired')); }, 5 * 60 * 1000) };
            ref.on('value', handler, () => {});
            setDevState('waiting');
        } catch (e) {
            console.warn('device request', e);
            const th2 = await readOrNull(`loginThrottle/${id}`);
            const w = throttleWait(th2);
            setDevState('idle');
            showToast(w > 0 ? tr('sec_wait').replace('{s}', Math.ceil(w / 1000)) : tr('sec_offline'));
        }
    }

    window.openRecovery = function () {
        closeModal('login-code-modal');
        const body = document.querySelector('#recovery-modal .modal-content');
        if (body && !document.getElementById('rec-dev')) {
            const close = body.querySelector('.close-modal');
            const gLogin = (langData[currentLang] && langData[currentLang].g_login) || 'Sign in with Google';
            const title = (langData[currentLang] && langData[currentLang].recovery_title) || 'Recovery';
            body.innerHTML =
                (close ? close.outerHTML : '') +
                '<h3 data-key="recovery_title">' + title + '</h3>' +
                '<div class="rec-dev" id="rec-dev" data-state="idle">' +
                    '<div class="rec-dev-ic"><i class="fas fa-mobile-screen-button"></i></div>' +
                    '<b data-key="dev_title">' + tr('dev_title') + '</b>' +
                    '<p class="rec-desc" data-key="dev_desc">' + tr('dev_desc') + '</p>' +
                    '<button class="btn" id="rec-dev-btn">' + tr('dev_send') + '</button>' +
                    '<div class="rec-dev-status"></div>' +
                '</div>' +
                '<div class="rec-or"><span data-key="rec_or">' + tr('rec_or') + '</span></div>' +
                '<details class="rec-more"><summary data-key="rec_key_title">' + tr('rec_key_title') + '</summary>' +
                    '<input id="rec-key-input" class="rec-key-input" placeholder="XXXX-XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false">' +
                    '<button class="btn btn-tonal" id="rec-key-btn" data-key="rec_login">' + tr('rec_login') + '</button>' +
                '</details>' +
                '<button class="btn btn-tonal g-btn" id="rec-google-btn" data-key="g_login">' + gLogin + '</button>';
            const input = body.querySelector('#rec-key-input');
            input.addEventListener('input', () => { input.value = input.value.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24); });
            input.addEventListener('keydown', e => { if (e.key === 'Enter') window.checkRecoveryKey(); });
            body.querySelector('#rec-key-btn').addEventListener('click', () => window.checkRecoveryKey());
            body.querySelector('#rec-dev-btn').addEventListener('click', sendDeviceRequest);
            body.querySelector('#rec-google-btn').addEventListener('click', () => { stopDeviceRequest(true); closeModal('recovery-modal'); if (window.SGGoogle) SGGoogle.login(); });
            // Closing the window cancels a pending request
            body.querySelector('.close-modal')?.addEventListener('click', () => stopDeviceRequest(true));
        }
        const who = document.querySelector('#rec-dev .rec-desc');
        if (who && pendingLogin) who.textContent = tr('dev_desc').replace('{nick}', pendingLogin.nick || ('$' + pendingLogin.id));
        openModal('recovery-modal');
    };

    window.checkRecoveryKey = async function () {
        if (!pendingLogin) { closeModal('recovery-modal'); return; }
        const key = (document.getElementById('rec-key-input')?.value || '').trim().toUpperCase();
        if (!/^[A-Z0-9-]{8,48}$/.test(key)) { showToast(tr('rec_bad')); return; }
        const btn = document.getElementById('rec-key-btn');
        if (btn) { btn.disabled = true; btn.style.opacity = '.6'; }
        try {
            const uid = await ensureAuth();
            if (!uid) { showToast(tr('sec_offline')); return; }
            const r = await recoveryLogin(uid, pendingLogin.id, key);
            if (r.ok) {
                const { id, nick } = pendingLogin;
                pendingLogin = null;
                closeModal('recovery-modal');
                try { localStorage.setItem('sladkiy_rk_ack_' + id, '1'); } catch (e) {}  // they just used the key
                enterAccount(id, nick);
                showToast(tr('rec_ok'));
                // Help the user pick a code they will remember
                setTimeout(() => { try { window.SGAccount && SGAccount.openCodeEditor && SGAccount.openCodeEditor(); } catch (e) {} }, 900);
                return;
            }
            if (r.error === 'wait') showToast(tr('sec_wait').replace('{s}', Math.ceil(r.wait / 1000)));
            else if (r.error === 'none') showToast(tr('rec_none'));
            else showToast(tr('rec_bad'));
        } catch (e) {
            console.warn('recovery', e);
            showToast(tr('sec_offline'));
        } finally { if (btn) { btn.disabled = false; btn.style.opacity = ''; } }
    };
    // kept for older markup / cached pages
    window.checkRecovery = function () { closeModal('recovery-modal'); if (window.SGGoogle) SGGoogle.login(); };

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
            await db.ref(`secrets/${myId}`).update({ code });  // update, so the recovery key is kept
            db.ref(`users/${myId}/loginCode`).remove().catch(() => {});
        } else {
            // Firebase Auth not enabled yet: the old place for the code
            await db.ref(`users/${myId}/loginCode`).set(code);
        }
        return code;
    };

    /* Recovery key: make sure the logged-in account has one, return it (for Profile + the one-time dialog). */
    window.sgEnsureRecovery = async function () {
        if (!myId) return null;
        const uid = await ensureAuth();
        const existing = await readOrNull(`secrets/${myId}/recovery`);
        if (typeof existing === 'string' && existing) return existing;
        const key = randomRecoveryKey();
        try {
            if (uid && await sessionAccount(uid) === myId) await db.ref(`secrets/${myId}`).update({ recovery: key });
            else await db.ref(`users/${myId}/recovery`).set(key);  // legacy mode (Auth off): kept until migration
            return key;
        } catch (e) { console.warn('recovery key', e); return existing || null; }
    };
    /* ---------- Approve sign-in requests on a device that is already in the account ---------- */
    let reqWatch = null;
    const asked = new Set();
    window.sgWatchLoginRequests = async function () {
        if (!myId || reqWatch === myId) return;
        const uid = await ensureAuth();
        if (!uid || await sessionAccount(uid) !== myId) return;
        reqWatch = myId;
        const ref = db.ref(`loginRequests/${myId}`);
        ref.on('child_added', snap => maybeAsk(snap.key, snap.val()), () => {});
        ref.on('child_changed', snap => maybeAsk(snap.key, snap.val()), () => {});
        ref.on('child_removed', snap => { if (askingFor === snap.key) closeAsk(); }, () => {});
    };

    let askingFor = null;
    const queue = [];
    function maybeAsk(req, v) {
        if (!v || v.token || asked.has(req)) return;
        if (Number(v.at || 0) < serverNow() - 5 * 60 * 1000) { db.ref(`loginRequests/${myId}/${req}`).remove().catch(() => {}); return; }
        if (req === (authApi() && authApi().currentUser && authApi().currentUser.uid)) return;
        asked.add(req);
        queue.push({ req, v });
        if (!askingFor) showNextAsk();
    }
    function closeAsk() {
        const m = document.getElementById('dev-ask-modal');
        if (m) closeModal(m);
        askingFor = null;
        setTimeout(showNextAsk, 300);
    }
    function showNextAsk() {
        const item = queue.shift();
        if (!item) return;
        askingFor = item.req;
        let m = document.getElementById('dev-ask-modal');
        if (!m) {
            m = document.createElement('div');
            m.id = 'dev-ask-modal';
            m.className = 'modal';
            m.style.zIndex = '130';
            document.body.appendChild(m);
        }
        const t = new Date(Number(item.v.at) - (serverTimeOffset || 0));
        const time = isNaN(t) ? '' : String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0');
        m.innerHTML = '<div class="modal-content glass-panel dev-ask">' +
            '<div class="dev-ask-ic"><i class="fas fa-shield-halved"></i></div>' +
            '<h3>' + tr('dev_ask_title') + '</h3>' +
            '<p class="rec-desc"></p>' +
            '<div class="dev-ask-device"><i class="fas fa-mobile-screen-button"></i> <span></span></div>' +
            '<div class="ac-row"><button class="btn btn-tonal" data-a="deny">' + tr('dev_deny') + '</button>' +
            '<button class="btn" data-a="allow">' + tr('dev_allow') + '</button></div></div>';
        const dev = String(item.v.device || '?');
        m.querySelector('.rec-desc').textContent = tr('dev_ask_desc').replace('{device}', dev);
        m.querySelector('.dev-ask-device span').textContent = dev + (time ? ' · ' + time : '');
        const ref = db.ref(`loginRequests/${myId}/${item.req}`);
        m.querySelector('[data-a="allow"]').onclick = async e => {
            e.target.disabled = true;
            try {
                const token = await window.sgCreateLinkToken();
                await ref.child('token').set(token);
                showToast(tr('dev_allowed'));
                // The token is single-use: drop it after the other device had time to use it
                setTimeout(() => db.ref(`linkTokens/${myId}/${token}`).remove().catch(() => {}), 2 * 60 * 1000);
            } catch (err) { console.warn('approve', err); showToast(tr('sec_offline')); }
            closeAsk();
        };
        m.querySelector('[data-a="deny"]').onclick = () => { ref.remove().catch(() => {}); showToast(tr('dev_declined')); closeAsk(); };
        navigator.vibrate?.([60, 40, 60]);
        openModal(m);
    }

    window.sgResolveNick = resolveNick;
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
