const settingsOverlayEl = document.getElementById('settings-overlay');
const settingsCloseBtnEl = document.getElementById('settings-close-btn');
const settingsUsernameInputEl = document.getElementById('settings-username-input');
const settingsUsernameSaveBtnEl = document.getElementById('settings-username-save-btn');
const settingsAimAssistToggleEl = document.getElementById('settings-aim-assist-toggle');
const settingsSensSliderEl = document.getElementById('settings-sensitivity-slider');
const settingsSensValueEl = document.getElementById('settings-sensitivity-value');
const settingsSensResetEl = document.getElementById('settings-sensitivity-reset');
function syncSensitivityUI() {
    if (settingsSensSliderEl) settingsSensSliderEl.value = String(LOOK_SENSITIVITY);
    if (settingsSensValueEl) settingsSensValueEl.textContent = LOOK_SENSITIVITY.toFixed(2) + 'x';
}

const VOLUME_SLIDER_DEFS = [
    {
        kind: 'master',
        slider: 'settings-volume-master-slider',
        value: 'settings-volume-master-value',
        reset: 'settings-volume-master-reset',
    },
    {
        kind: 'sfx',
        slider: 'settings-volume-sfx-slider',
        value: 'settings-volume-sfx-value',
        reset: 'settings-volume-sfx-reset',
    },
    {
        kind: 'bgm',
        slider: 'settings-volume-bgm-slider',
        value: 'settings-volume-bgm-value',
        reset: 'settings-volume-bgm-reset',
    },
    {
        kind: 'step',
        slider: 'settings-volume-step-slider',
        value: 'settings-volume-step-value',
        reset: 'settings-volume-step-reset',
    },
    {
        kind: 'slide',
        slider: 'settings-volume-slide-slider',
        value: 'settings-volume-slide-value',
        reset: 'settings-volume-slide-reset',
    },
];
for (const def of VOLUME_SLIDER_DEFS) {
    def.sliderEl = document.getElementById(def.slider);
    def.valueEl = document.getElementById(def.value);
    def.resetEl = document.getElementById(def.reset);
}
function syncVolumeUI() {
    for (const def of VOLUME_SLIDER_DEFS) {
        const v = VOLUME_SETTINGS[def.kind];
        if (def.sliderEl) def.sliderEl.value = String(v);
        if (def.valueEl) def.valueEl.textContent = String(Math.round(v));
    }
}
for (const def of VOLUME_SLIDER_DEFS) {
    if (def.sliderEl) {
        def.sliderEl.addEventListener('input', () => {
            setVolumeSetting(def.kind, parseFloat(def.sliderEl.value));
            syncVolumeUI();
        });

        def.sliderEl.addEventListener('keydown', (e) => e.stopPropagation());
    }
    if (def.resetEl) {
        const resetVol = (e) => {
            e.preventDefault();
            setVolumeSetting(def.kind, VOLUME_DEFAULT[def.kind]);
            syncVolumeUI();
        };
        def.resetEl.addEventListener('click', resetVol);
        def.resetEl.addEventListener('touchstart', resetVol, { passive: false });
    }
}
syncVolumeUI();

function openSettingsOverlay() {
    if (!settingsOverlayEl) return;

    if (settingsAimAssistToggleEl) settingsAimAssistToggleEl.checked = AIM_ASSIST_ENABLED;
    if (settingsUsernameInputEl) settingsUsernameInputEl.value = localPlayerName;
    alsUi();
    syncSensitivityUI();
    syncVolumeUI();
    syncOfflineSettingUI();
    syncServerSettingUi();
    settingsOverlayEl.classList.add('active');

    blExitLock();
}
function closeSettingsOverlay() {
    if (!settingsOverlayEl || !settingsOverlayEl.classList.contains('active')) return;
    settingsOverlayEl.classList.remove('active');
    if (!isMobileDevice() && startOverlay.style.display === 'none') {
        blRequestLock();
    }
}
{
    const b = document.getElementById('acc-btn');
    if (b) {
        b.addEventListener('click', (e) => {
            e.preventDefault();
            accOpen();
        });
        b.addEventListener(
            'touchstart',
            (e) => {
                e.preventDefault();
                accOpen();
            },
            { passive: false }
        );
    }
}
if (settingsBtnEl) {
    settingsBtnEl.addEventListener('click', (e) => {
        e.preventDefault();
        openSettingsOverlay();
    });
    settingsBtnEl.addEventListener(
        'touchstart',
        (e) => {
            e.preventDefault();
            openSettingsOverlay();
        },
        { passive: false }
    );
}
{
    const b = document.getElementById('settings-server-btn');
    if (b)
        b.addEventListener('click', (e) => {
            e.preventDefault();
            if (b.disabled) return;
            b.disabled = true;
            fsvMoveLobby(FSV_PLAY.find((i) => i !== fsv.cur)).then(
                () => {
                    b.disabled = false;
                    syncServerSettingUi();
                },
                () => {
                    b.disabled = false;
                }
            );
        });
}
if (settingsCloseBtnEl) {
    settingsCloseBtnEl.addEventListener('click', (e) => {
        e.preventDefault();
        closeSettingsOverlay();
    });
    settingsCloseBtnEl.addEventListener(
        'touchstart',
        (e) => {
            e.preventDefault();
            closeSettingsOverlay();
        },
        { passive: false }
    );
}

if (settingsOverlayEl) {
    settingsOverlayEl.addEventListener('click', (e) => {
        if (e.target === settingsOverlayEl) closeSettingsOverlay();
    });
}

// Q&A 専用画面
{
    const qaBtn = document.getElementById('qa-btn'),
        recB = document.getElementById('rec-btn');
    const qaOpenInSettings = document.getElementById('settings-qa-open-btn');
    const qaCloseBtn = document.getElementById('qa-close-btn');
    const bind = (el, fn) => {
        if (!el) return;
        el.addEventListener('click', (e) => {
            e.preventDefault();
            fn();
        });
        el.addEventListener(
            'touchstart',
            (e) => {
                e.preventDefault();
                fn();
            },
            { passive: false }
        );
    };
    bind(recB, () => recOpen());
    setTimeout(() => {
        recB.querySelector('img').src = modIconUrl();
    }, 0);
    bind(qaBtn, openQaOverlay);
    bind(qaOpenInSettings, openQaOverlay);
    bind(qaCloseBtn, closeQaOverlay);
    document
        .querySelectorAll('#qa-tabs .qa-tab')
        .forEach((b) => bind(b, () => qaSetTab(b.getAttribute('data-qa-tab'))));
    const qaOv = document.getElementById('qa-overlay');
    if (qaOv) {
        qaOv.addEventListener('click', (e) => {
            if (e.target === qaOv) closeQaOverlay();
        });
        qaOv.addEventListener('keydown', (e) => {
            e.stopPropagation();
            if (e.key === 'Escape') closeQaOverlay();
        });
    }
}

const settingsQualitySelectEl = document.getElementById('settings-quality-select');
if (settingsQualitySelectEl) {
    settingsQualitySelectEl.value = renderQuality;
    settingsQualitySelectEl.addEventListener('change', () => setRenderQuality(settingsQualitySelectEl.value));
}
const settingsPerfHudToggleEl = document.getElementById('settings-perf-hud-toggle');
if (settingsPerfHudToggleEl) {
    settingsPerfHudToggleEl.checked = PERF_HUD_ENABLED;
    settingsPerfHudToggleEl.addEventListener('change', () => setPerfHudEnabled(settingsPerfHudToggleEl.checked));
}

const FULLY_OFFLINE_STORAGE_KEY = 'breakline_fully_offline_v1';
let fullyOffline = (() => {
    try {
        return localStorage.getItem(FULLY_OFFLINE_STORAGE_KEY) === '1';
    } catch (e) {
        return false;
    }
})();

function setFullyOffline(off) {
    if (duel.active) return;
    fullyOffline = !!off;
    if (!fullyOffline && srv.on) srvStop();
    try {
        localStorage.setItem(FULLY_OFFLINE_STORAGE_KEY, fullyOffline ? '1' : '0');
    } catch (e) {}
    if (fullyOffline) {
        cancelDuelMatchCountdown();
        leaveCurrentRoom();
        unsubscribeAdminBanners(true);
        despawnAllRemotePlayers();
        currentRoomId = null;
        rangeReconnectRoomId = null;
    } else if (!currentRoomId) {
        if (gameMode === 'arena' && activeArenaMap === 'range') rangeReconnectRoomId = MAIN_LOBBY_ID;
        else connectToRoom(MAIN_LOBBY_ID);
    }
    syncOfflineSettingUI();
}
function syncOfflineSettingUI() {
    const btn = document.getElementById('settings-offline-btn');
    const st = document.getElementById('settings-offline-status');
    if (st) {
        st.textContent = fullyOffline ? '完全オフライン' : 'オンライン';
        st.classList.toggle('offline', fullyOffline);
    }
    if (btn) {
        btn.textContent = fullyOffline ? 'オンラインにする' : '完全オフラインにする';
        btn.disabled = !!duel.active;
        btn.title = duel.active ? 'デュエル中は切り替えられません' : '';
    }
}
{
    const btn = document.getElementById('settings-offline-btn');
    if (btn) {
        const onPress = (e) => {
            e.preventDefault();
            setFullyOffline(!fullyOffline);
        };
        btn.addEventListener('click', onPress);
        btn.addEventListener('touchstart', onPress, { passive: false });
    }
    syncOfflineSettingUI();
}
if (settingsAimAssistToggleEl) {
    settingsAimAssistToggleEl.checked = AIM_ASSIST_ENABLED;
    settingsAimAssistToggleEl.addEventListener('change', () => {
        setAimAssistEnabled(settingsAimAssistToggleEl.checked);
    });
}

if (settingsUsernameSaveBtnEl && settingsUsernameInputEl) {
    let nameBusy = false;
    const applyUsername = () => {
        if (nameBusy) return;
        nameBusy = true;
        const original = '変更する';
        settingsUsernameSaveBtnEl.textContent = '確認中…';
        changeLocalPlayerName(settingsUsernameInputEl.value)
            .then((r) => {
                settingsUsernameInputEl.value = localPlayerName;
                settingsUsernameSaveBtnEl.textContent =
                    r === 'ok'
                        ? '変更しました'
                        : r === 'taken'
                          ? 'その名前は使われてる'
                          : r === 'ng'
                            ? '使えない言葉が入っています'
                            : original;
                setTimeout(
                    () => {
                        settingsUsernameSaveBtnEl.textContent = original;
                    },
                    r === 'taken' || r === 'ng' ? 2200 : 1200
                );
            })
            .catch(() => {
                settingsUsernameSaveBtnEl.textContent = original;
            })
            .then(() => {
                nameBusy = false;
            });
    };
    settingsUsernameSaveBtnEl.addEventListener('click', (e) => {
        e.preventDefault();
        applyUsername();
    });
    settingsUsernameSaveBtnEl.addEventListener(
        'touchstart',
        (e) => {
            e.preventDefault();
            applyUsername();
        },
        { passive: false }
    );
    settingsUsernameInputEl.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') {
            e.preventDefault();
            applyUsername();
            settingsUsernameInputEl.blur();
        }
    });
}

if (settingsSensSliderEl) {
    syncSensitivityUI();
    settingsSensSliderEl.addEventListener('input', () => {
        setLookSensitivity(parseFloat(settingsSensSliderEl.value));
        syncSensitivityUI();
    });

    settingsSensSliderEl.addEventListener('keydown', (e) => e.stopPropagation());
}
if (settingsSensResetEl) {
    const resetSens = (e) => {
        e.preventDefault();
        setLookSensitivity(LOOK_SENSITIVITY_DEFAULT);
        syncSensitivityUI();
    };
    settingsSensResetEl.addEventListener('click', resetSens);
    settingsSensResetEl.addEventListener('touchstart', resetSens, { passive: false });
}
