// config.js — the numbers that shape the isle: the isometric view scale, the world size, the rules
// of levity, and the six block kinds with their weight, toughness and the colour of each face.
//
// The twist lives in WEIGHT. Every block has a mass, the isle's altitude is set by the mass it
// still carries, and so mining and building pull the same lever from opposite ends.

export const VIEW = { tileW: 46, tileH: 23, blockH: 24 };

export const WORLD = { sizeX: 16, sizeZ: 16, sizeY: 9, radius: 7.4, centerX: 7.5, centerZ: 7.5 };

export const RULES = {
  ringAlt: 22, // sky altitude of the Lantern Ring you climb to
  winRadius: 4.4, // you must be over the isle's heart to be taken up
  liftPerWeight: 0.62, // sky units gained per unit of mass taken off the isle
  reach: 4.6, // how far the keeper can work a block, in blocks
  moveSpeed: 4.4, // blocks per second
  gravity: 34,
  seaStart: -8, // the cloud sea starts this far under the keel
  seaRate: 0.1, // sky units per second at the start...
  seaAccel: 0.0018, // ...and it quickens by this much every second
  warnGap: 5.5, // the tide is "close" within this many units
  carryCap: 99,
};

export const BLOCKS = {
  keel: {
    name: 'Keelstone',
    weight: 0,
    hardness: Infinity,
    breakable: false,
    top: '#313650',
    left: '#282d44',
    right: '#1e2236',
    glow: 0,
  },
  loam: {
    name: 'Loam',
    weight: 1,
    hardness: 0.8,
    breakable: true,
    top: '#a9784f',
    left: '#875c3b',
    right: '#6d4a30',
    glow: 0,
  },
  chalk: {
    name: 'Chalk',
    weight: 0.8,
    hardness: 0.62,
    breakable: true,
    top: '#dcd6c4',
    left: '#b8b29f',
    right: '#9a9484',
    glow: 0,
  },
  pumice: {
    name: 'Pumice',
    weight: 0.35,
    hardness: 0.45,
    breakable: true,
    top: '#f6efe1',
    left: '#d9cebd',
    right: '#bdb2a1',
    glow: 0,
  },
  basalt: {
    name: 'Basalt',
    weight: 2.4,
    hardness: 1.25,
    breakable: true,
    top: '#5d6884',
    left: '#485068',
    right: '#373e53',
    glow: 0,
  },
  emberglass: {
    name: 'Emberglass',
    weight: 3.2,
    hardness: 1.5,
    breakable: true,
    top: '#8ff0dc',
    left: '#46cdbc',
    right: '#2ea29a',
    glow: 1,
  },
};

export const HOTBAR = ['loam', 'chalk', 'pumice', 'basalt'];

export const PALETTE = {
  skyTop: '#100e28',
  skyMid: '#2a2860',
  skyLow: '#6c4a7c',
  horizon: '#e59a6d',
  seaDeep: '#2a2248',
  seaGlow: '#ffc48a',
  ring: '#ffd98a',
  ringCore: '#fff6d8',
  gold: '#f4cf87',
  ink: '#0d0b1a',
};
