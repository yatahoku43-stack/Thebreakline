const raycaster = new THREE.Raycaster();
let collidableMeshes = getCollidableMeshes();

setGameMode('lobby');

animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------- 効果音: 前からの関数の差し替え(snx*)。作り置きがまだの間は、前の音が鳴る ----------
{
    const pos1 = (a) => {
            for (const v of a) if (v && v.isVector3) return v;
            return null;
        },
        at = (f) =>
            function (...a) {
                const p = pos1(a);
                return p ? snxAt(p, () => f.apply(this, a), SNX.at && SNX.at.key) : f.apply(this, a);
            };
    const gun = (n, f, o) =>
        function (p) {
            const q = p && p.isVector3 ? p : null;
            if (!snxPlay(n, Object.assign({ pos: q, ref: 8, far: 100 }, o))) f.apply(this, arguments);
        };
    playErifleShotSound = gun('erifle', playErifleShotSound);
    playExoShotSound = gun('exo', playExoShotSound);
    playCrossbowShotSound = gun('crossbow', playCrossbowShotSound, { ref: 6, far: 60 });
    playGlShotSound = gun('gl', playGlShotSound);
    {
        const o = playRpgLaunchSound;
        playRpgLaunchSound = function (p) {
            if (!snxShot('rpg', p && p.isVector3 ? p : null)) o.call(this, p);
        };
    }
    playFlareShotSound = gun('flare', playFlareShotSound);
    playGunbladeShotSound = (p) => gunAudio.playGunshot('gunblade', p);
    playMapBoing = () => {
        if (!snxPlay('boing')) playJumpPadSound();
    };
    const ex = playExplosionSound;
    playExplosionSound = function (p) {
        const q = p && p.isVector3 ? p : null;
        snxPlay('boom', { pos: q, ref: 14, far: 140 });
        snxPlay('debris', { pos: q, ref: 10, far: 60 });
        if (SNX.on) {
            snxPlay('t_' + (SNX.env === 'room' ? 'room' : 'out'), {
                pos: q,
                ref: 20,
                far: 130,
                vol: 1.3,
                rate: 0.72,
                wait: 0.04,
            });
            if (q) {
                const d = q.distanceTo(camera.position);
                snxMuffle(d);
                if (d < 30) snxDuck(0.9);
            }
        }
        return snxAt(q, () => ex.call(this, p));
    };
    // 場所の分かる音は、左右に振る(大きさは前の計算のまま)
    playFlashbangSound = at(playFlashbangSound);
    playSickleSwingSound = at(playSickleSwingSound);
    playDaggerThrowSound = at(playDaggerThrowSound);
    playDaggerDrawSound = at(playDaggerDrawSound);
    playGunbladeSwingSound = at(playGunbladeSwingSound);
    playExoBurstSound = at(playExoBurstSound);
    playExoSlingSound = at(playExoSlingSound);
    playOrbWhistleSound = at(playOrbWhistleSound);
    playOrbBlastSound = at(playOrbBlastSound);
    playCoolerShotSound = at(playCoolerShotSound);
    playIceShatterSound = at(playIceShatterSound);
    playIceKillShatterSound = at(playIceKillShatterSound);
    playFlareIgniteSound = at(playFlareIgniteSound);
    playBrickBuildSound = at(playBrickBuildSound);
    playJumpPadPlaceSound = at(playJumpPadPlaceSound);
    playLanceThrustSound = at(playLanceThrustSound);
    playLanceThrowSound = at(playLanceThrowSound);
    playLanceStickSound = at(playLanceStickSound);
    playLancePullSound = at(playLancePullSound);
    playLanceBounceSound = at(playLanceBounceSound);
    playLanceDeflectSound = at(playLanceDeflectSound);
    playGrappleHitSound = at(playGrappleHitSound);
    playWarpArriveSound = at(playWarpArriveSound);
    playWarpNoiseSound = at(playWarpNoiseSound);
    playEpistolZapAt = at(playEpistolZapAt);
    // 前の合成音に、作り置きの層を重ねる(前の音の形は残るので、何の音かは変わらない)
    const lay = (f, n, o) =>
        function (...a) {
            const p = pos1(a);
            snxPlay(n, Object.assign({ pos: p || undefined, ref: 6, far: 45 }, o));
            return f.apply(this, a);
        };
    playShieldBlockSound = lay(playShieldBlockSound, 'metalHit');
    playShieldBreakSound = lay(playShieldBreakSound, 'shBreak');
    playShieldBashSwingSound = lay(playShieldBashSwingSound, 'whBig');
    playLanceDeflectSound = lay(playLanceDeflectSound, 'metalHit');
    playLanceThrustSound = lay(playLanceThrustSound, 'spear', { vol: 0.8 });
    playLanceThrowSound = lay(playLanceThrowSound, 'spear', { rate: 0.82 });
    playLanceStickSound = lay(playLanceStickSound, 'stick');
    playLancePullSound = lay(playLancePullSound, 'spear', { rate: 1.2, vol: 0.6 });
    playLanceBounceSound = lay(playLanceBounceSound, 'metalHit', { vol: 0.7, rate: 1.2 });
    playGlassShatterSound = lay(playGlassShatterSound, 'glass');
    playFireIgniteSound = lay(playFireIgniteSound, 'fireUp');
    playFlareIgniteSound = lay(playFlareIgniteSound, 'fireUp', { rate: 1.25, vol: 0.8 });
    playSmokePopSound = lay(playSmokePopSound, 'smoke');
    playFlashbangSound = lay(playFlashbangSound, 'bang', { ref: 10, far: 70 });
    playCoolerShotSound = lay(playCoolerShotSound, 'frost');
    playIceShatterSound = lay(playIceShatterSound, 'ice');
    playIceKillShatterSound = lay(playIceKillShatterSound, 'ice', { rate: 0.8, vol: 1.3 });
    playOrbBlastSound = lay(playOrbBlastSound, 'energy', { ref: 12, far: 90 });
    playExoBurstSound = lay(playExoBurstSound, 'energy', { rate: 1.35, vol: 0.7 });
    playExoSlingSound = lay(playExoSlingSound, 'zap', { rate: 0.8, vol: 0.8 });
    playEpistolZapAt = lay(playEpistolZapAt, 'zap', { vol: 0.7 });
    {
        const z = GunAudioEngine.prototype.playEnergyZap;
        GunAudioEngine.prototype.playEnergyZap = function (v) {
            snxPlay('zap', { vol: 0.8 });
            return z.call(this, v);
        };
    }
    playWarpArriveSound = lay(playWarpArriveSound, 'warp');
    playGrappleFireSound = lay(playGrappleFireSound, 'hook');
    playGrappleHitSound = lay(playGrappleHitSound, 'stick', { rate: 1.3 });
    playMechanicalPlaceSound = lay(playMechanicalPlaceSound, 'place');
    playJumpPadPlaceSound = lay(playJumpPadPlaceSound, 'place', { rate: 0.85 });
    playBrickBuildSound = lay(playBrickBuildSound, 'brick');
    playFinisherFallSound = lay(playFinisherFallSound, 'land', { vol: 0.7 });
    playJumpPadSound = lay(playJumpPadSound, 'boing', { vol: 0.55, rate: 1.15 });
    playSickleSwingSound = lay(playSickleSwingSound, 'whBlade', { wait: 0.06 });
    playSickleDashSound = lay(playSickleDashSound, 'whBlade', { rate: 0.75, vol: 1.2 });
    playDaggerThrowSound = lay(playDaggerThrowSound, 'whBlade', { rate: 1.3, vol: 0.7 });
    playDaggerDrawSound = lay(playDaggerDrawSound, 'eqBlade', { vol: 0.7 });
    playGunbladeSwingSound = lay(playGunbladeSwingSound, 'whBig', { vol: 0.7 });
    playChainsawPull = lay(playChainsawPull, 'rev', { rate: 0.8 });
    playChainsawSwingRev = lay(playChainsawSwingRev, 'rev');
    playWarHornSound = lay(playWarHornSound, 'horn', { ref: 20, far: 90 });
    playFlareInsertSound = lay(playFlareInsertSound, 'r_in', { rate: 1.1, vol: 0.7 });
    playFlareSnapCloseSound = lay(playFlareSnapCloseSound, 'r_slap');
    playFlareBreakOpenSound = lay(playFlareBreakOpenSound, 'r_out', { rate: 0.9, vol: 0.8 });
    playXbowLockSound = lay(playXbowLockSound, 'snapF');
    // 爆発物が割れた場所から鳴らす(前は、遠くても目の前で鳴っていた)
    const from = (f) =>
        function (p) {
            return snxAt(p, () => f.apply(this, arguments), undefined, 1);
        };
    shatterMolotov = from(shatterMolotov);
    popSmokeGrenade = from(popSmokeGrenade);
    igniteFlareZone = from(igniteFlareZone);
    // リロードなどの部品の音に重ねる層(武器の大きさで高さを変える)
    const RATE = {
            glock: 1.2,
            uzi: 1.12,
            wildcat: 1.15,
            burst: 1.04,
            sniper: 0.86,
            dmr: 0.92,
            hmg: 0.72,
            kar98k: 0.92,
        },
        RL = {
            magOut: 'r_out',
            magIn: 'r_in',
            magTap: 'r_slap',
            slap: 'r_slap',
            drop: 'r_slap',
            pat: 'r_slap',
            boltBack: 'snapB',
            boltFwd: 'snapF',
            pstBack: 'snapB',
            slideBack: 'snapB',
            slideFwd: 'snapF',
            stopBack: 'latch',
            lock: 'snapF',
            clipIn: 'r_in',
            roundIn: 'snapF',
            loadSeat: 'r_in',
            seat: 'r_in',
            shut: 'r_slap',
            close: 'r_slap',
            open: 'r_out',
            cloth: 'cloth',
            belt: 'cloth',
            rub: 'cloth',
            magClick: 'latch',
            hmgOpen: 'snapB',
            hmgShut: 'r_slap',
            hmgBox: 'r_in',
            chgBack: 'snapB',
            nailIn: 'r_in',
            ring: 'metalHit',
        };
    const part = (n, v) => {
        const b = RL[n];
        if (b)
            snxPlay(b, {
                vol: (v === undefined ? 1 : v) * (n === 'ring' ? 0.25 : n === 'pat' ? 0.5 : 0.8),
                rate: RATE[snxKey()] || 1,
                ref: 2.5,
                far: 16,
            });
        if (n === 'eject') snxPlay('sh_hard', { wait: 0.42, rate: 0.9, ref: 3, far: 14 });
    };
    const SHOT = { hmg: 'g_hmg', mini: 'g_mini', aim: 'g_aim', death: 'g_death' },
        CL = {
            nail: 'g_nail',
            slam: 'slamS',
            whoosh: 'whBig',
            slash: 'whBlade',
            blink: 'warp',
            wall: 'energy',
            god: 'warp',
            over: 'smoke',
            boomOut: 'whBig',
            boomDrop: 'i_wood',
        };
    const mesh = (f) =>
            function (n, m, v) {
                return m && m !== player && m.position
                    ? snxAt(m.position, () => f(n, m, v), snxMeshKey(m))
                    : f(n, m, v);
            },
        snxMeshKey = (m) => {
            const e = findRemoteEntryByMesh(m);
            return e && e.weaponKey;
        };
    const ch = chtSound;
    chtSound = mesh((n, m, v) => {
        if (SHOT[n]) {
            if (snxShot(SHOT[n], null, v)) return;
        } else if (n === 'nail') {
            if (snxPlay('g_nail', { vol: v, ref: 7, far: 60 })) return;
        } else if (CL[n]) snxPlay(CL[n], { vol: (v === undefined ? 1 : v) * 0.7, ref: 6, far: 45 });
        part(n, v);
        ch(n, m, v);
    });
    const rv = revSound;
    revSound = mesh((n, m, v) => {
        if (n === 'eject') {
            rv(n, m, v);
            return;
        }
        part(n, v);
        rv(n, m, v);
    });
    K98_SND.shot = null;
    const ks = k98Sound;
    k98Sound = function (n, v) {
        if (n === 'shot') {
            if (!snxShot('g_kar98k')) gunAudio.playGunshot('kar98k');
            return;
        }
        part(n, v);
        ks(n, v);
    };
}
