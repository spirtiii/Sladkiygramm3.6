/* Sladkiygramm — account tools:
 *  - nickname change that everyone sees, and the new nickname logs into the same account (nickOwners);
 *  - a custom access code (4–8 digits);
 *  - app admin panel (bot1 and admins bot1 appoints): ban / unban accounts, clear reports.
 */
(function () {
    'use strict';
    const OWNER = 'bot1';
    const L = {
        en: {
            ac_nick_title: 'Change nickname', ac_nick_hint: 'English letters and numbers. Your chats stay, and you log in with the new nickname and the same code.',
            ac_save: 'Save', ac_cancel: 'Cancel', ac_nick_bad: 'English letters & numbers only', ac_nick_taken: 'This nickname is taken',
            ac_nick_done: 'Nickname changed', ac_nick_local: 'Nickname changed. Logging in with the new nickname works after the database rules are updated',
            ac_err: 'Could not save, try again',
            ac_code_btn: 'Set my own code', ac_code_title: 'Your access code', ac_code_hint: '4–8 digits. You will need it to log in on a new device.',
            ac_code_new: 'New code', ac_code_repeat: 'Repeat the code', ac_code_bad: 'The code must be 4–8 digits', ac_code_mismatch: 'Codes do not match',
            ac_code_easy: 'Too easy to guess — pick another code', ac_code_done: 'Code changed — remember it!',
            ad_title: 'Admin panel', ad_hint: 'Find an account by nickname.', ad_find: 'Find', ad_not_found: 'Account not found',
            ad_ban: 'Block', ad_unban: 'Unblock', ad_clear: 'Clear reports', ad_make: 'Make admin', ad_unmake: 'Remove admin',
            ad_banned: 'blocked', ad_active: 'active', ad_reports: 'reports', ad_admin: 'admin', ad_done: 'Done',
            ad_denied: 'Not allowed: publish the new database rules (FIREBASE-SETUP.md)', ad_self: 'You cannot do this to yourself',
            ad_confirm_ban: 'Block {nick}? The account is logged out and cannot write.', ad_badge: 'Admin'
        },
        ru: {
            ac_nick_title: 'Сменить ник', ac_nick_hint: 'Английские буквы и цифры. Чаты сохранятся, входить можно по новому нику с тем же кодом.',
            ac_save: 'Сохранить', ac_cancel: 'Отмена', ac_nick_bad: 'Только английские буквы и цифры', ac_nick_taken: 'Этот ник уже занят',
            ac_nick_done: 'Ник изменён', ac_nick_local: 'Ник изменён. Вход по новому нику заработает после обновления правил базы',
            ac_err: 'Не удалось сохранить, попробуйте ещё раз',
            ac_code_btn: 'Задать свой код', ac_code_title: 'Свой код доступа', ac_code_hint: 'От 4 до 8 цифр. Он нужен для входа на новом устройстве.',
            ac_code_new: 'Новый код', ac_code_repeat: 'Повторите код', ac_code_bad: 'Код — от 4 до 8 цифр', ac_code_mismatch: 'Коды не совпадают',
            ac_code_easy: 'Слишком простой код — придумайте другой', ac_code_done: 'Код изменён — запомните его!',
            ad_title: 'Админ-панель', ad_hint: 'Найдите аккаунт по нику.', ad_find: 'Найти', ad_not_found: 'Аккаунт не найден',
            ad_ban: 'Заблокировать', ad_unban: 'Разблокировать', ad_clear: 'Сбросить жалобы', ad_make: 'Сделать админом', ad_unmake: 'Забрать админку',
            ad_banned: 'заблокирован', ad_active: 'активен', ad_reports: 'жалоб', ad_admin: 'админ', ad_done: 'Готово',
            ad_denied: 'Нет доступа: опубликуйте новые правила базы (FIREBASE-SETUP.md)', ad_self: 'С собой так нельзя',
            ad_confirm_ban: 'Заблокировать {nick}? Аккаунт выйдет и не сможет писать.', ad_badge: 'Админ'
        },
        de: {
            ac_nick_title: 'Nickname ändern', ac_nick_hint: 'Englische Buchstaben und Zahlen. Chats bleiben, Anmeldung mit dem neuen Nickname und demselben Code.',
            ac_save: 'Speichern', ac_cancel: 'Abbrechen', ac_nick_bad: 'Nur englische Buchstaben und Zahlen', ac_nick_taken: 'Dieser Nickname ist vergeben',
            ac_nick_done: 'Nickname geändert', ac_nick_local: 'Nickname geändert. Anmeldung mit dem neuen Nickname geht nach dem Regel-Update',
            ac_err: 'Speichern fehlgeschlagen, versuche es erneut',
            ac_code_btn: 'Eigenen Code festlegen', ac_code_title: 'Eigener Zugangscode', ac_code_hint: '4–8 Ziffern. Du brauchst ihn auf neuen Geräten.',
            ac_code_new: 'Neuer Code', ac_code_repeat: 'Code wiederholen', ac_code_bad: 'Der Code hat 4–8 Ziffern', ac_code_mismatch: 'Codes stimmen nicht überein',
            ac_code_easy: 'Zu leicht zu erraten — wähle einen anderen', ac_code_done: 'Code geändert — merk ihn dir!',
            ad_title: 'Admin-Panel', ad_hint: 'Konto per Nickname finden.', ad_find: 'Finden', ad_not_found: 'Konto nicht gefunden',
            ad_ban: 'Sperren', ad_unban: 'Entsperren', ad_clear: 'Meldungen löschen', ad_make: 'Zum Admin machen', ad_unmake: 'Admin entziehen',
            ad_banned: 'gesperrt', ad_active: 'aktiv', ad_reports: 'Meldungen', ad_admin: 'Admin', ad_done: 'Erledigt',
            ad_denied: 'Kein Zugriff: neue Datenbankregeln veröffentlichen (FIREBASE-SETUP.md)', ad_self: 'Nicht bei dir selbst',
            ad_confirm_ban: '{nick} sperren? Das Konto wird abgemeldet und kann nicht schreiben.', ad_badge: 'Admin'
        }
    };
    Object.keys(L).forEach(lang => { langData[lang] = Object.assign({}, L[lang], langData[lang] || {}); });
    const tr = k => (langData[currentLang] && langData[currentLang][k]) || L.en[k] || k;
    const TS = () => firebase.database.ServerValue.TIMESTAMP;
    const RESERVED = /^(null|undefined|true|false|group|favorites)$/;
    const read = p => (window.sgReadOrNull ? sgReadOrNull(p) : db.ref(p).once('value').then(s => s.val()).catch(() => undefined));
    const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    /* Small dialog built on the app's .modal styles */
    function dialog(id, html) {
        let m = document.getElementById(id);
        if (!m) {
            m = document.createElement('div');
            m.className = 'modal ac-modal';
            m.id = id;
            m.style.zIndex = '120';
            m.addEventListener('click', e => { if (e.target === m) closeModal(m); });
            document.body.appendChild(m);
        }
        m.innerHTML = '<div class="modal-content glass-panel ac-dialog">' + html + '</div>';
        openModal(m);
        return m;
    }
    function busy(btn, v) { if (btn) { btn.disabled = v; btn.style.opacity = v ? '.6' : ''; } }

    /* ---------- Nickname ---------- */
    async function changeNick(raw) {
        const next = String(raw || '').trim().replace(/^\$/, '');
        if (!/^[a-zA-Z0-9]{1,32}$/.test(next)) throw new Error(tr('ac_nick_bad'));
        const lower = next.toLowerCase();
        if (RESERVED.test(lower)) throw new Error(tr('ac_nick_taken'));
        const newNick = '$' + next;
        if (newNick === myNick) return 'same';
        if (lower !== myId) {
            const [owner, accountNick] = await Promise.all([read('nickOwners/' + lower), read('users/' + lower + '/nick')]);
            if (owner && owner !== myId) throw new Error(tr('ac_nick_taken'));
            if (owner !== myId && accountNick != null) throw new Error(tr('ac_nick_taken'));
        }
        const oldLower = String(myNick || '').replace(/^\$/, '').toLowerCase();
        const upd = { ['users/' + myId + '/nick']: newNick, ['userIndex/' + myId + '/nick']: newNick };
        if (lower !== myId) upd['nickOwners/' + lower] = myId;
        if (oldLower && oldLower !== myId && oldLower !== lower && await read('nickOwners/' + oldLower) === myId) upd['nickOwners/' + oldLower] = null;
        let result = 'ok';
        try { await db.ref().update(upd); }
        catch (e) {
            // Old database rules have no nickOwners: at least everyone sees the new nickname
            await db.ref('users/' + myId).update({ nick: newNick });
            db.ref('userIndex/' + myId).update({ nick: newNick }).catch(() => {});
            result = lower === myId ? 'ok' : 'local';
        }
        myNick = newNick;
        localStorage.setItem('sladkiy_session_nick', myNick);
        updateProfileUI();
        // Saved nickname inside my messages of private chats
        db.ref('users/' + myId + '/chats').once('value').then(snap => {
            Object.keys(snap.val() || {}).forEach(cid => {
                if (cid.startsWith('group_') || isFavoritesChat(cid)) return;
                const pair = [myId, cid].sort().join('_');
                db.ref('messages/' + pair).orderByChild('from').equalTo(myId).once('value').then(ms => {
                    const u = {};
                    ms.forEach(c => { if (c.val() && c.val().fromNick !== newNick) u[c.key + '/fromNick'] = newNick; });
                    if (Object.keys(u).length) db.ref('messages/' + pair).update(u).catch(() => {});
                }).catch(() => {});
            });
        }).catch(() => {});
        return result;
    }

    window.openNicknameEditor = function () {
        if (!myId) return;
        const m = dialog('ac-nick-modal',
            '<h3>' + esc(tr('ac_nick_title')) + '</h3>' +
            '<p class="ac-hint">' + esc(tr('ac_nick_hint')) + '</p>' +
            '<div class="ac-nick-field"><span>$</span><input id="ac-nick-input" maxlength="32" autocomplete="off" autocapitalize="off" spellcheck="false"></div>' +
            '<div class="ac-row"><button class="btn btn-tonal" data-act="cancel">' + esc(tr('ac_cancel')) + '</button>' +
            '<button class="btn" data-act="save">' + esc(tr('ac_save')) + '</button></div>');
        const input = m.querySelector('#ac-nick-input');
        input.value = String(myNick || '').replace(/^\$/, '');
        input.addEventListener('input', () => { input.value = input.value.replace(/[^a-zA-Z0-9]/g, ''); });
        setTimeout(() => { input.focus(); input.select(); }, 60);
        const save = async () => {
            const btn = m.querySelector('[data-act="save"]');
            busy(btn, true);
            try {
                const r = await changeNick(input.value);
                closeModal(m);
                if (r !== 'same') showToast(tr(r === 'local' ? 'ac_nick_local' : 'ac_nick_done'));
            } catch (e) {
                showToast(e && e.message && !/permission/i.test(e.message) ? e.message : tr('ac_err'));
            } finally { busy(btn, false); }
        };
        m.querySelector('[data-act="save"]').onclick = save;
        m.querySelector('[data-act="cancel"]').onclick = () => closeModal(m);
        input.addEventListener('keydown', e => { if (e.key === 'Enter') save(); });
    };

    /* ---------- Custom access code ---------- */
    function tooEasy(c) {
        return /^(\d)\1+$/.test(c) || '0123456789'.includes(c) || '9876543210'.includes(c);
    }
    function openCodeEditor() {
        const m = dialog('ac-code-modal',
            '<h3>' + esc(tr('ac_code_title')) + '</h3>' +
            '<p class="ac-hint">' + esc(tr('ac_code_hint')) + '</p>' +
            '<input id="ac-code-1" class="ac-code" type="tel" inputmode="numeric" maxlength="8" autocomplete="new-password" placeholder="' + esc(tr('ac_code_new')) + '">' +
            '<input id="ac-code-2" class="ac-code" type="tel" inputmode="numeric" maxlength="8" autocomplete="new-password" placeholder="' + esc(tr('ac_code_repeat')) + '">' +
            '<div class="ac-row"><button class="btn btn-tonal" data-act="cancel">' + esc(tr('ac_cancel')) + '</button>' +
            '<button class="btn" data-act="save">' + esc(tr('ac_save')) + '</button></div>');
        const a = m.querySelector('#ac-code-1'), b = m.querySelector('#ac-code-2');
        [a, b].forEach(i => i.addEventListener('input', () => { i.value = i.value.replace(/\D/g, '').slice(0, 8); }));
        setTimeout(() => a.focus(), 60);
        const save = async () => {
            const c = a.value;
            if (!/^[0-9]{4,8}$/.test(c)) return showToast(tr('ac_code_bad'));
            if (c !== b.value) return showToast(tr('ac_code_mismatch'));
            if (tooEasy(c)) return showToast(tr('ac_code_easy'));
            const btn = m.querySelector('[data-act="save"]');
            busy(btn, true);
            try {
                await sgChangeCode(c);
                const el = document.getElementById('my-secret-code');
                if (el) { el.innerText = c; el.classList.add('blurred'); }
                closeModal(m);
                showToast(tr('ac_code_done'));
            } catch (e) { console.warn('change code', e); showToast(tr('ac_err')); }
            finally { busy(btn, false); }
        };
        m.querySelector('[data-act="save"]').onclick = save;
        m.querySelector('[data-act="cancel"]').onclick = () => closeModal(m);
        b.addEventListener('keydown', e => { if (e.key === 'Enter') save(); });
    }

    function addCodeButton() {
        const box = document.getElementById('my-secret-code')?.closest('.secret-box');
        if (!box || document.getElementById('ac-code-btn')) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'ac-code-btn';
        btn.className = 'btn btn-tonal ac-code-btn';
        btn.innerHTML = '<i class="fas fa-key"></i> <span data-key="ac_code_btn">' + esc(tr('ac_code_btn')) + '</span>';
        btn.addEventListener('click', openCodeEditor);
        box.appendChild(btn);
    }

    /* ---------- Recovery key (for "Forgot code" without Google) ---------- */
    function addRecoveryBox() {
        const anchor = document.getElementById('my-secret-code')?.closest('.secret-box');
        if (!anchor || document.getElementById('ac-rec-box')) return;
        const box = document.createElement('div');
        box.className = 'secret-box ac-rec-box';
        box.id = 'ac-rec-box';
        box.innerHTML =
            '<div class="ac-rec-label"><i class="fas fa-life-ring"></i> <span data-key="rec_box_title">' + esc(tr('rec_box_title')) + '</span></div>' +
            '<div id="ac-rec-value" class="ac-rec-value blurred">••••-••••-••••-••••</div>' +
            '<div class="ac-rec-hint" data-key="rec_box_hint">' + esc(tr('rec_box_hint')) + '</div>' +
            '<div class="ac-row"><button type="button" class="btn btn-tonal ac-rec-show"></button></div>';
        anchor.after(box);
        const val = box.querySelector('#ac-rec-value');
        const copyBtn = box.querySelector('.ac-rec-show');
        copyBtn.innerHTML = '<i class="fas fa-copy"></i> <span data-key="rec_copy">' + esc(tr('rec_copy')) + '</span>';
        let loaded = null;
        const reveal = async () => {
            if (!loaded) { val.textContent = '…'; loaded = await window.sgEnsureRecovery(); }
            if (loaded) { val.textContent = loaded; val.classList.remove('blurred'); }
        };
        val.addEventListener('click', () => { if (val.classList.contains('blurred')) reveal(); else val.classList.add('blurred'); });
        copyBtn.addEventListener('click', async () => {
            if (!loaded) loaded = await window.sgEnsureRecovery();
            if (!loaded) return;
            val.textContent = loaded; val.classList.remove('blurred');
            try { await navigator.clipboard.writeText(loaded); }
            catch (e) { const ta = document.createElement('textarea'); ta.value = loaded; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (_) {} ta.remove(); }
            showToast(tr('rec_copied'));
        });
    }

    /* One-time dialog urging the user to save the recovery key — only for a brand-new account */
    async function offerRecoveryOnce() {
        if (window.sgJustCreated !== myId) return;   // existing accounts see the key in Profile instead
        window.sgJustCreated = null;
        const flag = 'sladkiy_rk_ack_' + myId;
        if (localStorage.getItem(flag)) return;
        const key = await window.sgEnsureRecovery();
        if (!key) return;
        const m = dialog('ac-rec-save',
            '<h3><i class="fas fa-life-ring"></i> ' + esc(tr('rec_save_title')) + '</h3>' +
            '<p class="ac-hint">' + esc(tr('rec_save_hint')) + '</p>' +
            '<div class="ac-rec-value big" id="ac-rec-save-val">' + esc(key) + '</div>' +
            '<div class="ac-row"><button class="btn btn-tonal" data-act="copy"><i class="fas fa-copy"></i> ' + esc(tr('rec_copy')) + '</button>' +
            '<button class="btn" data-act="ok">' + esc(tr('rec_saved_btn')) + '</button></div>');
        m.querySelector('[data-act="copy"]').onclick = async () => {
            try { await navigator.clipboard.writeText(key); } catch (e) {
                const ta = document.createElement('textarea'); ta.value = key; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (_) {} ta.remove();
            }
            showToast(tr('rec_copied'));
        };
        m.querySelector('[data-act="ok"]').onclick = () => { try { localStorage.setItem(flag, '1'); } catch (e) {} closeModal(m); };
    }

    /* ---------- App admin ---------- */
    let amAdmin = false;
    const adminCache = {};
    async function isAppAdmin(id) {
        if (id === OWNER) return true;
        if (adminCache[id] !== undefined) return adminCache[id];
        return (adminCache[id] = (await read('appAdmins/' + id)) === true);
    }

    async function lookup(nick) {
        const lower = String(nick || '').trim().replace(/^\$/, '').toLowerCase();
        if (!/^[a-z0-9]{1,32}$/.test(lower)) return null;
        const id = window.sgResolveNick ? await sgResolveNick(lower) : lower;
        const userNick = await read('users/' + id + '/nick');
        if (userNick == null) return null;
        const [ban, legacyBan, reports, admin] = await Promise.all([
            read('bans/' + id), read('users/' + id + '/blocked'), read('reports/' + id + '/count'), isAppAdmin(id)]);
        return { id, nick: userNick, banned: !!(ban || legacyBan), reports: Number(reports) || 0, admin };
    }

    async function tryAll(steps) {
        let ok = false, lastErr = null;
        for (const s of steps) { try { await s(); ok = true; } catch (e) { lastErr = e; } }
        if (!ok) throw lastErr || new Error('denied');
    }

    async function act(kind, u) {
        if (u.id === myId) throw new Error(tr('ad_self'));
        if (kind === 'ban') {
            // New rules: bans/{id}; old rules: users/{id}/blocked
            try { await db.ref('bans/' + u.id).set({ at: TS(), by: myId }); }
            catch (e) { await db.ref('users/' + u.id + '/blocked').set(true); }
        } else if (kind === 'unban') {
            await tryAll([
                () => db.ref('bans/' + u.id).remove(),
                () => db.ref('users/' + u.id + '/blocked').remove(),
                () => db.ref('reports/' + u.id).remove()
            ]);
        } else if (kind === 'clear') {
            await db.ref('reports/' + u.id).remove();
        } else if (kind === 'make' || kind === 'unmake') {
            await db.ref('appAdmins/' + u.id).set(kind === 'make' ? true : null);
            adminCache[u.id] = kind === 'make';
        }
    }

    function renderResult(box, u) {
        if (!u) { box.innerHTML = '<p class="ac-hint">' + esc(tr('ad_not_found')) + '</p>'; return; }
        const status = u.banned ? '<span class="ad-chip bad">' + esc(tr('ad_banned')) + '</span>' : '<span class="ad-chip ok">' + esc(tr('ad_active')) + '</span>';
        const adm = u.admin ? ' <span class="ad-chip adm">👑 ' + esc(tr('ad_admin')) + '</span>' : '';
        const btns = [];
        if (u.id !== myId && u.id !== OWNER) btns.push(u.banned ? ['unban', 'ad_unban', 'btn'] : ['ban', 'ad_ban', 'btn ad-danger']);
        if (u.reports) btns.push(['clear', 'ad_clear', 'btn btn-tonal']);
        if (myId === OWNER && u.id !== OWNER) btns.push(u.admin ? ['unmake', 'ad_unmake', 'btn btn-tonal'] : ['make', 'ad_make', 'btn btn-tonal']);
        box.innerHTML =
            '<div class="ad-user"><b>' + esc(u.nick) + '</b> <small>id: ' + esc(u.id) + '</small></div>' +
            '<div class="ad-meta">' + status + adm + ' <span class="ad-chip">' + u.reports + ' ' + esc(tr('ad_reports')) + '</span></div>' +
            '<div class="ad-actions">' + btns.map(([k, key, cls]) => '<button type="button" class="' + cls + '" data-k="' + k + '">' + esc(tr(key)) + '</button>').join('') + '</div>';
        box.querySelectorAll('[data-k]').forEach(btn => btn.addEventListener('click', async () => {
            const k = btn.dataset.k;
            if (k === 'ban' && !confirm(tr('ad_confirm_ban').replace('{nick}', u.nick))) return;
            busy(btn, true);
            try {
                await act(k, u);
                showToast(tr('ad_done'));
                renderResult(box, await lookup(u.id));
            } catch (e) {
                console.warn('admin', e);
                showToast(e && e.message === tr('ad_self') ? e.message : tr('ad_denied'));
                busy(btn, false);
            }
        }));
    }

    function buildAdminCard() {
        const container = document.querySelector('#settings-screen .settings-container');
        if (!container || document.getElementById('ad-card')) return;
        const card = document.createElement('div');
        card.className = 'settings-card ad-card';
        card.id = 'ad-card';
        card.innerHTML =
            '<h3><i class="fas fa-crown"></i> <span data-key="ad_title">' + esc(tr('ad_title')) + '</span></h3>' +
            '<p class="hint" data-key="ad_hint">' + esc(tr('ad_hint')) + '</p>' +
            '<div class="ad-search"><input id="ad-input" placeholder="$nick" maxlength="33" autocomplete="off" autocapitalize="off" spellcheck="false">' +
            '<button type="button" class="btn" id="ad-find" data-key="ad_find">' + esc(tr('ad_find')) + '</button></div>' +
            '<div id="ad-result" class="ad-result"></div>';
        const inv = document.getElementById('inv-card');
        if (inv) inv.after(card); else container.prepend(card);
        const input = card.querySelector('#ad-input');
        const find = async () => {
            const btn = card.querySelector('#ad-find');
            busy(btn, true);
            try { renderResult(card.querySelector('#ad-result'), await lookup(input.value)); }
            catch (e) { showToast(tr('ac_err')); }
            finally { busy(btn, false); }
        };
        card.querySelector('#ad-find').addEventListener('click', find);
        input.addEventListener('keydown', e => { if (e.key === 'Enter') find(); });
    }

    // Admin badge in a user's profile preview
    const origPreview = window.openUserPreview;
    if (typeof origPreview === 'function') {
        window.openUserPreview = function (uid, u) {
            const r = origPreview.apply(this, arguments);
            const nickEl = document.getElementById('preview-nick');
            document.getElementById('ad-badge')?.remove();
            isAppAdmin(uid).then(isAdm => {
                if (!isAdm || previewUserId !== uid || !nickEl) return;
                const b = document.createElement('div');
                b.id = 'ad-badge';
                b.className = 'ad-badge';
                b.textContent = '👑 ' + tr('ad_badge');
                nickEl.after(b);
            }).catch(() => {});
            return r;
        };
    }

    /* Start once logged in */
    const origStart = window.startApp;
    window.startApp = function () {
        const r = origStart.apply(this, arguments);
        addCodeButton();
        addRecoveryBox();
        isAppAdmin(myId).then(v => { amAdmin = v; if (v) buildAdminCard(); }).catch(() => {});
        // After everything is set up, nudge the user once to save the recovery key
        setTimeout(() => { if (!document.getElementById('whats-new-modal') || getComputedStyle(document.getElementById('whats-new-modal')).display === 'none') offerRecoveryOnce().catch(() => {}); }, 2600);
        return r;
    };
    window.SGAccount = { changeNick, lookup, isAdmin: () => amAdmin, openCodeEditor };
})();
