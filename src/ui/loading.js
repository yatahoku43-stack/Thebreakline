const loadingBarWrap = document.getElementById('loading-bar-wrap');
const loadingBarFill = document.getElementById('loading-bar-fill');
const loadingTextEl = document.getElementById('loading-text');

function setLoadingProgress(pct, label) {
    loadingBarFill.style.width = Math.max(0, Math.min(100, pct)) + '%';
    if (label) loadingTextEl.textContent = label;
    document.getElementById('load-runner').style.left = Math.max(0, Math.min(100, pct)) + '%';
    document.getElementById('loading-pct').firstChild.data = String(Math.round(pct));
    const k = loadIconKey(loadingTextEl.textContent);
    if (k !== loadHop.key) {
        loadHop.key = k;
        loadIconSet(k);
    }
}

function warmAllModesTour(onStep, done, stopped) {
    const stops = [
        {
            label: '射撃場',
            groups: () => [arenaGroup],
            enter: () => {
                rangeLayerForceAll = true;
                setActiveArenaMap('range');
                setGameMode('arena');
            },
        },
    ];
    for (const m of DUEL_MAPS) {
        stops.push({
            label: DUEL_MAP_LABEL[m] || m,
            groups: () => [duelMapGroupOf(m)],
            enter: () => {
                setActiveDuelMap(m);
                setGameMode('duelArena');
            },
        });
    }
    if (IS_IOS_DEVICE) stops.length = 0; // iOSでは下準備を飛ばす(初めて入るマップで、その場で準備される)
    const savedYaw = player.rotation.y;
    let k = 0,
        finished = false;
    const backToLobby = () => {
        if (finished) return;
        finished = true;
        rangeLayerForceAll = false;
        try {
            setActiveArenaMap('range');
            setActiveDuelMap('classic');
            setGameMode('lobby');
        } catch (e) {
            console.error('[巡回] ロビーへ戻れない', e);
        }
        player.rotation.y = savedYaw;
        shadowForceUpdate = true;
        lobbyShadowBakePending = true;
        setTimeout(leanTexturesTrim, 1500);
        done();
    };
    const visit = () => {
        if (k >= stops.length || (stopped && stopped())) {
            backToLobby();
            return;
        }
        const st = stops[k++];
        rangeLayerForceAll = false;
        onStep(st.label, k - 1, stops.length);
        const culled = [];
        try {
            st.enter();
            for (const g of st.groups())
                if (g)
                    g.traverse((o) => {
                        if (o.frustumCulled) {
                            o.frustumCulled = false;
                            culled.push(o);
                        }
                    });
            try {
                renderer.compile(scene, camera);
            } catch (e) {}
            renderer.shadowMap.needsUpdate = true;
            renderer.render(scene, camera);
        } catch (e) {
            console.error('[巡回] ' + st.label + 'で例外', e);
        }

        requestAnimationFrame(() =>
            requestAnimationFrame(() => {
                for (const o of culled) o.frustumCulled = true;
                setTimeout(visit, 30);
            })
        );
    };
    visit();
}

function waitForInitialAssets(done) {
    let photosOk = false,
        mapOk = false,
        tourOk = false,
        miscOk = false,
        finished = false;
    let tourLabel = '',
        sig = '',
        moved = performance.now();
    const t0 = performance.now();
    const check = () => {
        if (finished) return;
        const now = performance.now(),
            n = (photosOk ? 1 : 0) + (mapOk ? 1 : 0) + (tourOk ? 1 : 0) + (miscOk ? 1 : 0);
        if (sig !== n + tourLabel) {
            sig = n + tourLabel;
            moved = now;
        }
        try {
            setLoadingProgress(
                70 + n * 7.5,
                n >= 4
                    ? '読み込み完了'
                    : !photosOk
                      ? '武器の写真を撮影中'
                      : !mapOk
                        ? 'マップを読み込み中'
                        : !tourOk
                          ? tourLabel || 'マップを準備中'
                          : '音とフォントを準備中'
            );
        } catch (e) {}
        // 全部そろうか、同じ所で12秒止まったら、残りは待たずに先へ進む(足りない写真などは、使う時にその場で用意される)
        if (n >= 4 || now - moved > 12000 || now - t0 > (IS_IOS_DEVICE ? 25000 : 60000)) {
            finished = true;
            done();
        }
    };
    const poll = () => {
        if (finished) return;
        if (!miscOk && (!document.fonts || document.fontsReady || performance.now() - t0 > 4000)) miscOk = true; // iOSは、フォントの用意ができた知らせが来ないことがある
        try {
            check();
        } finally {
            if (!finished) setTimeout(poll, 100);
        }
    };

    try {
        if (document.fonts && document.fonts.ready)
            document.fonts.ready.then(
                () => {
                    document.fontsReady = true;
                },
                () => {
                    document.fontsReady = true;
                }
            );
        else document.fontsReady = true;
    } catch (e) {
        document.fontsReady = true;
    }
    try {
        headshotSfxLoad();
        bodyHitSfxLoad();
        slideSampleLoad();
    } catch (e) {}

    try {
        renderer.compile(scene, camera);
    } catch (e) {}
    let frames = 0;
    const warm = () => {
        try {
            renderer.render(scene, camera);
        } catch (e) {
            console.error('[起動] 描画で例外', e);
        }
        if (++frames < 4) {
            requestAnimationFrame(warm);
            return;
        }
        mapOk = true;
        check();
        maybeStartTour();
    };

    let tourStarted = false;
    const maybeStartTour = () => {
        if (tourStarted || !mapOk || !photosOk) return;
        tourStarted = true;
        warmAllModesTour(
            (label, i, n) => {
                tourLabel = label + 'を読み込み中 (' + (i + 1) + '/' + n + ')';
                check();
            },
            () => {
                tourLabel = '投票の写真を準備中';
                check();
                let mi = 0;
                const shoot = () => {
                    if (finished) return;
                    if (IS_IOS_DEVICE || mi >= DUEL_MAPS.length) {
                        tourOk = true;
                        check();
                        return;
                    }
                    if (blStaticMap[DUEL_MAPS[mi]]) {
                        mi++;
                        shoot();
                        return;
                    }
                    try {
                        getDuelMapThumbnail(DUEL_MAPS[mi]);
                    } catch (e) {}
                    mi++;
                    setTimeout(shoot, 30);
                };
                shoot();
            },
            () => finished
        );
    };
    requestAnimationFrame(warm);
    whenWeaponPhotosDone(() => {
        photosOk = true;
        check();
        maybeStartTour();
    });
    startWeaponPhotoIcons();
    poll();
}

// 非表示のマップはupdateMatrixWorldを飛ばす(r128はvisible=falseでも子まで回すので重い)
let hiddenMatrixSkipPaused = 0; // merge中は止めない
function skipHiddenMapMatrices() {
    const roots = [
        lobbyGroup,
        arenaGroup,
        duelArenaGroup,
        duelForestGroup,
        duelConstructionGroup,
        duelBridgeGroup,
        duelGroundMapGroup,
        duelStationGroup,
        duelDockGroup,
        duelRoomsGroup,
        duelSplashGroup,
    ];
    for (const g of roots) {
        if (!g || g.userData.hiddenMatrixSkip) continue;
        g.userData.hiddenMatrixSkip = true;
        const orig = g.updateMatrixWorld;
        g.updateMatrixWorld = function (force) {
            if (this.visible === false && hiddenMatrixSkipPaused === 0) return;
            orig.call(this, force);
        };
    }
}

function finishLoadingAndEnterGame() {
    if (!currentRoomId) connectToRoom(MAIN_LOBBY_ID);

    renderer.domElement.classList.add('loaded');
    startOverlay.style.opacity = '0';
    loadingBarWrap.style.opacity = '0';
    const t0 = performance.now(),
        enter = () =>
            showUpdateInfoIfFirstTime(() => {
                if (!isMobileDevice()) blRequestLock();
            });
    csDecide((ver) => {
        if (ver !== null) csStart(ver, enter);
        else setTimeout(enter, Math.max(0, 900 - (performance.now() - t0)));
    });
    setTimeout(() => {
        startOverlay.style.display = 'none';
        loadingBarWrap.style.display = 'none';
        if (isMobileDevice()) {
            document.getElementById('mobile-controls').style.display = 'block';
        }
    }, 900);
}
