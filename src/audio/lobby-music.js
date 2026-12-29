const LOBBY_BGM_CEILING_Y = 8.8;
const LOBBY_BGM_VOLUME_NORMAL = 0.6;
const lobbyBgm = new THREE.PositionalAudio(lobbyAudioListener);
lobbyBgm.setLoop(true);
lobbyBgm.setVolume(LOBBY_BGM_VOLUME_NORMAL * getBgmVolumeGain());
lobbyBgm.panner.panningModel = 'HRTF';
lobbyBgm.setDistanceModel('inverse');
lobbyBgm.setRefDistance(4);
lobbyBgm.setRolloffFactor(1.3);
lobbyBgm.setMaxDistance(60);
const lobbyBgmEmitter = new THREE.Object3D();
lobbyBgmEmitter.position.set(0, LOBBY_BGM_CEILING_Y, 12);
lobbyBgmEmitter.add(lobbyBgm);
lobbyGroup.add(lobbyBgmEmitter);

const LOBBY_BGM_VOLUME_MUFFLED = 0.32;
const LOBBY_BGM_LOWPASS_OPEN = 20000;
const LOBBY_BGM_LOWPASS_MUFFLED = 900;
const LOBBY_BGM_MUFFLE_FADE = 0.6;
const lobbyBgmLowpass = lobbyAudioListener.context.createBiquadFilter();
lobbyBgmLowpass.type = 'lowpass';
lobbyBgmLowpass.frequency.value = LOBBY_BGM_LOWPASS_OPEN;
lobbyBgmLowpass.Q.value = 0.7;
lobbyBgm.setFilter(lobbyBgmLowpass);

const LOBBY_BGM_VOLUME_ROOM = 0.25;
const LOBBY_BGM_LOWPASS_ROOM = 650;
let lobbyBgmIsMuffled = false;
let lobbyBgmInRoom = false;

function lobbyBgmTargets() {
    let vol = LOBBY_BGM_VOLUME_NORMAL,
        freq = LOBBY_BGM_LOWPASS_OPEN;
    if (lobbyBgmIsMuffled) {
        vol = Math.min(vol, LOBBY_BGM_VOLUME_MUFFLED);
        freq = Math.min(freq, LOBBY_BGM_LOWPASS_MUFFLED);
    }
    if (lobbyBgmInRoom) {
        vol = Math.min(vol, LOBBY_BGM_VOLUME_ROOM);
        freq = Math.min(freq, LOBBY_BGM_LOWPASS_ROOM);
    }
    if (paBgmHush || facBgmOff) vol = 0;
    return { vol: vol * (1 - (tvm ? TVM.duck * tvm.duck : 0)), freq: freq }; // テレビのニュースの曲・映している動画の音が聞こえる間は下げる
}
function applyLobbyBgmState() {
    const ctx = lobbyAudioListener.context;
    if (!ctx) return;
    const now = ctx.currentTime;
    const t = lobbyBgmTargets();
    const targetFreq = t.freq;
    const targetVol = t.vol * getBgmVolumeGain();

    const freq = lobbyBgmLowpass.frequency;
    freq.cancelScheduledValues(now);
    freq.setValueAtTime(freq.value, now);

    freq.exponentialRampToValueAtTime(targetFreq, now + LOBBY_BGM_MUFFLE_FADE);
    const gain = lobbyBgm.gain.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(targetVol, now + LOBBY_BGM_MUFFLE_FADE);
}
function setLobbyBgmMuffled(muffled) {
    lobbyBgmIsMuffled = muffled;
    applyLobbyBgmState();
}

function setLobbyBgmInRoom(inRoom) {
    if (lobbyBgmInRoom === !!inRoom) return;
    lobbyBgmInRoom = !!inRoom;
    applyLobbyBgmState();
}

function refreshLobbyBgmVolume() {
    if (!lobbyBgm || !lobbyBgm.gain) return;
    const base = lobbyBgmTargets().vol;
    const ctx = lobbyAudioListener.context;
    const gain = lobbyBgm.gain.gain;
    try {
        gain.cancelScheduledValues(ctx.currentTime);
        gain.setTargetAtTime(base * getBgmVolumeGain(), ctx.currentTime, 0.05);
    } catch (e) {
        gain.value = base * getBgmVolumeGain();
    }
}

let lobbyBgmLoaded = false;
// テーマ曲(ロビーBGM)は GitHub の sfx/theme.mp3 から読む。読めなければ予備を使う(sfx/lobby_bgm.mp3 は、12/22〜27に流していた曲)
const LOBBY_BGM_URL = (typeof window !== 'undefined' && window.BL_BASE ? window.BL_BASE : './') + 'sfx/theme.mp3';
const LOBBY_BGM_FALLBACK_URL =
    'https://res.cloudinary.com/fz4rag2y/video/upload/v1789632462/RPReplay_Final1789632098_oktze8.mp3';
function onLobbyBgmBuffer(buffer) {
    lobbyBgm.setBuffer(buffer);
    lobbyBgmLoaded = true;
    lobbyBgmStart();
}
new THREE.AudioLoader().load(LOBBY_BGM_URL, onLobbyBgmBuffer, undefined, () => {
    new THREE.AudioLoader().load(LOBBY_BGM_FALLBACK_URL, onLobbyBgmBuffer);
});

function updateLobbyBgmPosition() {
    lobbyBgmEmitter.position.set(player.position.x, LOBBY_BGM_CEILING_Y, player.position.z);
}
// 許可が下りていて、ロビーにいて、曲が読めていれば鳴らす。何度呼んでもよい
function lobbyBgmStart() {
    if (lobbyAudioListener.context.state !== 'running' || gameMode !== 'lobby' || !lobbyBgmLoaded || lobbyBgm.isPlaying)
        return;
    lobbyBgm.play();
}
// 操作のたびに確かめる。鳴っている間は何もしない(電話や画面ロックで止められた後も、次の操作で戻る)
function unlockLobbyBgm() {
    const ctx = lobbyAudioListener.context;
    if (ctx.state === 'running') {
        lobbyBgmStart();
        return;
    }
    try {
        const p = ctx.resume();
        if (p && p.then) p.then(lobbyBgmStart, () => {});
    } catch (e) {}
}
for (const n of ['touchend', 'pointerup', 'mousedown', 'click', 'keydown'])
    window.addEventListener(n, unlockLobbyBgm, { capture: true, passive: true });
lobbyAudioListener.context.addEventListener('statechange', lobbyBgmStart);
