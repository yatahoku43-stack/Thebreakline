const SFX_NOISE_VARIANTS = 4;
const _sfxNoiseCache = {};
function getSfxNoise(ctx, key, seconds, sampleFn) {
    let entry = _sfxNoiseCache[key];
    if (!entry || entry.ctx !== ctx) {
        const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
        const bufs = [];
        for (let v = 0; v < SFX_NOISE_VARIANTS; v++) {
            const b = ctx.createBuffer(1, len, ctx.sampleRate);
            const d = b.getChannelData(0);
            for (let i = 0; i < len; i++) d[i] = sampleFn(i, len);
            bufs.push(b);
        }
        entry = _sfxNoiseCache[key] = { ctx, bufs, next: 0 };
    }
    const buf = entry.bufs[entry.next];
    entry.next = (entry.next + 1) % entry.bufs.length;
    return buf;
}

function sfxDecay(k) {
    return (i, len) => (Math.random() * 2 - 1) * Math.exp(-i / (len * k));
}
function sfxHump(a) {
    return (i, len) => {
        const u = i / len;
        return (Math.random() * 2 - 1) * Math.sin(u * Math.PI) * (1 - u * a);
    };
}
function sfxFlat(i, len) {
    return Math.random() * 2 - 1;
}

const VOLUME_STORAGE_KEY = 'volumeSettings';
const VOLUME_DEFAULT = { master: 100, sfx: 100, bgm: 100, step: 100, slide: 60 }; // step=自分の足音 slide=自分のスライディング音(敵の音は変わらない)
let VOLUME_SETTINGS = (() => {
    try {
        const saved = JSON.parse(localStorage.getItem(VOLUME_STORAGE_KEY));
        if (saved && typeof saved === 'object') {
            return {
                master: clampVolumePercent(saved.master, VOLUME_DEFAULT.master),
                sfx: clampVolumePercent(saved.sfx, VOLUME_DEFAULT.sfx),
                bgm: clampVolumePercent(saved.bgm, VOLUME_DEFAULT.bgm),
                step: clampVolumePercent(saved.step, VOLUME_DEFAULT.step),
                slide: clampVolumePercent(saved.slide, VOLUME_DEFAULT.slide),
            };
        }
    } catch (e) {}
    return { ...VOLUME_DEFAULT };
})();
function clampVolumePercent(v, fallback) {
    v = Number(v);
    if (!isFinite(v)) return fallback;
    return Math.max(0, Math.min(100, v));
}
function saveVolumeSettings() {
    try {
        localStorage.setItem(VOLUME_STORAGE_KEY, JSON.stringify(VOLUME_SETTINGS));
    } catch (e) {}
}

const sfxMasterGainNodes = [];
function registerSfxMasterGain(node) {
    sfxMasterGainNodes.push(node);
}
function getSfxVolumeGain() {
    return (VOLUME_SETTINGS.master / 100) * (VOLUME_SETTINGS.sfx / 100);
}
function getBgmVolumeGain() {
    return (VOLUME_SETTINGS.master / 100) * (VOLUME_SETTINGS.bgm / 100);
}
function applyVolumeSettings() {
    const sfxGain = getSfxVolumeGain();
    for (const node of sfxMasterGainNodes) {
        if (!node || !node.gain) continue;
        try {
            const ctx = node.context;
            node.gain.cancelScheduledValues(ctx.currentTime);
            node.gain.setTargetAtTime(sfxGain, ctx.currentTime, 0.01);
        } catch (e) {
            node.gain.value = sfxGain;
        }
    }

    if (typeof refreshLobbyBgmVolume === 'function') refreshLobbyBgmVolume();
}
function setVolumeSetting(kind, value) {
    if (!(kind in VOLUME_SETTINGS)) return;
    VOLUME_SETTINGS[kind] = clampVolumePercent(value, VOLUME_DEFAULT[kind]);
    saveVolumeSettings();
    applyVolumeSettings();
}

class GunAudioEngine {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
    }
    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = getSfxVolumeGain();
            this.masterGain.connect(this.ctx.destination);
            registerSfxMasterGain(this.masterGain);
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    get destination() {
        return this.masterGain || this.ctx.destination;
    }

    playGunshot() {
        this.init();
        const now = this.ctx.currentTime;

        const buffer = getSfxNoise(this.ctx, 'gunshot', 0.5, sfxDecay(0.08));

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(6000, now);
        filter.frequency.exponentialRampToValueAtTime(180, now + 0.45);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(1.8, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        const subOsc = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        subOsc.type = 'sine';
        subOsc.frequency.setValueAtTime(220, now);
        subOsc.frequency.exponentialRampToValueAtTime(25, now + 0.38);

        subGain.gain.setValueAtTime(2.2, now);
        subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

        subOsc.connect(subGain);
        subGain.connect(this.masterGain);

        noise.start(now);
        subOsc.start(now);
        subOsc.stop(now + 0.48);
    }

    playMechanicalSnap(isBack = true) {
        this.init();
        const now = this.ctx.currentTime;
        const buffer = getSfxNoise(this.ctx, 'snap', 0.08, sfxDecay(0.2));
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = isBack ? 3200 : 4500;
        filter.Q.value = 5.0;

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.8, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        noise.start(now);
    }

    playDryClick() {
        this.init();
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'square';
        osc.frequency.setValueAtTime(1800, now);
        osc.frequency.exponentialRampToValueAtTime(120, now + 0.035);

        gain.gain.setValueAtTime(0.7, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start(now);
        osc.stop(now + 0.035);
    }

    playShellBounce() {
        this.init();
        const now = this.ctx.currentTime + 0.18 + Math.random() * 0.1;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(4200 + Math.random() * 1500, now);

        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start(now);
        osc.stop(now + 0.08);
    }

    playFistWhoosh() {
        this.init();
        const now = this.ctx.currentTime;

        const buffer = getSfxNoise(this.ctx, 'fistWhoosh', 0.16, sfxHump(0.35));
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(420, now);
        filter.frequency.exponentialRampToValueAtTime(1100, now + 0.16);
        filter.Q.value = 1.1;

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.32, now + 0.07);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        noise.start(now);
    }

    playEnergyZap(vol) {
        this.init();
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(2100 + Math.random() * 250, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.06);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 3800;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.14 * (vol || 1), now + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.08);
    }
}
const gunAudio = new GunAudioEngine();

function build9mmRoundForGun(brassMat, tipMat) {
    const group = new THREE.Group();
    const casingGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.28, 16);
    const casing = new THREE.Mesh(casingGeo, brassMat);
    casing.rotation.x = Math.PI / 2;
    group.add(casing);

    const tipGeo = new THREE.ConeGeometry(0.067, 0.15, 16);
    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.rotation.x = -Math.PI / 2;
    tip.position.z = 0.21;
    group.add(tip);

    return group;
}

const GLOCK_SCALE = 0.22;

const GLOCK_CHAMBER_ROUND_Z = -0.34;
