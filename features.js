/* Sladkiygramm 3.8 — feature module
 * Chat folders, stories, stickers, polls, forwarding, voice player with waveform,
 * scheduled messages & reminders, disappearing messages, translation, group calls,
 * Telegram-style message focus menu and send animations.
 * Runs after the main inline script and shares its globals (db, myId, langData, ...).
 */
(function () {
    'use strict';
    const SG = window.SG = {};

    /* ---------------- i18n ---------------- */
    const L = {
        en: {
            forward: 'Forward', translate: 'Translate', forwarded_from: 'Forwarded from', forwarded: 'Forwarded',
            folder_all: 'All', folder_direct: 'Personal', folder_groups: 'Groups', folder_channels: 'Channels', folder_unread: 'Unread',
            folder_empty: 'No chats here yet', my_story: 'My story', add_story: 'Add story', story_caption: 'Add a caption…', publish: 'Publish',
            story_published: 'Story published', story_deleted: 'Story deleted', story_reply: 'Reply to story…', story_label: '📷 Story', views: 'views',
            stickers: 'Stickers', emoji: 'Emoji', recent: 'Recent', sticker_msg: 'Sticker', poll_msg: '📊 Poll',
            attach_media: 'Photo or video', attach_file: 'File', attach_poll: 'Poll', attach_schedule: 'Schedule', attach_ttl: 'Disappearing', attach_reminder: 'Reminder',
            poll_new: 'New poll', poll_question: 'Question', poll_option: 'Option', poll_add_option: 'Add option', poll_multi: 'Multiple answers', poll_create: 'Create poll',
            poll_votes: 'votes', poll_vote_one: 'vote', poll_retract: 'Retract vote', poll_need: 'Enter a question and at least 2 options',
            schedule_title: 'Schedule message', schedule_text: 'Message text', schedule_when: 'When', schedule_in_hour: 'In 1 hour', schedule_tonight: 'Tonight 20:00', schedule_tomorrow: 'Tomorrow 9:00',
            schedule_btn: 'Schedule', schedule_done: 'Message scheduled', schedule_past: 'Pick a time in the future', scheduled_count: 'scheduled', scheduled_list: 'Scheduled messages',
            schedule_note: 'Sent when Sladkiygramm is open on any of your devices.', reminder_title: 'Reminder', reminder_prefix: '⏰ Reminder:',
            ttl_title: 'Disappearing messages', ttl_off: 'Off', ttl_1h: '1 hour', ttl_1d: '1 day', ttl_1w: '1 week', ttl_5m: '5 minutes',
            ttl_set: 'set disappearing messages to', ttl_disabled: 'turned off disappearing messages', ttl_note: 'New messages in this chat will be deleted for everyone after the selected time.',
            translating: 'Translating…', translation: 'Translation', translate_fail: 'Translation is unavailable right now', hide: 'Hide',
            gc_title: 'Group call', gc_join: 'Join', gc_in_call: 'in call', gc_started: 'started a group call', gc_leave: 'Leave', gc_waiting: 'Waiting for others…', gc_busy: 'Finish the current call first', gc_full: 'This call is full (max 8)',
            forward_title: 'Forward to…', forward_search: 'Search chats', forward_send: 'Send', forward_done: 'Forwarded', select_chat: 'Select at least one chat',
            now_playing: 'Voice message', send: 'Send', cancel: 'Cancel'
        },
        ru: {
            forward: 'Переслать', translate: 'Перевести', forwarded_from: 'Переслано от', forwarded: 'Переслано',
            folder_all: 'Все', folder_direct: 'Личные', folder_groups: 'Группы', folder_channels: 'Каналы', folder_unread: 'Непрочитанные',
            folder_empty: 'Здесь пока нет чатов', my_story: 'Моя история', add_story: 'Добавить историю', story_caption: 'Добавьте подпись…', publish: 'Опубликовать',
            story_published: 'История опубликована', story_deleted: 'История удалена', story_reply: 'Ответить на историю…', story_label: '📷 История', views: 'просмотров',
            stickers: 'Стикеры', emoji: 'Эмодзи', recent: 'Недавние', sticker_msg: 'Стикер', poll_msg: '📊 Опрос',
            attach_media: 'Фото или видео', attach_file: 'Файл', attach_poll: 'Опрос', attach_schedule: 'Отложить', attach_ttl: 'Исчезающие', attach_reminder: 'Напоминание',
            poll_new: 'Новый опрос', poll_question: 'Вопрос', poll_option: 'Вариант', poll_add_option: 'Добавить вариант', poll_multi: 'Несколько ответов', poll_create: 'Создать опрос',
            poll_votes: 'голосов', poll_vote_one: 'голос', poll_retract: 'Отменить голос', poll_need: 'Введите вопрос и минимум 2 варианта',
            schedule_title: 'Отложенное сообщение', schedule_text: 'Текст сообщения', schedule_when: 'Когда', schedule_in_hour: 'Через час', schedule_tonight: 'Сегодня в 20:00', schedule_tomorrow: 'Завтра в 9:00',
            schedule_btn: 'Запланировать', schedule_done: 'Сообщение запланировано', schedule_past: 'Выберите время в будущем', scheduled_count: 'отложено', scheduled_list: 'Отложенные сообщения',
            schedule_note: 'Отправится, когда Sladkiygramm открыт на любом вашем устройстве.', reminder_title: 'Напоминание', reminder_prefix: '⏰ Напоминание:',
            ttl_title: 'Исчезающие сообщения', ttl_off: 'Выкл', ttl_1h: '1 час', ttl_1d: '1 день', ttl_1w: '1 неделя', ttl_5m: '5 минут',
            ttl_set: 'включил(а) исчезающие сообщения:', ttl_disabled: 'выключил(а) исчезающие сообщения', ttl_note: 'Новые сообщения в этом чате удалятся у всех через выбранное время.',
            translating: 'Перевожу…', translation: 'Перевод', translate_fail: 'Перевод сейчас недоступен', hide: 'Скрыть',
            gc_title: 'Групповой звонок', gc_join: 'Войти', gc_in_call: 'в звонке', gc_started: 'начал(а) групповой звонок', gc_leave: 'Выйти', gc_waiting: 'Ждём остальных…', gc_busy: 'Сначала завершите текущий звонок', gc_full: 'Звонок заполнен (макс. 8)',
            forward_title: 'Переслать в…', forward_search: 'Поиск чатов', forward_send: 'Отправить', forward_done: 'Переслано', select_chat: 'Выберите хотя бы один чат',
            now_playing: 'Голосовое сообщение', send: 'Отправить', cancel: 'Отмена'
        },
        de: {
            forward: 'Weiterleiten', translate: 'Übersetzen', forwarded_from: 'Weitergeleitet von', forwarded: 'Weitergeleitet',
            folder_all: 'Alle', folder_direct: 'Privat', folder_groups: 'Gruppen', folder_channels: 'Kanäle', folder_unread: 'Ungelesen',
            folder_empty: 'Hier gibt es noch keine Chats', my_story: 'Meine Story', add_story: 'Story hinzufügen', story_caption: 'Bildunterschrift…', publish: 'Veröffentlichen',
            story_published: 'Story veröffentlicht', story_deleted: 'Story gelöscht', story_reply: 'Auf Story antworten…', story_label: '📷 Story', views: 'Aufrufe',
            stickers: 'Sticker', emoji: 'Emoji', recent: 'Zuletzt', sticker_msg: 'Sticker', poll_msg: '📊 Umfrage',
            attach_media: 'Foto oder Video', attach_file: 'Datei', attach_poll: 'Umfrage', attach_schedule: 'Planen', attach_ttl: 'Selbstlöschend', attach_reminder: 'Erinnerung',
            poll_new: 'Neue Umfrage', poll_question: 'Frage', poll_option: 'Option', poll_add_option: 'Option hinzufügen', poll_multi: 'Mehrfachauswahl', poll_create: 'Umfrage erstellen',
            poll_votes: 'Stimmen', poll_vote_one: 'Stimme', poll_retract: 'Stimme zurückziehen', poll_need: 'Frage und mindestens 2 Optionen eingeben',
            schedule_title: 'Nachricht planen', schedule_text: 'Nachrichtentext', schedule_when: 'Wann', schedule_in_hour: 'In 1 Stunde', schedule_tonight: 'Heute 20:00', schedule_tomorrow: 'Morgen 9:00',
            schedule_btn: 'Planen', schedule_done: 'Nachricht geplant', schedule_past: 'Wähle eine Zeit in der Zukunft', scheduled_count: 'geplant', scheduled_list: 'Geplante Nachrichten',
            schedule_note: 'Wird gesendet, wenn Sladkiygramm auf einem deiner Geräte geöffnet ist.', reminder_title: 'Erinnerung', reminder_prefix: '⏰ Erinnerung:',
            ttl_title: 'Selbstlöschende Nachrichten', ttl_off: 'Aus', ttl_1h: '1 Stunde', ttl_1d: '1 Tag', ttl_1w: '1 Woche', ttl_5m: '5 Minuten',
            ttl_set: 'hat selbstlöschende Nachrichten aktiviert:', ttl_disabled: 'hat selbstlöschende Nachrichten deaktiviert', ttl_note: 'Neue Nachrichten in diesem Chat werden nach der gewählten Zeit für alle gelöscht.',
            translating: 'Übersetze…', translation: 'Übersetzung', translate_fail: 'Übersetzung gerade nicht verfügbar', hide: 'Ausblenden',
            gc_title: 'Gruppenanruf', gc_join: 'Beitreten', gc_in_call: 'im Anruf', gc_started: 'hat einen Gruppenanruf gestartet', gc_leave: 'Verlassen', gc_waiting: 'Warte auf andere…', gc_busy: 'Beende zuerst den aktuellen Anruf', gc_full: 'Anruf ist voll (max. 8)',
            forward_title: 'Weiterleiten an…', forward_search: 'Chats suchen', forward_send: 'Senden', forward_done: 'Weitergeleitet', select_chat: 'Wähle mindestens einen Chat',
            now_playing: 'Sprachnachricht', send: 'Senden', cancel: 'Abbrechen'
        }
    };
    Object.keys(L).forEach(lang => { langData[lang] = Object.assign({}, L[lang], langData[lang] || {}); });
    const tr = k => t(k);
    const esc = escapeHtml;
    const DAY = 864e5;

    /* ---------------- small helpers ---------------- */
    function el(tag, cls, html) { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
    function timeAgo(ts) {
        const m = Math.max(0, Math.round((serverNow() - Number(ts)) / 60000));
        let v, u;
        if (m < 1) return currentLang === 'ru' ? 'только что' : (currentLang === 'de' ? 'gerade eben' : 'just now');
        if (m < 60) { v = m; u = currentLang === 'ru' ? 'мин' : 'min'; } else { v = Math.round(m / 60); u = currentLang === 'ru' ? 'ч' : (currentLang === 'de' ? 'Std' : 'h'); }
        try { return new Intl.RelativeTimeFormat(localeTag(), { numeric: 'auto', style: 'short' }).format(-v, m < 60 ? 'minute' : 'hour'); } catch (e) { return `${v} ${u}`; }
    }
    function isGroupId(id) { return !!id && id.startsWith('group_'); }
    function chatTitle(id) {
        if (isFavoritesChat(id)) return langData[currentLang].notes_title;
        const k = knownUsers[id] || {};
        return (isGroupId(id) ? k.name : k.nick) || id;
    }
    function lsGet(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
    function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
    function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
    function bufferMsg(key) { return chatMessageBuffer.find(m => m.key === key)?.msg || null; }
    function rerender(key) {
        const m = bufferMsg(key);
        if (m && document.getElementById(`msg-${key}`)) renderMsg(key, m, isGroupId(currentChatId), true, false);
    }
    function pushModalState() { history.pushState({ view: 'modal' }, '', ''); }
    // Lazily created modal with the app's own look
    function modal(id, title, bodyHtml, wide) {
        let m = document.getElementById(id);
        if (!m) {
            m = el('div', 'modal');
            m.id = id;
            m.innerHTML = `<div class="modal-content glass-panel sg-modal${wide ? ' sg-wide' : ''}"><span class="close-modal" onclick="closeModal('${id}', true)">&times;</span><h3 class="sg-modal-title"></h3><div class="sg-modal-body"></div></div>`;
            m.addEventListener('click', e => { if (e.target === m) closeModal(id, true); });
            document.body.appendChild(m);
        }
        m.querySelector('.sg-modal-title').textContent = title;
        m.querySelector('.sg-modal-body').innerHTML = bodyHtml;
        return m;
    }
    function showModal(m) { if (m.style.display !== 'flex') pushModalState(); openModal(m); }
    function haptic(ms = 8) { try { navigator.vibrate?.(ms); } catch (e) {} }
    SG.tr = tr;

    /* =========================================================
     * CHAT FOLDERS
     * ========================================================= */
    const FOLDERS = [
        { id: 'all', key: 'folder_all', test: () => true },
        { id: 'direct', key: 'folder_direct', test: k => k === 'direct' || k === 'favorites' },
        { id: 'groups', key: 'folder_groups', test: k => k === 'group' },
        { id: 'channels', key: 'folder_channels', test: k => k === 'channel' },
        { id: 'unread', key: 'folder_unread', test: (k, u) => u }
    ];
    let folder = lsGet('sg_folder', 'all');
    if (!FOLDERS.some(f => f.id === folder)) folder = 'all';
    let folderRaf = 0;

    function chatKind(id) {
        if (isFavoritesChat(id)) return 'favorites';
        if (!isGroupId(id)) return 'direct';
        return knownUsers[id]?.isChannel ? 'channel' : 'group';
    }
    function renderFolderTabs() {
        const bar = document.getElementById('folder-tabs');
        if (!bar) return;
        bar.innerHTML = FOLDERS.map(f => `<button class="folder-tab${f.id === folder ? ' active' : ''}" data-folder="${f.id}" role="tab"><span>${esc(tr(f.key))}</span><b class="folder-count"></b></button>`).join('') + '<span class="folder-ink"></span>';
        bar.querySelectorAll('.folder-tab').forEach(b => b.addEventListener('click', () => setFolder(b.dataset.folder)));
        requestAnimationFrame(moveInk);
        scheduleFolderRefresh();
    }
    function moveInk(instant) {
        const bar = document.getElementById('folder-tabs');
        const active = bar?.querySelector('.folder-tab.active');
        const ink = bar?.querySelector('.folder-ink');
        if (!active || !ink) return;
        if (instant === true) ink.style.transition = 'none';
        ink.style.width = active.offsetWidth + 'px';
        ink.style.transform = `translateX(${active.offsetLeft}px)`;
        if (instant === true) requestAnimationFrame(() => { ink.style.transition = ''; });
        const left = active.offsetLeft - (bar.clientWidth - active.offsetWidth) / 2;
        bar.scrollTo({ left, behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
    }
    function setFolder(id, dir) {
        if (id === folder) return;
        const oldIdx = FOLDERS.findIndex(f => f.id === folder);
        const newIdx = FOLDERS.findIndex(f => f.id === id);
        folder = id;
        lsSet('sg_folder', id);
        haptic(6);
        document.querySelectorAll('#folder-tabs .folder-tab').forEach(b => b.classList.toggle('active', b.dataset.folder === id));
        moveInk();
        const list = document.getElementById('chats-container');
        list.dataset.folder = id;
        updateFolderEmpty();
        if (!REDUCED_MOTION) {
            const s = (dir || (newIdx > oldIdx ? 1 : -1)) * 28;
            list.animate([{ transform: `translateX(${s}px)`, opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(0.2,0,0,1)' });
        }
    }
    function scheduleFolderRefresh() {
        if (folderRaf) return;
        folderRaf = requestAnimationFrame(() => { folderRaf = 0; refreshFolderCounts(); updateFolderEmpty(); });
    }
    function refreshFolderCounts() {
        const counts = {};
        FOLDERS.forEach(f => { counts[f.id] = 0; });
        Object.keys(chatMetaMap).forEach(id => {
            const c = chatMetaMap[id];
            if (!c || c.archived || c.muted) return;
            const unread = Number(c.unread) > 0;
            if (!unread) return;
            const k = chatKind(id);
            FOLDERS.forEach(f => { if (f.id !== 'all' && f.test(k, unread)) counts[f.id]++; });
        });
        document.querySelectorAll('#folder-tabs .folder-tab').forEach(b => {
            const n = counts[b.dataset.folder] || 0;
            const badge = b.querySelector('.folder-count');
            const txt = n ? String(n) : '';
            if (badge.textContent !== txt) badge.textContent = txt;
        });
    }
    function updateFolderEmpty() {
        const list = document.getElementById('chats-container');
        if (!list) return;
        const f = FOLDERS.find(x => x.id === folder);
        let visible = 0;
        list.querySelectorAll('.chat-item').forEach(item => {
            const show = f.test(item.dataset.kind, item.dataset.unread === '1');
            item.classList.toggle('folder-hidden', !show);
            if (show) visible++;
        });
        let empty = document.getElementById('folder-empty');
        if (!empty) { empty = el('div', 'folder-empty'); empty.id = 'folder-empty'; list.after(empty); }
        empty.textContent = tr('folder_empty');
        empty.classList.toggle('show', visible === 0 && list.children.length > 0);
    }
    function bindFolderSwipe() {
        const list = document.getElementById('chats-container');
        let sx = 0, sy = 0, tracking = false;
        list.addEventListener('touchstart', e => { if (e.touches.length !== 1) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = sx > 30; }, { passive: true });
        list.addEventListener('touchend', e => {
            if (!tracking) return;
            tracking = false;
            const t0 = e.changedTouches[0];
            const dx = t0.clientX - sx, dy = t0.clientY - sy;
            if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 2) return;
            const idx = FOLDERS.findIndex(f => f.id === folder);
            const next = FOLDERS[idx + (dx < 0 ? 1 : -1)];
            if (next) setFolder(next.id, dx < 0 ? 1 : -1);
        }, { passive: true });
    }
    SG.onChatItemUpdated = (itemEl, c) => {
        itemEl.dataset.kind = chatKind(c.id);
        itemEl.dataset.unread = Number(c.unread) > 0 ? '1' : '0';
        if (!isGroupId(c.id) && !isFavoritesChat(c.id)) ensureStorySub(c.id);
        scheduleFolderRefresh();
    };
    SG.onChatKindChanged = id => {
        const item = chatItemEls[id];
        if (item) item.dataset.kind = chatKind(id);
        scheduleFolderRefresh();
    };

    /* =========================================================
     * STORIES (24h)
     * ========================================================= */
    const storySubs = {};
    const stories = {}; // uid -> [{id, img, text, at}]
    let storySeen = lsGet('sg_story_seen', {});
    let storyRaf = 0;

    function ensureStorySub(uid) {
        if (storySubs[uid] || Object.keys(storySubs).length > 60) return;
        const ref = db.ref(`stories/${uid}`).orderByChild('at').startAt(serverNow() - DAY);
        const handler = snap => {
            const list = [];
            snap.forEach(c => { const v = c.val(); if (v && v.img && serverNow() - Number(v.at || 0) < DAY) list.push({ id: c.key, ...v }); });
            list.sort((a, b) => a.at - b.at);
            stories[uid] = list;
            scheduleStoriesRender();
        };
        ref.on('value', handler);
        storySubs[uid] = { ref, handler };
    }
    function scheduleStoriesRender() {
        if (storyRaf) return;
        storyRaf = requestAnimationFrame(() => { storyRaf = 0; renderStoriesBar(); });
    }
    function storyUnseen(uid) {
        const list = stories[uid] || [];
        return list.length && Number(storySeen[uid] || 0) < list[list.length - 1].at;
    }
    function renderStoriesBar() {
        const bar = document.getElementById('stories-bar');
        if (!bar) return;
        const mine = stories[myId] || [];
        const others = Object.keys(stories).filter(uid => uid !== myId && (stories[uid] || []).length)
            .sort((a, b) => (storyUnseen(b) - storyUnseen(a)) || (stories[b].slice(-1)[0].at - stories[a].slice(-1)[0].at));
        const item = (uid, label, ringClass, extra = '') => {
            const u = uid === myId ? { avatar: myAvatar, nick: myNick } : (knownUsers[uid] || {});
            const safe = safeUrl(u.avatar || '');
            return `<button class="story-item" data-uid="${esc(uid)}"><span class="story-ring ${ringClass}"><span class="story-avatar" style="${safe ? `background-image:url('${safe}')` : ''}">${safe ? '' : esc(initialOf(u.nick || uid))}</span>${extra}</span><span class="story-name">${esc(label)}</span></button>`;
        };
        let html = item(myId, tr('my_story'), mine.length ? (storyUnseen(myId) ? 'unseen' : 'seen') : 'none', mine.length ? '' : '<i class="fas fa-plus story-add"></i>');
        others.forEach(uid => { html += item(uid, (knownUsers[uid]?.nick || uid).replace(/^\$/, ''), storyUnseen(uid) ? 'unseen' : 'seen'); });
        bar.innerHTML = html;
        bar.classList.toggle('has-stories', others.length > 0 || mine.length > 0);
        bar.querySelectorAll('.story-item').forEach(b => {
            const uid = b.dataset.uid;
            b.addEventListener('click', () => {
                if (uid === myId && !(stories[myId] || []).length) pickStory();
                else openStoryViewer(uid);
            });
            if (uid === myId) {
                let tmr;
                b.addEventListener('contextmenu', e => { e.preventDefault(); pickStory(); });
                b.addEventListener('touchstart', () => { tmr = setTimeout(() => { haptic(12); pickStory(); }, 550); }, { passive: true });
                b.addEventListener('touchend', () => clearTimeout(tmr));
                b.addEventListener('touchmove', () => clearTimeout(tmr), { passive: true });
            }
        });
    }
    function pickStory() {
        let inp = document.getElementById('sg-story-input');
        if (!inp) {
            inp = el('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.hidden = true; inp.id = 'sg-story-input';
            inp.addEventListener('change', () => {
                const f = inp.files?.[0]; inp.value = '';
                if (!f) return;
                downscaleImageFile(f, 1080, 0.8).then(img => { if (img) composeStory(img); });
            });
            document.body.appendChild(inp);
        }
        inp.click();
    }
    function composeStory(img) {
        const m = modal('sg-story-compose', tr('add_story'), `
            <div class="story-compose-preview" style="background-image:url('${img}')"></div>
            <input id="sg-story-text" maxlength="140" placeholder="${esc(tr('story_caption'))}">
            <button class="btn" id="sg-story-publish">${esc(tr('publish'))}</button>`);
        m.querySelector('#sg-story-publish').onclick = () => {
            const text = m.querySelector('#sg-story-text').value.trim().slice(0, 140);
            db.ref(`stories/${myId}`).push({ img, text, at: firebase.database.ServerValue.TIMESTAMP, nick: myNick });
            closeModal(m, true);
            showToast(tr('story_published'));
        };
        showModal(m);
    }
    function cleanupOwnStories() {
        db.ref(`stories/${myId}`).orderByChild('at').endAt(serverNow() - DAY).once('value', s => {
            const upd = {};
            s.forEach(c => { upd[c.key] = null; });
            if (Object.keys(upd).length) db.ref(`stories/${myId}`).update(upd);
        });
    }

    /* story viewer */
    const SV = { uid: null, idx: 0, timer: 0, start: 0, elapsed: 0, paused: false, dur: 5500, raf: 0 };
    function storyQueue() {
        const others = Object.keys(stories).filter(uid => uid !== myId && (stories[uid] || []).length)
            .sort((a, b) => (storyUnseen(b) - storyUnseen(a)) || (stories[b].slice(-1)[0].at - stories[a].slice(-1)[0].at));
        return (stories[myId] || []).length ? [myId, ...others] : others;
    }
    function ensureViewer() {
        let v = document.getElementById('story-viewer');
        if (v) return v;
        v = el('div', 'story-viewer');
        v.id = 'story-viewer';
        v.innerHTML = `
            <div class="sv-stage">
                <div class="sv-bars"></div>
                <div class="sv-head"><span class="sv-avatar"></span><div class="sv-meta"><b class="sv-name"></b><small class="sv-time"></small></div>
                    <button class="sv-btn sv-del" title="Delete"><i class="fas fa-trash"></i></button><button class="sv-btn sv-close"><i class="fas fa-xmark"></i></button></div>
                <img class="sv-img" alt="">
                <div class="sv-caption"></div>
                <div class="sv-tap sv-prev"></div><div class="sv-tap sv-next"></div>
                <div class="sv-foot"><span class="sv-views"></span><input class="sv-reply" maxlength="300"><button class="sv-btn sv-send"><i class="fas fa-paper-plane"></i></button></div>
            </div>`;
        document.body.appendChild(v);
        const stage = v.querySelector('.sv-stage');
        v.querySelector('.sv-close').onclick = () => closeStoryViewer(true);
        v.querySelector('.sv-prev').onclick = () => stepStory(-1);
        v.querySelector('.sv-next').onclick = () => stepStory(1);
        v.querySelector('.sv-del').onclick = () => {
            const s = (stories[SV.uid] || [])[SV.idx];
            if (!s || SV.uid !== myId) return;
            db.ref(`stories/${myId}/${s.id}`).remove();
            showToast(tr('story_deleted'));
            closeStoryViewer(true);
        };
        const reply = v.querySelector('.sv-reply');
        reply.addEventListener('focus', () => pauseStory(true));
        reply.addEventListener('blur', () => pauseStory(false));
        reply.addEventListener('keydown', e => { if (e.key === 'Enter') sendStoryReply(); });
        v.querySelector('.sv-send').onclick = sendStoryReply;
        // hold to pause, swipe down to close
        let sy = 0, dy = 0, down = false;
        stage.addEventListener('pointerdown', e => { if (e.target.closest('.sv-foot, .sv-head')) return; down = true; sy = e.clientY; dy = 0; pauseStory(true); });
        stage.addEventListener('pointermove', e => {
            if (!down) return;
            dy = Math.max(0, e.clientY - sy);
            if (dy > 4) { stage.style.transition = 'none'; stage.style.transform = `translateY(${dy}px) scale(${1 - dy / 2000})`; v.style.setProperty('--sv-fade', String(1 - Math.min(dy / 400, 0.7))); }
        });
        const up = () => {
            if (!down) return;
            down = false;
            stage.style.transition = '';
            if (dy > 120) { closeStoryViewer(true); return; }
            stage.style.transform = '';
            v.style.setProperty('--sv-fade', '1');
            pauseStory(false);
            if (dy > 6) { // swallow the click that follows a drag
                const block = ev => { ev.stopPropagation(); ev.preventDefault(); };
                stage.addEventListener('click', block, { capture: true, once: true });
            }
        };
        stage.addEventListener('pointerup', up);
        stage.addEventListener('pointercancel', up);
        return v;
    }
    function openStoryViewer(uid) {
        if (!(stories[uid] || []).length) return;
        const v = ensureViewer();
        SV.uid = uid;
        const list = stories[uid];
        const seenAt = Number(storySeen[uid] || 0);
        SV.idx = Math.max(0, list.findIndex(s => s.at > seenAt));
        if (SV.idx >= list.length || list.findIndex(s => s.at > seenAt) === -1) SV.idx = 0;
        history.pushState({ view: 'modal' }, '', '');
        v.classList.add('open');
        v.style.setProperty('--sv-fade', '1');
        showStory();
    }
    function closeStoryViewer(popHistory) {
        const v = document.getElementById('story-viewer');
        if (!v || !v.classList.contains('open')) return false;
        clearTimeout(SV.timer); cancelAnimationFrame(SV.raf);
        v.classList.remove('open');
        v.querySelector('.sv-stage').style.transform = '';
        v.querySelector('.sv-reply').blur();
        SV.uid = null;
        renderStoriesBar();
        if (popHistory && history.state?.view === 'modal') { suppressNextPop = true; history.back(); }
        return true;
    }
    function showStory() {
        const v = ensureViewer();
        const list = stories[SV.uid] || [];
        const s = list[SV.idx];
        if (!s) { closeStoryViewer(true); return; }
        const u = SV.uid === myId ? { nick: myNick, avatar: myAvatar } : (knownUsers[SV.uid] || {});
        applyAvatar(v.querySelector('.sv-avatar'), u.avatar, u.nick || SV.uid);
        v.querySelector('.sv-name').textContent = u.nick || SV.uid;
        v.querySelector('.sv-time').textContent = timeAgo(s.at);
        const img = v.querySelector('.sv-img');
        img.src = safeUrl(s.img);
        if (!REDUCED_MOTION) img.animate([{ opacity: 0, transform: 'scale(1.04)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'ease-out' });
        v.querySelector('.sv-caption').textContent = s.text || '';
        v.querySelector('.sv-caption').style.display = s.text ? '' : 'none';
        const own = SV.uid === myId;
        v.querySelector('.sv-del').style.display = own ? '' : 'none';
        v.querySelector('.sv-reply').style.display = own ? 'none' : '';
        v.querySelector('.sv-send').style.display = own ? 'none' : '';
        v.querySelector('.sv-reply').placeholder = tr('story_reply');
        const views = v.querySelector('.sv-views');
        views.textContent = '';
        if (own) db.ref(`storyViews/${myId}/${s.id}`).once('value', vs => { if (SV.uid === myId) views.innerHTML = `<i class="fas fa-eye"></i> ${vs.numChildren()}`; });
        else db.ref(`storyViews/${SV.uid}/${s.id}/${myId}`).set(true);
        v.querySelector('.sv-bars').innerHTML = list.map((_, i) => `<span class="sv-bar${i < SV.idx ? ' done' : ''}"><i></i></span>`).join('');
        if (s.at > Number(storySeen[SV.uid] || 0)) { storySeen[SV.uid] = s.at; lsSet('sg_story_seen', storySeen); }
        SV.elapsed = 0; SV.paused = false;
        runStoryTimer();
    }
    function runStoryTimer() {
        clearTimeout(SV.timer); cancelAnimationFrame(SV.raf);
        SV.start = performance.now();
        const bar = document.querySelector(`#story-viewer .sv-bar:nth-child(${SV.idx + 1}) i`);
        const tick = () => {
            if (SV.paused || !SV.uid) return;
            const p = Math.min(1, (SV.elapsed + performance.now() - SV.start) / SV.dur);
            if (bar) bar.style.transform = `scaleX(${p})`;
            if (p >= 1) { stepStory(1); return; }
            SV.raf = requestAnimationFrame(tick);
        };
        SV.raf = requestAnimationFrame(tick);
    }
    function pauseStory(p) {
        if (!SV.uid || SV.paused === p) return;
        if (p) { SV.elapsed += performance.now() - SV.start; SV.paused = true; cancelAnimationFrame(SV.raf); }
        else { SV.paused = false; runStoryTimer(); }
    }
    function stepStory(d) {
        const list = stories[SV.uid] || [];
        const next = SV.idx + d;
        if (next >= 0 && next < list.length) { SV.idx = next; showStory(); return; }
        const q = storyQueue();
        const qi = q.indexOf(SV.uid) + (d > 0 ? 1 : -1);
        if (d > 0 && qi < q.length && q[qi]) { SV.uid = q[qi]; SV.idx = 0; transitionStoryUser(1); return; }
        if (d < 0 && qi >= 0 && q[qi]) { SV.uid = q[qi]; SV.idx = 0; transitionStoryUser(-1); return; }
        if (d < 0) { SV.idx = 0; showStory(); return; }
        closeStoryViewer(true);
    }
    function transitionStoryUser(dir) {
        const stage = document.querySelector('#story-viewer .sv-stage');
        if (!REDUCED_MOTION && stage) stage.animate([{ transform: `perspective(900px) rotateY(${dir * 35}deg) translateX(${dir * 30}%)`, opacity: 0.3 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(0.2,0,0,1)' });
        showStory();
    }
    function sendStoryReply() {
        const v = ensureViewer();
        const input = v.querySelector('.sv-reply');
        const text = input.value.trim();
        if (!text || !SV.uid || SV.uid === myId) return;
        sendPayload({ type: 'text', text, storyReply: { nick: knownUsers[SV.uid]?.nick || SV.uid } }, SV.uid);
        input.value = '';
        input.blur();
        showToast('✓');
    }
    SG.openStoryViewer = openStoryViewer;
    SG.pickStory = pickStory;

    /* =========================================================
     * STICKERS & EMOJI PANEL
     * ========================================================= */
    const STICKERS = [
        ['🍭', 'spin'], ['🍬', 'wobble'], ['🍫', 'bounce'], ['🧁', 'jelly'], ['🍩', 'spin'], ['🍪', 'bounce'],
        ['🎂', 'jelly'], ['🍓', 'beat'], ['🍦', 'wobble'], ['🍯', 'bounce'], ['🍰', 'jelly'], ['🥞', 'bounce'],
        ['😻', 'beat'], ['🐱', 'wobble'], ['🐶', 'bounce'], ['🦄', 'float'], ['🐼', 'jelly'], ['🐸', 'bounce'],
        ['❤️', 'beat'], ['🔥', 'flicker'], ['✨', 'twinkle'], ['🎉', 'pop'], ['👋', 'wave'], ['👍', 'pop'],
        ['😂', 'shake'], ['🥰', 'beat'], ['😎', 'float'], ['🤯', 'pop'], ['😭', 'shake'], ['🥳', 'jelly'],
        ['🙏', 'pop'], ['💯', 'beat'], ['🌈', 'float'], ['⭐', 'twinkle'], ['🚀', 'fly'], ['💤', 'float']
    ];
    const EMOJI = '😀😃😄😁😆😅😂🤣🥲😊😇🙂😉😌😍🥰😘😋😛😜🤪🤨🧐🤓😎🥸🤩🥳😏😒😞😔😟😕🙁😣😖😫😩🥺😢😭😤😠😡🤬🤯😳🥵🥶😱😨😰😥😓🤗🤔🫡🤭🫢🤫🤥😶😐😑😬🙄😯😦😧😮😲🥱😴🤤😪😵🤐🥴🤢🤮🤧😷🤒🤕🤑🤠😈👿👻💀☠️👽🤖🎃😺😸😹😻😼😽🙀😿😾👋🤚🖐✋🖖👌🤌🤏✌️🤞🫰🤟🤘🤙👈👉👆👇☝️👍👎✊👊🤛🤜👏🙌🫶👐🤲🤝🙏💪❤️🧡💛💚💙💜🖤🤍🤎💔❣️💕💞💓💗💖💘💝🔥✨⭐🌟💫🎉🎊🎁🍬🍭🍫🍩🍪🎂🍰🧁🍓🍒🍑🍉🍕🍔🍟☕🍵🧋🌹🌸🌼🌈☀️🌙⚡❄️💯✅❌⚠️💤';
    const EMOJI_LIST = Array.from(new Intl.Segmenter ? new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(EMOJI) : EMOJI).map(x => x.segment || x).filter(x => x.trim());
    let stickerTab = 'stickers';

    function ensureStickerPanel() {
        let p = document.getElementById('sticker-panel');
        if (p) return p;
        p = el('div', 'sticker-panel glass-panel');
        p.id = 'sticker-panel';
        p.innerHTML = `<div class="sp-tabs"><button data-tab="stickers"></button><button data-tab="emoji"></button></div><div class="sp-body"></div>`;
        p.querySelectorAll('.sp-tabs button').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); stickerTab = b.dataset.tab; fillStickerPanel(); }));
        p.addEventListener('click', e => e.stopPropagation());
        const stack = document.querySelector('.chat-input-bar');
        stack.parentNode.insertBefore(p, stack);
        return p;
    }
    function fillStickerPanel() {
        const p = ensureStickerPanel();
        p.querySelector('[data-tab=stickers]').textContent = tr('stickers');
        p.querySelector('[data-tab=emoji]').textContent = tr('emoji');
        p.querySelectorAll('.sp-tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === stickerTab));
        const body = p.querySelector('.sp-body');
        const recent = lsGet('sg_recent_emoji', []);
        if (stickerTab === 'stickers') {
            body.className = 'sp-body sp-stickers';
            body.innerHTML = STICKERS.map(([e, a], i) => `<button class="sp-sticker st-${a}" data-i="${i}">${e}</button>`).join('');
            body.querySelectorAll('.sp-sticker').forEach(b => b.addEventListener('click', () => {
                const [e, a] = STICKERS[+b.dataset.i];
                if (!canInteractWithCurrentChat()) return;
                sendPayload({ type: 'sticker', sticker: e, anim: a, text: '' });
                haptic(10);
                closeStickerPanel();
            }));
        } else {
            body.className = 'sp-body sp-emoji';
            const row = list => list.map(e => `<button class="sp-emoji">${e}</button>`).join('');
            body.innerHTML = (recent.length ? `<div class="sp-label">${esc(tr('recent'))}</div>${row(recent)}<div class="sp-label">${esc(tr('emoji'))}</div>` : '') + row(EMOJI_LIST);
            body.querySelectorAll('.sp-emoji').forEach(b => b.addEventListener('click', () => insertEmoji(b.textContent)));
        }
    }
    function insertEmoji(e) {
        const input = document.getElementById('msg-input');
        const s = input.selectionStart ?? input.value.length, en = input.selectionEnd ?? input.value.length;
        input.value = input.value.slice(0, s) + e + input.value.slice(en);
        const pos = s + e.length;
        try { input.setSelectionRange(pos, pos); } catch (err) {}
        input.dispatchEvent(new Event('input', { bubbles: true }));
        updateSendButtonState();
        const recent = lsGet('sg_recent_emoji', []).filter(x => x !== e);
        recent.unshift(e);
        lsSet('sg_recent_emoji', recent.slice(0, 16));
    }
    function closeStickerPanel() {
        const p = document.getElementById('sticker-panel');
        if (!p || !p.classList.contains('open')) return false;
        p.classList.remove('open');
        document.getElementById('sticker-btn')?.classList.remove('active');
        return true;
    }
    SG.toggleStickerPanel = ev => {
        ev?.stopPropagation?.();
        const p = ensureStickerPanel();
        if (p.classList.contains('open')) { closeStickerPanel(); return; }
        closeAttachSheet();
        fillStickerPanel();
        p.classList.add('open');
        document.getElementById('sticker-btn')?.classList.add('active');
    };

    /* =========================================================
     * ATTACH SHEET
     * ========================================================= */
    function ensureAttachSheet() {
        let s = document.getElementById('attach-sheet');
        if (s) return s;
        s = el('div', 'attach-sheet glass-panel');
        s.id = 'attach-sheet';
        s.addEventListener('click', e => e.stopPropagation());
        const stack = document.querySelector('.chat-input-bar');
        stack.parentNode.insertBefore(s, stack);
        return s;
    }
    function closeAttachSheet() {
        const s = document.getElementById('attach-sheet');
        if (!s || !s.classList.contains('open')) return false;
        s.classList.remove('open');
        return true;
    }
    SG.openAttachSheet = () => {
        if (!canInteractWithCurrentChat()) return;
        const s = ensureAttachSheet();
        if (s.classList.contains('open')) { closeAttachSheet(); return; }
        closeStickerPanel();
        const fav = isFavoritesChat(currentChatId);
        const isAdminOrDirect = !isGroupId(currentChatId) || isGroupAdmin(currentGroupData, myId);
        const items = [
            ['media', 'fa-image', 'attach_media', '#4facfe'],
            ['file', 'fa-file-lines', 'attach_file', '#7c5cff'],
            ['poll', 'fa-square-poll-horizontal', 'attach_poll', '#ffb020'],
            [fav ? 'reminder' : 'schedule', fav ? 'fa-bell' : 'fa-clock', fav ? 'attach_reminder' : 'attach_schedule', '#22c55e']
        ];
        if (!fav && isAdminOrDirect) items.push(['ttl', 'fa-stopwatch', 'attach_ttl', '#ff5e7a']);
        s.innerHTML = items.map(([id, icon, key, color], i) => `<button class="as-item" data-act="${id}" style="--c:${color};--i:${i}"><span class="as-icon"><i class="fas ${icon}"></i></span><span>${esc(tr(key))}</span></button>`).join('');
        s.querySelectorAll('.as-item').forEach(b => b.addEventListener('click', () => {
            closeAttachSheet();
            const act = b.dataset.act;
            const inp = document.getElementById('media-input');
            if (act === 'media') { inp.accept = 'image/*,video/*'; inp.click(); setTimeout(() => { inp.accept = 'image/*,video/*,.pdf,.doc,.docx,.txt,.zip,.rar,.7z,.apk'; }, 1000); }
            else if (act === 'file') { inp.accept = '*/*'; inp.click(); setTimeout(() => { inp.accept = 'image/*,video/*,.pdf,.doc,.docx,.txt,.zip,.rar,.7z,.apk'; }, 1000); }
            else if (act === 'poll') openPollComposer();
            else if (act === 'schedule' || act === 'reminder') openScheduler();
            else if (act === 'ttl') openTtlPicker();
        }));
        s.classList.add('open');
    };
    document.addEventListener('click', e => {
        if (e.target.closest('#sticker-panel, #sticker-btn, #attach-sheet, .attach-btn')) return;
        closeStickerPanel(); closeAttachSheet();
    });

    /* =========================================================
     * POLLS
     * ========================================================= */
    function openPollComposer() {
        const m = modal('sg-poll-modal', tr('poll_new'), `
            <input id="sg-poll-q" maxlength="200" placeholder="${esc(tr('poll_question'))}">
            <div id="sg-poll-opts"></div>
            <button class="glass-cta-btn" id="sg-poll-add"><i class="fas fa-plus"></i> ${esc(tr('poll_add_option'))}</button>
            <label class="sg-check"><input type="checkbox" id="sg-poll-multi"> <span>${esc(tr('poll_multi'))}</span></label>
            <button class="btn" id="sg-poll-send">${esc(tr('poll_create'))}</button>`);
        const wrap = m.querySelector('#sg-poll-opts');
        const addOpt = () => {
            if (wrap.children.length >= 10) return;
            const i = el('input', 'sg-poll-opt');
            i.maxLength = 100;
            i.placeholder = `${tr('poll_option')} ${wrap.children.length + 1}`;
            wrap.appendChild(i);
            if (!REDUCED_MOTION) i.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 200 });
            return i;
        };
        addOpt(); addOpt();
        wrap.addEventListener('input', e => { if (e.target === wrap.lastElementChild && e.target.value && wrap.children.length < 10) addOpt(); });
        m.querySelector('#sg-poll-add').onclick = () => addOpt()?.focus();
        m.querySelector('#sg-poll-send').onclick = () => {
            const q = m.querySelector('#sg-poll-q').value.trim();
            const opts = [...wrap.querySelectorAll('input')].map(i => i.value.trim()).filter(Boolean);
            if (!q || opts.length < 2) { showToast(tr('poll_need')); return; }
            sendPayload({ type: 'poll', text: q, poll: { q, opts, multi: m.querySelector('#sg-poll-multi').checked } });
            closeModal(m, true);
        };
        showModal(m);
        setTimeout(() => m.querySelector('#sg-poll-q').focus(), 150);
    }
    const pollPrev = {};
    function renderPoll(key, msg) {
        const poll = msg.poll || {};
        const opts = Array.isArray(poll.opts) ? poll.opts : Object.values(poll.opts || {});
        const votes = msg.votes || {};
        const voters = new Set();
        const counts = opts.map((_, i) => { const v = votes[i] || {}; Object.keys(v).forEach(u => voters.add(u)); return Object.keys(v).length; });
        const total = voters.size;
        const mine = opts.map((_, i) => !!(votes[i] || {})[myId]);
        const voted = mine.some(Boolean);
        const max = Math.max(1, ...counts);
        const rows = opts.map((o, i) => {
            const pct = total ? Math.round(counts[i] * 100 / total) : 0;
            return `<button class="poll-opt${voted ? ' voted' : ''}${mine[i] ? ' mine' : ''}${counts[i] === max && voted && counts[i] ? ' lead' : ''}" data-i="${i}" onclick="SG.vote(event,'${key}',${i})">
                <span class="poll-check">${mine[i] ? '<i class="fas fa-check"></i>' : ''}</span>
                <span class="poll-text">${esc(o)}</span>
                <span class="poll-pct">${voted ? pct + '%' : ''}</span>
                <span class="poll-bar" style="--w:${voted ? pct : 0}%"></span></button>`;
        }).join('');
        const n = total;
        const word = n === 1 ? tr('poll_vote_one') : tr('poll_votes');
        setTimeout(() => animatePoll(key), 0);
        return `<div class="poll"><div class="poll-q">${esc(poll.q || msg.text || '')}</div><div class="poll-kind">${esc(poll.multi ? tr('poll_multi') : tr('poll_msg').replace('📊 ', ''))}</div>${rows}
            <div class="poll-foot"><span>${n} ${esc(word)}</span>${voted ? `<button class="poll-retract" onclick="SG.retractVote(event,'${key}')">${esc(tr('poll_retract'))}</button>` : ''}</div></div>`;
    }
    function animatePoll(key) {
        const node = document.getElementById(`msg-${key}`);
        if (!node) return;
        const prev = pollPrev[key] || [];
        const now = [];
        node.querySelectorAll('.poll-bar').forEach((b, i) => {
            const w = parseFloat(b.style.getPropertyValue('--w')) || 0;
            now.push(w);
            if (!REDUCED_MOTION && prev[i] !== w) b.animate([{ width: (prev[i] || 0) + '%' }, { width: w + '%' }], { duration: 520, easing: 'cubic-bezier(0.2,0,0,1)' });
        });
        pollPrev[key] = now;
    }
    SG.vote = (ev, key, i) => {
        ev.stopPropagation();
        const msg = bufferMsg(key);
        if (!msg || !canInteractWithCurrentChat()) return;
        const base = `messages/${getMessagePath(currentChatId)}/${key}/votes`;
        const votes = msg.votes || {};
        const upd = {};
        if (msg.poll?.multi) upd[`${i}/${myId}`] = (votes[i] || {})[myId] ? null : true;
        else {
            if ((votes[i] || {})[myId]) return;
            Object.keys(votes).forEach(k => { if ((votes[k] || {})[myId]) upd[`${k}/${myId}`] = null; });
            upd[`${i}/${myId}`] = true;
        }
        haptic(10);
        db.ref(base).update(upd);
    };
    SG.retractVote = (ev, key) => {
        ev.stopPropagation();
        const msg = bufferMsg(key);
        if (!msg) return;
        const upd = {};
        Object.keys(msg.votes || {}).forEach(k => { if ((msg.votes[k] || {})[myId]) upd[`${k}/${myId}`] = null; });
        if (Object.keys(upd).length) db.ref(`messages/${getMessagePath(currentChatId)}/${key}/votes`).update(upd);
    };

    /* =========================================================
     * FORWARDING
     * ========================================================= */
    let forwardKey = null;
    SG.openForward = () => {
        const key = document.getElementById('msg-menu').getAttribute('data-msg-id') || selectedMsgId;
        hideAllMenus();
        const msg = bufferMsg(key);
        if (!msg) return;
        forwardKey = key;
        const m = modal('sg-forward-modal', tr('forward_title'), `
            <input id="sg-fwd-search" placeholder="${esc(tr('forward_search'))}">
            <div id="sg-fwd-list" class="sg-fwd-list"></div>
            <button class="btn" id="sg-fwd-send" disabled>${esc(tr('forward_send'))}</button>`);
        const selected = new Set();
        const list = m.querySelector('#sg-fwd-list');
        const ids = Object.keys(chatMetaMap).filter(id => !chatMetaMap[id]?.blockedByMe)
            .sort((a, b) => (isFavoritesChat(b) - isFavoritesChat(a)) || (Number(chatMetaMap[b]?.timestamp || 0) - Number(chatMetaMap[a]?.timestamp || 0)));
        const draw = () => {
            const q = m.querySelector('#sg-fwd-search').value.trim().toLowerCase();
            list.innerHTML = '';
            ids.filter(id => !q || chatTitle(id).toLowerCase().includes(q)).forEach(id => {
                const row = el('div', 'user-check-item' + (selected.has(id) ? ' selected' : ''));
                const k = knownUsers[id] || {};
                const av = el('div', 'check-avatar');
                if (isFavoritesChat(id)) av.innerHTML = '<i class="fas fa-bookmark"></i>';
                else applyAvatar(av, k.avatar, chatTitle(id), isGroupId(id) ? 'fa-users' : '');
                row.innerHTML = `<div class="selection-box"><i class="fas fa-check"></i></div>`;
                row.appendChild(av);
                row.appendChild(el('div', 'member-main', `<span class="member-title">${esc(chatTitle(id))}</span>`));
                row.onclick = () => {
                    if (selected.has(id)) selected.delete(id); else selected.add(id);
                    row.classList.toggle('selected', selected.has(id));
                    m.querySelector('#sg-fwd-send').disabled = !selected.size;
                    haptic(6);
                };
                list.appendChild(row);
            });
        };
        m.querySelector('#sg-fwd-search').addEventListener('input', draw);
        m.querySelector('#sg-fwd-send').onclick = () => {
            if (!selected.size) { showToast(tr('select_chat')); return; }
            const src = bufferMsg(forwardKey) || msg;
            selected.forEach(id => sendPayload(buildForward(src), id));
            closeModal(m, true);
            showToast('✓ ' + tr('forward_done'));
        };
        draw();
        showModal(m);
    };
    function buildForward(src) {
        const d = { type: src.type || 'text', text: decryptMessageText(src.text || ''), forwardedFrom: { nick: src.forwardedFrom?.nick || src.fromNick || src.from || '', from: src.forwardedFrom?.from || src.from || '' } };
        if (src.type === 'media') d.media = Array.isArray(src.media) ? src.media : Object.values(src.media || {});
        if (src.type === 'voice') { d.voiceData = src.voiceData; d.voiceDuration = src.voiceDuration; d.wave = src.wave || null; }
        if (src.type === 'gift') { d.giftIcon = src.giftIcon; d.giftLabel = src.giftLabel; d.giftType = src.giftType; }
        if (src.type === 'sticker') { d.sticker = src.sticker; d.anim = src.anim; }
        if (src.type === 'poll') d.poll = src.poll;
        return d;
    }
    SG.forwardHeader = msg => `<div class="msg-forwarded"><i class="fas fa-share"></i> ${esc(tr('forwarded_from'))} <b>${esc(msg.forwardedFrom.nick || '')}</b></div>`;

    /* =========================================================
     * VOICE PLAYER (waveform, speed, mini player, auto-next)
     * ========================================================= */
    const VP = { audio: new Audio(), key: null, chat: null, src: {}, raf: 0, speed: lsGet('sg_voice_speed', 1) };
    VP.audio.preload = 'auto';
    function waveFor(key, msg) {
        let w = Array.isArray(msg.wave) ? msg.wave : (msg.wave ? Object.values(msg.wave) : null);
        if (!w || !w.length) {
            let h = hashStr(key);
            w = Array.from({ length: 40 }, (_, i) => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; return 6 + (h % 20) + Math.round(5 * Math.sin(i / 3)); });
        }
        const max = Math.max(1, ...w);
        return w.slice(0, 48).map(v => Math.max(0.12, Math.min(1, v / max)));
    }
    function fmtDur(sec) { sec = Math.max(0, Math.round(sec)); return `${Math.floor(sec / 60)}:${pad2(sec % 60)}`; }
    function renderVoice(key, msg) {
        VP.src[key] = safeUrl(msg.voiceData || '');
        const bars = waveFor(key, msg).map(v => `<i style="height:${Math.round(v * 100)}%"></i>`).join('');
        const dur = (msg.voiceDuration || 0) / 1000;
        const playing = VP.key === key && !VP.audio.paused;
        const p = VP.key === key && VP.audio.duration ? (VP.audio.currentTime / VP.audio.duration) * 100 : 0;
        return `<div class="vp${playing ? ' playing' : ''}" data-vkey="${key}" style="--p:${p}%">
            <button class="vp-btn" onclick="SG.voiceToggle(event,'${key}')"><i class="fas ${playing ? 'fa-pause' : 'fa-play'}"></i></button>
            <div class="vp-main"><div class="vp-wave" onclick="SG.voiceSeek(event,'${key}')"><div class="vp-bars">${bars}</div><div class="vp-bars vp-fill">${bars}</div></div>
            <div class="vp-info"><span class="vp-time">${fmtDur(dur)}</span><button class="vp-speed" onclick="SG.voiceSpeed(event)">${VP.speed}x</button></div></div></div>`;
    }
    function vpNodes(key) { return document.querySelectorAll(`.vp[data-vkey="${key}"]`); }
    function syncVoiceUI() {
        const a = VP.audio;
        const p = a.duration ? (a.currentTime / a.duration) * 100 : 0;
        vpNodes(VP.key).forEach(n => {
            n.style.setProperty('--p', p + '%');
            n.classList.toggle('playing', !a.paused);
            const ic = n.querySelector('.vp-btn i');
            ic.className = `fas ${a.paused ? 'fa-play' : 'fa-pause'}`;
            n.querySelector('.vp-time').textContent = fmtDur(a.paused && !a.currentTime ? (a.duration || 0) : a.currentTime);
        });
        const mp = document.getElementById('sg-mini-player');
        if (mp) {
            mp.style.setProperty('--p', p + '%');
            mp.querySelector('.mp-play i').className = `fas ${a.paused ? 'fa-play' : 'fa-pause'}`;
            mp.querySelector('.mp-time').textContent = fmtDur(a.currentTime);
        }
    }
    function loop() { syncVoiceUI(); if (!VP.audio.paused) VP.raf = requestAnimationFrame(loop); }
    function playKey(key) {
        const src = VP.src[key];
        if (!src) return;
        if (VP.key && VP.key !== key) { const old = VP.key; VP.key = key; vpNodes(old).forEach(n => { n.classList.remove('playing'); n.style.setProperty('--p', '0%'); n.querySelector('.vp-btn i').className = 'fas fa-play'; }); }
        if (VP.audio.src !== src) VP.audio.src = src;
        VP.key = key;
        VP.chat = currentChatId;
        VP.audio.playbackRate = VP.speed;
        VP.audio.play().then(() => { cancelAnimationFrame(VP.raf); loop(); showMiniPlayer(); }).catch(() => {});
    }
    VP.audio.addEventListener('pause', syncVoiceUI);
    VP.audio.addEventListener('ended', () => {
        syncVoiceUI();
        // Auto-play the next voice message in the same chat (Telegram-style)
        if (VP.chat === currentChatId) {
            const idx = chatMessageBuffer.findIndex(m => m.key === VP.key);
            const next = chatMessageBuffer.slice(idx + 1).find(m => m.msg?.type === 'voice');
            if (idx !== -1 && next && VP.src[next.key]) { playKey(next.key); return; }
        }
        VP.audio.currentTime = 0;
        hideMiniPlayer();
        syncVoiceUI();
    });
    SG.voiceToggle = (ev, key) => {
        ev.stopPropagation();
        if (VP.key === key && !VP.audio.paused) { VP.audio.pause(); return; }
        if (VP.key === key && VP.audio.src) { VP.audio.play().then(() => { loop(); showMiniPlayer(); }).catch(() => {}); return; }
        playKey(key);
    };
    SG.voiceSeek = (ev, key) => {
        ev.stopPropagation();
        const r = ev.currentTarget.getBoundingClientRect();
        const frac = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
        if (VP.key !== key) { playKey(key); VP.audio.addEventListener('loadedmetadata', () => { VP.audio.currentTime = frac * VP.audio.duration; }, { once: true }); return; }
        if (VP.audio.duration) VP.audio.currentTime = frac * VP.audio.duration;
        syncVoiceUI();
    };
    SG.voiceSpeed = ev => {
        ev.stopPropagation();
        VP.speed = VP.speed === 1 ? 1.5 : (VP.speed === 1.5 ? 2 : 1);
        lsSet('sg_voice_speed', VP.speed);
        VP.audio.playbackRate = VP.speed;
        document.querySelectorAll('.vp-speed, .mp-speed').forEach(b => { b.textContent = VP.speed + 'x'; });
    };
    function showMiniPlayer() {
        let mp = document.getElementById('sg-mini-player');
        if (!mp) {
            mp = el('div', 'sg-mini-player glass-panel');
            mp.id = 'sg-mini-player';
            mp.innerHTML = `<button class="mp-play"><i class="fas fa-pause"></i></button><div class="mp-info"><b class="mp-title"></b><small class="mp-time">0:00</small></div><button class="mp-speed"></button><button class="mp-close"><i class="fas fa-xmark"></i></button><span class="mp-progress"></span>`;
            mp.querySelector('.mp-play').onclick = e => SG.voiceToggle(e, VP.key);
            mp.querySelector('.mp-speed').onclick = SG.voiceSpeed;
            mp.querySelector('.mp-close').onclick = e => { e.stopPropagation(); VP.audio.pause(); VP.audio.currentTime = 0; syncVoiceUI(); hideMiniPlayer(); };
            mp.querySelector('.mp-info').onclick = () => { if (VP.chat && VP.chat !== currentChatId) openChat(VP.chat); };
            document.body.appendChild(mp);
        }
        const m = chatMessageBuffer.find(x => x.key === VP.key)?.msg;
        mp.querySelector('.mp-title').textContent = m?.fromNick || tr('now_playing');
        mp.querySelector('.mp-speed').textContent = VP.speed + 'x';
        mp.classList.add('show');
    }
    function hideMiniPlayer() { document.getElementById('sg-mini-player')?.classList.remove('show'); }

    SG.computeWave = blob => new Promise(resolve => {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC || !blob) return resolve(null);
        const done = setTimeout(() => resolve(null), 3000);
        blob.arrayBuffer().then(buf => {
            const ctx = new AC();
            return ctx.decodeAudioData(buf).then(audio => {
                const data = audio.getChannelData(0);
                const N = 40, step = Math.floor(data.length / N) || 1;
                const out = [];
                for (let i = 0; i < N; i++) {
                    let peak = 0;
                    for (let j = i * step; j < Math.min(data.length, (i + 1) * step); j += 16) peak = Math.max(peak, Math.abs(data[j]));
                    out.push(peak);
                }
                const max = Math.max(0.001, ...out);
                ctx.close?.();
                clearTimeout(done);
                resolve(out.map(v => Math.round((v / max) * 31)));
            });
        }).catch(() => { clearTimeout(done); resolve(null); });
    });

    /* =========================================================
     * SCHEDULED MESSAGES & REMINDERS
     * ========================================================= */
    let scheduled = {};
    function toLocalInput(d) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`; }
    function openScheduler() {
        const fav = isFavoritesChat(currentChatId);
        const input = document.getElementById('msg-input');
        const def = new Date(Date.now() + 3600e3);
        const m = modal('sg-schedule-modal', fav ? tr('reminder_title') : tr('schedule_title'), `
            <textarea id="sg-sched-text" rows="3" maxlength="2000" placeholder="${esc(tr('schedule_text'))}"></textarea>
            <div class="sg-chips"><button data-p="hour">${esc(tr('schedule_in_hour'))}</button><button data-p="tonight">${esc(tr('schedule_tonight'))}</button><button data-p="tomorrow">${esc(tr('schedule_tomorrow'))}</button></div>
            <label class="sg-label">${esc(tr('schedule_when'))}</label>
            <input type="datetime-local" id="sg-sched-at">
            <p class="sg-note">${esc(tr('schedule_note'))}</p>
            <button class="btn" id="sg-sched-go">${esc(tr('schedule_btn'))}</button>`);
        m.querySelector('#sg-sched-text').value = input.value;
        const at = m.querySelector('#sg-sched-at');
        at.value = toLocalInput(def);
        at.min = toLocalInput(new Date());
        m.querySelectorAll('.sg-chips button').forEach(b => b.onclick = () => {
            const d = new Date();
            if (b.dataset.p === 'hour') d.setTime(Date.now() + 3600e3);
            if (b.dataset.p === 'tonight') { d.setHours(20, 0, 0, 0); if (d < new Date()) d.setDate(d.getDate() + 1); }
            if (b.dataset.p === 'tomorrow') { d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); }
            at.value = toLocalInput(d);
            m.querySelectorAll('.sg-chips button').forEach(x => x.classList.toggle('active', x === b));
        });
        m.querySelector('#sg-sched-go').onclick = () => {
            const text = m.querySelector('#sg-sched-text').value.trim();
            const when = new Date(at.value).getTime();
            if (!text) return;
            if (!when || when < Date.now() + 10000) { showToast(tr('schedule_past')); return; }
            db.ref(`users/${myId}/scheduled`).push({ chatId: currentChatId, text, at: when, reminder: fav });
            if (input.value.trim() === text) { input.value = ''; updateSendButtonState(); }
            closeModal(m, true);
            showToast('🕓 ' + tr('schedule_done'));
        };
        showModal(m);
    }
    function checkScheduled() {
        Object.entries(scheduled).forEach(([id, item]) => {
            if (!item || Number(item.at) > Date.now()) return;
            // Claim atomically so two open tabs never send the same message twice
            db.ref(`users/${myId}/scheduled/${id}`).transaction(cur => (cur ? null : undefined)).then(r => {
                if (!r || !r.committed) return;
                if (item.reminder) {
                    sendPayload({ type: 'text', text: `${tr('reminder_prefix')} ${item.text}` }, FAVORITES_CHAT_ID);
                    showToast(`⏰ ${item.text}`);
                    try { if (Notification.permission === 'granted') navigator.serviceWorker?.getRegistration().then(reg => reg?.showNotification(tr('reminder_title'), { body: item.text, icon: 'candy.svg', tag: 'reminder-' + id, data: { chatId: FAVORITES_CHAT_ID } })); } catch (e) {}
                } else sendPayload({ type: 'text', text: item.text }, item.chatId);
            }).catch(() => {});
        });
    }
    function updateSchedChip() {
        let chip = document.getElementById('sg-sched-chip');
        const n = Object.values(scheduled).filter(s => s && s.chatId === currentChatId).length;
        if (!chip) {
            const bar = document.querySelector('.chat-input-bar');
            if (!bar) return;
            chip = el('button', 'sg-sched-chip');
            chip.id = 'sg-sched-chip';
            chip.onclick = openScheduledList;
            bar.parentNode.insertBefore(chip, bar);
        }
        chip.innerHTML = `<i class="fas fa-clock"></i> ${n} ${esc(tr('scheduled_count'))}`;
        chip.classList.toggle('show', n > 0 && !!currentChatId);
    }
    function openScheduledList() {
        const items = Object.entries(scheduled).filter(([, s]) => s && s.chatId === currentChatId).sort((a, b) => a[1].at - b[1].at);
        const m = modal('sg-sched-list', tr('scheduled_list'), items.map(([id, s]) => `<div class="sg-sched-row"><div><b>${esc(new Date(s.at).toLocaleString(localeTag(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</b><span>${esc(s.text)}</span></div><button data-id="${esc(id)}"><i class="fas fa-trash"></i></button></div>`).join(''));
        m.querySelectorAll('.sg-sched-row button').forEach(b => b.onclick = () => { db.ref(`users/${myId}/scheduled/${b.dataset.id}`).remove(); b.closest('.sg-sched-row').remove(); });
        showModal(m);
    }

    /* =========================================================
     * DISAPPEARING MESSAGES
     * ========================================================= */
    const ttlMap = {};
    const expiryTimers = {};
    const removedExpired = new Set();
    const TTL_OPTIONS = [[0, 'ttl_off'], [5 * 60e3, 'ttl_5m'], [3600e3, 'ttl_1h'], [DAY, 'ttl_1d'], [7 * DAY, 'ttl_1w']];
    function ttlLabel(ms) { return tr((TTL_OPTIONS.find(o => o[0] === ms) || [0, 'ttl_off'])[1]); }
    function openTtlPicker() {
        const cur = ttlMap[currentChatId] || 0;
        const m = modal('sg-ttl-modal', tr('ttl_title'), `<p class="sg-note">${esc(tr('ttl_note'))}</p><div class="sg-options">${TTL_OPTIONS.map(([ms, k]) => `<button class="sg-option${ms === cur ? ' active' : ''}" data-ms="${ms}"><i class="fas ${ms ? 'fa-stopwatch' : 'fa-ban'}"></i> ${esc(tr(k))}</button>`).join('')}</div>`);
        m.querySelectorAll('.sg-option').forEach(b => b.onclick = () => {
            const ms = Number(b.dataset.ms);
            const chat = currentChatId;
            closeModal(m, true);
            if (ms === (ttlMap[chat] || 0)) return;
            db.ref(`chatSettings/${getMessagePath(chat)}/ttl`).set(ms || null);
            ttlMap[chat] = ms;
            sendPayload({ type: 'system', text: ms ? `${myNick} ${tr('ttl_set')} ${ttlLabel(ms)}` : `${myNick} ${tr('ttl_disabled')}` }, chat);
        });
        showModal(m);
    }
    function updateTtlChip() {
        const status = document.getElementById('room-status');
        if (!status) return;
        const ms = ttlMap[currentChatId] || 0;
        status.classList.toggle('has-ttl', !!ms);
        status.title = ms ? `${tr('ttl_title')}: ${ttlLabel(ms)}` : '';
    }
    function clearExpiryTimers() { Object.keys(expiryTimers).forEach(k => { clearTimeout(expiryTimers[k]); delete expiryTimers[k]; }); }
    function expireNow(key) {
        removeMessageFromBuffer(key);
        removeMessageElement(key);
        if (currentChatId && !removedExpired.has(key)) { removedExpired.add(key); db.ref(`messages/${getMessagePath(currentChatId)}/${key}`).remove(); }
    }
    SG.isExpired = (msg, key) => {
        if (!msg.expiresAt || serverNow() < Number(msg.expiresAt)) return false;
        if (currentChatId && !removedExpired.has(key)) { removedExpired.add(key); db.ref(`messages/${getMessagePath(currentChatId)}/${key}`).remove(); }
        return true;
    };

    /* =========================================================
     * TRANSLATION
     * ========================================================= */
    const translations = {};
    SG.translateSelected = () => {
        const key = document.getElementById('msg-menu').getAttribute('data-msg-id') || selectedMsgId;
        hideAllMenus();
        const msg = bufferMsg(key);
        const text = msg ? decryptMessageText(msg.text || '') : '';
        if (!text) return;
        translations[key] = { loading: true };
        rerender(key);
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(currentLang)}&dt=t&q=${encodeURIComponent(text.slice(0, 1500))}`;
        fetch(url).then(r => r.json()).then(j => {
            const out = (j?.[0] || []).map(x => x?.[0] || '').join('').trim();
            if (!out) throw new Error('empty');
            translations[key] = { text: out };
            rerender(key);
        }).catch(() => { delete translations[key]; rerender(key); showToast(tr('translate_fail')); });
    };
    SG.hideTranslation = (ev, key) => { ev.stopPropagation(); delete translations[key]; rerender(key); };

    /* =========================================================
     * GROUP CALLS (mesh over PeerJS, up to 8 people)
     * ========================================================= */
    const GC = { gid: null, stream: null, calls: {}, tiles: {}, partRef: null, partHandler: null, parts: {}, mic: true, cam: false, meter: 0, analysers: {} };
    let audioCtx = null;
    function gcOverlay() {
        let o = document.getElementById('gc-overlay');
        if (o) return o;
        o = el('div', 'gc-overlay');
        o.id = 'gc-overlay';
        o.innerHTML = `<div class="gc-top"><button class="gc-min"><i class="fas fa-chevron-down"></i></button><div class="gc-head"><b class="gc-title"></b><small class="gc-sub"></small></div></div>
            <div class="gc-grid"></div>
            <div class="gc-controls"><button class="gc-ctl gc-mic"><i class="fas fa-microphone"></i></button><button class="gc-ctl gc-cam"><i class="fas fa-video-slash"></i></button><button class="gc-ctl gc-leave"><i class="fas fa-phone-slash"></i></button></div>`;
        o.querySelector('.gc-min').onclick = () => { o.classList.remove('open'); updateGcPill(); };
        o.querySelector('.gc-mic').onclick = () => {
            GC.mic = !GC.mic;
            GC.stream?.getAudioTracks().forEach(t2 => { t2.enabled = GC.mic; });
            GC.partRef?.child(myId).update({ mic: GC.mic });
            updateGcControls();
        };
        o.querySelector('.gc-cam').onclick = () => {
            if (!GC.stream?.getVideoTracks().length) { showToast('Camera unavailable'); return; }
            GC.cam = !GC.cam;
            GC.stream.getVideoTracks().forEach(t2 => { t2.enabled = GC.cam; });
            GC.partRef?.child(myId).update({ cam: GC.cam });
            updateGcControls();
            renderGcTiles();
        };
        o.querySelector('.gc-leave').onclick = () => SG.leaveGroupCall();
        document.body.appendChild(o);
        return o;
    }
    function updateGcControls() {
        const o = gcOverlay();
        o.querySelector('.gc-mic').classList.toggle('off', !GC.mic);
        o.querySelector('.gc-mic i').className = `fas ${GC.mic ? 'fa-microphone' : 'fa-microphone-slash'}`;
        o.querySelector('.gc-cam').classList.toggle('off', !GC.cam);
        o.querySelector('.gc-cam i').className = `fas ${GC.cam ? 'fa-video' : 'fa-video-slash'}`;
    }
    function updateGcPill() {
        let p = document.getElementById('gc-pill');
        if (!p) { p = el('button', 'gc-pill'); p.id = 'gc-pill'; p.onclick = () => gcOverlay().classList.add('open'); document.body.appendChild(p); }
        const n = Object.keys(GC.parts).length;
        p.innerHTML = `<i class="fas fa-phone-volume"></i> ${esc(tr('gc_title'))} • ${n}`;
        p.classList.toggle('show', !!GC.gid && !gcOverlay().classList.contains('open'));
    }
    function attachMeter(uid, stream) {
        try {
            if (!stream?.getAudioTracks().length) return;
            audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
            const src = audioCtx.createMediaStreamSource(stream);
            const an = audioCtx.createAnalyser();
            an.fftSize = 256;
            src.connect(an);
            GC.analysers[uid] = { an, buf: new Uint8Array(an.fftSize) };
        } catch (e) {}
    }
    function meterTick() {
        Object.entries(GC.analysers).forEach(([uid, { an, buf }]) => {
            an.getByteTimeDomainData(buf);
            let sum = 0;
            for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; }
            const level = Math.sqrt(sum / buf.length);
            GC.tiles[uid]?.classList.toggle('speaking', level > 0.04 && (uid !== myId || GC.mic));
        });
    }
    function renderGcTiles() {
        const o = gcOverlay();
        const grid = o.querySelector('.gc-grid');
        const ids = Object.keys(GC.parts);
        if (!ids.includes(myId) && GC.gid) ids.unshift(myId);
        Object.keys(GC.tiles).forEach(uid => { if (!ids.includes(uid)) { GC.tiles[uid].remove(); delete GC.tiles[uid]; delete GC.analysers[uid]; } });
        ids.forEach(uid => {
            let tile = GC.tiles[uid];
            if (!tile) {
                tile = el('div', 'gc-tile');
                tile.innerHTML = `<div class="gc-avatar"></div><video playsinline autoplay ${uid === myId ? 'muted' : ''}></video><div class="gc-name"></div><i class="fas fa-microphone-slash gc-muted"></i>`;
                grid.appendChild(tile);
                GC.tiles[uid] = tile;
                if (!REDUCED_MOTION) tile.animate([{ opacity: 0, transform: 'scale(.85)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(0.2,0,0,1)' });
                if (uid === myId) { const v = tile.querySelector('video'); v.srcObject = GC.stream; v.play?.().catch(() => {}); attachMeter(myId, GC.stream); }
                if (uid !== myId && !knownUsers[uid]?.nick) fetchUserProfile(uid).then(p => { knownUsers[uid] = { ...(knownUsers[uid] || {}), ...p }; renderGcTiles(); });
            }
            const info = uid === myId ? { nick: myNick, avatar: myAvatar } : (knownUsers[uid] || {});
            applyAvatar(tile.querySelector('.gc-avatar'), info.avatar, info.nick || uid);
            tile.querySelector('.gc-name').textContent = (info.nick || uid) + (uid === myId ? ` (${currentLang === 'ru' ? 'вы' : 'you'})` : '');
            const part = GC.parts[uid] || {};
            const cam = uid === myId ? GC.cam : !!part.cam;
            tile.classList.toggle('cam-on', cam);
            tile.classList.toggle('muted', uid === myId ? !GC.mic : part.mic === false);
        });
        grid.dataset.count = String(ids.length);
        o.querySelector('.gc-title').textContent = knownUsers[GC.gid]?.name || tr('gc_title');
        o.querySelector('.gc-sub').textContent = ids.length > 1 ? `${ids.length} ${tr('gc_in_call')}` : tr('gc_waiting');
        updateGcPill();
    }
    function attachGroupCall(uid, call) {
        if (GC.calls[uid] && GC.calls[uid] !== call) { try { GC.calls[uid].close(); } catch (e) {} }
        GC.calls[uid] = call;
        call.on('stream', rs => {
            renderGcTiles();
            const tile = GC.tiles[uid];
            if (!tile) return;
            const v = tile.querySelector('video');
            if (v.srcObject !== rs) { v.srcObject = rs; v.play?.().catch(() => {}); attachMeter(uid, rs); }
        });
        const drop = () => { if (GC.calls[uid] === call) delete GC.calls[uid]; };
        call.on('close', drop);
        call.on('error', drop);
    }
    SG.onGroupMediaCall = call => {
        if (!GC.gid || call.metadata?.groupCall !== GC.gid || !GC.stream) { try { call.close(); } catch (e) {} return; }
        call.answer(GC.stream);
        attachGroupCall(call.peer, call);
    };
    SG.joinGroupCall = async gid => {
        if (currentCallSessionId) { showToast(tr('gc_busy')); return; }
        if (GC.gid === gid) { gcOverlay().classList.add('open'); updateGcPill(); return; }
        if (GC.gid) SG.leaveGroupCall();
        if (!peer || typeof peer.call !== 'function') { showToast('Calls are still loading, try again'); return; }
        const roomRef = db.ref(`groupCalls/${gid}/participants`);
        const snap = await roomRef.once('value');
        const existing = Object.keys(snap.val() || {}).filter(u => u !== myId);
        if (existing.length >= 8) { showToast(tr('gc_full')); return; }
        let stream;
        try { stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 480 } } }); }
        catch (e) { try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e2) { showToast(t('voice_unavailable')); return; } }
        stream.getVideoTracks().forEach(tk => { tk.enabled = false; });
        Object.assign(GC, { gid, stream, calls: {}, parts: {}, mic: true, cam: false, partRef: roomRef });
        const me = roomRef.child(myId);
        me.onDisconnect().remove();
        me.set({ nick: myNick, joinedAt: firebase.database.ServerValue.TIMESTAMP, mic: true, cam: false });
        if (!existing.length) sendPayload({ type: 'system', text: `📞 ${myNick} ${tr('gc_started')}` }, gid);
        existing.forEach(uid => { try { attachGroupCall(uid, peer.call(uid, stream, { metadata: { groupCall: gid } })); } catch (e) {} });
        GC.partHandler = s => {
            GC.parts = s.val() || {};
            Object.keys(GC.calls).forEach(uid => { if (!GC.parts[uid]) { try { GC.calls[uid].close(); } catch (e) {} delete GC.calls[uid]; } });
            renderGcTiles();
        };
        roomRef.on('value', GC.partHandler);
        clearInterval(GC.meter);
        GC.meter = setInterval(meterTick, 160);
        const o = gcOverlay();
        updateGcControls();
        renderGcTiles();
        o.classList.add('open');
        haptic(15);
    };
    SG.leaveGroupCall = () => {
        if (!GC.gid) return;
        Object.values(GC.calls).forEach(c => { try { c.close(); } catch (e) {} });
        GC.stream?.getTracks().forEach(tk => tk.stop());
        if (GC.partRef) {
            GC.partRef.off('value', GC.partHandler);
            const me = GC.partRef.child(myId);
            me.onDisconnect().cancel?.();
            me.remove();
        }
        clearInterval(GC.meter);
        Object.values(GC.tiles).forEach(tl => tl.remove());
        Object.assign(GC, { gid: null, stream: null, calls: {}, tiles: {}, parts: {}, partRef: null, partHandler: null, analysers: {} });
        document.getElementById('gc-overlay')?.classList.remove('open');
        updateGcPill();
    };
    function updateGcJoinBar(gid, parts) {
        let bar = document.getElementById('gc-join-bar');
        const room = document.getElementById('chat-room');
        if (!bar) {
            bar = el('div', 'gc-join-bar glass-panel');
            bar.id = 'gc-join-bar';
            const pinned = document.getElementById('pinned-bar');
            pinned.parentNode.insertBefore(bar, pinned.nextSibling);
        }
        const ids = Object.keys(parts || {});
        const show = ids.length > 0 && currentChatId === gid && GC.gid !== gid;
        bar.innerHTML = `<i class="fas fa-phone-volume"></i><div><b>${esc(tr('gc_title'))}</b><small>${ids.length} ${esc(tr('gc_in_call'))}</small></div><button class="gc-join-btn">${esc(tr('gc_join'))}</button>`;
        bar.querySelector('.gc-join-btn').onclick = () => SG.joinGroupCall(gid);
        bar.classList.toggle('show', show);
        room?.classList.toggle('has-gc-bar', show);
    }

    /* =========================================================
     * MESSAGE FOCUS MENU (Telegram-like lift + blur)
     * ========================================================= */
    let focus = null;
    SG.onMenuPrepare = key => {
        const msg = bufferMsg(key) || {};
        const text = decryptMessageText(msg.text || '');
        document.getElementById('msg-forward-action').style.display = ['system', 'call_log'].includes(msg.type) ? 'none' : 'flex';
        document.getElementById('msg-translate-action').style.display = (text && /\p{L}{2}/u.test(text) && msg.type !== 'poll' && msg.type !== 'system' && !translations[key]) ? 'flex' : 'none';
    };
    SG.onMenuOpen = (key, div) => {
        closeStickerPanel(); closeAttachSheet();
        clearFocus(true);
        if (REDUCED_MOTION || !div?.isConnected) return;
        const r = div.getBoundingClientRect();
        if (r.height > window.innerHeight * 0.6) return;
        const scrim = el('div', 'sg-focus-scrim');
        scrim.addEventListener('click', () => hideAllMenus());
        const clone = div.cloneNode(true);
        clone.removeAttribute('id');
        clone.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
        clone.classList.add('sg-focus-clone');
        Object.assign(clone.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
        document.body.append(scrim, clone);
        div.classList.add('sg-focus-src');
        focus = { scrim, clone, div };
        // Keep the menu next to the lifted message instead of on top of it
        {
            const menu = document.getElementById('msg-menu');
            if (!menu || menu.style.display === 'none' || !focus) return;
            const mr = menu.getBoundingClientRect();
            const gap = 8, vh = window.innerHeight, vw = window.innerWidth;
            const overlaps = !(mr.bottom <= r.top || mr.top >= r.bottom);
            if (!overlaps) return;
            let top = null;
            if (vh - r.bottom - gap >= mr.height + 10) top = r.bottom + gap;
            else if (r.top - gap >= mr.height + 10) top = r.top - gap - mr.height;
            if (top === null) return;
            const own = div.classList.contains('msg-out');
            let left = own ? r.right - mr.width : r.left;
            left = Math.max(10, Math.min(vw - mr.width - 10, left));
            menu.style.position = 'fixed';
            menu.style.top = top + 'px';
            menu.style.left = left + 'px';
            menu.style.transformOrigin = top > r.top ? 'top center' : 'bottom center';
        }
    };
    function clearFocus(instant) {
        if (!focus) return;
        const { scrim, clone, div } = focus;
        focus = null;
        div.classList.remove('sg-focus-src');
        if (instant || REDUCED_MOTION) { scrim.remove(); clone.remove(); return; }
        scrim.classList.add('out'); clone.classList.add('out');
        setTimeout(() => { scrim.remove(); clone.remove(); }, 200);
    }
    SG.onMenuClose = () => clearFocus(false);
    SG.replaySticker = ev => {
        ev.stopPropagation();
        const s = ev.currentTarget;
        s.classList.remove('replay'); void s.offsetWidth; s.classList.add('replay');
        haptic(8);
    };

    /* =========================================================
     * HOOKS CALLED FROM THE CORE
     * ========================================================= */
    SG.renderBody = (key, msg, isOwn, div) => {
        switch (msg.type) {
            case 'voice': return renderVoice(key, msg);
            case 'sticker': div.classList.add('msg-sticker'); return `<div class="sticker st-${esc(msg.anim || 'pop')}" onclick="SG.replaySticker(event)">${esc(msg.sticker || '🍬')}</div>`;
            case 'poll': div.classList.add('msg-poll'); return renderPoll(key, msg);
            case 'system': div.classList.add('msg-system'); return `<div class="msg-system-text">${esc(msg.text || '')}</div>`;
            default: return null;
        }
    };
    SG.afterBody = (key, msg) => {
        if (msg.expiresAt && !expiryTimers[key]) {
            const left = Number(msg.expiresAt) - serverNow();
            if (left > 0 && left < 2 ** 31 - 1) expiryTimers[key] = setTimeout(() => { delete expiryTimers[key]; expireNow(key); }, left);
        }
        const tl = translations[key];
        if (!tl) return '';
        if (tl.loading) return `<div class="msg-translation loading"><i class="fas fa-language"></i> ${esc(tr('translating'))}</div>`;
        return `<div class="msg-translation"><div class="mt-head"><i class="fas fa-language"></i> ${esc(tr('translation'))}<button onclick="SG.hideTranslation(event,'${key}')">${esc(tr('hide'))}</button></div>${linkify(esc(tl.text))}</div>`;
    };
    SG.decoratePayload = (payload, data, targetId) => {
        if (data.poll) payload.poll = { q: String(data.poll.q || '').slice(0, 200), opts: (Array.isArray(data.poll.opts) ? data.poll.opts : Object.values(data.poll.opts || {})).slice(0, 10).map(o => String(o).slice(0, 100)), multi: !!data.poll.multi };
        if (data.sticker) { payload.sticker = data.sticker; payload.anim = data.anim || 'pop'; }
        if (data.forwardedFrom) payload.forwardedFrom = data.forwardedFrom;
        if (data.wave) payload.wave = data.wave;
        if (data.storyReply) payload.replyTo = { id: '', nick: data.storyReply.nick || '', text: tr('story_label') };
        const ttl = ttlMap[targetId];
        if (ttl && payload.type !== 'system' && payload.type !== 'call_log') payload.expiresAt = serverNow() + ttl;
    };
    SG.lastMsgText = data => {
        if (data.type === 'sticker') return `${data.sticker || ''} ${tr('sticker_msg')}`;
        if (data.type === 'poll') return `📊 ${data.poll?.q || ''}`;
        if (data.type === 'system') return data.text || '';
        if (data.forwardedFrom && data.type === 'text') return `↪ ${data.text || ''}`;
        return '';
    };
    SG.onAppended = (node, stick) => {
        if (REDUCED_MOTION || !node.classList?.contains('msg') || node.classList.contains('msg-no-anim')) return;
        const age = serverNow() - Number(node.dataset.ts || 0);
        if (!(age < 8000)) return;
        if (node.classList.contains('msg-out') && stick) {
            const bar = document.querySelector('.chat-input-bar')?.getBoundingClientRect();
            const r = node.getBoundingClientRect();
            const dy = bar ? Math.max(24, bar.top - r.top) : 40;
            node.animate([
                { transform: `translateY(${dy}px) scale(0.92)`, opacity: 0.2, transformOrigin: 'bottom right' },
                { transform: 'translateY(-3px) scale(1.01)', opacity: 1, offset: 0.7 },
                { transform: 'none', opacity: 1 }
            ], { duration: 420, easing: 'cubic-bezier(0.2,0,0,1)' });
        } else {
            node.animate([{ transform: 'translateY(12px) scale(0.96)', opacity: 0, transformOrigin: 'bottom left' }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(0.05,0.7,0.1,1)' });
        }
    };
    SG.onChatOpened = id => {
        closeStickerPanel(); closeAttachSheet(); clearFocus(true);
        clearExpiryTimers();
        if (!isFavoritesChat(id)) {
            trackChatListener(db.ref(`chatSettings/${getMessagePath(id)}/ttl`), 'value', s => { ttlMap[id] = Number(s.val()) || 0; if (currentChatId === id) updateTtlChip(); });
        } else ttlMap[id] = 0;
        updateTtlChip();
        if (isGroupId(id)) trackChatListener(db.ref(`groupCalls/${id}/participants`), 'value', s => updateGcJoinBar(id, s.val()));
        else updateGcJoinBar(id, null);
        updateSchedChip();
    };
    SG.onChatClosed = () => {
        closeStickerPanel(); closeAttachSheet(); clearFocus(true);
        clearExpiryTimers();
        document.getElementById('gc-join-bar')?.classList.remove('show');
        document.getElementById('sg-sched-chip')?.classList.remove('show');
    };
    SG.onBack = () => {
        if (closeStoryViewer(false)) return true;
        const overlay = document.getElementById('gc-overlay');
        const panels = closeStickerPanel() | closeAttachSheet();
        if (panels || overlay?.classList.contains('open')) {
            if (overlay?.classList.contains('open')) { overlay.classList.remove('open'); updateGcPill(); }
            history.pushState({ view: isChatRoomOpen() ? 'chat' : 'main' }, '', '');
            return true;
        }
        return false;
    };

    /* =========================================================
     * INIT
     * ========================================================= */
    let inited = false;
    SG.init = () => {
        if (inited || !myId) return;
        inited = true;
        const list = document.getElementById('chats-container');
        list.dataset.folder = folder;
        renderFolderTabs();
        bindFolderSwipe();
        ensureStorySub(myId);
        renderStoriesBar();
        setTimeout(cleanupOwnStories, 4000);
        db.ref(`users/${myId}/scheduled`).on('value', s => { scheduled = s.val() || {}; updateSchedChip(); checkScheduled(); });
        setInterval(checkScheduled, 10000);
        window.addEventListener('resize', () => moveInk(true));
        window.addEventListener('beforeunload', () => { if (GC.gid) SG.leaveGroupCall(); });
    };
    // Re-label everything when the language changes
    const coreSetLang = window.setLang;
    if (typeof coreSetLang === 'function') {
        window.setLang = function () {
            const r = coreSetLang.apply(this, arguments);
            if (inited) { renderFolderTabs(); renderStoriesBar(); updateTtlChip(); updateSchedChip(); }
            return r;
        };
    }
})();
