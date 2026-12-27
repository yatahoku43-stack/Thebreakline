const BREAK_SCALE = 1.0;
const BREAK = {
    scale: BREAK_SCALE,
    doorZ: 4.5,
    doorW: 2.0,
    doorH: 2.4,
    wallX: -11.6,
    xIn: -11.9,
    xBack: -11.9 - 7.0 * BREAK_SCALE,
    zMin: 4.5 - 4.0 * BREAK_SCALE,
    zMax: 4.5 + 4.0 * BREAK_SCALE,
    height: 3.4 * BREAK_SCALE,
    tvY: 3.4 * (BREAK_SCALE / 1.6),
};

const BREAK_LIGHT = { color: 0xffffff, intensity: 0.09, distance: 30, decay: 2, drop: 0.6 };

const lobbySeats = [];
const lobbySeat = { active: false, seat: null, t: 1, fromX: 0, fromY: 0, fromZ: 0, grace: 0 };
const breakDoor = { pivot: null, collider: null, angle: 0, target: 0, hold: 0, dir: 1 };

const smokeDoor = { pivot: null, collider: null, angle: 0, target: 0, hold: 0, dir: 1, x: 0, z: 0, w: 0.9, h: 2.1 };
const smokeFans = [];
