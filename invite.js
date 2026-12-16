/* Sladkiygramm — "Invite friends": share a personal link (?chat=<id>).
 * A friend who opens it sees who invited them, and after signing in the chat opens right away. */
(function () {
    'use strict';
    const L = {
        en: { inv_title: 'Invite friends', inv_desc: 'Send your link — the chat with you opens right after sign-up.',
              inv_btn: 'Share link', inv_copied: 'Link copied — send it to a friend!',
              inv_text: 'Join me on Sladkiygramm 🍬 — free messenger right in the browser, no install, no phone number:',
              inv_banner: '{nick} invites you to Sladkiygramm 🍬', inv_banner_sub: 'Pick a nickname — the chat will open right away' },
        ru: { inv_title: 'Пригласить друзей', inv_desc: 'Отправь свою ссылку — чат с тобой откроется сразу после входа.',
              inv_btn: 'Поделиться ссылкой', inv_copied: 'Ссылка скопирована — отправь её другу!',
              inv_text: 'Пиши мне в Sladkiygramm 🍬 — бесплатный мессенджер прямо в браузере, без установки и без номера телефона:',
              inv_banner: '{nick} зовёт тебя в Sladkiygramm 🍬', inv_banner_sub: 'Придумай ник — и чат откроется сразу' },
        de: { inv_title: 'Freunde einladen', inv_desc: 'Schick deinen Link — der Chat mit dir öffnet sich direkt nach der Anmeldung.',
              inv_btn: 'Link teilen', inv_copied: 'Link kopiert — schick ihn einem Freund!',
              inv_text: 'Schreib mir auf Sladkiygramm 🍬 — kostenloser Messenger im Browser, ohne Installation und ohne Telefonnummer:',
              inv_banner: '{nick} lädt dich zu Sladkiygramm ein 🍬', inv_banner_sub: 'Wähle einen Nickname — der Chat öffnet sich sofort' }
    };
    Object.keys(L).forEach(lang => { langData[lang] = Object.assign({}, L[lang], langData[lang] || {}); });
    const tr = k => (langData[currentLang] && langData[currentLang][k]) || L.en[k] || k;
    const BASE = 'https://spirtiii.github.io/Sladkiygramm3.6/';

    function myLink() { return BASE + '?chat=' + encodeURIComponent(myId); }

    async function shareInvite() {
        if (!myId) return;
        const url = myLink();
        const text = tr('inv_text');
        if (navigator.share) {
            try { await navigator.share({ title: 'Sladkiygramm', text, url }); return; }
            catch (e) { if (e && e.name === 'AbortError') return; }
        }
        try { await navigator.clipboard.writeText(text + ' ' + url); }
        catch (e) {
            const ta = document.createElement('textarea'); ta.value = text + ' ' + url;
            document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (_) {} ta.remove();
        }
        showToast(tr('inv_copied'));
    }

    function buildSettingsCard() {
        const container = document.querySelector('#settings-screen .settings-container');
        if (!container || document.getElementById('inv-card')) return;
        const card = document.createElement('div');
        card.className = 'settings-card inv-card';
        card.id = 'inv-card';
        card.innerHTML =
            '<div class="inv-emoji" aria-hidden="true">🍬</div>' +
            '<div class="inv-body"><b data-key="inv_title">' + tr('inv_title') + '</b>' +
            '<p data-key="inv_desc">' + tr('inv_desc') + '</p>' +
            '<button type="button" class="btn inv-btn"><i class="fas fa-share-nodes"></i> <span data-key="inv_btn">' + tr('inv_btn') + '</span></button></div>';
        container.prepend(card);
        card.querySelector('.inv-btn').addEventListener('click', shareInvite);
    }

    function showInviteBanner() {
        const ref = new URLSearchParams(location.search).get('chat');
        if (!ref || localStorage.getItem('sladkiy_session_user')) return;
        const id = ref.toLowerCase();
        if (!/^[a-z0-9]+$/.test(id)) return;
        const wait = () => {
            if (typeof db === 'undefined' || !db) return setTimeout(wait, 150);
            Promise.resolve(window.sgEnsureAuth ? sgEnsureAuth() : null)
                .then(() => window.sgResolveNick ? sgResolveNick(id) : id)
                .then(owner => db.ref('users/' + owner + '/nick').once('value')).then(s => {
                if (!s.exists() || localStorage.getItem('sladkiy_session_user')) return;
                const nick = String(s.val());
                const banner = document.createElement('div');
                banner.className = 'inv-banner';
                const title = document.createElement('b');
                const sub = document.createElement('span');
                const render = () => { title.textContent = tr('inv_banner').replace('{nick}', nick); sub.textContent = tr('inv_banner_sub'); };
                render();
                banner.append(title, sub);
                const input = document.getElementById('nick-input');
                input?.parentNode.insertBefore(banner, input);
                banner._render = render;
                window.__invBanner = banner;
            }).catch(() => {});
        };
        wait();
    }

    function init() {
        buildSettingsCard();
        showInviteBanner();
        if (typeof window.setLang === 'function') {
            const prev = window.setLang;
            window.setLang = function () { const r = prev.apply(this, arguments); window.__invBanner?._render(); return r; };
        }
    }
    window.SGInvite = { share: shareInvite };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
