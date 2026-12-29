let onlineEnabled = false;

let fullSyncActive = false;
let currentRoomId = null;
let fbDb = null;
let myRoomRef = null;
let myPresenceRef = null;
let presenceRef = null;
let presenceCount = 0;
let eventsRef = null;

let stalePlayerCleanupTimer = null;
const STALE_PLAYER_CHECK_INTERVAL_MS = 10000;
const STALE_PLAYER_TIMEOUT_MS = 15000;
const remotePlayers = {};

const remoteMeta = {};

const remoteHitMeshes = [];

function createRemoteWeaponModel(weaponKey) {
    const wcfg = WEAPON_REGISTRY[weaponKey];
    if (!wcfg) return null;
    const model = wcfg.buildModel();
    model.userData.weaponKey = weaponKey;
    model.userData.isRifle = wcfg.isRifle;

    model.userData.isAR = !!model.userData.isAR;
    model.visible = true;
    return model;
}
