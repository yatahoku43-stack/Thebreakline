const UPDATE_INFO_STORAGE_KEY = 'breakline_guide_seen_v1';
const updateInfoOverlayEl = document.getElementById('update-info-overlay');
const updateInfoCloseBtnEl = document.getElementById('update-info-close-btn');
const updateLogBtnEl = document.getElementById('update-log-btn');
const updateInfoTitleTextEl = document.getElementById('update-info-title-text');
const updateInfoTabsEl = document.getElementById('update-info-tabs');
const updateInfoBodyEl = document.getElementById('update-info-body');
const updateInfoEmptyEl = document.getElementById('update-info-empty');
let updateInfoOnClosedCb = null;

function playUpdateInfoTitleAnim() {
    if (!updateInfoTitleTextEl) return;
    const text = updateInfoTitleTextEl.textContent;
    updateInfoTitleTextEl.innerHTML = '';
    for (let i = 0; i < text.length; i++) {
        const span = document.createElement('span');
        span.className = 'ch';
        span.textContent = text[i];
        span.style.animationDelay = i * 0.035 + 's';
        updateInfoTitleTextEl.appendChild(span);
    }
}

const UPDATE_INFO_TABS = [
    { value: 'all', label: 'すべて', colorA: '#4fe0ff', colorB: '#007f9c' },
    { value: 'message', label: 'メッセージ', colorA: '#ffd27a', colorB: '#c8901f' },
    { value: 'basic', label: '操作', colorA: '#7fe6ff', colorB: '#1f8fae' },
    { value: 'mode', label: 'モード', colorA: '#fdba74', colorB: '#ea7a1a' },
    { value: 'gear', label: '武器', colorA: '#93c5fd', colorB: '#3b6fd6' },
    { value: 'rule', label: 'ルール', colorA: '#ff8a8a', colorB: '#c23b3b' },
    { value: 'net', label: '通信', colorA: '#86efac', colorB: '#2f9e5c' },
    { value: 'admin', label: '管理者', colorA: '#d8b4fe', colorB: '#8b3fe6' },
];
let updateInfoActiveTab = 'all';

function updateInfoItemGenres(itemEl) {
    return (itemEl.dataset.genre || '').split(/\s+/).filter(Boolean);
}

function renderUpdateInfoTabs() {
    if (!updateInfoTabsEl || !updateInfoBodyEl) return;
    const items = updateInfoBodyEl.querySelectorAll('.update-item');

    const counts = {};
    UPDATE_INFO_TABS.forEach((t) => {
        counts[t.value] = 0;
    });
    items.forEach((el) => {
        counts.all++;
        updateInfoItemGenres(el).forEach((g) => {
            if (counts[g] !== undefined) counts[g]++;
        });
    });
    let html = '';
    UPDATE_INFO_TABS.forEach((t) => {
        if (t.value !== 'all' && counts[t.value] === 0) return;
        html +=
            '<div class="update-tab' +
            (t.value === updateInfoActiveTab ? ' active' : '') +
            '" data-tab="' +
            t.value +
            '" style="--tab-color-a:' +
            t.colorA +
            ';--tab-color-b:' +
            t.colorB +
            '">' +
            t.label +
            '<span class="update-tab-count">' +
            counts[t.value] +
            '</span></div>';
    });
    updateInfoTabsEl.innerHTML = html;
}

function applyUpdateInfoTabFilter(tab, animate) {
    if (!updateInfoBodyEl) return;
    updateInfoActiveTab = tab;
    const items = updateInfoBodyEl.querySelectorAll('.update-item');
    let visibleCount = 0;
    let delayIdx = 0;
    items.forEach((el) => {
        const genres = updateInfoItemGenres(el);
        const match = tab === 'all' || genres.includes(tab);
        if (match) {
            el.style.display = '';
            visibleCount++;
            if (animate) {
                el.style.animation = 'none';
                void el.offsetWidth;
                el.style.animation = '';
                el.style.animationDelay = Math.min(delayIdx, 10) * 0.035 + 's';
                delayIdx++;
            }
        } else {
            el.style.display = 'none';
        }
    });
    if (updateInfoEmptyEl) updateInfoEmptyEl.classList.toggle('show', visibleCount === 0);
    if (updateInfoTabsEl) {
        updateInfoTabsEl.querySelectorAll('.update-tab').forEach((tabEl) => {
            tabEl.classList.toggle('active', tabEl.dataset.tab === tab);
        });
    }

    updateInfoBodyEl.scrollTop = 0;
}

if (updateInfoTabsEl) {
    updateInfoTabsEl.addEventListener('click', (e) => {
        const tabEl = e.target.closest ? e.target.closest('.update-tab') : null;
        if (!tabEl) return;
        applyUpdateInfoTabFilter(tabEl.dataset.tab, true);
    });

    updateInfoTabsEl.addEventListener(
        'touchstart',
        (e) => {
            const tabEl = e.target.closest ? e.target.closest('.update-tab') : null;
            if (!tabEl) return;
            e.preventDefault();
            applyUpdateInfoTabFilter(tabEl.dataset.tab, true);
        },
        { passive: false }
    );
}

function openUpdateInfoOverlay(onClosed) {
    if (!updateInfoOverlayEl) {
        if (onClosed) onClosed();
        return;
    }
    updateInfoOnClosedCb = onClosed || null;
    updateInfoOverlayEl.classList.add('active');
    renderUpdateInfoTabs();
    applyUpdateInfoTabFilter(updateInfoActiveTab, false);
    playUpdateInfoTitleAnim();

    blExitLock();
}

function closeUpdateInfoOverlay() {
    if (!updateInfoOverlayEl || !updateInfoOverlayEl.classList.contains('active')) return;
    updateInfoOverlayEl.classList.remove('active');
    try {
        localStorage.setItem(UPDATE_INFO_STORAGE_KEY, '1');
    } catch (e) {}
    const cb = updateInfoOnClosedCb;
    updateInfoOnClosedCb = null;
    if (cb) {
        cb();
    } else if (!isMobileDevice() && startOverlay.style.display === 'none') {
        blRequestLock();
    }
}

function showUpdateInfoIfFirstTime(onClosed) {
    let alreadySeen = false;
    try {
        alreadySeen = localStorage.getItem(UPDATE_INFO_STORAGE_KEY) === '1';
    } catch (e) {
        alreadySeen = false;
    }
    if (alreadySeen || !updateInfoOverlayEl) {
        if (onClosed) onClosed();
        return;
    }
    openUpdateInfoOverlay(onClosed);
}
if (updateInfoCloseBtnEl) {
    updateInfoCloseBtnEl.addEventListener('click', (e) => {
        e.preventDefault();
        closeUpdateInfoOverlay();
    });
    updateInfoCloseBtnEl.addEventListener(
        'touchstart',
        (e) => {
            e.preventDefault();
            closeUpdateInfoOverlay();
        },
        { passive: false }
    );
}

if (updateInfoOverlayEl) {
    updateInfoOverlayEl.addEventListener('click', (e) => {
        if (e.target === updateInfoOverlayEl) closeUpdateInfoOverlay();
    });
}

if (updateLogBtnEl) {
    updateLogBtnEl.addEventListener('click', (e) => {
        e.preventDefault();
        openUpdateInfoOverlay();
    });
    updateLogBtnEl.addEventListener(
        'touchstart',
        (e) => {
            e.preventDefault();
            openUpdateInfoOverlay();
        },
        { passive: false }
    );
}

const settingsBtnEl = document.getElementById('settings-btn');
