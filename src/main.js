import * as THREE from "three";
import { APP_VERSION } from "./version.js?v=0.1.56";

const game = document.querySelector("#game");
const canvas = document.querySelector("#scene");
const startLayer = document.querySelector("#startLayer");
const startButton = document.querySelector("#startButton");
const hotbar = document.querySelector("#hotbar");
const readout = document.querySelector("#readout");
const joystick = document.querySelector("#joystick");
const joystickKnob = document.querySelector("#joystickKnob");
const versionBadge = document.querySelector("#versionBadge");
const lessonBadge = document.querySelector("#lessonBadge");
const lessonPrompt = document.querySelector("#lessonPrompt");
const lessonWord = document.querySelector("#lessonWord");
const survivalBadge = document.querySelector("#survivalBadge");
const survivalTime = document.querySelector("#survivalTime");
const healthMeter = document.querySelector("#healthMeter");
const healthCells = Array.from(document.querySelectorAll("#healthBar .health-cell"));
const survivalGear = document.querySelector("#survivalGear");
const craftToggle = document.querySelector("#craftToggle");
const soundToggle = document.querySelector("#soundToggle");
const worldToggle = document.querySelector("#worldToggle");
const clearInventoryButton = document.querySelector("#clearInventory");
const resetWorldButton = document.querySelector("#resetWorld");
const itemActionButton = document.querySelector("[data-action='use']");
const doorActionButton = document.querySelector("[data-action='door']");
const craftPanel = document.querySelector("#craftPanel");
const craftClose = document.querySelector("#craftClose");
const craftOutput = document.querySelector("#craftOutput");
const craftInventory = document.querySelector("#craftInventory");
const backpackInventory = document.querySelector("#backpackInventory");
const recipeBook = document.querySelector("#recipeBook");
const craftCells = [...document.querySelectorAll("[data-craft-index]")];

versionBadge.textContent = `v${APP_VERSION}`;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8fc2e5);
scene.fog = new THREE.FogExp2(0x9fc9df, 0.012);
const daySkyColor = new THREE.Color(0x8fc2e5);
const dayFogColor = new THREE.Color(0x9fc9df);
const nightSkyColor = new THREE.Color(0x071027);
const nightFogColor = new THREE.Color(0x111a35);
const skyMixColor = new THREE.Color();
const fogMixColor = new THREE.Color();

const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.08, 240);
camera.rotation.order = "YXZ";

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance",
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const worldGroup = new THREE.Group();
scene.add(worldGroup);
const dropsGroup = new THREE.Group();
scene.add(dropsGroup);
const animalGroup = new THREE.Group();
scene.add(animalGroup);
const humanGroup = new THREE.Group();
scene.add(humanGroup);
const zombieGroup = new THREE.Group();
scene.add(zombieGroup);

const hemi = new THREE.HemisphereLight(0xcdeaff, 0x4d3b25, 1.42);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xfff0ba, 2.35);
sun.position.set(18, 30, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -62;
sun.shadow.camera.right = 62;
sun.shadow.camera.top = 62;
sun.shadow.camera.bottom = -62;
sun.shadow.camera.near = 4;
sun.shadow.camera.far = 130;
sun.shadow.bias = -0.00022;
sun.shadow.normalBias = 0.045;
scene.add(sun);
scene.add(sun.target);

const gadgetLight = new THREE.PointLight(0xffe6a8, 0, 18, 2.1);
gadgetLight.castShadow = false;
scene.add(gadgetLight);

const CHUNK_SIZE = 16;
const ACTIVE_CHUNK_RADIUS = 4;
const BASE_Y = -20;
const MAX_SCAN_Y = 96;
const WATER_Y = 2;
const WATER_FLOW_INTERVAL = 0.16;
const WATER_SPREAD_DISTANCE = 6;
const WATER_UPDATES_PER_STEP = 140;
const PLAYER_EYE = 1.64;
const PLAYER_RADIUS = 0.32;
const PLAYER_HEIGHT = 1.78;
const PLAYER_STEP_HEIGHT = 1.05;
const STUCK_RESCUE_SECONDS = 0.45;
const LOST_RESCUE_SECONDS = 4.2;
const HOTBAR_SIZE = 9;
const INVENTORY_STORAGE_KEY = "luobin-hu.block-world.inventory.v1";
const INVENTORY_STORAGE_BACKUP_KEY = "luobin-hu.block-world.inventory.backup.v1";
const INVENTORY_COOKIE_KEY = "luobin_hu_inventory_v1";
const WORLD_EDITS_STORAGE_PREFIX = "luobin-hu.block-world.edits.v1";
const WORLD_EDITS_BACKUP_PREFIX = "luobin-hu.block-world.edits.backup.v1";
const PICKUP_RADIUS = 1.65;
const MAGNET_PICKUP_RADIUS = 5.2;
const MAX_ANIMALS = 46;
const MAX_HUMANS = 34;
const ANIMAL_CHUNK_CHANCE = 0.34;
const ANIMAL_CLEAR_RADIUS = 6;
const DAY_SECONDS = 60;
const NIGHT_SECONDS = 60;
const FULL_DAY_SECONDS = DAY_SECONDS + NIGHT_SECONDS;
const MAX_HEALTH = 5;
const HUMAN_MAX_HEALTH = 5;
const ANIMAL_ATTACK_RANGE = 1.12;
const ANIMAL_ATTACK_INTERVAL = 1.2;
const ANIMAL_FIGHT_SEARCH_RANGE = 5.2;
const ANIMAL_FIGHT_FORGET_RANGE = 8.2;
const ANIMAL_FIGHT_SCAN_INTERVAL = 0.46;
const MAX_ZOMBIES = 14;
const ZOMBIE_SPAWN_INTERVAL = 4.2;
const ZOMBIE_ATTACK_RANGE = 1.15;
const ZOMBIE_ATTACK_INTERVAL = 1.25;
const ZOMBIE_HIT_DAMAGE = 1;
const EXPOSED_NEIGHBORS = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];
const WORLD_MODS = [
  {
    id: "meadow",
    label: "Grass",
    zh: "草原世界",
    seed: 0,
    topBlock: 1,
    nearBlock: 2,
    shoreBlock: 6,
    shoreFillBlock: 6,
    spawnBlocks: [1],
    treeGroundBlocks: [1],
    waterLevel: 2,
    treeChance: 0.045,
    animalChance: 0.34,
    animalNeedsGrass: true,
    village: { chance: 0.07, wall: 23, roof: 7, path: 6, floor: 23, humans: 3 },
    terrain: { base: 4.8, rollX: 1.5, rollZ: 1.2, rollMix: 1.1, layer: 9.4, river: 4.8, min: 0, max: 13 },
    daySky: 0x8fc2e5,
    dayFog: 0x9fc9df,
    nightSky: 0x071027,
    nightFog: 0x111a35,
    fogDensity: 0.012,
    nightFogDensity: 0.03,
    hemiSky: 0xcdeaff,
    hemiGround: 0x4d3b25,
    sunColor: 0xfff0ba,
  },
  {
    id: "desert",
    label: "Desert",
    zh: "沙漠世界",
    seed: 37,
    topBlock: 6,
    nearBlock: 6,
    shoreBlock: 6,
    shoreFillBlock: 6,
    spawnBlocks: [6],
    treeGroundBlocks: [],
    waterLevel: -3,
    treeChance: 0,
    animalChance: 0.12,
    animalNeedsGrass: false,
    village: { chance: 0.06, wall: 6, roof: 7, path: 6, floor: 6, humans: 2 },
    terrain: { base: 3.7, rollX: 0.62, rollZ: 0.7, rollMix: 0.46, layer: 5.6, river: 1.1, min: 1, max: 9 },
    daySky: 0xd8b56f,
    dayFog: 0xd7bd82,
    nightSky: 0x160f22,
    nightFog: 0x33233a,
    fogDensity: 0.014,
    nightFogDensity: 0.034,
    hemiSky: 0xffe5a3,
    hemiGround: 0x6e5126,
    sunColor: 0xffd37a,
  },
  {
    id: "snow",
    label: "Snow",
    zh: "雪地世界",
    seed: 73,
    topBlock: 31,
    nearBlock: 2,
    shoreBlock: 31,
    shoreFillBlock: 2,
    spawnBlocks: [31],
    treeGroundBlocks: [31],
    waterLevel: 1,
    frozenWater: true,
    treeChance: 0.024,
    animalChance: 0.24,
    animalNeedsGrass: false,
    village: { chance: 0.065, wall: 31, roof: 23, path: 32, floor: 23, humans: 2 },
    terrain: { base: 5.6, rollX: 1.15, rollZ: 1.65, rollMix: 0.9, layer: 8.8, river: 2.1, min: 2, max: 16 },
    daySky: 0xb8d9ee,
    dayFog: 0xc8dde7,
    nightSky: 0x0a1730,
    nightFog: 0x192947,
    fogDensity: 0.016,
    nightFogDensity: 0.038,
    hemiSky: 0xe2f8ff,
    hemiGround: 0x5f7280,
    sunColor: 0xf1fbff,
  },
  {
    id: "crystal",
    label: "Gem",
    zh: "宝石世界",
    seed: 129,
    topBlock: 3,
    nearBlock: 3,
    shoreBlock: 3,
    shoreFillBlock: 3,
    spawnBlocks: [3, 18, 19, 20, 21, 22],
    treeGroundBlocks: [],
    waterLevel: 0,
    treeChance: 0,
    animalChance: 0.08,
    animalNeedsGrass: false,
    crystalSurface: true,
    village: { chance: 0.035, wall: 18, roof: 22, path: 3, floor: 18, humans: 1 },
    terrain: { base: 4.1, rollX: 2.1, rollZ: 1.8, rollMix: 2.5, layer: 11.5, river: 0.8, min: 0, max: 15 },
    daySky: 0x74c9d5,
    dayFog: 0x79c5ce,
    nightSky: 0x07122a,
    nightFog: 0x11213b,
    fogDensity: 0.013,
    nightFogDensity: 0.029,
    hemiSky: 0xbefaff,
    hemiGround: 0x304450,
    sunColor: 0xc8ffff,
  },
  {
    id: "shadow",
    label: "Night",
    zh: "暗夜世界",
    seed: 211,
    topBlock: 3,
    nearBlock: 3,
    shoreBlock: 7,
    shoreFillBlock: 3,
    spawnBlocks: [3, 7, 12, 20],
    treeGroundBlocks: [3, 7],
    waterLevel: 1,
    treeChance: 0.012,
    animalChance: 0.05,
    animalNeedsGrass: false,
    shadowSurface: true,
    village: { chance: 0.032, wall: 7, roof: 20, path: 3, floor: 7, humans: 1 },
    terrain: { base: 5.2, rollX: 1.8, rollZ: 1.4, rollMix: 1.3, layer: 10.2, river: 3.2, min: 0, max: 14 },
    daySky: 0x27344b,
    dayFog: 0x334056,
    nightSky: 0x050815,
    nightFog: 0x0c1020,
    fogDensity: 0.018,
    nightFogDensity: 0.044,
    hemiSky: 0x6e85a8,
    hemiGround: 0x1e1a24,
    sunColor: 0x9bb2ff,
  },
];

const world = new Map();
const chunks = new Map();
const edits = new Map();
const editsByChunk = new Map();
const waterTiles = new Map();
const drops = new Map();
const animals = new Map();
const humans = new Map();
const zombies = new Map();
const cubeGeometry = new THREE.BoxGeometry(1, 1, 1);
const propGeometryCache = new Map();
const gemDropGeometry = new THREE.OctahedronGeometry(0.34, 0);
const pebbleDropGeometry = new THREE.DodecahedronGeometry(0.28, 0);
const leafDropGeometry = new THREE.IcosahedronGeometry(0.26, 0);
const logDropGeometry = new THREE.CylinderGeometry(0.2, 0.2, 0.56, 12);
const lampOrbGeometry = new THREE.SphereGeometry(0.2, 14, 10);
const meatGeometry = new THREE.BoxGeometry(0.62, 0.18, 0.42);
const meatFatGeometry = new THREE.BoxGeometry(0.48, 0.05, 0.13);
const waterGeometry = new THREE.BoxGeometry(1, 0.72, 1);
const waterMaterial = new THREE.MeshStandardMaterial({
  color: 0x4ea7d8,
  emissive: 0x0b3852,
  emissiveIntensity: 0.14,
  transparent: true,
  opacity: 0.56,
  roughness: 0.18,
  metalness: 0,
});
const animalHealthBackMaterial = new THREE.MeshBasicMaterial({
  color: 0x2b1717,
  transparent: true,
  opacity: 0.76,
  depthWrite: false,
  side: THREE.DoubleSide,
});
const animalHealthFillMaterial = new THREE.MeshBasicMaterial({
  color: 0x53e06a,
  transparent: true,
  opacity: 0.92,
  depthWrite: false,
  side: THREE.DoubleSide,
});
const animalHealthLowMaterial = new THREE.MeshBasicMaterial({
  color: 0xffc34a,
  transparent: true,
  opacity: 0.95,
  depthWrite: false,
  side: THREE.DoubleSide,
});
const animalHealthDangerMaterial = new THREE.MeshBasicMaterial({
  color: 0xff4b4b,
  transparent: true,
  opacity: 0.95,
  depthWrite: false,
  side: THREE.DoubleSide,
});
const dummy = new THREE.Object3D();
let blockMeshes = [];
let waterMesh;
let selectedHit = null;
let selectedAnimalHit = null;
let selectedHumanHit = null;
let selectedZombieHit = null;
let selectedDoorCoord = null;
let waterFlowTimer = 0;
let nextDropId = 1;
let nextAnimalId = 1;
let nextHumanId = 1;
let nextZombieId = 1;
let debugSyncTimer = 0;
let worldEditsSaveTimer = 0;
let worldEditsSaveSuspended = false;
let footstepDistance = 0;
let waterSoundTimer = 0;
let lastSpokenWord = "";
let lastSpeechAt = 0;
let lastAnimalFightReadoutAt = 0;
let lastWarmReadoutAt = 0;
const openDoors = new Set();
const activeFurnaces = new Map();
const activeLamps = new Map();

const sound = {
  enabled: true,
  context: null,
  master: null,
  noiseBuffer: null,
  waterSource: null,
  waterGain: null,
  waterFilter: null,
};

const raycaster = new THREE.Raycaster();
raycaster.far = 7.2;
const rayDirection = new THREE.Vector3();

const highlight = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(1.026, 1.026, 1.026)),
  new THREE.LineBasicMaterial({ color: 0xffef9a, transparent: true, opacity: 0.95 }),
);
highlight.visible = false;
scene.add(highlight);

const state = {
  started: false,
  selectedBlock: 1,
  keys: new Set(),
  touchMove: { x: 0, y: 0 },
  yaw: -0.72,
  pitch: -0.22,
  lookPointer: null,
  lookX: 0,
  lookY: 0,
  craftingOpen: false,
  energy: 72,
  health: MAX_HEALTH,
  equippedArmor: null,
  equippedShield: null,
  timeOfDay: 0,
  isNight: false,
  worldIndex: 0,
  zombieSpawnTimer: 1.4,
  lastSafePosition: null,
  stuckTimer: 0,
  airTimer: 0,
  rescueCooldown: 0,
  lessonTarget: "sheep",
  lessonCount: 0,
  animalFightCount: 0,
  gadgetLightTimer: 0,
  magnetTimer: 0,
  warmTimer: 0,
  seatedAt: null,
  sleepingAt: null,
  sleepTimer: 0,
  clearInventoryArmedUntil: 0,
  resetWorldArmedUntil: 0,
};

const player = {
  x: 2,
  feetY: 8,
  z: 7,
  velocityY: 0,
  onGround: false,
};

function mulberry32(seed) {
  return () => {
    let value = (seed += 0x6d2b79f5);
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function shadeColor(hex, amount) {
  const color = new THREE.Color(hex);
  color.r = THREE.MathUtils.clamp(color.r + amount, 0, 1);
  color.g = THREE.MathUtils.clamp(color.g + amount, 0, 1);
  color.b = THREE.MathUtils.clamp(color.b + amount, 0, 1);
  return `#${color.getHexString()}`;
}

function textureFromCanvas(canvasElement) {
  const texture = new THREE.CanvasTexture(canvasElement);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestMipmapNearestFilter;
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return texture;
}

function drawPixelNoise(ctx, rand, palette, count, minSize = 1, maxSize = 5) {
  for (let i = 0; i < count; i += 1) {
    const size = Math.floor(minSize + rand() * (maxSize - minSize + 1));
    const x = Math.floor(rand() * (64 - size));
    const y = Math.floor(rand() * (64 - size));
    ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
    ctx.globalAlpha = 0.22 + rand() * 0.46;
    ctx.fillRect(x, y, size, size);
  }
  ctx.globalAlpha = 1;
}

function addTextureEdges(ctx) {
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(0, 0, 64, 2);
  ctx.fillRect(0, 0, 2, 64);
  ctx.fillStyle = "rgba(0,0,0,0.16)";
  ctx.fillRect(0, 62, 64, 2);
  ctx.fillRect(62, 0, 2, 64);
}

function newTextureCanvas(base) {
  const texCanvas = document.createElement("canvas");
  texCanvas.width = 64;
  texCanvas.height = 64;
  const ctx = texCanvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 64, 64);
  return { texCanvas, ctx };
}

function makeSimpleTexture(seed, base, palette) {
  const rand = mulberry32(seed);
  const { texCanvas, ctx } = newTextureCanvas(base);
  drawPixelNoise(ctx, rand, palette, 210, 1, 5);
  addTextureEdges(ctx);
  return textureFromCanvas(texCanvas);
}

function makeGrassTopTexture() {
  const rand = mulberry32(1001);
  const { texCanvas, ctx } = newTextureCanvas("#5e9f3d");
  drawPixelNoise(ctx, rand, ["#7fc352", "#4b8133", "#b0d76d", "#3f6b2a"], 270, 1, 5);
  for (let i = 0; i < 62; i += 1) {
    const x = Math.floor(rand() * 64);
    const y = Math.floor(rand() * 64);
    const h = 3 + Math.floor(rand() * 8);
    ctx.fillStyle = rand() > 0.5 ? "#88c95a" : "#315d2a";
    ctx.fillRect(x, y, 1, h);
  }
  addTextureEdges(ctx);
  return textureFromCanvas(texCanvas);
}

function makeGrassSideTexture() {
  const rand = mulberry32(1002);
  const { texCanvas, ctx } = newTextureCanvas("#7a5133");
  drawPixelNoise(ctx, rand, ["#91613b", "#5f3d27", "#a4754a", "#3f2b1d"], 180, 1, 5);
  ctx.fillStyle = "#5e9f3d";
  ctx.fillRect(0, 0, 64, 19);
  drawPixelNoise(ctx, rand, ["#7fc352", "#4b8133", "#b0d76d", "#3f6b2a"], 95, 1, 4);
  for (let x = 0; x < 64; x += 4) {
    const drop = 8 + Math.floor(rand() * 16);
    ctx.fillStyle = rand() > 0.42 ? "#4f8434" : "#73b74c";
    ctx.fillRect(x, 16, 3, drop);
  }
  addTextureEdges(ctx);
  return textureFromCanvas(texCanvas);
}

function makeStoneTexture() {
  const rand = mulberry32(1003);
  const { texCanvas, ctx } = newTextureCanvas("#7b7f7f");
  drawPixelNoise(ctx, rand, ["#929898", "#606464", "#a8adab", "#515554"], 260, 1, 5);
  ctx.strokeStyle = "rgba(37, 42, 41, 0.45)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i += 1) {
    ctx.beginPath();
    let x = Math.floor(rand() * 64);
    let y = Math.floor(rand() * 64);
    ctx.moveTo(x, y);
    for (let j = 0; j < 3; j += 1) {
      x += Math.floor(rand() * 18 - 8);
      y += Math.floor(rand() * 14 - 6);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  addTextureEdges(ctx);
  return textureFromCanvas(texCanvas);
}

function makeOreTexture(seed, orePalette) {
  const rand = mulberry32(seed);
  const { texCanvas, ctx } = newTextureCanvas("#777d7d");
  drawPixelNoise(ctx, rand, ["#929898", "#606464", "#a8adab", "#515554"], 220, 1, 5);

  for (let i = 0; i < 54; i += 1) {
    const x = Math.floor(rand() * 56) + 2;
    const y = Math.floor(rand() * 56) + 2;
    const size = rand() > 0.58 ? 5 + Math.floor(rand() * 4) : 3 + Math.floor(rand() * 3);
    ctx.fillStyle = orePalette[Math.floor(rand() * orePalette.length)];
    ctx.globalAlpha = 0.76 + rand() * 0.22;
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(x, y, Math.max(1, Math.floor(size / 2)), 1);
    if (rand() > 0.58) {
      ctx.fillRect(Math.min(62, x + size), y, 1 + Math.floor(rand() * 2), Math.max(1, size - 1));
    }
  }

  ctx.globalAlpha = 1;
  addTextureEdges(ctx);
  return textureFromCanvas(texCanvas);
}

function makeMineralTexture(seed, base, palette) {
  const rand = mulberry32(seed);
  const { texCanvas, ctx } = newTextureCanvas(base);
  drawPixelNoise(ctx, rand, palette, 210, 2, 7);

  for (let i = 0; i < 14; i += 1) {
    const x = Math.floor(rand() * 52) + 4;
    const y = Math.floor(rand() * 52) + 4;
    const size = 8 + Math.floor(rand() * 14);
    ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
    ctx.globalAlpha = 0.3 + rand() * 0.28;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(Math.min(63, x + size), y + Math.floor(size * 0.3));
    ctx.lineTo(x + Math.floor(size * 0.55), Math.min(63, y + size));
    ctx.lineTo(Math.max(0, x - Math.floor(size * 0.25)), y + Math.floor(size * 0.55));
    ctx.closePath();
    ctx.fill();
  }

  ctx.globalAlpha = 1;
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i += 1) {
    const x = Math.floor(rand() * 54) + 5;
    const y = Math.floor(rand() * 54) + 5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(Math.min(63, x + 8 + rand() * 16), Math.max(0, y - 5 + rand() * 10));
    ctx.stroke();
  }

  addTextureEdges(ctx);
  return textureFromCanvas(texCanvas);
}

function makeBedrockTexture() {
  const rand = mulberry32(1020);
  const { texCanvas, ctx } = newTextureCanvas("#2f3234");
  drawPixelNoise(ctx, rand, ["#565a5d", "#1f2224", "#3d4144", "#767a7d"], 310, 2, 7);
  for (let i = 0; i < 12; i += 1) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.28)";
    ctx.fillRect(Math.floor(rand() * 60), Math.floor(rand() * 60), 4, 4);
  }
  addTextureEdges(ctx);
  return textureFromCanvas(texCanvas);
}

function makeWoodSideTexture() {
  const rand = mulberry32(1004);
  const { texCanvas, ctx } = newTextureCanvas("#8a5c32");
  for (let x = 0; x < 64; x += 4) {
    ctx.fillStyle = rand() > 0.5 ? "#9a6838" : "#704621";
    ctx.fillRect(x, 0, 2 + Math.floor(rand() * 4), 64);
  }
  drawPixelNoise(ctx, rand, ["#b27b46", "#5d391b", "#c69058"], 120, 1, 4);
  addTextureEdges(ctx);
  return textureFromCanvas(texCanvas);
}

function makeWoodTopTexture() {
  const rand = mulberry32(1005);
  const { texCanvas, ctx } = newTextureCanvas("#ad7b43");
  ctx.strokeStyle = "#674019";
  ctx.lineWidth = 3;
  for (let radius = 8; radius <= 27; radius += 6) {
    ctx.beginPath();
    ctx.ellipse(32, 32, radius + rand() * 3, radius * 0.76, rand() * 0.8, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawPixelNoise(ctx, rand, ["#d09b5e", "#7a4c23", "#c1884a"], 90, 1, 3);
  addTextureEdges(ctx);
  return textureFromCanvas(texCanvas);
}

function makeLeavesTexture() {
  const rand = mulberry32(1006);
  const { texCanvas, ctx } = newTextureCanvas("#356f32");
  drawPixelNoise(ctx, rand, ["#4e9444", "#224d27", "#6bae54", "#183d21"], 300, 2, 6);
  for (let i = 0; i < 48; i += 1) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(177, 220, 109, 0.38)" : "rgba(10, 44, 23, 0.4)";
    ctx.fillRect(Math.floor(rand() * 60), Math.floor(rand() * 60), 4, 4);
  }
  addTextureEdges(ctx);
  return textureFromCanvas(texCanvas);
}

function makeLampTexture() {
  const rand = mulberry32(1036);
  const { texCanvas, ctx } = newTextureCanvas("#e8c957");
  drawPixelNoise(ctx, rand, ["#fff0a6", "#c9962d", "#ffe178", "#7b5720"], 190, 2, 7);
  ctx.fillStyle = "rgba(255,255,255,0.26)";
  ctx.fillRect(8, 8, 48, 14);
  ctx.fillStyle = "rgba(84,45,12,0.18)";
  ctx.fillRect(0, 48, 64, 16);
  addTextureEdges(ctx);
  return textureFromCanvas(texCanvas);
}

function mat(texture, extra = {}) {
  return new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.96,
    metalness: 0,
    ...extra,
  });
}

const grassTop = mat(makeGrassTopTexture());
const grassSide = mat(makeGrassSideTexture());
const dirt = mat(makeSimpleTexture(1010, "#7a5133", ["#91613b", "#5f3d27", "#a4754a", "#3f2b1d"]));
const stone = mat(makeStoneTexture());
const woodSide = mat(makeWoodSideTexture());
const woodTop = mat(makeWoodTopTexture());
const leaves = mat(makeLeavesTexture());
const sand = mat(makeSimpleTexture(1011, "#c9b265", ["#e2cf84", "#a9904f", "#f2df9a", "#947a41"]));
const brick = mat(makeSimpleTexture(1012, "#8c4b3b", ["#a85f4c", "#653226", "#c07661", "#43241e"]));
const snowBlock = mat(makeSimpleTexture(1037, "#e9f3f6", ["#ffffff", "#cfe1e8", "#f7fbfd", "#b8cbd3"]));
const iceBlock = mat(makeSimpleTexture(1038, "#9cd6e8", ["#d9fbff", "#74b9d2", "#b7eaf4", "#5ca6c2"]), {
  roughness: 0.36,
  metalness: 0.02,
});
const plankBlock = mat(makeSimpleTexture(1028, "#a76c36", ["#c58a4e", "#70451f", "#d7a366", "#543315"]));
const chestBlock = mat(makeSimpleTexture(1029, "#9b642f", ["#c48742", "#5e3a1a", "#e0a85a", "#2f2113"]));
const bookshelfBlock = mat(makeSimpleTexture(1030, "#744223", ["#d84a3f", "#2e75b9", "#e5c45a", "#63a655", "#3b2417"]));
const fabricBlock = mat(makeSimpleTexture(1031, "#b93a36", ["#df645c", "#7e211f", "#ee9c80", "#591716"]));
const furnaceBlock = mat(makeSimpleTexture(1032, "#4a4f4f", ["#858b8b", "#2f3333", "#d26b35", "#1f2222"]));
const chairBlock = mat(makeSimpleTexture(1033, "#8f5d31", ["#b37a40", "#5b371a", "#d19a61"]));
const tableBlock = mat(makeSimpleTexture(1034, "#7f4d27", ["#a56d37", "#4b2d16", "#c28a4e"]));
const lampBlock = mat(makeLampTexture(), { emissive: 0xd69228, emissiveIntensity: 0.22 });
const coalOre = mat(makeOreTexture(1013, ["#1c1d1d", "#343536", "#0d0e0e"]));
const copperOre = mat(makeOreTexture(1014, ["#c9793f", "#4aa278", "#e2a05e", "#2e7d61"]));
const ironOre = mat(makeOreTexture(1015, ["#c3a184", "#d9b99b", "#8a6a57"]));
const goldOre = mat(makeOreTexture(1016, ["#f2c84b", "#ffe17a", "#b97b1f"]));
const redstoneOre = mat(makeOreTexture(1017, ["#c72525", "#ff5252", "#7a1111"]));
const emeraldOre = mat(makeOreTexture(1018, ["#21c76d", "#6ff0a3", "#0b7f48"]));
const diamondOre = mat(makeOreTexture(1019, ["#62d7df", "#b3fcff", "#1f92a5"]));
const coalBlock = mat(makeMineralTexture(1021, "#151617", ["#303234", "#070808", "#55585b"]));
const copperBlock = mat(makeMineralTexture(1022, "#b76536", ["#e59352", "#7a3a20", "#46a878", "#26785d"]), { metalness: 0.22 });
const ironBlock = mat(makeMineralTexture(1023, "#b7b0a7", ["#dfd8ce", "#817b73", "#f1ece3"]), { metalness: 0.34 });
const goldBlock = mat(makeMineralTexture(1024, "#dca92c", ["#ffe06b", "#a36a17", "#fff1a3"]), { metalness: 0.42 });
const redstoneBlock = mat(makeMineralTexture(1025, "#b91520", ["#ff3542", "#6e0b10", "#ff8b8f"]), { emissive: 0x4a0508, emissiveIntensity: 0.18 });
const emeraldBlock = mat(makeMineralTexture(1026, "#10a95a", ["#3af28d", "#056c3b", "#95ffc0"]), { emissive: 0x06351d, emissiveIntensity: 0.08 });
const diamondBlock = mat(makeMineralTexture(1027, "#59d3dc", ["#b8fbff", "#1f8f9c", "#e5ffff"]), { emissive: 0x0c3f45, emissiveIntensity: 0.08 });
const bedrock = mat(makeBedrockTexture());

const realMineralDefs = [
  { id: 40, label: "石英", base: "#dfe7e2", palette: ["#ffffff", "#b7c5be", "#f3efe4"], group: "silicate", minDepth: 2, rarity: 0.74 },
  { id: 41, label: "方解石", base: "#d8d0b6", palette: ["#fff3c8", "#b8aa83", "#ece5cf"], group: "carbonate", minDepth: 2, rarity: 0.76 },
  { id: 42, label: "长石", base: "#cfae95", palette: ["#f2cfb0", "#9f7e68", "#ead7c1"], group: "silicate", minDepth: 2, rarity: 0.75 },
  { id: 43, label: "云母", base: "#9f8b6a", palette: ["#f1d897", "#68533f", "#c3a679"], group: "silicate", minDepth: 3, rarity: 0.78 },
  { id: 44, label: "萤石", base: "#7e67c7", palette: ["#b192ff", "#53c6b2", "#4b2f91"], group: "halide", minDepth: 4, rarity: 0.82, glow: 0x3c1f78 },
  { id: 45, label: "石膏", base: "#e5e1d3", palette: ["#ffffff", "#c7c0af", "#efe7d6"], group: "sulfate", minDepth: 2, rarity: 0.77 },
  { id: 46, label: "盐岩", base: "#e3d8d6", palette: ["#fff7f4", "#c4b0ad", "#f3d6df"], group: "halide", minDepth: 3, rarity: 0.8 },
  { id: 47, label: "磁铁矿", base: "#252a2d", palette: ["#5a6368", "#111416", "#3a4145"], group: "oxide", minDepth: 4, rarity: 0.8, metalness: 0.24 },
  { id: 48, label: "赤铁矿", base: "#873a2f", palette: ["#c65d48", "#4d1f1b", "#a34637"], group: "oxide", minDepth: 4, rarity: 0.8, metalness: 0.16 },
  { id: 49, label: "黄铁矿", base: "#c49b36", palette: ["#ffe27a", "#7d5a16", "#d9b34d"], group: "sulfide", minDepth: 5, rarity: 0.84, metalness: 0.42 },
  { id: 50, label: "孔雀石", base: "#1f9b67", palette: ["#55d997", "#075735", "#96f0bd"], group: "carbonate", minDepth: 4, rarity: 0.83 },
  { id: 51, label: "蓝铜矿", base: "#1b5fb8", palette: ["#4e9aff", "#092d75", "#8fd2ff"], group: "carbonate", minDepth: 5, rarity: 0.85 },
  { id: 52, label: "辉铜矿", base: "#30383e", palette: ["#6b767d", "#11181c", "#45686b"], group: "sulfide", minDepth: 6, rarity: 0.85, metalness: 0.3 },
  { id: 53, label: "方铅矿", base: "#6e7276", palette: ["#b5babf", "#34383c", "#878d92"], group: "sulfide", minDepth: 6, rarity: 0.86, metalness: 0.45 },
  { id: 54, label: "闪锌矿", base: "#8b5d42", palette: ["#d29b62", "#3f281d", "#6f6a5f"], group: "sulfide", minDepth: 6, rarity: 0.86, metalness: 0.18 },
  { id: 55, label: "锡石", base: "#59413a", palette: ["#947069", "#241b19", "#7c6a66"], group: "oxide", minDepth: 7, rarity: 0.88, metalness: 0.16 },
  { id: 56, label: "铬铁矿", base: "#2f3532", palette: ["#5e6a63", "#111512", "#3f4c45"], group: "oxide", minDepth: 7, rarity: 0.88, metalness: 0.28 },
  { id: 57, label: "钛铁矿", base: "#32343a", palette: ["#676b75", "#121318", "#454954"], group: "oxide", minDepth: 7, rarity: 0.88, metalness: 0.26 },
  { id: 58, label: "金红石", base: "#8d321f", palette: ["#d65f34", "#3c130c", "#b9502e"], group: "oxide", minDepth: 7, rarity: 0.89 },
  { id: 59, label: "黑钨矿", base: "#1f2022", palette: ["#4c4e54", "#08090a", "#6d5a43"], group: "tungstate", minDepth: 8, rarity: 0.9, metalness: 0.3 },
  { id: 60, label: "石墨", base: "#202326", palette: ["#51565a", "#0b0d0f", "#30363b"], group: "native", minDepth: 3, rarity: 0.78, metalness: 0.12 },
  { id: 61, label: "硫磺", base: "#d6c72d", palette: ["#fff36b", "#8e7f12", "#f0db42"], group: "native", minDepth: 4, rarity: 0.84 },
  { id: 62, label: "滑石", base: "#bfd5c0", palette: ["#ecffe9", "#86a487", "#d2e3d0"], group: "silicate", minDepth: 2, rarity: 0.78 },
  { id: 63, label: "橄榄石", base: "#7faa3a", palette: ["#b9df62", "#405d18", "#d0f27e"], group: "silicate", minDepth: 5, rarity: 0.85 },
  { id: 64, label: "石榴石", base: "#8e2433", palette: ["#d94a5f", "#421018", "#b23345"], group: "silicate", minDepth: 6, rarity: 0.86 },
  { id: 65, label: "绿松石", base: "#36b7aa", palette: ["#75efe4", "#116d68", "#2c837e"], group: "phosphate", minDepth: 4, rarity: 0.86 },
  { id: 66, label: "青金石", base: "#2349b7", palette: ["#4f7dff", "#0d1f61", "#d8b846"], group: "silicate", minDepth: 5, rarity: 0.86, glow: 0x071a60 },
  { id: 67, label: "绿柱石", base: "#74c49a", palette: ["#b5ffd2", "#2f7652", "#d8fff0"], group: "silicate", minDepth: 6, rarity: 0.87 },
  { id: 68, label: "黄玉", base: "#d49a41", palette: ["#ffd989", "#895315", "#f4b858"], group: "silicate", minDepth: 7, rarity: 0.88 },
  { id: 69, label: "刚玉", base: "#a63456", palette: ["#ef6f91", "#401224", "#5f7dff"], group: "oxide", minDepth: 7, rarity: 0.89 },
  { id: 70, label: "尖晶石", base: "#b03777", palette: ["#ff79bc", "#46102d", "#8d4bff"], group: "oxide", minDepth: 7, rarity: 0.89 },
  { id: 71, label: "电气石", base: "#294a3d", palette: ["#45a87e", "#15151f", "#d24a8c"], group: "silicate", minDepth: 6, rarity: 0.87 },
  { id: 72, label: "磷灰石", base: "#5eaeca", palette: ["#9ff0ff", "#27687f", "#c7e56a"], group: "phosphate", minDepth: 5, rarity: 0.84 },
  { id: 73, label: "重晶石", base: "#d6d4c9", palette: ["#ffffff", "#9e9a8c", "#b7cde2"], group: "sulfate", minDepth: 5, rarity: 0.84 },
  { id: 74, label: "天青石", base: "#8bb8d8", palette: ["#d0f2ff", "#4b7195", "#a6cde8"], group: "sulfate", minDepth: 5, rarity: 0.85 },
  { id: 75, label: "白云石", base: "#cfc8af", palette: ["#f2ead2", "#9a8f72", "#d8d3c3"], group: "carbonate", minDepth: 3, rarity: 0.79 },
  { id: 76, label: "菱镁矿", base: "#d7d6cd", palette: ["#ffffff", "#a9a89f", "#c0d3be"], group: "carbonate", minDepth: 4, rarity: 0.82 },
  { id: 77, label: "菱锰矿", base: "#d26b91", palette: ["#ffb0cb", "#8f2f56", "#f084aa"], group: "carbonate", minDepth: 6, rarity: 0.87 },
  { id: 78, label: "辰砂", base: "#b7181e", palette: ["#ff4b4f", "#5f070a", "#e6252c"], group: "sulfide", minDepth: 7, rarity: 0.9 },
  { id: 79, label: "雄黄", base: "#d85a22", palette: ["#ff9a3f", "#7c220b", "#ef7330"], group: "sulfide", minDepth: 5, rarity: 0.88 },
  { id: 80, label: "雌黄", base: "#d2a321", palette: ["#ffe066", "#8a6110", "#f1bd32"], group: "sulfide", minDepth: 5, rarity: 0.88 },
  { id: 81, label: "锆石", base: "#c38d5d", palette: ["#ffd0a0", "#70492c", "#f1e0c3"], group: "silicate", minDepth: 7, rarity: 0.89 },
  { id: 82, label: "独居石", base: "#8d6a32", palette: ["#d0a34d", "#46300e", "#a68b55"], group: "phosphate", minDepth: 7, rarity: 0.9 },
  { id: 83, label: "辉钼矿", base: "#5d656d", palette: ["#a9b4bf", "#23272c", "#75808b"], group: "sulfide", minDepth: 8, rarity: 0.9, metalness: 0.42 },
  { id: 84, label: "白钨矿", base: "#c6c4b7", palette: ["#fffbe7", "#827f73", "#d8ca90"], group: "tungstate", minDepth: 8, rarity: 0.9 },
  { id: 85, label: "锂辉石", base: "#c9b6d9", palette: ["#f1deff", "#7e6b92", "#d6c8e8"], group: "silicate", minDepth: 6, rarity: 0.88 },
  { id: 86, label: "锂云母", base: "#c58bb8", palette: ["#f0bfdc", "#7c4a73", "#dca5cd"], group: "silicate", minDepth: 6, rarity: 0.88 },
  { id: 87, label: "霞石", base: "#b9b1a7", palette: ["#e1dacf", "#7f756a", "#c8c1b7"], group: "silicate", minDepth: 4, rarity: 0.82 },
  { id: 88, label: "蛇纹石", base: "#6f9565", palette: ["#a5ca8f", "#314d2b", "#d4d0a1"], group: "silicate", minDepth: 4, rarity: 0.82 },
  { id: 89, label: "角闪石", base: "#30392f", palette: ["#65745d", "#141913", "#4b5b46"], group: "silicate", minDepth: 4, rarity: 0.82 },
  { id: 90, label: "辉石", base: "#42483c", palette: ["#777f68", "#1b211a", "#58604e"], group: "silicate", minDepth: 4, rarity: 0.82 },
  { id: 91, label: "榍石", base: "#8e9a49", palette: ["#ccd36a", "#475321", "#b8a947"], group: "silicate", minDepth: 6, rarity: 0.87 },
  { id: 92, label: "红柱石", base: "#b36f55", palette: ["#e9a585", "#6d3528", "#d18f72"], group: "silicate", minDepth: 5, rarity: 0.86 },
  { id: 93, label: "蓝晶石", base: "#3f69c3", palette: ["#91b7ff", "#152d70", "#6f8fd6"], group: "silicate", minDepth: 6, rarity: 0.87 },
  { id: 94, label: "矽线石", base: "#cabfa7", palette: ["#f4ead8", "#86795f", "#d9cbb7"], group: "silicate", minDepth: 5, rarity: 0.86 },
  { id: 95, label: "沸石", base: "#d8dccd", palette: ["#ffffff", "#a8ad9d", "#d4e0e3"], group: "silicate", minDepth: 3, rarity: 0.81 },
];

const realMineralIds = realMineralDefs.map((mineral) => mineral.id);
const realMineralIdSet = new Set(realMineralIds);
const realMineralBlocks = realMineralDefs.map((mineral, index) => {
  const extra = {
    roughness: 0.9,
    metalness: mineral.metalness ?? 0.04,
  };
  if (mineral.glow) {
    extra.emissive = mineral.glow;
    extra.emissiveIntensity = 0.08;
  }
  const material = mat(makeMineralTexture(2040 + index, mineral.base, mineral.palette), extra);
  return {
    id: mineral.id,
    label: mineral.label,
    swatch: `linear-gradient(135deg,${mineral.palette[0]},${mineral.base} 55%,${mineral.palette[1]})`,
    materials: [material, material, material, material, material, material],
    mineralGroup: mineral.group,
    minDepth: mineral.minDepth,
    rarity: mineral.rarity,
  };
});

function animalMat(color) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.86,
    metalness: 0,
  });
}

const animalMaterials = {
  wool: animalMat(0xf2ead8),
  woolShade: animalMat(0xd8d0bd),
  sheepFace: animalMat(0x303033),
  sheepLeg: animalMat(0x3c3732),
  pig: animalMat(0xf3a3ad),
  pigLight: animalMat(0xffc0c8),
  pigDark: animalMat(0xc86d7b),
  cowWhite: animalMat(0xf1ead8),
  cowBrown: animalMat(0x5b3626),
  cowHorn: animalMat(0xe5d2a1),
  chickenWhite: animalMat(0xf4f0df),
  chickenWing: animalMat(0xd7d0bb),
  beak: animalMat(0xf0b437),
  comb: animalMat(0xd33b32),
  eye: animalMat(0x111111),
};

const foodMaterials = {
  rawMeat: animalMat(0xb9473d),
  pork: animalMat(0xd5737a),
  chicken: animalMat(0xe6b18d),
  villager: animalMat(0x8f4b42),
  rotten: animalMat(0x6c9b64),
  fat: animalMat(0xf5d8c5),
};

const propMaterials = {
  darkWood: animalMat(0x4b2d16),
  lightWood: animalMat(0xc58a4e),
  metal: new THREE.MeshStandardMaterial({ color: 0xd8d0c6, roughness: 0.58, metalness: 0.45 }),
  goldTrim: new THREE.MeshStandardMaterial({ color: 0xe3c35a, roughness: 0.5, metalness: 0.36 }),
  pillow: animalMat(0xf4e7d7),
  furnaceMouth: animalMat(0x151718),
  fire: new THREE.MeshStandardMaterial({ color: 0xf07a2f, emissive: 0xff5a18, emissiveIntensity: 0.58, roughness: 0.62 }),
  books: [animalMat(0xd84a3f), animalMat(0x2e75b9), animalMat(0xe5c45a), animalMat(0x63a655), animalMat(0x8b5bbf)],
};

const gadgetMaterials = {
  white: animalMat(0xf5f8f2),
  red: animalMat(0xe53f3f),
  gold: new THREE.MeshStandardMaterial({ color: 0xf2be2e, emissive: 0x9a5f10, emissiveIntensity: 0.12, roughness: 0.58, metalness: 0.12 }),
  light: new THREE.MeshStandardMaterial({ color: 0xffe38a, emissive: 0xffc94a, emissiveIntensity: 0.55, roughness: 0.48, metalness: 0.05 }),
  magnetRed: animalMat(0xe74d4d),
  magnetBlue: animalMat(0x4c84d8),
  safeStone: new THREE.MeshStandardMaterial({ color: 0x37b8a6, emissive: 0x1b8f83, emissiveIntensity: 0.22, roughness: 0.65, metalness: 0.05 }),
};

const zombieMaterials = {
  skin: animalMat(0x6c9b64),
  skinDark: animalMat(0x3f6d3f),
  shirt: animalMat(0x2f6f87),
  pants: animalMat(0x2a335f),
  eye: animalMat(0xf2f0c0),
};

const humanMaterials = {
  skin: animalMat(0xc68b62),
  skinLight: animalMat(0xe0aa7a),
  hair: animalMat(0x4b2f1f),
  pants: animalMat(0x33445d),
  eye: animalMat(0x101010),
  shirts: [animalMat(0x2f78b7), animalMat(0x6d9b44), animalMat(0xb65a39), animalMat(0x8b5bbf)],
};

const animalTypes = [
  { id: "sheep", speed: 0.88, builder: buildSheepModel },
  { id: "pig", speed: 0.95, builder: buildPigModel },
  { id: "cow", speed: 0.76, builder: buildCowModel },
  { id: "chicken", speed: 1.05, builder: buildChickenModel },
];
const animalTypeById = new Map(animalTypes.map((type) => [type.id, type]));

const animalMeatDrops = new Map([
  ["sheep", { type: "meat_mutton", amount: 1 }],
  ["pig", { type: "meat_pork", amount: 2 }],
  ["cow", { type: "meat_beef", amount: 2 }],
  ["chicken", { type: "meat_chicken", amount: 1 }],
]);
const animalCombatStats = new Map([
  ["sheep", { health: 3, damage: 1, aggression: 0.52 }],
  ["pig", { health: 3, damage: 1, aggression: 0.58 }],
  ["cow", { health: 4, damage: 1, aggression: 0.64 }],
  ["chicken", { health: 2, damage: 1, aggression: 0.48 }],
]);

function animalStats(type) {
  return animalCombatStats.get(type) || { health: 3, damage: 1, aggression: 0.5 };
}

function buildAnimalHealthBar(animalId) {
  const group = new THREE.Group();
  group.userData.animalId = animalId;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.105), animalHealthBackMaterial);
  const fill = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.062), animalHealthFillMaterial);
  fill.position.z = 0.006;
  for (const mesh of [back, fill]) {
    mesh.userData.animalId = animalId;
    mesh.renderOrder = 60;
    mesh.frustumCulled = false;
  }
  group.add(back, fill);
  group.userData.fill = fill;
  group.userData.fullWidth = 0.68;
  return group;
}

function updateAnimalHealthBar(animal) {
  if (!animal.healthBar || !animal.healthFill) {
    return;
  }
  const maxHealth = animalStats(animal.type).health;
  const ratio = Math.max(0, Math.min(1, animal.health / maxHealth));
  animal.healthFill.scale.x = Math.max(0.04, ratio);
  animal.healthFill.position.x = -animal.healthBar.userData.fullWidth * (1 - ratio) * 0.5;
  animal.healthFill.material =
    ratio <= 0.34 ? animalHealthDangerMaterial : ratio <= 0.67 ? animalHealthLowMaterial : animalHealthFillMaterial;
  animal.healthBar.position.set(animal.x, animal.y + 1.45 * animal.group.scale.y + animal.hitFlash * 0.1, animal.z);
  animal.healthBar.quaternion.copy(camera.quaternion);
  animal.healthBar.visible = Math.hypot(player.x - animal.x, player.z - animal.z) < 26;
}

const huntLessons = [
  { type: "sheep", zh: "羊", word: "sheep" },
  { type: "pig", zh: "猪", word: "pig" },
  { type: "cow", zh: "牛", word: "cow" },
  { type: "chicken", zh: "鸡", word: "chicken" },
];
const huntLessonByType = new Map(huntLessons.map((lesson) => [lesson.type, lesson]));

const blockDefs = [
  {
    id: 1,
    label: "草方块",
    swatch: "linear-gradient(180deg,#68aa42 0 42%,#7a5133 43% 100%)",
    materials: [grassSide, grassSide, grassTop, dirt, grassSide, grassSide],
  },
  {
    id: 2,
    label: "泥土",
    swatch: "linear-gradient(135deg,#91613b,#56351f)",
    materials: [dirt, dirt, dirt, dirt, dirt, dirt],
  },
  {
    id: 3,
    label: "石头",
    swatch: "linear-gradient(135deg,#a1a6a4,#5c6261)",
    materials: [stone, stone, stone, stone, stone, stone],
  },
  {
    id: 8,
    label: "煤矿石",
    swatch: "radial-gradient(circle at 50% 50%,#111 0 34%,#7b7f7f 36% 100%)",
    materials: [coalOre, coalOre, coalOre, coalOre, coalOre, coalOre],
  },
  {
    id: 9,
    label: "铜矿石",
    swatch: "radial-gradient(circle at 45% 45%,#d98945 0 32%,#4aa278 34% 45%,#7b7f7f 47% 100%)",
    materials: [copperOre, copperOre, copperOre, copperOre, copperOre, copperOre],
  },
  {
    id: 10,
    label: "铁矿石",
    swatch: "radial-gradient(circle at 50% 50%,#d9b99b 0 34%,#7b7f7f 36% 100%)",
    materials: [ironOre, ironOre, ironOre, ironOre, ironOre, ironOre],
  },
  {
    id: 11,
    label: "金矿石",
    swatch: "radial-gradient(circle at 50% 50%,#ffd75a 0 34%,#7b7f7f 36% 100%)",
    materials: [goldOre, goldOre, goldOre, goldOre, goldOre, goldOre],
  },
  {
    id: 12,
    label: "红石矿石",
    swatch: "radial-gradient(circle at 50% 50%,#ef3434 0 34%,#7b7f7f 36% 100%)",
    materials: [redstoneOre, redstoneOre, redstoneOre, redstoneOre, redstoneOre, redstoneOre],
  },
  {
    id: 13,
    label: "绿宝石矿石",
    swatch: "radial-gradient(circle at 50% 50%,#2ee07d 0 34%,#7b7f7f 36% 100%)",
    materials: [emeraldOre, emeraldOre, emeraldOre, emeraldOre, emeraldOre, emeraldOre],
  },
  {
    id: 14,
    label: "钻石矿石",
    swatch: "radial-gradient(circle at 50% 50%,#8ff7ff 0 34%,#7b7f7f 36% 100%)",
    materials: [diamondOre, diamondOre, diamondOre, diamondOre, diamondOre, diamondOre],
  },
  {
    id: 16,
    label: "煤块",
    swatch: "linear-gradient(135deg,#050606,#3d4144)",
    materials: [coalBlock, coalBlock, coalBlock, coalBlock, coalBlock, coalBlock],
  },
  {
    id: 17,
    label: "铜块",
    swatch: "linear-gradient(135deg,#dc8750,#7f3e22 54%,#42a474)",
    materials: [copperBlock, copperBlock, copperBlock, copperBlock, copperBlock, copperBlock],
  },
  {
    id: 18,
    label: "铁块",
    swatch: "linear-gradient(135deg,#f0e9df,#8a837a)",
    materials: [ironBlock, ironBlock, ironBlock, ironBlock, ironBlock, ironBlock],
  },
  {
    id: 19,
    label: "金块",
    swatch: "linear-gradient(135deg,#fff098,#d69b22 55%,#8c5b15)",
    materials: [goldBlock, goldBlock, goldBlock, goldBlock, goldBlock, goldBlock],
  },
  {
    id: 20,
    label: "红石块",
    swatch: "linear-gradient(135deg,#ff3a45,#7d080d)",
    materials: [redstoneBlock, redstoneBlock, redstoneBlock, redstoneBlock, redstoneBlock, redstoneBlock],
  },
  {
    id: 21,
    label: "绿宝石块",
    swatch: "linear-gradient(135deg,#85ffb8,#13aa5e 55%,#05683a)",
    materials: [emeraldBlock, emeraldBlock, emeraldBlock, emeraldBlock, emeraldBlock, emeraldBlock],
  },
  {
    id: 22,
    label: "钻石块",
    swatch: "linear-gradient(135deg,#e2ffff,#5ad5df 55%,#168a99)",
    materials: [diamondBlock, diamondBlock, diamondBlock, diamondBlock, diamondBlock, diamondBlock],
  },
  ...realMineralBlocks,
  {
    id: 4,
    label: "木头",
    swatch: "repeating-linear-gradient(90deg,#704621 0 7px,#a16d3b 7px 13px)",
    materials: [woodSide, woodSide, woodTop, woodTop, woodSide, woodSide],
  },
  {
    id: 5,
    label: "树叶",
    swatch: "linear-gradient(135deg,#4e9444,#214f27)",
    materials: [leaves, leaves, leaves, leaves, leaves, leaves],
  },
  {
    id: 6,
    label: "沙子",
    swatch: "linear-gradient(135deg,#ecd98f,#aa9150)",
    materials: [sand, sand, sand, sand, sand, sand],
  },
  {
    id: 31,
    label: "雪块",
    swatch: "linear-gradient(135deg,#ffffff,#c9dbe3)",
    materials: [snowBlock, snowBlock, snowBlock, snowBlock, snowBlock, snowBlock],
  },
  {
    id: 32,
    label: "冰块",
    swatch: "linear-gradient(135deg,#d9fbff,#65b5d0)",
    materials: [iceBlock, iceBlock, iceBlock, iceBlock, iceBlock, iceBlock],
  },
  {
    id: 7,
    label: "砖块",
    swatch: "repeating-linear-gradient(0deg,#8c4b3b 0 12px,#633126 12px 15px)",
    materials: [brick, brick, brick, brick, brick, brick],
  },
  {
    id: 23,
    label: "木板",
    swatch: "repeating-linear-gradient(90deg,#70451f 0 8px,#c58a4e 8px 15px)",
    materials: [plankBlock, plankBlock, plankBlock, plankBlock, plankBlock, plankBlock],
  },
  {
    id: 33,
    label: "木门",
    swatch: "linear-gradient(90deg,#4b2d16 0 15%,#b37a40 16% 78%,#5b371a 79% 100%)",
    materials: [plankBlock, plankBlock, plankBlock, plankBlock, plankBlock, plankBlock],
    passable: true,
  },
  {
    id: 24,
    label: "木椅",
    swatch: "linear-gradient(135deg,#b37a40,#5b371a)",
    materials: [chairBlock, chairBlock, chairBlock, chairBlock, chairBlock, chairBlock],
  },
  {
    id: 25,
    label: "木桌",
    swatch: "linear-gradient(135deg,#a56d37,#4b2d16)",
    materials: [tableBlock, tableBlock, tableBlock, tableBlock, tableBlock, tableBlock],
  },
  {
    id: 26,
    label: "宝箱",
    swatch: "linear-gradient(135deg,#c48742 0 52%,#3a2513 53% 100%)",
    materials: [chestBlock, chestBlock, chestBlock, chestBlock, chestBlock, chestBlock],
  },
  {
    id: 27,
    label: "书架",
    swatch: "repeating-linear-gradient(90deg,#d84a3f 0 8px,#2e75b9 8px 16px,#e5c45a 16px 23px,#744223 23px 28px)",
    materials: [bookshelfBlock, bookshelfBlock, bookshelfBlock, bookshelfBlock, bookshelfBlock, bookshelfBlock],
  },
  {
    id: 28,
    label: "红床",
    swatch: "linear-gradient(180deg,#c9443e 0 64%,#70451f 65% 100%)",
    materials: [fabricBlock, fabricBlock, fabricBlock, plankBlock, fabricBlock, fabricBlock],
  },
  {
    id: 29,
    label: "炉子",
    swatch: "linear-gradient(135deg,#858b8b,#2f3333 62%,#d26b35)",
    materials: [furnaceBlock, furnaceBlock, furnaceBlock, furnaceBlock, furnaceBlock, furnaceBlock],
  },
  {
    id: 30,
    label: "灯",
    swatch: "radial-gradient(circle,#fff0a6 0 34%,#e8c957 36% 70%,#7b5720 72% 100%)",
    materials: [lampBlock, lampBlock, lampBlock, lampBlock, lampBlock, lampBlock],
  },
  {
    id: 15,
    label: "基岩",
    swatch: "linear-gradient(135deg,#1f2224,#686d70)",
    materials: [bedrock, bedrock, bedrock, bedrock, bedrock, bedrock],
    placeable: false,
    unbreakable: true,
  },
];

const blockById = new Map(blockDefs.map((block) => [block.id, block]));

function isSolidWorldBlock(block) {
  if (!block) {
    return false;
  }
  if (block.type === 33) {
    return !openDoors.has(keyOf(block.x, block.y, block.z));
  }
  return !blockById.get(block.type)?.passable;
}

const toolDefs = [
  {
    id: "tool_pickaxe",
    label: "铁镐",
    swatch: "linear-gradient(135deg,#d7d0c6 0 34%,#6e6a64 35% 52%,#8f5d31 53% 100%)",
    kind: "tool",
    tool: "pickaxe",
  },
  {
    id: "tool_axe",
    label: "金斧",
    swatch: "linear-gradient(135deg,#ffe06b 0 42%,#8f5d31 43% 100%)",
    kind: "tool",
    tool: "axe",
  },
  {
    id: "tool_shovel",
    label: "铁铲",
    swatch: "linear-gradient(135deg,#d7d0c6 0 46%,#8f5d31 47% 100%)",
    kind: "tool",
    tool: "shovel",
  },
];
const foodDefs = [
  {
    id: "meat_mutton",
    label: "羊肉",
    swatch: "linear-gradient(135deg,#b9473d 0 64%,#f5d8c5 65% 100%)",
    kind: "food",
    energy: 26,
  },
  {
    id: "meat_pork",
    label: "猪肉",
    swatch: "linear-gradient(135deg,#d5737a 0 64%,#f5d8c5 65% 100%)",
    kind: "food",
    energy: 34,
  },
  {
    id: "meat_beef",
    label: "牛肉",
    swatch: "linear-gradient(135deg,#9e342c 0 64%,#f1c6b3 65% 100%)",
    kind: "food",
    energy: 38,
  },
  {
    id: "meat_chicken",
    label: "鸡肉",
    swatch: "linear-gradient(135deg,#e6b18d 0 64%,#f5d8c5 65% 100%)",
    kind: "food",
    energy: 22,
  },
  {
    id: "meat_villager",
    label: "肉块",
    swatch: "linear-gradient(135deg,#8f4b42 0 64%,#f5d8c5 65% 100%)",
    kind: "food",
    energy: 24,
  },
  {
    id: "meat_rotten",
    label: "腐肉",
    swatch: "linear-gradient(135deg,#6c9b64 0 58%,#3f6d3f 59% 100%)",
    kind: "food",
    energy: 10,
  },
];
const gearDefs = [
  {
    id: "gear_shield",
    label: "木盾",
    swatch: "linear-gradient(135deg,#c58a4e 0 46%,#70451f 47% 76%,#d7d0c6 77% 100%)",
    kind: "gear",
    slot: "shield",
    defense: 0.24,
  },
  {
    id: "gear_iron_armor",
    label: "铁甲",
    swatch: "linear-gradient(135deg,#f1ece3 0 44%,#8a837a 45% 78%,#4a4f4f 79% 100%)",
    kind: "gear",
    slot: "armor",
    defense: 0.34,
  },
  {
    id: "gear_diamond_armor",
    label: "钻石甲",
    swatch: "linear-gradient(135deg,#dfffff 0 44%,#59d3dc 45% 78%,#168a99 79% 100%)",
    kind: "gear",
    slot: "armor",
    defense: 0.5,
  },
];
const gadgetDefs = [
  {
    id: "gadget_heal",
    label: "急救包",
    swatch: "linear-gradient(135deg,#ffffff 0 38%,#e53f3f 39% 70%,#ffffff 71% 100%)",
    kind: "gadget",
    gadget: "heal",
  },
  {
    id: "gadget_energy",
    label: "能量星",
    swatch: "radial-gradient(circle,#fff6a2 0 28%,#f0b92f 30% 64%,#7e4a12 66% 100%)",
    kind: "gadget",
    gadget: "energy",
  },
  {
    id: "gadget_light",
    label: "随身灯",
    swatch: "radial-gradient(circle,#fff4b0 0 34%,#d9a431 36% 64%,#4f3920 66% 100%)",
    kind: "gadget",
    gadget: "light",
  },
  {
    id: "gadget_magnet",
    label: "磁铁",
    swatch: "linear-gradient(135deg,#e74d4d 0 35%,#e8edf0 36% 64%,#4c84d8 65% 100%)",
    kind: "gadget",
    gadget: "magnet",
  },
  {
    id: "gadget_safe",
    label: "回家石",
    swatch: "linear-gradient(135deg,#b9fff2 0 34%,#37b8a6 35% 70%,#126b61 71% 100%)",
    kind: "gadget",
    gadget: "safe-stone",
  },
];
const itemById = new Map([
  ...blockDefs.map((block) => [block.id, { ...block, kind: "block" }]),
  ...toolDefs.map((item) => [item.id, item]),
  ...foodDefs.map((item) => [item.id, item]),
  ...gearDefs.map((item) => [item.id, item]),
  ...gadgetDefs.map((item) => [item.id, item]),
]);
const catalogOrder = [1, 22, 21, 20, 19, 18, 17, 16, ...realMineralIds, 14, 13, 12, 11, 10, 9, 8, 2, 3, 4, 5, 6, 31, 32, 7, 23, 33, 24, 25, 26, 27, 28, 29, 30, "tool_pickaxe", "tool_axe", "tool_shovel", "gear_shield", "gear_iron_armor", "gear_diamond_armor", "gadget_heal", "gadget_energy", "gadget_light", "gadget_magnet", "gadget_safe"];
const realWorldPropTypes = new Set([24, 25, 26, 27, 28, 29, 30, 33]);
const backpack = new Map();
const hotbarSlots = Array.from({ length: HOTBAR_SIZE }, () => ({ type: null, count: 0 }));
const craftingGrid = Array(9).fill(null);
const oreToMineralBlock = new Map([
  [8, 16],
  [9, 17],
  [10, 18],
  [11, 19],
  [12, 20],
  [13, 21],
  [14, 22],
]);
const craftingRecipes = [
  { result: 23, pattern: [4, 4, null, 4, 4, null, null, null, null] },
  { result: 33, pattern: [23, 23, null, 23, 23, null, 23, 23, null] },
  { result: 24, pattern: [23, null, null, 23, 23, null, 23, null, null] },
  { result: 25, pattern: [23, 23, 23, null, 23, null, null, 23, null] },
  { result: 26, pattern: [23, 23, 23, 23, null, 23, 23, 23, 23] },
  { result: 27, pattern: [23, 23, 23, 5, 5, 5, 23, 23, 23] },
  { result: 28, pattern: [5, 5, 5, 23, 23, 23, null, null, null] },
  { result: 29, pattern: [3, 3, 3, 3, null, 3, 3, 3, 3] },
  { result: 30, pattern: [null, 19, null, null, 20, null, null, 19, null] },
  { result: "tool_pickaxe", pattern: [18, 18, 18, null, 23, null, null, 23, null] },
  { result: "tool_axe", pattern: [19, 19, null, 19, 23, null, null, 23, null] },
  { result: "tool_shovel", pattern: [null, 18, null, null, 23, null, null, 23, null] },
  { result: "gear_shield", pattern: [23, 18, 23, 23, 23, 23, null, 23, null] },
  { result: "gear_iron_armor", pattern: [18, null, 18, 18, 18, 18, 18, 18, 18] },
  { result: "gear_diamond_armor", pattern: [22, null, 22, 22, 22, 22, 22, 22, 22] },
  { result: "gadget_heal", pattern: [5, 5, 5, null, 21, null, null, 5, null] },
  { result: "gadget_energy", pattern: [null, 19, null, 19, 20, 19, null, 19, null] },
  { result: "gadget_light", pattern: [null, 18, null, null, 30, null, null, 18, null] },
  { result: "gadget_magnet", pattern: [18, null, 18, 18, 20, 18, null, null, null] },
  { result: "gadget_safe", pattern: [null, 21, null, 3, 22, 3, null, 21, null] },
];

const woodSoundTypes = new Set([4, 23, 24, 25, 26, 27, 28, 33]);
const stoneSoundTypes = new Set([3, 7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 18, 19, 20, 21, 22, ...realMineralIds, 29, 30, 32]);

function storedInventoryType(type) {
  if (typeof type === "number") {
    return type;
  }
  if (typeof type !== "string") {
    return null;
  }
  return /^\d+$/.test(type) ? Number(type) : type;
}

function storedInventoryCount(value) {
  const count = Math.floor(Number(value));
  if (!Number.isFinite(count) || count <= 0) {
    return 0;
  }
  return Math.min(count, 999);
}

function canStoreInventoryItem(type) {
  const item = itemById.get(type);
  return Boolean(item && ["block", "food", "gadget"].includes(item.kind) && !item.unbreakable);
}

function inventoryPayload() {
  return {
    version: 1,
    selected: state.selectedBlock,
    equippedShield: state.equippedShield?.id ?? null,
    equippedArmor: state.equippedArmor?.id ?? null,
    hotbar: hotbarSlots.map((slot) => ({
      type: canStoreInventoryItem(slot.type) ? slot.type : null,
      count: canStoreInventoryItem(slot.type) ? storedInventoryCount(slot.count) : 0,
    })),
    backpack: [...backpack.entries()]
      .filter(([type, count]) => canStoreInventoryItem(type) && storedInventoryCount(count) > 0)
      .map(([type, count]) => [type, storedInventoryCount(count)]),
  };
}

function writeInventoryCookie(serialized) {
  if (serialized.length > 3500) {
    return;
  }
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  try {
    document.cookie = `${INVENTORY_COOKIE_KEY}=${encodeURIComponent(serialized)}; Max-Age=31536000; Path=/; SameSite=Lax${secure}`;
  } catch {
    // Ignore cookie write failures.
  }
}

function readInventoryCookie() {
  const prefix = `${INVENTORY_COOKIE_KEY}=`;
  const entry = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  return entry ? decodeURIComponent(entry.slice(prefix.length)) : "";
}

function saveInventoryState() {
  const serialized = JSON.stringify(inventoryPayload());
  try {
    window.localStorage?.setItem(INVENTORY_STORAGE_KEY, serialized);
    window.localStorage?.setItem(INVENTORY_STORAGE_BACKUP_KEY, serialized);
  } catch {
    // Some private browsing modes block storage; the game still works without saving.
  }
  writeInventoryCookie(serialized);
}

function applyInventoryPayload(payload) {
  if (!payload || typeof payload !== "object" || !Array.isArray(payload.hotbar)) {
    return false;
  }

  hotbarSlots.forEach((slot, index) => {
    const saved = payload.hotbar?.[index];
    const type = storedInventoryType(saved?.type);
    const count = storedInventoryCount(saved?.count);
    if (canStoreInventoryItem(type) && count > 0) {
      slot.type = type;
      slot.count = count;
    } else {
      slot.type = null;
      slot.count = 0;
    }
  });

  backpack.clear();
  if (Array.isArray(payload.backpack)) {
    for (const entry of payload.backpack) {
      const type = storedInventoryType(entry?.[0]);
      const count = storedInventoryCount(entry?.[1]);
      if (canStoreInventoryItem(type) && count > 0) {
        backpack.set(type, (backpack.get(type) || 0) + count);
      }
    }
  }

  const selected = storedInventoryType(payload.selected);
  if (itemById.has(selected)) {
    state.selectedBlock = selected;
  }

  const shield = itemById.get(payload.equippedShield);
  const armor = itemById.get(payload.equippedArmor);
  state.equippedShield = shield?.kind === "gear" && shield.slot === "shield" ? shield : null;
  state.equippedArmor = armor?.kind === "gear" && armor.slot === "armor" ? armor : null;
  return true;
}

function parseInventoryPayload(raw) {
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function inventorySaveCandidates() {
  const candidates = [];
  try {
    candidates.push(window.localStorage?.getItem(INVENTORY_STORAGE_KEY) || "");
    candidates.push(window.localStorage?.getItem(INVENTORY_STORAGE_BACKUP_KEY) || "");
  } catch {
    // Storage can be blocked in private modes.
  }
  candidates.push(readInventoryCookie());
  return candidates;
}

function loadInventoryState() {
  for (const raw of inventorySaveCandidates()) {
    const payload = parseInventoryPayload(raw);
    if (applyInventoryPayload(payload)) {
      saveInventoryState();
      return true;
    }
  }
  return false;
}

function deleteInventoryState() {
  try {
    window.localStorage?.removeItem(INVENTORY_STORAGE_KEY);
    window.localStorage?.removeItem(INVENTORY_STORAGE_BACKUP_KEY);
  } catch {
    // Ignore storage cleanup failures.
  }
  try {
    document.cookie = `${INVENTORY_COOKIE_KEY}=; Max-Age=0; Path=/; SameSite=Lax`;
  } catch {
    // Ignore cookie cleanup failures.
  }
}

function persistInventoryBeforeExit() {
  saveInventoryState();
  saveWorldEditsState();
}

window.addEventListener("pagehide", persistInventoryBeforeExit);
window.addEventListener("beforeunload", persistInventoryBeforeExit);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") {
    persistInventoryBeforeExit();
  }
});

function resetInventoryState() {
  hotbarSlots.forEach((slot) => {
    slot.type = null;
    slot.count = 0;
  });
  backpack.clear();
  craftingGrid.fill(null);
  state.selectedBlock = 1;
  state.equippedArmor = null;
  state.equippedShield = null;
  state.clearInventoryArmedUntil = 0;
  clearInventoryButton?.classList.remove("armed");
  buildHotbar();
  renderBackpack();
  updateCraftingPanel();
  updateSurvivalBadge();
  deleteInventoryState();
  readout.textContent = "Inventory cleared";
}

function requestClearInventory() {
  const now = performance.now();
  if (state.clearInventoryArmedUntil > now) {
    resetInventoryState();
    return;
  }

  state.clearInventoryArmedUntil = now + 2600;
  clearInventoryButton?.classList.add("armed");
  readout.textContent = "再按 CLR 清空物品栏";
  window.setTimeout(() => {
    if (performance.now() >= state.clearInventoryArmedUntil) {
      state.clearInventoryArmedUntil = 0;
      clearInventoryButton?.classList.remove("armed");
    }
  }, 2700);
}

function resetCurrentWorldEdits() {
  state.resetWorldArmedUntil = 0;
  resetWorldButton?.classList.remove("armed");
  deleteWorldEditsState();
  initializeWorld();
  readout.textContent = "World reset";
}

function requestResetWorldEdits() {
  const now = performance.now();
  if (state.resetWorldArmedUntil > now) {
    resetCurrentWorldEdits();
    return;
  }

  state.resetWorldArmedUntil = now + 2600;
  resetWorldButton?.classList.add("armed");
  readout.textContent = "再按 RST 还原世界";
  window.setTimeout(() => {
    if (performance.now() >= state.resetWorldArmedUntil) {
      state.resetWorldArmedUntil = 0;
      resetWorldButton?.classList.remove("armed");
    }
  }, 2700);
}

function updateSoundToggle() {
  if (!soundToggle) {
    return;
  }
  soundToggle.classList.toggle("muted", !sound.enabled);
  soundToggle.textContent = sound.enabled ? "♪" : "×";
  soundToggle.ariaLabel = sound.enabled ? "关闭音效" : "打开音效";
}

function createNoiseBuffer(context) {
  const length = Math.floor(context.sampleRate * 1.4);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  let previous = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    previous = previous * 0.42 + white * 0.58;
    data[i] = previous;
  }
  return buffer;
}

function startWaterSound(context) {
  if (sound.waterSource) {
    return;
  }
  sound.waterSource = context.createBufferSource();
  sound.waterSource.buffer = sound.noiseBuffer;
  sound.waterSource.loop = true;
  sound.waterFilter = context.createBiquadFilter();
  sound.waterFilter.type = "lowpass";
  sound.waterFilter.frequency.value = 620;
  sound.waterFilter.Q.value = 0.7;
  sound.waterGain = context.createGain();
  sound.waterGain.gain.value = 0.0001;
  sound.waterSource.connect(sound.waterFilter);
  sound.waterFilter.connect(sound.waterGain);
  sound.waterGain.connect(sound.master);
  sound.waterSource.start();
}

async function ensureAudioReady() {
  if (!sound.enabled) {
    return null;
  }
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    return null;
  }
  if (!sound.context) {
    sound.context = new AudioContextConstructor();
    sound.master = sound.context.createGain();
    sound.master.gain.value = 0.78;
    sound.master.connect(sound.context.destination);
    sound.noiseBuffer = createNoiseBuffer(sound.context);
    startWaterSound(sound.context);
  }
  if (sound.context.state === "suspended") {
    await sound.context.resume();
  }
  return sound.context;
}

function runningAudioContext() {
  if (!sound.enabled || !sound.context || sound.context.state !== "running") {
    return null;
  }
  return sound.context;
}

function envelope(gain, start, volume, attack, duration, release = 0.04) {
  gain.gain.cancelScheduledValues(start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(volume, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + duration + release);
}

function playNoiseBurst(options = {}) {
  const context = runningAudioContext();
  if (!context || !sound.noiseBuffer) {
    return;
  }

  const {
    delay = 0,
    volume = 0.06,
    duration = 0.1,
    attack = 0.006,
    release = 0.04,
    frequency = 900,
    q = 0.8,
    type = "bandpass",
    playbackRate = 1,
  } = options;
  const start = context.currentTime + delay;
  const source = context.createBufferSource();
  source.buffer = sound.noiseBuffer;
  source.playbackRate.value = playbackRate;

  const filter = context.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(frequency, start);
  filter.Q.value = q;

  const gain = context.createGain();
  envelope(gain, start, volume, attack, duration, release);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(sound.master);
  source.start(start);
  source.stop(start + attack + duration + release + 0.05);
}

function playTone(options = {}) {
  const context = runningAudioContext();
  if (!context) {
    return;
  }

  const {
    delay = 0,
    volume = 0.04,
    duration = 0.1,
    attack = 0.006,
    release = 0.04,
    startFrequency = 180,
    endFrequency = startFrequency,
    type = "triangle",
  } = options;
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(Math.max(1, startFrequency), start);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);

  const gain = context.createGain();
  envelope(gain, start, volume, attack, duration, release);
  oscillator.connect(gain);
  gain.connect(sound.master);
  oscillator.start(start);
  oscillator.stop(start + attack + duration + release + 0.05);
}

function playVocal(startFrequency, endFrequency, duration, volume, type = "sawtooth") {
  const context = runningAudioContext();
  if (!context) {
    return;
  }

  const start = context.currentTime;
  const oscillator = context.createOscillator();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(startFrequency, start);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);

  const lfo = context.createOscillator();
  const lfoGain = context.createGain();
  lfo.frequency.value = 4.5;
  lfoGain.gain.value = 28;
  lfo.connect(lfoGain);
  lfoGain.connect(oscillator.detune);

  const filter = context.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = Math.max(startFrequency, endFrequency) * 3.4;
  filter.Q.value = 0.75;

  const gain = context.createGain();
  envelope(gain, start, volume, 0.025, duration, 0.08);
  oscillator.connect(filter);
  filter.connect(gain);
  gain.connect(sound.master);
  oscillator.start(start);
  lfo.start(start);
  oscillator.stop(start + duration + 0.18);
  lfo.stop(start + duration + 0.18);
}

function blockSoundFamily(type) {
  if (type === 6) {
    return "sand";
  }
  if (type === 1 || type === 2 || type === 5) {
    return "earth";
  }
  if (woodSoundTypes.has(type)) {
    return "wood";
  }
  if (stoneSoundTypes.has(type)) {
    return "stone";
  }
  return "earth";
}

function blockUnderPlayerType() {
  return getBlock(Math.round(player.x), Math.round(player.feetY - 0.5), Math.round(player.z))?.type ?? 1;
}

function getEnglishVoice() {
  const voices = window.speechSynthesis?.getVoices?.() || [];
  return (
    voices.find((voice) => /^en[-_]?US/i.test(voice.lang)) ||
    voices.find((voice) => /^en/i.test(voice.lang)) ||
    null
  );
}

function warmSpeechSynthesis() {
  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
    return;
  }

  window.speechSynthesis.getVoices?.();
  window.speechSynthesis.resume?.();
  const utterance = new SpeechSynthesisUtterance(" ");
  utterance.lang = "en-US";
  utterance.volume = 0;
  window.speechSynthesis.speak(utterance);
}

function speakEnglishWord(word, options = {}) {
  if (!word || !("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
    return;
  }

  const now = performance.now();
  if (!options.force && word === lastSpokenWord && now - lastSpeechAt < 650) {
    return;
  }
  lastSpokenWord = word;
  lastSpeechAt = now;

  window.speechSynthesis.cancel();
  window.speechSynthesis.resume?.();
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.lang = "en-US";
  utterance.rate = 0.82;
  utterance.pitch = 1.05;
  utterance.volume = 1;
  const voice = getEnglishVoice();
  if (voice) {
    utterance.voice = voice;
  }
  window.speechSynthesis.speak(utterance);
}

function updateLessonBadge(mode = "target", lesson = huntLessonByType.get(state.lessonTarget)) {
  if (!lessonBadge || !lessonPrompt || !lessonWord || !lesson) {
    return;
  }

  lessonBadge.dataset.mode = mode;
  if (mode === "complete") {
    lessonPrompt.textContent = `猎到了${lesson.zh}`;
    lessonWord.textContent = lesson.word;
    speakEnglishWord(lesson.word, { force: true });
    return;
  }
  if (mode === "miss") {
    lessonPrompt.textContent = `这是${lesson.zh}`;
    lessonWord.textContent = lesson.word;
    speakEnglishWord(lesson.word, { force: true });
    return;
  }

  lessonPrompt.textContent = `目标：猎一只${lesson.zh}`;
  lessonWord.textContent = "?";
}

function chooseNextHuntLesson(previousType = "") {
  state.lessonCount += 1;
  const available = huntLessons.filter((lesson) => lesson.type !== previousType);
  const next = available[state.lessonCount % available.length] || huntLessons[0];
  state.lessonTarget = next.type;
  updateLessonBadge("target", next);
}

function handleHuntLesson(animalType) {
  const lesson = huntLessonByType.get(animalType);
  if (!lesson) {
    return;
  }

  const matched = animalType === state.lessonTarget;
  updateLessonBadge(matched ? "complete" : "miss", lesson);
  readout.textContent = matched ? `猎到${lesson.zh}: ${lesson.word}` : `${lesson.zh} 的英文是 ${lesson.word}`;

  window.setTimeout(() => {
    if (matched) {
      chooseNextHuntLesson(animalType);
    } else {
      updateLessonBadge("target");
    }
  }, matched ? 1800 : 2200);
}

function formatClock(seconds) {
  const safeSeconds = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  const remainder = safeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

function equippedGearLabel() {
  const labels = [state.equippedShield?.label, state.equippedArmor?.label].filter(Boolean);
  if (state.warmTimer > 0) {
    labels.push("Warm");
  }
  return labels.length ? labels.join("+") : "无护具";
}

function updateSurvivalBadge() {
  if (!survivalBadge) {
    return;
  }

  const phase = state.isNight ? "夜晚" : "白天";
  const remaining = state.isNight ? FULL_DAY_SECONDS - state.timeOfDay : DAY_SECONDS - state.timeOfDay;
  const health = Math.max(0, Math.min(MAX_HEALTH, Math.round(state.health)));
  if (survivalTime && healthMeter && survivalGear && healthCells.length === MAX_HEALTH) {
    survivalTime.textContent = `${phase} ${formatClock(remaining)}`;
    healthMeter.setAttribute("aria-label", `HP ${health}/${MAX_HEALTH}`);
    healthCells.forEach((cell, index) => {
      cell.classList.toggle("filled", index < health);
      cell.classList.toggle("empty", index >= health);
    });
    survivalGear.textContent = equippedGearLabel();
  } else {
    survivalBadge.textContent = `${phase} ${formatClock(remaining)} · HP ${health}/${MAX_HEALTH} · ${equippedGearLabel()}`;
  }
  survivalBadge.classList.toggle("night", state.isNight);
  survivalBadge.classList.toggle("low-health", health > 0 && health <= 2);
  survivalBadge.classList.toggle("empty-health", health <= 0);
}

function equipGear(item) {
  if (item.slot === "shield") {
    state.equippedShield = item;
  } else {
    state.equippedArmor = item;
  }
  readout.textContent = `${item.label} 已装备`;
  updateSurvivalBadge();
  saveInventoryState();
}

function playFootstep(type) {
  const family = blockSoundFamily(type);
  if (family === "stone") {
    playNoiseBurst({ volume: 0.022, duration: 0.035, frequency: 1600, q: 1.1, type: "highpass" });
    playTone({ volume: 0.018, duration: 0.045, startFrequency: 135, endFrequency: 82 });
    return;
  }
  if (family === "wood") {
    playTone({ volume: 0.028, duration: 0.06, startFrequency: 165, endFrequency: 94 });
    playNoiseBurst({ volume: 0.015, duration: 0.035, frequency: 1200, q: 0.7 });
    return;
  }
  if (family === "sand") {
    playNoiseBurst({ volume: 0.032, duration: 0.09, frequency: 1450, q: 0.55, type: "bandpass", playbackRate: 0.86 });
    return;
  }
  playNoiseBurst({ volume: 0.036, duration: 0.075, frequency: 1050, q: 0.62, type: "bandpass" });
}

function playBreakSound(type, strong = false) {
  const volume = strong ? 1.2 : 1;
  const family = blockSoundFamily(type);
  if (family === "stone") {
    playNoiseBurst({ volume: 0.09 * volume, duration: 0.16, frequency: 820, q: 0.9, type: "lowpass", playbackRate: 0.82 });
    playNoiseBurst({ delay: 0.035, volume: 0.038 * volume, duration: 0.08, frequency: 1800, q: 1.25, type: "bandpass" });
    playTone({ volume: 0.042 * volume, duration: 0.12, startFrequency: 126, endFrequency: 54 });
    return;
  }
  if (family === "wood") {
    playTone({ volume: 0.072 * volume, duration: 0.11, startFrequency: 185, endFrequency: 76 });
    playNoiseBurst({ volume: 0.045 * volume, duration: 0.09, frequency: 1180, q: 0.8, type: "bandpass" });
    return;
  }
  if (family === "sand") {
    playNoiseBurst({ volume: 0.075 * volume, duration: 0.15, frequency: 1250, q: 0.45, type: "bandpass", playbackRate: 0.76 });
    return;
  }
  playNoiseBurst({ volume: 0.072 * volume, duration: 0.13, frequency: 950, q: 0.55, type: "bandpass" });
}

function playPlaceSound(type) {
  const family = blockSoundFamily(type);
  if (family === "stone") {
    playTone({ volume: 0.052, duration: 0.09, startFrequency: 110, endFrequency: 64 });
    playNoiseBurst({ volume: 0.034, duration: 0.055, frequency: 900, q: 0.85, type: "lowpass" });
    return;
  }
  if (family === "wood") {
    playTone({ volume: 0.05, duration: 0.08, startFrequency: 150, endFrequency: 88 });
    return;
  }
  playNoiseBurst({ volume: 0.052, duration: 0.08, frequency: family === "sand" ? 1200 : 760, q: 0.55, type: "bandpass" });
}

function playPickupSound() {
  playTone({ volume: 0.036, duration: 0.055, startFrequency: 520, endFrequency: 780, type: "sine" });
  playTone({ delay: 0.045, volume: 0.03, duration: 0.07, startFrequency: 760, endFrequency: 980, type: "sine" });
}

function playEatSound() {
  playNoiseBurst({ volume: 0.04, duration: 0.06, frequency: 1350, q: 0.8, type: "bandpass" });
  playNoiseBurst({ delay: 0.08, volume: 0.034, duration: 0.06, frequency: 1180, q: 0.75, type: "bandpass" });
  playNoiseBurst({ delay: 0.16, volume: 0.028, duration: 0.055, frequency: 980, q: 0.7, type: "bandpass" });
}

function playJumpSound() {
  playNoiseBurst({ volume: 0.024, duration: 0.05, frequency: 1500, q: 0.7, type: "highpass" });
  playTone({ volume: 0.024, duration: 0.06, startFrequency: 150, endFrequency: 220 });
}

function playLandingSound(type, force) {
  const family = blockSoundFamily(type);
  const volume = THREE.MathUtils.clamp(force, 0.025, 0.11);
  if (family === "stone" || family === "wood") {
    playTone({ volume, duration: 0.08, startFrequency: family === "wood" ? 145 : 96, endFrequency: 58 });
  }
  playNoiseBurst({ volume: volume * 0.8, duration: 0.07, frequency: family === "sand" ? 1200 : 720, q: 0.58, type: "bandpass" });
}

function playAnimalSound(type, distance) {
  const falloff = THREE.MathUtils.clamp(1 - distance / 18, 0, 1);
  const volume = 0.02 + falloff * falloff * 0.08;
  if (type === "cow") {
    playVocal(145, 82, 0.62, volume, "sawtooth");
    return;
  }
  if (type === "pig") {
    playVocal(118, 92, 0.18, volume * 0.72, "sawtooth");
    playVocal(135, 105, 0.14, volume * 0.48, "square");
    return;
  }
  if (type === "chicken") {
    playTone({ volume: volume * 0.55, duration: 0.045, startFrequency: 690, endFrequency: 530, type: "square" });
    playTone({ delay: 0.065, volume: volume * 0.38, duration: 0.04, startFrequency: 760, endFrequency: 620, type: "square" });
    return;
  }
  playVocal(360, 230, 0.34, volume * 0.72, "triangle");
}

function nearestWaterDistance(maxDistance = 11) {
  const px = Math.round(player.x);
  const py = Math.round(player.feetY);
  const pz = Math.round(player.z);
  let best = maxDistance + 1;
  for (let dx = -maxDistance; dx <= maxDistance; dx += 1) {
    for (let dz = -maxDistance; dz <= maxDistance; dz += 1) {
      const horizontal = Math.hypot(dx, dz);
      if (horizontal >= best) {
        continue;
      }
      for (let y = Math.max(BASE_Y + 1, py - 5); y <= py + 2; y += 1) {
        if (getWater(px + dx, y, pz + dz)) {
          best = horizontal;
          break;
        }
      }
    }
  }
  return best <= maxDistance ? best : null;
}

function updateWaterAmbience(dt) {
  const context = runningAudioContext();
  if (!context || !sound.waterGain || !sound.waterFilter) {
    return;
  }

  waterSoundTimer -= dt;
  if (waterSoundTimer > 0) {
    return;
  }
  waterSoundTimer = 0.28;

  const distance = nearestWaterDistance();
  const strength = distance === null ? 0 : Math.max(0, 1 - distance / 11) ** 2;
  const targetVolume = 0.0001 + strength * 0.1;
  sound.waterGain.gain.setTargetAtTime(targetVolume, context.currentTime, 0.35);
  sound.waterFilter.frequency.setTargetAtTime(480 + strength * 420, context.currentTime, 0.4);
}

async function setSoundEnabled(enabled) {
  sound.enabled = enabled;
  updateSoundToggle();
  if (!enabled) {
    if (sound.master && sound.context) {
      sound.master.gain.setTargetAtTime(0.0001, sound.context.currentTime, 0.04);
    }
    return;
  }

  const context = await ensureAudioReady();
  if (context && sound.master) {
    sound.master.gain.setTargetAtTime(0.78, context.currentTime, 0.04);
    playPickupSound();
  }
}

function getPlaceableBlocks() {
  return catalogOrder.map((id) => itemById.get(id)).filter((item) => item && item.kind === "block" && item.placeable !== false);
}

function getCatalogItems() {
  return catalogOrder.map((id) => itemById.get(id)).filter(Boolean);
}

function shortItemLabel(item) {
  return item.label.replace("方块", "").replace("矿石", "矿").replace("绿宝石", "绿宝").replace("钻石", "钻石");
}

function itemIconShape(item) {
  if (!item) {
    return "cube";
  }

  if (item.kind === "tool") {
    return item.tool || "tool";
  }

  if (item.kind === "food") {
    return item.id === "meat_chicken" ? "drumstick" : "meat";
  }

  if (item.kind === "gadget") {
    return item.gadget || "gadget";
  }

  if (item.kind === "gear") {
    return item.slot === "shield" ? "shield" : "armor";
  }

  if (item.kind !== "block") {
    return "cube";
  }

  if (realMineralIdSet.has(item.id) || [16, 17, 18, 19, 20, 21, 22].includes(item.id)) {
    return "mineral";
  }
  if ([8, 9, 10, 11, 12, 13, 14].includes(item.id)) {
    return "ore";
  }

  const shapes = new Map([
    [1, "grass"],
    [2, "dirt"],
    [3, "stone"],
    [4, "log"],
    [5, "leaves"],
    [6, "sand"],
    [7, "brick"],
    [23, "plank"],
    [33, "door"],
    [24, "chair"],
    [25, "table"],
    [26, "chest"],
    [27, "shelf"],
    [28, "bed"],
    [29, "furnace"],
    [30, "lamp"],
    [31, "snow"],
    [32, "ice"],
    [15, "bedrock"],
  ]);
  return shapes.get(item.id) || "cube";
}

function createItemIcon(item, className = "block-swatch") {
  const icon = document.createElement("span");
  icon.className = `${className} real-item-icon`;
  icon.dataset.shape = itemIconShape(item);
  icon.style.setProperty("--item-swatch", item.swatch);
  return icon;
}

function propBoxGeometry(width, height, depth) {
  const key = `${width},${height},${depth}`;
  if (!propGeometryCache.has(key)) {
    propGeometryCache.set(key, new THREE.BoxGeometry(width, height, depth));
  }
  return propGeometryCache.get(key);
}

function enableObjectShadows(object) {
  object.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  return object;
}

function addPropBox(parent, material, width, height, depth, x, y, z, rotationY = 0) {
  const mesh = new THREE.Mesh(propBoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotationY;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addPropGroundPad(parent, material, width, depth, height = 0.12, y = -0.44) {
  return addPropBox(parent, material, width, height, depth, 0, y, 0);
}

function primaryItemMaterial(item) {
  if (Array.isArray(item?.materials)) {
    return item.materials[0];
  }
  return item?.materials || stone;
}

function createRealWorldPropModel(type) {
  const group = new THREE.Group();

  if (type === 33) {
    addPropGroundPad(group, propMaterials.darkWood, 0.88, 0.28, 0.1, -0.45);
    addPropBox(group, plankBlock, 0.78, 1.56, 0.1, 0, 0.25, 0);
    addPropBox(group, propMaterials.darkWood, 0.08, 1.6, 0.12, -0.38, 0.25, 0);
    addPropBox(group, propMaterials.darkWood, 0.05, 1.48, 0.12, 0, 0.25, 0.01);
    addPropBox(group, propMaterials.darkWood, 0.66, 0.05, 0.12, 0.02, 0.58, 0.01);
    addPropBox(group, propMaterials.darkWood, 0.66, 0.05, 0.12, 0.02, -0.16, 0.01);
    addPropBox(group, propMaterials.goldTrim, 0.07, 0.07, 0.05, 0.26, 0.17, -0.08);
    return enableObjectShadows(group);
  }

  if (type === 24) {
    addPropGroundPad(group, propMaterials.darkWood, 0.74, 0.66);
    addPropBox(group, chairBlock, 0.62, 0.16, 0.58, 0, -0.16, 0);
    addPropBox(group, chairBlock, 0.62, 0.62, 0.12, 0, 0.16, 0.26);
    for (const x of [-0.22, 0.22]) {
      for (const z of [-0.2, 0.2]) {
        addPropBox(group, propMaterials.darkWood, 0.11, 0.42, 0.11, x, -0.43, z);
      }
    }
    return enableObjectShadows(group);
  }

  if (type === 25) {
    addPropGroundPad(group, propMaterials.darkWood, 0.9, 0.78);
    addPropBox(group, tableBlock, 0.86, 0.18, 0.74, 0, 0.08, 0);
    for (const x of [-0.31, 0.31]) {
      for (const z of [-0.25, 0.25]) {
        addPropBox(group, propMaterials.darkWood, 0.11, 0.58, 0.11, x, -0.27, z);
      }
    }
    return enableObjectShadows(group);
  }

  if (type === 26) {
    addPropGroundPad(group, propMaterials.darkWood, 0.84, 0.68, 0.18, -0.41);
    addPropBox(group, chestBlock, 0.78, 0.46, 0.62, 0, -0.12, 0);
    addPropBox(group, propMaterials.lightWood, 0.82, 0.18, 0.66, 0, 0.2, 0);
    addPropBox(group, propMaterials.goldTrim, 0.08, 0.28, 0.08, 0, 0.02, -0.34);
    addPropBox(group, propMaterials.darkWood, 0.84, 0.05, 0.68, 0, 0.1, 0);
    return enableObjectShadows(group);
  }

  if (type === 27) {
    addPropGroundPad(group, propMaterials.darkWood, 0.94, 0.32);
    addPropBox(group, propMaterials.darkWood, 0.88, 0.92, 0.18, 0, -0.02, 0.22);
    addPropBox(group, propMaterials.lightWood, 0.92, 0.08, 0.22, 0, 0.44, 0.2);
    addPropBox(group, propMaterials.lightWood, 0.92, 0.08, 0.22, 0, -0.04, 0.2);
    addPropBox(group, propMaterials.lightWood, 0.92, 0.08, 0.22, 0, -0.48, 0.2);
    for (let row = 0; row < 2; row += 1) {
      for (let i = 0; i < 5; i += 1) {
        addPropBox(group, propMaterials.books[i], 0.12, 0.34, 0.12, -0.31 + i * 0.16, 0.18 - row * 0.46, 0.08);
      }
    }
    return enableObjectShadows(group);
  }

  if (type === 28) {
    addPropGroundPad(group, propMaterials.darkWood, 1, 0.74, 0.1, -0.45);
    addPropBox(group, plankBlock, 0.98, 0.14, 0.7, 0, -0.38, 0);
    addPropBox(group, fabricBlock, 0.9, 0.2, 0.62, 0, -0.2, 0);
    addPropBox(group, propMaterials.pillow, 0.3, 0.13, 0.5, -0.28, -0.03, 0);
    addPropBox(group, propMaterials.darkWood, 0.08, 0.25, 0.08, -0.4, -0.48, -0.27);
    addPropBox(group, propMaterials.darkWood, 0.08, 0.25, 0.08, 0.4, -0.48, -0.27);
    addPropBox(group, propMaterials.darkWood, 0.08, 0.25, 0.08, -0.4, -0.48, 0.27);
    addPropBox(group, propMaterials.darkWood, 0.08, 0.25, 0.08, 0.4, -0.48, 0.27);
    return enableObjectShadows(group);
  }

  if (type === 29) {
    addPropGroundPad(group, furnaceBlock, 0.88, 0.8, 0.16, -0.42);
    addPropBox(group, furnaceBlock, 0.86, 0.82, 0.78, 0, -0.04, 0);
    addPropBox(group, propMaterials.furnaceMouth, 0.44, 0.3, 0.04, 0, 0.02, -0.42);
    addPropBox(group, propMaterials.fire, 0.24, 0.16, 0.05, 0, -0.11, -0.45);
    addPropBox(group, propMaterials.metal, 0.56, 0.06, 0.05, 0, 0.24, -0.44);
    return enableObjectShadows(group);
  }

  if (type === 30) {
    addPropGroundPad(group, propMaterials.darkWood, 0.4, 0.4, 0.08, -0.46);
    addPropBox(group, propMaterials.darkWood, 0.34, 0.08, 0.34, 0, -0.46, 0);
    addPropBox(group, propMaterials.metal, 0.08, 0.58, 0.08, 0, -0.16, 0);
    const orb = new THREE.Mesh(lampOrbGeometry, lampBlock);
    orb.position.set(0, 0.25, 0);
    orb.castShadow = true;
    orb.receiveShadow = true;
    group.add(orb);
    return enableObjectShadows(group);
  }

  return group;
}

function tagPropBlockHitArea(group, type, coord) {
  const blockCoord = { x: coord.x, y: coord.y, z: coord.z };
  group.userData.type = type;
  group.userData.coord = blockCoord;
  group.traverse((child) => {
    child.userData.type = type;
    child.userData.coord = blockCoord;
  });
  return group;
}

function doorBaseRotation(coord) {
  const xWall = isSolidWorldBlock(getBlock(coord.x - 1, coord.y, coord.z)) || isSolidWorldBlock(getBlock(coord.x + 1, coord.y, coord.z));
  const zWall = isSolidWorldBlock(getBlock(coord.x, coord.y, coord.z - 1)) || isSolidWorldBlock(getBlock(coord.x, coord.y, coord.z + 1));
  return zWall && !xWall ? Math.PI / 2 : 0;
}

function applyDoorOpenPose(group, coord) {
  const baseRotation = doorBaseRotation(coord);
  if (!openDoors.has(keyOf(coord.x, coord.y, coord.z))) {
    group.rotation.y = baseRotation;
    return;
  }

  const swing = hashNoise(coord.x * 4.9 + 33, coord.z * 5.7 - 33) > 0.5 ? 1 : -1;
  group.rotation.y = baseRotation + Math.PI / 2;
  if (baseRotation === 0) {
    group.position.z += swing * 0.34;
  } else {
    group.position.x += swing * 0.34;
  }
}

function createWorldPropBlock(type, coord) {
  const group = createRealWorldPropModel(type);
  group.position.set(coord.x, coord.y, coord.z);
  if (type === 33) {
    applyDoorOpenPose(group, coord);
  } else {
    const rotationStep = Math.floor(hashNoise(coord.x * 6.7 + type, coord.z * 8.1 - type) * 4);
    group.rotation.y = rotationStep * (Math.PI / 2);
  }
  return tagPropBlockHitArea(group, type, coord);
}

function addDropPiece(group, geometry, material, x, y, z, scale = 1, rotation = {}) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.scale.setScalar(scale);
  mesh.rotation.set(rotation.x || 0, rotation.y || 0, rotation.z || 0);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function createGadgetDropObject(item) {
  const group = new THREE.Group();
  if (item.gadget === "heal") {
    addDropPiece(group, propBoxGeometry(0.58, 0.28, 0.42), gadgetMaterials.white, 0, 0, 0);
    addDropPiece(group, propBoxGeometry(0.08, 0.31, 0.45), gadgetMaterials.red, 0, 0.02, -0.01);
    addDropPiece(group, propBoxGeometry(0.34, 0.08, 0.45), gadgetMaterials.red, 0, 0.02, -0.01);
    return group;
  }

  if (item.gadget === "energy") {
    addDropPiece(group, gemDropGeometry, gadgetMaterials.gold, 0, 0.03, 0, 0.9, { x: 0.3, y: 0.8 });
    addDropPiece(group, gemDropGeometry, gadgetMaterials.light, 0, 0.03, 0, 0.42, { x: -0.5, y: 0.2 });
    return group;
  }

  if (item.gadget === "light") {
    addDropPiece(group, lampOrbGeometry, gadgetMaterials.light, 0, 0.06, 0, 1.15);
    addDropPiece(group, propBoxGeometry(0.08, 0.34, 0.08), propMaterials.darkWood, 0, -0.16, 0);
    addDropPiece(group, propBoxGeometry(0.32, 0.06, 0.32), propMaterials.metal, 0, -0.36, 0);
    return group;
  }

  if (item.gadget === "magnet") {
    addDropPiece(group, propBoxGeometry(0.16, 0.5, 0.16), gadgetMaterials.magnetRed, -0.18, 0, 0, 1, { z: 0.08 });
    addDropPiece(group, propBoxGeometry(0.16, 0.5, 0.16), gadgetMaterials.magnetBlue, 0.18, 0, 0, 1, { z: -0.08 });
    addDropPiece(group, propBoxGeometry(0.52, 0.14, 0.16), propMaterials.metal, 0, 0.22, 0);
    return group;
  }

  if (item.gadget === "safe-stone") {
    addDropPiece(group, gemDropGeometry, gadgetMaterials.safeStone, 0, 0.02, 0, 0.92, { x: 0.45, y: 0.7 });
    addDropPiece(group, gemDropGeometry, gadgetMaterials.light, 0.08, 0.08, -0.08, 0.34, { x: -0.2, y: -0.6 });
    return group;
  }

  addDropPiece(group, gemDropGeometry, primaryItemMaterial(item), 0, 0, 0, 0.7);
  return group;
}

function createBlockDropObject(item) {
  if (realWorldPropTypes.has(item.id)) {
    const prop = createRealWorldPropModel(item.id);
    prop.scale.setScalar(0.55);
    return prop;
  }

  const material = primaryItemMaterial(item);
  const shape = itemIconShape(item);
  if (shape === "mineral") {
    const group = new THREE.Group();
    addDropPiece(group, gemDropGeometry, material, 0, 0.02, 0, 0.75, { x: 0.35, y: 0.45 });
    addDropPiece(group, gemDropGeometry, material, -0.18, -0.05, 0.12, 0.34, { x: -0.2, y: 0.8 });
    addDropPiece(group, gemDropGeometry, material, 0.19, -0.08, -0.08, 0.28, { x: 0.6, y: -0.35 });
    return group;
  }

  if (shape === "log") {
    const group = new THREE.Group();
    const log = addDropPiece(group, logDropGeometry, woodSide, 0, 0, 0, 1, { z: Math.PI / 2 });
    log.material = woodSide;
    addDropPiece(group, propBoxGeometry(0.08, 0.08, 0.5), propMaterials.darkWood, 0, 0.17, 0, 1, { z: -0.12 });
    return group;
  }

  if (shape === "leaves") {
    const group = new THREE.Group();
    addDropPiece(group, leafDropGeometry, leaves, -0.1, 0, 0.05, 0.85, { y: 0.5 });
    addDropPiece(group, leafDropGeometry, leaves, 0.15, -0.04, -0.08, 0.68, { y: -0.4 });
    return group;
  }

  if (shape === "ore" || shape === "stone" || shape === "dirt" || shape === "sand") {
    const group = new THREE.Group();
    addDropPiece(group, pebbleDropGeometry, material, 0, 0, 0, 0.85, { x: 0.4, y: 0.7 });
    addDropPiece(group, pebbleDropGeometry, material, 0.18, -0.08, 0.1, 0.42, { x: -0.3, y: 0.2 });
    return group;
  }

  const mesh = new THREE.Mesh(cubeGeometry, item.materials);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.scale.setScalar(0.34);
  return mesh;
}

function keyOf(x, y, z) {
  return `${x},${y},${z}`;
}

function waterKeyOf(x, y, z) {
  return `${x},${y},${z}`;
}

function removeUtilityEntry(map, key) {
  const entry = map.get(key);
  if (entry?.light) {
    scene.remove(entry.light);
  }
  map.delete(key);
}

function clearUtilityBlockAtKey(key) {
  removeUtilityEntry(activeFurnaces, key);
  removeUtilityEntry(activeLamps, key);
}

function clearAllUtilityBlocks() {
  for (const key of [...activeFurnaces.keys()]) {
    removeUtilityEntry(activeFurnaces, key);
  }
  for (const key of [...activeLamps.keys()]) {
    removeUtilityEntry(activeLamps, key);
  }
}

function createUtilityLight(coord, type) {
  const isFurnace = type === 29;
  const light = new THREE.PointLight(isFurnace ? 0xff8a3d : 0xffe49a, 0, isFurnace ? 7 : 10, 2);
  light.castShadow = false;
  light.position.set(coord.x, coord.y + (isFurnace ? 0.08 : 0.34), coord.z);
  scene.add(light);
  return light;
}

function setUtilityBlockActive(type, coord, active) {
  const key = keyOf(coord.x, coord.y, coord.z);
  const map = type === 29 ? activeFurnaces : activeLamps;
  if (!active) {
    removeUtilityEntry(map, key);
    return false;
  }
  if (map.has(key)) {
    return true;
  }
  map.set(key, {
    coord: { x: coord.x, y: coord.y, z: coord.z },
    light: createUtilityLight(coord, type),
    phase: hashNoise(coord.x * 9.1 + type, coord.z * 7.4 - type) * Math.PI * 2,
  });
  return true;
}

function chunkCoord(value) {
  return Math.floor(value / CHUNK_SIZE);
}

function chunkKeyOf(cx, cz) {
  return `${cx},${cz}`;
}

function chunkKeyForBlock(x, z) {
  return chunkKeyOf(chunkCoord(x), chunkCoord(z));
}

function getBlock(x, y, z) {
  return world.get(keyOf(x, y, z));
}

function getWater(x, y, z) {
  return waterTiles.get(waterKeyOf(x, y, z));
}

function isWaterBlocked(x, y, z) {
  return y <= BASE_Y || isSolidWorldBlock(getBlock(x, y, z));
}

function addWater(x, y, z, options = {}) {
  if (isWaterBlocked(x, y, z) || getWater(x, y, z)) {
    return false;
  }

  const chunk = chunks.get(chunkKeyForBlock(x, z));
  if (!chunk) {
    return false;
  }

  const key = waterKeyOf(x, y, z);
  waterTiles.set(key, {
    x,
    y,
    z,
    distance: options.distance ?? 0,
    source: options.source ?? false,
  });
  chunk.water.add(key);
  return true;
}

function removeWater(x, y, z) {
  const key = waterKeyOf(x, y, z);
  if (!waterTiles.delete(key)) {
    return false;
  }

  chunks.get(chunkKeyForBlock(x, z))?.water.delete(key);
  return true;
}

function worldEditStorageKey(prefix = WORLD_EDITS_STORAGE_PREFIX) {
  return `${prefix}.${currentWorldMod().id}`;
}

function worldEditsPayload() {
  return {
    version: 1,
    world: currentWorldMod().id,
    edits: [...edits.values()].map((edit) => [edit.x, edit.y, edit.z, edit.type]),
  };
}

function saveWorldEditsState() {
  if (worldEditsSaveTimer) {
    window.clearTimeout(worldEditsSaveTimer);
    worldEditsSaveTimer = 0;
  }

  const serialized = JSON.stringify(worldEditsPayload());
  try {
    window.localStorage?.setItem(worldEditStorageKey(), serialized);
    window.localStorage?.setItem(worldEditStorageKey(WORLD_EDITS_BACKUP_PREFIX), serialized);
  } catch {
    // Storage can be blocked; the world still works for the current play session.
  }
}

function queueWorldEditsSave() {
  if (worldEditsSaveSuspended) {
    return;
  }
  if (worldEditsSaveTimer) {
    window.clearTimeout(worldEditsSaveTimer);
  }
  worldEditsSaveTimer = window.setTimeout(saveWorldEditsState, 180);
}

function parseWorldEditsPayload(raw) {
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function storedWorldEditFromEntry(entry) {
  const source = Array.isArray(entry)
    ? { x: entry[0], y: entry[1], z: entry[2], type: entry[3] }
    : entry;
  const x = Math.trunc(Number(source?.x));
  const y = Math.trunc(Number(source?.y));
  const z = Math.trunc(Number(source?.z));
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) || y < BASE_Y || y > MAX_SCAN_Y) {
    return null;
  }

  if (source.type === null) {
    return { x, y, z, type: null };
  }

  const type = Math.trunc(Number(source.type));
  if (!Number.isFinite(type) || !blockById.has(type)) {
    return null;
  }
  return { x, y, z, type };
}

function applyWorldEditsPayload(payload) {
  if (!payload || payload.world !== currentWorldMod().id || !Array.isArray(payload.edits)) {
    return false;
  }

  edits.clear();
  editsByChunk.clear();
  for (const entry of payload.edits) {
    const edit = storedWorldEditFromEntry(entry);
    if (!edit) {
      continue;
    }
    const key = keyOf(edit.x, edit.y, edit.z);
    const chunkKey = chunkKeyForBlock(edit.x, edit.z);
    edits.set(key, edit);
    if (!editsByChunk.has(chunkKey)) {
      editsByChunk.set(chunkKey, new Set());
    }
    editsByChunk.get(chunkKey).add(key);
  }
  return true;
}

function loadWorldEditsState() {
  const candidates = [];
  try {
    candidates.push(window.localStorage?.getItem(worldEditStorageKey()) || "");
    candidates.push(window.localStorage?.getItem(worldEditStorageKey(WORLD_EDITS_BACKUP_PREFIX)) || "");
  } catch {
    // Storage can be blocked.
  }

  for (const raw of candidates) {
    if (applyWorldEditsPayload(parseWorldEditsPayload(raw))) {
      return true;
    }
  }
  return false;
}

function applyLoadedEditsToActiveChunks() {
  for (const chunkKey of chunks.keys()) {
    applyChunkEdits(chunkKey);
  }
}

function deleteWorldEditsState() {
  if (worldEditsSaveTimer) {
    window.clearTimeout(worldEditsSaveTimer);
    worldEditsSaveTimer = 0;
  }
  try {
    window.localStorage?.removeItem(worldEditStorageKey());
    window.localStorage?.removeItem(worldEditStorageKey(WORLD_EDITS_BACKUP_PREFIX));
  } catch {
    // Ignore cleanup failures.
  }
}

function recordEdit(x, y, z, type) {
  const key = keyOf(x, y, z);
  const chunkKey = chunkKeyForBlock(x, z);
  edits.set(key, { x, y, z, type });
  if (!editsByChunk.has(chunkKey)) {
    editsByChunk.set(chunkKey, new Set());
  }
  editsByChunk.get(chunkKey).add(key);
  queueWorldEditsSave();
}

function setBlock(x, y, z, type, options = {}) {
  const key = keyOf(x, y, z);
  removeWater(x, y, z);
  openDoors.delete(key);
  clearUtilityBlockAtKey(key);
  world.set(key, { x, y, z, type });
  chunks.get(chunkKeyForBlock(x, z))?.blocks.add(key);
  if (options.record) {
    recordEdit(x, y, z, type);
  }
}

function removeBlock(x, y, z, options = {}) {
  const key = keyOf(x, y, z);
  openDoors.delete(key);
  clearUtilityBlockAtKey(key);
  world.delete(key);
  chunks.get(chunkKeyForBlock(x, z))?.blocks.delete(key);
  if (options.record) {
    recordEdit(x, y, z, null);
  }
}

function isBlockRenderable(block) {
  for (const [dx, dy, dz] of EXPOSED_NEIGHBORS) {
    if (!getBlock(block.x + dx, block.y + dy, block.z + dz)) {
      return true;
    }
  }
  return false;
}

function currentWorldMod() {
  return WORLD_MODS[state.worldIndex] || WORLD_MODS[0];
}

function worldWaterLevel() {
  return currentWorldMod().waterLevel ?? WATER_Y;
}

function worldNoise(x, z, salt = 0) {
  const mod = currentWorldMod();
  return hashNoise(x + mod.seed * 17.13 + salt, z - mod.seed * 11.77 - salt);
}

function worldTopBlockAt(x, z, height, shoreline = false) {
  const mod = currentWorldMod();
  if (mod.crystalSurface) {
    const roll = worldNoise(x * 2.7, z * 2.7, 12);
    if (roll > 0.972) {
      return 22;
    }
    if (roll > 0.944) {
      return 21;
    }
    if (roll > 0.912) {
      return 20;
    }
    if (roll > 0.86) {
      return 19;
    }
    if (roll > 0.78) {
      return 18;
    }
    return mod.topBlock;
  }

  if (mod.shadowSurface) {
    const roll = worldNoise(x * 2.2, z * 2.2, 4);
    if (roll > 0.88) {
      return 20;
    }
    if (roll > 0.74) {
      return 12;
    }
    if (shoreline && mod.shoreBlock) {
      return mod.shoreBlock;
    }
    return mod.topBlock;
  }

  if (shoreline && mod.shoreBlock) {
    return mod.shoreBlock;
  }
  return mod.topBlock ?? 1;
}

function worldNearSurfaceBlockAt(x, z, height, shoreline = false) {
  const mod = currentWorldMod();
  if (shoreline && mod.shoreFillBlock) {
    return mod.shoreFillBlock;
  }
  return mod.nearBlock ?? 2;
}

function worldAllowsTreeOn(type) {
  return (currentWorldMod().treeGroundBlocks || []).includes(type);
}

function clampHeight(value) {
  const terrain = currentWorldMod().terrain || {};
  return THREE.MathUtils.clamp(Math.floor(value), terrain.min ?? 0, terrain.max ?? 13);
}

function hashNoise(x, z) {
  const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return value - Math.floor(value);
}

function smoothNoise(x, z) {
  const x0 = Math.floor(x);
  const z0 = Math.floor(z);
  const xf = x - x0;
  const zf = z - z0;
  const u = xf * xf * (3 - 2 * xf);
  const v = zf * zf * (3 - 2 * zf);
  const a = hashNoise(x0, z0);
  const b = hashNoise(x0 + 1, z0);
  const c = hashNoise(x0, z0 + 1);
  const d = hashNoise(x0 + 1, z0 + 1);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(a, b, u), THREE.MathUtils.lerp(c, d, u), v);
}

function fbm(x, z) {
  let value = 0;
  let amplitude = 0.55;
  let frequency = 0.052;
  for (let i = 0; i < 5; i += 1) {
    value += smoothNoise(x * frequency, z * frequency) * amplitude;
    frequency *= 2.06;
    amplitude *= 0.53;
  }
  return value;
}

function terrainHeight(x, z) {
  const mod = currentWorldMod();
  const terrain = mod.terrain || WORLD_MODS[0].terrain;
  const sx = x + mod.seed * 41.3;
  const sz = z - mod.seed * 37.1;
  const rolling =
    Math.sin(sx * 0.17) * (terrain.rollX ?? 1.5) +
    Math.cos(sz * 0.14) * (terrain.rollZ ?? 1.2) +
    Math.sin((sx + sz) * 0.09) * (terrain.rollMix ?? 1.1);
  const layered = (fbm(sx, sz) - 0.42) * (terrain.layer ?? 9.4);
  const river = Math.abs(Math.sin(sx * 0.1 - sz * 0.13 + 0.6));
  const valley = Math.max(0, 1 - river * 5.6) * (terrain.river ?? 4.8);
  return clampHeight((terrain.base ?? 4.8) + rolling + layered - valley);
}

function oreNoise(x, y, z, seed) {
  return hashNoise(x * 3.17 + y * 11.31 + seed, z * 4.23 - y * 7.17 - seed);
}

function oreVein(x, y, z, seed) {
  return smoothNoise((x + seed) * 0.28 + y * 0.09, (z - seed) * 0.28 - y * 0.07);
}

function realMineralTypeAt(x, y, z, depth) {
  if (depth < 3 || realMineralDefs.length === 0) {
    return null;
  }

  const worldSeed = currentWorldMod().seed ?? 0;
  const layer = Math.max(0, Math.floor((depth - 2) / 3));
  const firstPick = Math.floor(oreNoise(x, y, z, 2200 + worldSeed * 41 + layer) * realMineralDefs.length);

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const mineral = realMineralDefs[(firstPick + layer + attempt * 13) % realMineralDefs.length];
    if (depth < mineral.minDepth) {
      continue;
    }

    const depthBonus = Math.min(0.07, Math.max(0, depth - mineral.minDepth) * 0.006);
    const veinScore = oreVein(x + worldSeed * 19.7, y, z - worldSeed * 23.3, mineral.id + 300);
    const scatterScore = oreNoise(x, y, z, mineral.id + 500 + worldSeed * 17);
    if (veinScore > 0.51 && scatterScore > mineral.rarity - depthBonus) {
      return mineral.id;
    }
  }

  return null;
}

function oreTypeAt(x, y, z, height) {
  const depth = height - y;
  if (depth < 2 || y <= BASE_Y + 1) {
    return 3;
  }

  const configs = [
    { id: 14, minY: BASE_Y + 2, maxY: -6, minDepth: 7, vein: 0.47, scatter: 0.9, seed: 141 },
    { id: 13, minY: BASE_Y + 4, maxY: -3, minDepth: 6, vein: 0.49, scatter: 0.91, seed: 131 },
    { id: 12, minY: BASE_Y + 2, maxY: -2, minDepth: 5, vein: 0.43, scatter: 0.86, seed: 121 },
    { id: 11, minY: BASE_Y + 3, maxY: 1, minDepth: 5, vein: 0.44, scatter: 0.87, seed: 111 },
    { id: 10, minY: BASE_Y + 4, maxY: 10, minDepth: 3, vein: 0.38, scatter: 0.78, seed: 101 },
    { id: 9, minY: BASE_Y + 5, maxY: 12, minDepth: 3, vein: 0.39, scatter: 0.8, seed: 91 },
    { id: 8, minY: BASE_Y + 5, maxY: 14, minDepth: 2, vein: 0.34, scatter: 0.72, seed: 81 },
  ];

  for (const ore of configs) {
    if (
      depth >= ore.minDepth &&
      y >= ore.minY &&
      y <= ore.maxY &&
      oreVein(x, y, z, ore.seed) > ore.vein &&
      oreNoise(x, y, z, ore.seed) > ore.scatter
    ) {
      return ore.id;
    }
  }

  const realMineral = realMineralTypeAt(x, y, z, depth);
  if (realMineral) {
    return realMineral;
  }

  const purePocket = oreNoise(x, y, z, 169);
  if (depth >= 9 && y <= -3 && purePocket > 0.9) {
    if (purePocket > 0.985) {
      return 22;
    }
    if (purePocket > 0.968) {
      return 21;
    }
    if (purePocket > 0.95) {
      return 20;
    }
    if (purePocket > 0.93) {
      return 19;
    }
    return 18;
  }

  if (depth >= 4 && purePocket > 0.88) {
    const commonMinerals = [16, 16, 17, 17, 18];
    return commonMinerals[Math.floor(oreNoise(x, y, z, 170) * commonMinerals.length)];
  }

  const pocket = oreNoise(x, y, z, 67);
  if (depth >= 8 && y <= -3 && pocket > 0.82) {
    if (pocket > 0.97) {
      return 14;
    }
    if (pocket > 0.94) {
      return 13;
    }
    if (pocket > 0.9) {
      return 12;
    }
    if (pocket > 0.86) {
      return 11;
    }
    return 10;
  }

  if (depth >= 3 && pocket > 0.76) {
    const commonOres = [8, 8, 9, 9, 10];
    return commonOres[Math.floor(oreNoise(x, y, z, 68) * commonOres.length)];
  }

  return 3;
}

function applyChunkEdits(chunkKey) {
  const chunkEdits = editsByChunk.get(chunkKey);
  if (!chunkEdits) {
    return;
  }

  for (const editKey of chunkEdits) {
    const edit = edits.get(editKey);
    if (!edit) {
      continue;
    }
    if (edit.type === null) {
      removeBlock(edit.x, edit.y, edit.z);
    } else {
      setBlock(edit.x, edit.y, edit.z, edit.type);
    }
  }
}

function addTreeAt(x, z, top) {
  const trunkHeight = 3 + Math.floor(hashNoise(x * 8.1, z * 7.2) * 3);
  for (let y = top + 1; y <= top + trunkHeight; y += 1) {
    setBlock(x, y, z, 4);
  }

  const leafBase = top + trunkHeight;
  for (let lx = -2; lx <= 2; lx += 1) {
    for (let ly = -1; ly <= 2; ly += 1) {
      for (let lz = -2; lz <= 2; lz += 1) {
        const distance = Math.abs(lx) + Math.abs(lz) + Math.max(0, ly);
        const skipCorner = Math.abs(lx) === 2 && Math.abs(lz) === 2 && hashNoise(x + lx, z + lz) > 0.28;
        if (distance <= 4 && !skipCorner) {
          setBlock(x + lx, leafBase + ly, z + lz, 5);
        }
      }
    }
  }
}

function villageConfig() {
  return currentWorldMod().village || { chance: 0, wall: 23, roof: 7, path: 6, floor: 23, humans: 1 };
}

function villageGroundAt(x, z) {
  const top = columnTopAt(x, z);
  if (top <= worldWaterLevel() || getWater(x, top + 1, z)) {
    return null;
  }
  return top;
}

function chooseVillageGround(centerX, centerZ, options = {}) {
  const samples = [
    [0, 0],
    [4, 0],
    [-4, 0],
    [0, 4],
    [0, -4],
    [5, 5],
    [-5, -5],
  ];
  const heights = [];
  for (const [dx, dz] of samples) {
    const top = villageGroundAt(centerX + dx, centerZ + dz);
    if (top === null && !options.force) {
      return null;
    }
    heights.push(top ?? Math.max(terrainHeight(centerX + dx, centerZ + dz), worldWaterLevel() + 2));
  }

  const min = Math.min(...heights);
  const max = Math.max(...heights);
  if (!options.force && max - min > 2) {
    return null;
  }
  return Math.max(Math.round(heights.reduce((total, value) => total + value, 0) / heights.length), worldWaterLevel() + 1);
}

function clearVillageAir(x, z, groundY, height = 7) {
  for (let y = groundY + 1; y <= groundY + height; y += 1) {
    removeBlock(x, y, z);
    removeWater(x, y, z);
  }
}

function prepareVillageTile(x, z, groundY, topType) {
  const currentTop = columnTopAt(x, z);
  for (let y = currentTop + 1; y < groundY; y += 1) {
    setBlock(x, y, z, worldNearSurfaceBlockAt(x, z, y, false));
  }
  for (let y = groundY + 1; y <= Math.max(currentTop, groundY + 7); y += 1) {
    removeBlock(x, y, z);
    removeWater(x, y, z);
  }
  setBlock(x, groundY, z, topType);
  removeWater(x, groundY + 1, z);
}

function buildVillagePath(centerX, centerZ, groundY, config, radius = 7) {
  for (let dx = -2; dx <= 2; dx += 1) {
    for (let dz = -2; dz <= 2; dz += 1) {
      prepareVillageTile(centerX + dx, centerZ + dz, groundY, config.path);
    }
  }

  for (let i = -radius; i <= radius; i += 1) {
    prepareVillageTile(centerX + i, centerZ, groundY, config.path);
    prepareVillageTile(centerX, centerZ + i, groundY, config.path);
  }

  for (const [dx, dz] of [
    [0, 3],
    [0, -3],
    [3, 0],
    [-3, 0],
  ]) {
    setBlock(centerX + dx, groundY + 1, centerZ + dz, 30);
  }
}

function buildVillageHouse(centerX, centerZ, groundY, config, facing = "south") {
  const doorZ = facing === "north" ? -2 : 2;
  const pathStep = facing === "north" ? -1 : 1;

  for (let dx = -3; dx <= 3; dx += 1) {
    for (let dz = -3; dz <= 3; dz += 1) {
      prepareVillageTile(centerX + dx, centerZ + dz, groundY, Math.abs(dx) <= 2 && Math.abs(dz) <= 2 ? config.floor : config.path);
    }
  }

  for (let dx = -2; dx <= 2; dx += 1) {
    for (let dz = -2; dz <= 2; dz += 1) {
      const edge = Math.abs(dx) === 2 || Math.abs(dz) === 2;
      if (!edge) {
        continue;
      }
      for (let y = groundY + 1; y <= groundY + 3; y += 1) {
        const isDoor = dx === 0 && dz === doorZ && y <= groundY + 2;
        const isWindow = y === groundY + 2 && !isDoor && ((Math.abs(dx) === 2 && dz === 0) || (Math.abs(dz) === 2 && Math.abs(dx) === 1));
        if (isDoor || isWindow) {
          removeBlock(centerX + dx, y, centerZ + dz);
        } else {
          setBlock(centerX + dx, y, centerZ + dz, config.wall);
        }
      }
    }
  }
  setBlock(centerX, groundY + 1, centerZ + doorZ, 33);

  for (let dx = -3; dx <= 3; dx += 1) {
    for (let dz = -3; dz <= 3; dz += 1) {
      setBlock(centerX + dx, groundY + 4, centerZ + dz, config.roof);
    }
  }
  for (let dx = -1; dx <= 1; dx += 1) {
    for (let dz = -1; dz <= 1; dz += 1) {
      setBlock(centerX + dx, groundY + 5, centerZ + dz, config.roof);
    }
  }

  for (let step = 1; step <= 4; step += 1) {
    prepareVillageTile(centerX, centerZ + doorZ + pathStep * step, groundY, config.path);
  }
}

function addVillageAt(centerX, centerZ, options = {}) {
  const config = villageConfig();
  const groundY = chooseVillageGround(centerX, centerZ, { force: options.force });
  if (groundY === null) {
    return false;
  }

  buildVillagePath(centerX, centerZ, groundY, config, options.starter ? 8 : 5);
  buildVillageHouse(centerX - 4, centerZ + 4, groundY, config, "south");
  if (options.starter || options.houses > 1) {
    buildVillageHouse(centerX + 5, centerZ - 4, groundY, config, "north");
  }
  if (options.starter) {
    buildVillageHouse(centerX + 5, centerZ + 5, groundY, config, "south");
  }

  const humansToSpawn = Math.min(config.humans + (options.starter ? 1 : 0), MAX_HUMANS - humans.size);
  const humanSpots = [
    [-1.6, 1.6],
    [1.6, 1.6],
    [-1.6, -1.6],
    [1.6, -1.6],
    [0.8, 1.7],
    [-0.8, -1.7],
  ];
  let spawnedHumans = 0;
  for (let i = 0; i < humanSpots.length && spawnedHumans < humansToSpawn; i += 1) {
    const [dx, dz] = humanSpots[i];
    if (spawnHumanAt(centerX + dx, centerZ + dz, {
      force: options.starter,
      homeX: centerX,
      homeZ: centerZ,
      variant: i,
    })) {
      spawnedHumans += 1;
    }
  }
  return true;
}

function spawnVillageForChunk(chunk) {
  const config = villageConfig();
  if (!config.chance || humans.size >= MAX_HUMANS || worldNoise(chunk.cx * 13.1, chunk.cz * 12.7, 88) > config.chance) {
    return false;
  }

  const centerX = chunk.cx * CHUNK_SIZE + 7;
  const centerZ = chunk.cz * CHUNK_SIZE + 7;
  if (Math.hypot(centerX - 2, centerZ - 7) < 18) {
    return false;
  }
  return addVillageAt(centerX, centerZ, { houses: 1 });
}

function addStarterVillage(spawn) {
  const forwardX = Math.round(-Math.sin(state.yaw));
  const forwardZ = Math.round(-Math.cos(state.yaw));
  const rightX = Math.round(Math.cos(state.yaw));
  const rightZ = Math.round(-Math.sin(state.yaw));
  const centerX = spawn.x + forwardX * 10 + rightX * 12;
  const centerZ = spawn.z + forwardZ * 10 + rightZ * 12;
  addVillageAt(centerX, centerZ, { starter: true, force: true, houses: 3 });
}

function generateChunk(cx, cz) {
  const chunkKey = chunkKeyOf(cx, cz);
  if (chunks.has(chunkKey)) {
    return false;
  }

  const chunk = { cx, cz, blocks: new Set(), water: new Set(), animals: new Set(), humans: new Set() };
  chunks.set(chunkKey, chunk);
  const startX = cx * CHUNK_SIZE;
  const startZ = cz * CHUNK_SIZE;

  for (let x = startX; x < startX + CHUNK_SIZE; x += 1) {
    for (let z = startZ; z < startZ + CHUNK_SIZE; z += 1) {
      const height = terrainHeight(x, z);
      const waterLevel = worldWaterLevel();
      const shoreline = height <= waterLevel + 1;

      for (let y = BASE_Y; y <= height; y += 1) {
        let type;
        if (y === BASE_Y) {
          type = 15;
        } else if (y === height) {
          type = worldTopBlockAt(x, z, height, shoreline);
        } else if (y >= height - 2) {
          type = worldNearSurfaceBlockAt(x, z, height, shoreline);
        } else {
          type = oreTypeAt(x, y, z, height);
        }
        setBlock(x, y, z, type);
      }

      if (height < waterLevel) {
        if (currentWorldMod().frozenWater) {
          for (let y = height + 1; y < waterLevel; y += 1) {
            addWater(x, y, z, { source: true });
          }
          setBlock(x, waterLevel, z, 32);
        } else {
          for (let y = height + 1; y <= waterLevel; y += 1) {
            addWater(x, y, z, { source: true });
          }
        }
      }
    }
  }

  for (let x = startX + 2; x < startX + CHUNK_SIZE - 2; x += 1) {
    for (let z = startZ + 2; z < startZ + CHUNK_SIZE - 2; z += 1) {
      const top = columnTopAt(x, z);
      const clearSpawn = Math.hypot(x - 2, z - 7) > 6;
      const treeChance = currentWorldMod().treeChance ?? 0.045;
      const topBlock = getBlock(x, top, z);
      if (
        treeChance > 0 &&
        top > worldWaterLevel() + 1 &&
        clearSpawn &&
        topBlock &&
        worldAllowsTreeOn(topBlock.type) &&
        worldNoise(x * 4.3, z * 3.7, 21) <= treeChance
      ) {
        addTreeAt(x, z, top);
      }
    }
  }

  spawnVillageForChunk(chunk);
  applyChunkEdits(chunkKey);
  spawnAnimalsForChunk(chunk);
  return true;
}

function unloadChunk(chunkKey) {
  const chunk = chunks.get(chunkKey);
  if (!chunk) {
    return false;
  }

  for (const key of chunk.blocks) {
    world.delete(key);
  }
  for (const key of chunk.water) {
    waterTiles.delete(key);
  }
  for (const id of [...chunk.animals]) {
    removeAnimal(id);
  }
  for (const id of [...chunk.humans]) {
    removeHuman(id);
  }
  chunks.delete(chunkKey);
  return true;
}

function ensureChunksAround(worldX, worldZ) {
  const centerX = chunkCoord(Math.floor(worldX));
  const centerZ = chunkCoord(Math.floor(worldZ));
  let changed = false;

  for (let dx = -ACTIVE_CHUNK_RADIUS; dx <= ACTIVE_CHUNK_RADIUS; dx += 1) {
    for (let dz = -ACTIVE_CHUNK_RADIUS; dz <= ACTIVE_CHUNK_RADIUS; dz += 1) {
      changed = generateChunk(centerX + dx, centerZ + dz) || changed;
    }
  }

  for (const [chunkKey, chunk] of chunks) {
    if (Math.abs(chunk.cx - centerX) > ACTIVE_CHUNK_RADIUS || Math.abs(chunk.cz - centerZ) > ACTIVE_CHUNK_RADIUS) {
      changed = unloadChunk(chunkKey) || changed;
    }
  }

  return changed;
}

function initializeWorld() {
  const previousWorldEditsSaveSuspended = worldEditsSaveSuspended;
  let shouldSaveWorldEdits = false;
  worldEditsSaveSuspended = true;
  try {
  world.clear();
  chunks.clear();
  edits.clear();
  editsByChunk.clear();
  waterTiles.clear();
  drops.clear();
  dropsGroup.clear();
  animals.clear();
  animalGroup.clear();
  humans.clear();
  humanGroup.clear();
  zombies.clear();
  zombieGroup.clear();
  clearAllUtilityBlocks();
  nextAnimalId = 1;
  nextHumanId = 1;
  nextZombieId = 1;
  state.timeOfDay = 0;
  state.isNight = false;
  state.zombieSpawnTimer = 1.4;
  state.stuckTimer = 0;
  state.airTimer = 0;
  state.rescueCooldown = 0;
  state.health = MAX_HEALTH;
  state.animalFightCount = 0;
  state.gadgetLightTimer = 0;
  state.magnetTimer = 0;
  state.warmTimer = 0;
  state.seatedAt = null;
  state.sleepingAt = null;
  state.sleepTimer = 0;
  gadgetLight.intensity = 0;
  lastWarmReadoutAt = 0;
  lastAnimalFightReadoutAt = 0;
  state.resetWorldArmedUntil = 0;
  resetWorldButton?.classList.remove("armed");
  applyWorldVisuals();
  ensureChunksAround(2, 7);

  const spawn = findGoodSpawn();
  addStarterVillage(spawn);
  if (loadWorldEditsState()) {
    applyLoadedEditsToActiveChunks();
  }
  shouldSaveWorldEdits = clearStarterSpawnSamples(spawn);
  spawnStarterAnimals(spawn);
  player.x = spawn.x + 0.2;
  player.z = spawn.z + 0.2;
  player.feetY = spawn.y + 0.5;
  player.velocityY = 0;
  player.onGround = true;
  rememberSafePosition();
  ensureChunksAround(player.x, player.z);
  settleWater(8);
  rebuildMeshes();
  rebuildWater();
  } finally {
    worldEditsSaveSuspended = previousWorldEditsSaveSuspended;
    if (shouldSaveWorldEdits && !worldEditsSaveSuspended) {
      saveWorldEditsState();
    }
  }
}

function isWorldSpawnCandidate(x, y, z) {
  const type = getBlock(x, y, z)?.type;
  return (
    type !== undefined &&
    (currentWorldMod().spawnBlocks || [currentWorldMod().topBlock ?? 1]).includes(type) &&
    !isSolidWorldBlock(getBlock(x, y + 1, z)) &&
    !isSolidWorldBlock(getBlock(x, y + 2, z)) &&
    !getWater(x, y + 1, z)
  );
}

function findGoodSpawn() {
  let best = { x: 0, y: terrainHeight(0, 0), z: 0, score: -Infinity };
  for (let x = -18; x <= 18; x += 1) {
    for (let z = -18; z <= 18; z += 1) {
      const top = terrainHeight(x, z);
      if (!isWorldSpawnCandidate(x, top, z)) {
        continue;
      }
      const slope =
        Math.abs(top - terrainHeight(x + 1, z)) +
        Math.abs(top - terrainHeight(x - 1, z)) +
        Math.abs(top - terrainHeight(x, z + 1)) +
        Math.abs(top - terrainHeight(x, z - 1));
      const score = 14 - slope - Math.hypot(x - 2, z - 6) * 0.18;
      if (score > best.score) {
        best = { x, y: top, z, score };
      }
    }
  }
  if (best.score === -Infinity) {
    const terrainY = terrainHeight(0, 0);
    const fallbackY = Math.max(terrainY, worldWaterLevel() + 1);
    for (let fillY = terrainY + 1; fillY < fallbackY; fillY += 1) {
      setBlock(0, fillY, 0, worldNearSurfaceBlockAt(0, 0, fillY, false));
    }
    setBlock(0, fallbackY, 0, worldTopBlockAt(0, 0, fallbackY, false));
    removeBlock(0, fallbackY + 1, 0);
    removeBlock(0, fallbackY + 2, 0);
    return { x: 0, y: fallbackY, z: 0, score: 0 };
  }
  return best;
}

const starterOreSampleBlocks = [
  { side: -7, pure: 40, ore: 40 },
  { side: -6, pure: 41, ore: 41 },
  { side: -5, pure: 44, ore: 44 },
  { side: -4, pure: 49, ore: 49 },
  { side: -3, pure: 16, ore: 8 },
  { side: -2, pure: 17, ore: 9 },
  { side: -1, pure: 18, ore: 10 },
  { side: 0, pure: 22, ore: 14 },
  { side: 1, pure: 21, ore: 13 },
  { side: 2, pure: 20, ore: 12 },
  { side: 3, pure: 19, ore: 11 },
  { side: 4, pure: 50, ore: 50 },
  { side: 5, pure: 61, ore: 61 },
  { side: 6, pure: 66, ore: 66 },
  { side: 7, pure: 93, ore: 93 },
];

const starterObjectSampleBlocks = [
  { side: -3, type: 24 },
  { side: -2, type: 25 },
  { side: -1, type: 26 },
  { side: 0, type: 27 },
  { side: 1, type: 28 },
  { side: 2, type: 29 },
  { side: 3, type: 30 },
];

function starterSampleAxes(yaw = state.yaw) {
  return {
    forwardX: Math.round(-Math.sin(yaw)),
    forwardZ: Math.round(-Math.cos(yaw)),
    rightX: Math.round(Math.cos(yaw)),
    rightZ: Math.round(-Math.sin(yaw)),
  };
}

function starterSampleAxisCandidates() {
  const candidates = new Map();
  const addCandidate = (yaw) => {
    const axes = starterSampleAxes(yaw);
    if ((axes.forwardX === 0 && axes.forwardZ === 0) || (axes.rightX === 0 && axes.rightZ === 0)) {
      return;
    }
    candidates.set(`${axes.forwardX},${axes.forwardZ},${axes.rightX},${axes.rightZ}`, axes);
  };

  addCandidate(state.yaw);
  addCandidate(-0.72);
  for (let step = 0; step < 16; step += 1) {
    addCandidate((Math.PI * 2 * step) / 16);
  }
  return [...candidates.values()];
}

function removeBlockIfType(x, y, z, type) {
  if (getBlock(x, y, z)?.type !== type) {
    return false;
  }
  removeBlock(x, y, z, { record: true });
  return true;
}

function clearStarterSpawnSamples(spawn) {
  let changed = false;
  for (const axes of starterSampleAxisCandidates()) {
    for (const block of starterOreSampleBlocks) {
      const x = spawn.x + axes.forwardX * 5 + axes.rightX * block.side;
      const z = spawn.z + axes.forwardZ * 5 + axes.rightZ * block.side;
      const y = Math.max(terrainHeight(x, z), worldWaterLevel() + 1);
      changed = removeBlockIfType(x, y + 1, z, block.pure) || changed;
      changed = removeBlockIfType(x, y + 2, z, block.pure) || changed;

      const oreX = x + axes.forwardX * 2;
      const oreZ = z + axes.forwardZ * 2;
      const oreY = Math.max(terrainHeight(oreX, oreZ), worldWaterLevel() + 1);
      changed = removeBlockIfType(oreX, oreY + 1, oreZ, block.ore) || changed;
    }

    for (const sample of starterObjectSampleBlocks) {
      const x = spawn.x + axes.forwardX * 3 + axes.rightX * sample.side;
      const z = spawn.z + axes.forwardZ * 3 + axes.rightZ * sample.side;
      const y = Math.max(terrainHeight(x, z), worldWaterLevel() + 1);
      changed = removeBlockIfType(x, y + 1, z, sample.type) || changed;
    }
  }
  return changed;
}

function addStarterOreSamples(spawn) {
  const { forwardX, forwardZ, rightX, rightZ } = starterSampleAxes();

  for (const block of starterOreSampleBlocks) {
    const x = spawn.x + forwardX * 5 + rightX * block.side;
    const z = spawn.z + forwardZ * 5 + rightZ * block.side;
    const terrainY = terrainHeight(x, z);
    const y = Math.max(terrainY, worldWaterLevel() + 1);

    for (let fillY = terrainY + 1; fillY < y; fillY += 1) {
      setBlock(x, fillY, z, worldNearSurfaceBlockAt(x, z, fillY, false), { record: true });
    }
    setBlock(x, y, z, worldTopBlockAt(x, z, y, false), { record: true });
    removeBlock(x, y + 1, z, { record: true });
    removeBlock(x, y + 2, z, { record: true });
    removeBlock(x, y + 3, z, { record: true });
    setBlock(x, y + 1, z, block.pure, { record: true });
    setBlock(x, y + 2, z, block.pure, { record: true });

    const oreX = x + forwardX * 2;
    const oreZ = z + forwardZ * 2;
    const oreGroundY = Math.max(terrainHeight(oreX, oreZ), worldWaterLevel() + 1);
    setBlock(oreX, oreGroundY, oreZ, worldTopBlockAt(oreX, oreZ, oreGroundY, false), { record: true });
    removeBlock(oreX, oreGroundY + 1, oreZ, { record: true });
    removeBlock(oreX, oreGroundY + 2, oreZ, { record: true });
    setBlock(oreX, oreGroundY + 1, oreZ, block.ore, { record: true });
  }
}

function addStarterRealObjectSamples(spawn) {
  const { forwardX, forwardZ, rightX, rightZ } = starterSampleAxes();

  for (const sample of starterObjectSampleBlocks) {
    const x = spawn.x + forwardX * 3 + rightX * sample.side;
    const z = spawn.z + forwardZ * 3 + rightZ * sample.side;
    const terrainY = terrainHeight(x, z);
    const y = Math.max(terrainY, worldWaterLevel() + 1);
    for (let fillY = terrainY + 1; fillY < y; fillY += 1) {
      setBlock(x, fillY, z, worldNearSurfaceBlockAt(x, z, fillY, false), { record: true });
    }
    setBlock(x, y, z, worldTopBlockAt(x, z, y, false), { record: true });
    removeBlock(x, y + 1, z, { record: true });
    removeBlock(x, y + 2, z, { record: true });
    setBlock(x, y + 1, z, sample.type, { record: true });
  }
}

function addStarterGadgetDrops(spawn) {
  const forwardX = Math.round(-Math.sin(state.yaw));
  const forwardZ = Math.round(-Math.cos(state.yaw));
  const rightX = Math.round(Math.cos(state.yaw));
  const rightZ = Math.round(-Math.sin(state.yaw));
  const gadgets = ["gadget_heal", "gadget_energy", "gadget_light", "gadget_magnet", "gadget_safe"];

  gadgets.forEach((type, index) => {
    const side = index - 2;
    const x = spawn.x + forwardX * 2 + rightX * side;
    const z = spawn.z + forwardZ * 2 + rightZ * side;
    const y = Math.max(terrainHeight(Math.round(x), Math.round(z)), worldWaterLevel() + 1) + 1.0;
    spawnDrop(type, x, y, z, 1);
  });
}

function rebuildMeshes() {
  for (const mesh of blockMeshes) {
    worldGroup.remove(mesh);
  }
  blockMeshes = [];

  const byType = new Map(blockDefs.map((block) => [block.id, []]));
  for (const block of world.values()) {
    if (isBlockRenderable(block)) {
      byType.get(block.type)?.push(block);
    }
  }

  for (const block of blockDefs) {
    const coords = byType.get(block.id);
    if (!coords || coords.length === 0) {
      continue;
    }

    if (realWorldPropTypes.has(block.id)) {
      coords.forEach((coord) => {
        const prop = createWorldPropBlock(block.id, coord);
        worldGroup.add(prop);
        blockMeshes.push(prop);
      });
      continue;
    }

    const mesh = new THREE.InstancedMesh(cubeGeometry, block.materials, coords.length);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.type = block.id;
    mesh.userData.coords = coords;

    coords.forEach((coord, index) => {
      dummy.position.set(coord.x, coord.y, coord.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });

    mesh.instanceMatrix.needsUpdate = true;
    worldGroup.add(mesh);
    blockMeshes.push(mesh);
  }
}

function rebuildWater() {
  if (waterMesh) {
    scene.remove(waterMesh);
  }

  const tiles = [...waterTiles.values()];
  waterMesh = new THREE.InstancedMesh(waterGeometry, waterMaterial, tiles.length);
  waterMesh.receiveShadow = true;
  tiles.forEach((tile, index) => {
    dummy.position.set(tile.x, tile.y + 0.02, tile.z);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    waterMesh.setMatrixAt(index, dummy.matrix);
  });
  scene.add(waterMesh);
}

const WATER_DIRECTIONS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

function simulateWaterFlow(limit = WATER_UPDATES_PER_STEP) {
  let changed = false;
  let updates = 0;
  const tiles = [...waterTiles.values()].sort((a, b) => a.y - b.y);

  for (const tile of tiles) {
    if (updates >= limit) {
      break;
    }
    if (!getWater(tile.x, tile.y, tile.z)) {
      continue;
    }

    if (addWater(tile.x, tile.y - 1, tile.z, { distance: tile.distance, source: false })) {
      changed = true;
      updates += 1;
      continue;
    }

    if (!isWaterBlocked(tile.x, tile.y - 1, tile.z) || tile.distance >= WATER_SPREAD_DISTANCE) {
      continue;
    }

    for (const [dx, dz] of WATER_DIRECTIONS) {
      if (updates >= limit) {
        break;
      }
      const nextX = tile.x + dx;
      const nextZ = tile.z + dz;
      if (addWater(nextX, tile.y, nextZ, { distance: tile.distance + 1, source: false })) {
        changed = true;
        updates += 1;
      }
    }
  }

  return changed;
}

function settleWater(iterations = 5) {
  let changed = false;
  for (let i = 0; i < iterations; i += 1) {
    changed = simulateWaterFlow(WATER_UPDATES_PER_STEP) || changed;
  }
  if (changed) {
    rebuildWater();
  }
  return changed;
}

function createClouds() {
  const clouds = new THREE.Group();
  const cloudMaterial = new THREE.MeshBasicMaterial({
    color: 0xf7fbff,
    transparent: true,
    opacity: 0.78,
  });
  const rand = mulberry32(8181);

  for (let i = 0; i < 10; i += 1) {
    const cluster = new THREE.Group();
    const baseX = -44 + rand() * 88;
    const baseZ = -50 + rand() * 88;
    const baseY = 21 + rand() * 9;
    const blocks = 4 + Math.floor(rand() * 4);

    for (let j = 0; j < blocks; j += 1) {
      const geo = new THREE.BoxGeometry(4 + rand() * 4, 1.1 + rand() * 1.1, 2.5 + rand() * 3.8);
      const puff = new THREE.Mesh(geo, cloudMaterial);
      puff.position.set(j * 3 + rand() * 2, rand() * 0.8, rand() * 3);
      cluster.add(puff);
    }

    cluster.position.set(baseX, baseY, baseZ);
    clouds.add(cluster);
  }
  scene.add(clouds);
  return clouds;
}

const clouds = createClouds();

function animalPart(parent, material, width, height, depth, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addAnimalEyes(parent, y, z, spread = 0.12) {
  animalPart(parent, animalMaterials.eye, 0.045, 0.055, 0.02, -spread, y, z);
  animalPart(parent, animalMaterials.eye, 0.045, 0.055, 0.02, spread, y, z);
}

function buildSheepModel() {
  const group = new THREE.Group();
  const legs = [];
  animalPart(group, animalMaterials.wool, 1.14, 0.68, 0.66, 0, 0.66, 0.06);
  animalPart(group, animalMaterials.woolShade, 0.36, 0.16, 0.68, -0.32, 1.08, 0.04);
  animalPart(group, animalMaterials.woolShade, 0.34, 0.15, 0.56, 0.24, 1.09, -0.02);
  animalPart(group, animalMaterials.wool, 0.22, 0.18, 0.3, 0.53, 0.82, 0.18);

  const head = new THREE.Group();
  head.position.set(0, 0.78, -0.52);
  group.add(head);
  animalPart(head, animalMaterials.sheepFace, 0.42, 0.44, 0.36, 0, 0, 0);
  animalPart(head, animalMaterials.wool, 0.48, 0.18, 0.28, 0, 0.27, 0.03);
  animalPart(head, animalMaterials.sheepFace, 0.12, 0.12, 0.08, -0.27, 0.05, 0);
  animalPart(head, animalMaterials.sheepFace, 0.12, 0.12, 0.08, 0.27, 0.05, 0);
  addAnimalEyes(head, 0.08, -0.19);

  for (const x of [-0.38, 0.38]) {
    for (const z of [-0.22, 0.32]) {
      legs.push(animalPart(group, animalMaterials.sheepLeg, 0.16, 0.48, 0.16, x, 0.24, z));
    }
  }
  return { group, legs, head };
}

function buildPigModel() {
  const group = new THREE.Group();
  const legs = [];
  animalPart(group, animalMaterials.pig, 1.08, 0.62, 0.62, 0, 0.58, 0.05);

  const head = new THREE.Group();
  head.position.set(0, 0.62, -0.5);
  group.add(head);
  animalPart(head, animalMaterials.pigLight, 0.48, 0.46, 0.42, 0, 0, 0);
  animalPart(head, animalMaterials.pigDark, 0.26, 0.18, 0.08, 0, -0.03, -0.25);
  animalPart(head, animalMaterials.pigDark, 0.12, 0.16, 0.08, -0.2, 0.26, -0.02);
  animalPart(head, animalMaterials.pigDark, 0.12, 0.16, 0.08, 0.2, 0.26, -0.02);
  addAnimalEyes(head, 0.1, -0.22);

  animalPart(group, animalMaterials.pigDark, 0.1, 0.1, 0.18, 0.5, 0.68, 0.43);
  for (const x of [-0.34, 0.34]) {
    for (const z of [-0.22, 0.28]) {
      legs.push(animalPart(group, animalMaterials.pigDark, 0.15, 0.38, 0.15, x, 0.19, z));
    }
  }
  return { group, legs, head };
}

function buildCowModel() {
  const group = new THREE.Group();
  const legs = [];
  animalPart(group, animalMaterials.cowWhite, 1.28, 0.7, 0.64, 0, 0.7, 0.05);
  animalPart(group, animalMaterials.cowBrown, 0.34, 0.38, 0.66, -0.34, 0.75, 0.03);
  animalPart(group, animalMaterials.cowBrown, 0.38, 0.22, 0.32, 0.24, 1, -0.1);
  animalPart(group, animalMaterials.cowBrown, 0.24, 0.24, 0.34, 0.5, 0.7, 0.22);

  const head = new THREE.Group();
  head.position.set(0, 0.82, -0.56);
  group.add(head);
  animalPart(head, animalMaterials.cowBrown, 0.5, 0.48, 0.42, 0, 0, 0);
  animalPart(head, animalMaterials.cowWhite, 0.28, 0.2, 0.08, 0, -0.08, -0.25);
  animalPart(head, animalMaterials.cowHorn, 0.12, 0.1, 0.18, -0.27, 0.24, -0.04);
  animalPart(head, animalMaterials.cowHorn, 0.12, 0.1, 0.18, 0.27, 0.24, -0.04);
  addAnimalEyes(head, 0.1, -0.22);

  for (const x of [-0.4, 0.4]) {
    for (const z of [-0.24, 0.32]) {
      legs.push(animalPart(group, animalMaterials.cowBrown, 0.17, 0.52, 0.17, x, 0.26, z));
    }
  }
  return { group, legs, head };
}

function buildChickenModel() {
  const group = new THREE.Group();
  const legs = [];
  animalPart(group, animalMaterials.chickenWhite, 0.58, 0.62, 0.48, 0, 0.54, 0.08);
  animalPart(group, animalMaterials.chickenWing, 0.1, 0.42, 0.38, -0.36, 0.5, 0.1);
  animalPart(group, animalMaterials.chickenWing, 0.1, 0.42, 0.38, 0.36, 0.5, 0.1);

  const head = new THREE.Group();
  head.position.set(0, 0.92, -0.26);
  group.add(head);
  animalPart(head, animalMaterials.chickenWhite, 0.34, 0.34, 0.32, 0, 0, 0);
  animalPart(head, animalMaterials.beak, 0.18, 0.12, 0.16, 0, -0.02, -0.24);
  animalPart(head, animalMaterials.comb, 0.12, 0.18, 0.14, 0, 0.27, -0.02);
  addAnimalEyes(head, 0.06, -0.18, 0.09);

  legs.push(animalPart(group, animalMaterials.beak, 0.08, 0.34, 0.08, -0.12, 0.17, -0.02));
  legs.push(animalPart(group, animalMaterials.beak, 0.08, 0.34, 0.08, 0.12, 0.17, -0.02));
  return { group, legs, head };
}

function buildZombieModel() {
  const group = new THREE.Group();
  const legs = [];
  const arms = [];

  animalPart(group, zombieMaterials.shirt, 0.72, 0.82, 0.36, 0, 0.92, 0);
  const head = new THREE.Group();
  head.position.set(0, 1.56, -0.02);
  group.add(head);
  animalPart(head, zombieMaterials.skin, 0.48, 0.48, 0.42, 0, 0, 0);
  animalPart(head, zombieMaterials.skinDark, 0.18, 0.08, 0.03, 0, -0.1, -0.23);
  animalPart(head, zombieMaterials.eye, 0.06, 0.05, 0.02, -0.12, 0.08, -0.22);
  animalPart(head, zombieMaterials.eye, 0.06, 0.05, 0.02, 0.12, 0.08, -0.22);

  arms.push(animalPart(group, zombieMaterials.skin, 0.16, 0.72, 0.16, -0.52, 0.98, -0.24));
  arms.push(animalPart(group, zombieMaterials.skin, 0.16, 0.72, 0.16, 0.52, 0.98, -0.24));
  for (const arm of arms) {
    arm.rotation.x = -0.85;
  }

  legs.push(animalPart(group, zombieMaterials.pants, 0.18, 0.72, 0.18, -0.2, 0.36, 0));
  legs.push(animalPart(group, zombieMaterials.pants, 0.18, 0.72, 0.18, 0.2, 0.36, 0));
  return { group, legs, arms, head };
}

function buildHumanModel(variant = 0) {
  const group = new THREE.Group();
  const legs = [];
  const arms = [];
  const shirt = humanMaterials.shirts[variant % humanMaterials.shirts.length];

  animalPart(group, shirt, 0.62, 0.72, 0.34, 0, 0.92, 0);
  const head = new THREE.Group();
  head.position.set(0, 1.48, -0.02);
  group.add(head);
  animalPart(head, humanMaterials.skin, 0.42, 0.42, 0.38, 0, 0, 0);
  animalPart(head, humanMaterials.hair, 0.44, 0.14, 0.4, 0, 0.2, 0.01);
  animalPart(head, humanMaterials.skinLight, 0.13, 0.07, 0.03, 0, -0.1, -0.22);
  animalPart(head, humanMaterials.eye, 0.045, 0.045, 0.02, -0.1, 0.05, -0.2);
  animalPart(head, humanMaterials.eye, 0.045, 0.045, 0.02, 0.1, 0.05, -0.2);

  arms.push(animalPart(group, humanMaterials.skin, 0.14, 0.58, 0.14, -0.42, 0.94, -0.02));
  arms.push(animalPart(group, humanMaterials.skin, 0.14, 0.58, 0.14, 0.42, 0.94, -0.02));
  legs.push(animalPart(group, humanMaterials.pants, 0.16, 0.58, 0.16, -0.16, 0.31, 0));
  legs.push(animalPart(group, humanMaterials.pants, 0.16, 0.58, 0.16, 0.16, 0.31, 0));
  return { group, legs, arms, head };
}

const animalWalkGroundTypes = new Set([1, 2, 3, 6, 7, 18, 19, 20, 21, 22, 23, 31]);

function chunkSeed(cx, cz, salt = 0) {
  return (Math.imul(cx, 73856093) ^ Math.imul(cz, 19349663) ^ salt) >>> 0;
}

function pickAnimalType(rand) {
  const roll = rand();
  if (roll < 0.34) {
    return "sheep";
  }
  if (roll < 0.6) {
    return "pig";
  }
  if (roll < 0.82) {
    return "cow";
  }
  return "chicken";
}

function animalGroundAt(x, z, options = {}) {
  const blockX = Math.round(x);
  const blockZ = Math.round(z);
  const top = columnTopAt(blockX, blockZ);
  const block = getBlock(blockX, top, blockZ);
  if (!block || top <= worldWaterLevel() || getWater(blockX, top + 1, blockZ)) {
    return null;
  }
  if (options.requireGrass && block.type !== 1) {
    return null;
  }
  if (!options.requireGrass && !animalWalkGroundTypes.has(block.type)) {
    return null;
  }
  if (getBlock(blockX, top + 1, blockZ) || getBlock(blockX, top + 2, blockZ)) {
    return null;
  }
  const ground = top + 0.5;
  if (options.nearGround !== undefined && Math.abs(ground - options.nearGround) > 1.05) {
    return null;
  }
  return ground;
}

function spawnHumanAt(x, z, options = {}) {
  if (!options.force && humans.size >= MAX_HUMANS) {
    return false;
  }
  const ground = animalGroundAt(x, z, { requireGrass: false });
  if (ground === null) {
    return false;
  }

  const chunkKey = chunkKeyForBlock(Math.round(x), Math.round(z));
  const chunk = chunks.get(chunkKey);
  if (!chunk) {
    return false;
  }

  const id = nextHumanId;
  nextHumanId += 1;
  const rand = mulberry32(chunkSeed(Math.round(x * 10), Math.round(z * 10), id * 173));
  const model = buildHumanModel(options.variant ?? id);
  model.group.position.set(x, ground, z);
  model.group.rotation.y = rand() * Math.PI * 2;
  model.group.userData.humanId = id;
  model.group.traverse((part) => {
    part.userData.humanId = id;
  });
  humanGroup.add(model.group);

  humans.set(id, {
    id,
    group: model.group,
    legs: model.legs,
    arms: model.arms,
    head: model.head,
    x,
    z,
    y: ground,
    homeX: options.homeX ?? x,
    homeZ: options.homeZ ?? z,
    targetX: x,
    targetZ: z,
    speed: 0.82 + rand() * 0.22,
    health: HUMAN_MAX_HEALTH,
    phase: rand() * Math.PI * 2,
    wanderTimer: rand() * 1.5,
    talkTimer: 0,
    rand,
    chunkKey,
  });
  chunk.humans.add(id);
  return true;
}

function spawnAnimalAt(typeId, x, z, options = {}) {
  if (!options.force && animals.size >= MAX_ANIMALS) {
    return false;
  }

  const type = animalTypeById.get(typeId);
  const ground = animalGroundAt(x, z, { requireGrass: options.requireGrass ?? true });
  if (!type || ground === null) {
    return false;
  }

  const chunkKey = chunkKeyForBlock(Math.round(x), Math.round(z));
  const chunk = chunks.get(chunkKey);
  if (!chunk) {
    return false;
  }

  const model = type.builder();
  const id = nextAnimalId;
  nextAnimalId += 1;
  const rand = mulberry32(chunkSeed(Math.round(x * 10), Math.round(z * 10), id * 97));
  const scale = 0.92 + rand() * 0.18;
  const healthBar = buildAnimalHealthBar(id);
  model.group.scale.setScalar(scale);
  model.group.position.set(x, ground, z);
  model.group.rotation.y = rand() * Math.PI * 2;
  model.group.userData.animalId = id;
  model.group.traverse((part) => {
    part.userData.animalId = id;
  });
  animalGroup.add(model.group);
  animalGroup.add(healthBar);

  const animal = {
    id,
    type: typeId,
    group: model.group,
    legs: model.legs,
    head: model.head,
    x,
    z,
    y: ground,
    targetX: x,
    targetZ: z,
    speed: type.speed * (0.85 + rand() * 0.3),
    phase: rand() * Math.PI * 2,
    wanderTimer: rand() * 1.5,
    soundTimer: 2 + rand() * 5,
    health: animalStats(typeId).health,
    healthBar,
    healthFill: healthBar.userData.fill,
    enemyId: null,
    fightTimer: rand() * ANIMAL_FIGHT_SCAN_INTERVAL,
    attackCooldown: 0.4 + rand() * 1.2,
    hitFlash: 0,
    rand,
    chunkKey,
  };
  animals.set(id, animal);
  chunk.animals.add(id);
  return true;
}

function spawnAnimalsForChunk(chunk) {
  const mod = currentWorldMod();
  if (animals.size >= MAX_ANIMALS || worldNoise(chunk.cx * 9.17, chunk.cz * 8.31, 31) > (mod.animalChance ?? ANIMAL_CHUNK_CHANCE)) {
    return;
  }

  const rand = mulberry32(chunkSeed(chunk.cx, chunk.cz, 2468 + mod.seed));
  const startX = chunk.cx * CHUNK_SIZE;
  const startZ = chunk.cz * CHUNK_SIZE;
  const count = 1 + Math.floor(rand() * 2);
  let spawned = 0;

  for (let attempt = 0; attempt < 18 && spawned < count && animals.size < MAX_ANIMALS; attempt += 1) {
    const x = startX + 2 + Math.floor(rand() * (CHUNK_SIZE - 4));
    const z = startZ + 2 + Math.floor(rand() * (CHUNK_SIZE - 4));
    if (Math.hypot(x - player.x, z - player.z) < ANIMAL_CLEAR_RADIUS) {
      continue;
    }
    const jitterX = x + (rand() - 0.5) * 0.3;
    const jitterZ = z + (rand() - 0.5) * 0.3;
    if (spawnAnimalAt(pickAnimalType(rand), jitterX, jitterZ, { requireGrass: mod.animalNeedsGrass ?? false })) {
      spawned += 1;
    }
  }
}

function spawnStarterAnimals(spawn) {
  const mod = currentWorldMod();
  const starters = ["sheep", "pig", "cow", "chicken", "sheep"];
  let spawned = 0;
  for (let radius = 3; radius <= 10 && spawned < starters.length; radius += 1) {
    for (let step = 0; step < 12 && spawned < starters.length; step += 1) {
      const angle = (Math.PI * 2 * step) / 12 + radius * 0.37;
      const x = spawn.x + Math.round(Math.cos(angle) * radius);
      const z = spawn.z + Math.round(Math.sin(angle) * radius);
      if (Math.hypot(x - spawn.x, z - spawn.z) < 2.6) {
        continue;
      }
      if (spawnAnimalAt(starters[spawned], x + 0.12, z - 0.12, { force: true, requireGrass: mod.animalNeedsGrass ?? false })) {
        spawned += 1;
      }
    }
  }
}

function removeAnimal(id) {
  const animal = animals.get(id);
  if (!animal) {
    return false;
  }
  if (selectedAnimalHit?.id === id) {
    selectedAnimalHit = null;
  }
  if (animal.healthBar) {
    animalGroup.remove(animal.healthBar);
    animal.healthBar.traverse((child) => {
      if (child.isMesh) {
        child.geometry.dispose();
      }
    });
  }
  animalGroup.remove(animal.group);
  animal.group.traverse((child) => {
    if (child.isMesh) {
      child.geometry.dispose();
    }
  });
  chunks.get(animal.chunkKey)?.animals.delete(id);
  animals.delete(id);
  return true;
}

function killAnimal(id, options = {}) {
  const animal = animals.get(id);
  if (!animal) {
    return false;
  }

  const meatDrop = animalMeatDrops.get(animal.type) || { type: "meat_beef", amount: 1 };
  spawnDrop(meatDrop.type, animal.x, animal.y + 0.58, animal.z, meatDrop.amount);
  playAnimalSound(animal.type, Math.hypot(player.x - animal.x, player.z - animal.z));
  if (options.lesson !== false) {
    handleHuntLesson(animal.type);
  }
  if (options.reason === "animal") {
    state.animalFightCount += 1;
  }
  removeAnimal(id);
  updateTarget();
  return true;
}

function hitAnimalByPlayer(id) {
  const animal = animals.get(id);
  if (!animal) {
    return false;
  }
  const selectedItem = itemById.get(state.selectedBlock);
  const damage = selectedItem?.kind === "tool" ? 2 : 1;
  animal.health = Math.max(0, animal.health - damage);
  animal.hitFlash = 0.32;
  const maxHealth = animalStats(animal.type).health;
  if (animal.health <= 0) {
    killAnimal(id);
    readout.textContent = "Animal dropped meat";
    return true;
  }
  readout.textContent = `Animal HP ${animal.health}/${maxHealth}`;
  updateAnimalHealthBar(animal);
  return true;
}

function findAnimalEnemy(animal) {
  const stats = animalStats(animal.type);
  if (animal.rand() > stats.aggression) {
    return null;
  }

  let best = null;
  let bestDistance = ANIMAL_FIGHT_SEARCH_RANGE;
  for (const candidate of animals.values()) {
    if (candidate.id === animal.id || candidate.health <= 0) {
      continue;
    }
    const distance = Math.hypot(candidate.x - animal.x, candidate.z - animal.z);
    if (distance < bestDistance && Math.abs(candidate.y - animal.y) < 1.2) {
      best = candidate;
      bestDistance = distance;
    }
  }
  return best;
}

function showAnimalFightReadout(attacker, target, now) {
  if (now - lastAnimalFightReadoutAt < 1500) {
    return;
  }
  const playerDistance = Math.hypot(player.x - attacker.x, player.z - attacker.z);
  if (playerDistance > 16) {
    return;
  }
  lastAnimalFightReadoutAt = now;
  const targetHp = Math.max(0, target.health);
  readout.textContent = targetHp > 0 ? `Animal fight! HP ${targetHp}` : "Animal dropped meat";
}

function hitAnimal(attacker, target, now) {
  if (!attacker || !target || !animals.has(attacker.id) || !animals.has(target.id)) {
    return false;
  }
  const stats = animalStats(attacker.type);
  target.health = Math.max(0, target.health - stats.damage);
  target.hitFlash = 0.26;
  target.enemyId = attacker.id;
  target.fightTimer = 0;
  target.wanderTimer = 0;
  attacker.attackCooldown = ANIMAL_ATTACK_INTERVAL + attacker.rand() * 0.55;
  playAnimalSound(target.type, Math.hypot(player.x - target.x, player.z - target.z));
  showAnimalFightReadout(attacker, target, now);

  if (target.health <= 0) {
    killAnimal(target.id, { lesson: false, reason: "animal" });
    attacker.enemyId = null;
    attacker.wanderTimer = 0;
    return true;
  }
  return false;
}

function updateAnimalCombat(animal, dt, now) {
  animal.attackCooldown = Math.max(0, animal.attackCooldown - dt);
  animal.fightTimer -= dt;

  let enemy = animal.enemyId ? animals.get(animal.enemyId) : null;
  if (
    !enemy ||
    enemy.health <= 0 ||
    Math.abs(enemy.y - animal.y) > 1.35 ||
    Math.hypot(enemy.x - animal.x, enemy.z - animal.z) > ANIMAL_FIGHT_FORGET_RANGE
  ) {
    enemy = null;
    animal.enemyId = null;
  }

  if (!enemy && animal.fightTimer <= 0) {
    enemy = findAnimalEnemy(animal);
    animal.enemyId = enemy?.id ?? null;
    animal.fightTimer = ANIMAL_FIGHT_SCAN_INTERVAL + animal.rand() * 0.35;
  }

  if (!enemy) {
    return false;
  }

  animal.targetX = enemy.x;
  animal.targetZ = enemy.z;
  animal.wanderTimer = 0.25;
  const distance = Math.hypot(enemy.x - animal.x, enemy.z - animal.z);
  if (distance <= ANIMAL_ATTACK_RANGE && animal.attackCooldown <= 0) {
    hitAnimal(animal, enemy, now);
  }
  return true;
}

function chooseAnimalTarget(animal) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const angle = animal.rand() * Math.PI * 2;
    const distance = 1.5 + animal.rand() * 5.5;
    const targetX = animal.x + Math.cos(angle) * distance;
    const targetZ = animal.z + Math.sin(angle) * distance;
    if (animalGroundAt(targetX, targetZ, { nearGround: animal.y }) !== null) {
      animal.targetX = targetX;
      animal.targetZ = targetZ;
      animal.wanderTimer = 1.1 + animal.rand() * 2.4;
      return;
    }
  }
  animal.targetX = animal.x;
  animal.targetZ = animal.z;
  animal.wanderTimer = 0.8 + animal.rand() * 1.2;
}

function updateAnimalChunk(animal) {
  const nextChunkKey = chunkKeyForBlock(Math.round(animal.x), Math.round(animal.z));
  if (nextChunkKey === animal.chunkKey) {
    return true;
  }
  if (!chunks.has(nextChunkKey)) {
    removeAnimal(animal.id);
    return false;
  }
  chunks.get(animal.chunkKey)?.animals.delete(animal.id);
  chunks.get(nextChunkKey)?.animals.add(animal.id);
  animal.chunkKey = nextChunkKey;
  return true;
}

function updateAnimals(dt, now) {
  for (const animal of [...animals.values()]) {
    if (!animals.has(animal.id)) {
      continue;
    }
    const fighting = updateAnimalCombat(animal, dt, now);
    animal.wanderTimer -= dt;
    const dx = animal.targetX - animal.x;
    const dz = animal.targetZ - animal.z;
    const distance = Math.hypot(dx, dz);
    if (!fighting && (animal.wanderTimer <= 0 || distance < 0.15)) {
      chooseAnimalTarget(animal);
    }

    const nextDx = animal.targetX - animal.x;
    const nextDz = animal.targetZ - animal.z;
    const nextDistance = Math.hypot(nextDx, nextDz);
    const moving = nextDistance > 0.12;
    if (moving) {
      const step = Math.min(nextDistance, animal.speed * dt);
      const moveX = (nextDx / nextDistance) * step;
      const moveZ = (nextDz / nextDistance) * step;
      const ground = animalGroundAt(animal.x + moveX, animal.z + moveZ, { nearGround: animal.y });
      if (ground === null) {
        animal.wanderTimer = 0;
      } else {
        animal.x += moveX;
        animal.z += moveZ;
        animal.y = THREE.MathUtils.lerp(animal.y, ground, 0.18);
        animal.group.rotation.y = THREE.MathUtils.lerp(
          animal.group.rotation.y,
          Math.atan2(-moveX, -moveZ),
          0.18,
        );
      }
    }

    if (!updateAnimalChunk(animal)) {
      continue;
    }

    const stride = moving ? Math.sin(now * 0.012 * animal.speed + animal.phase) * 0.42 : Math.sin(now * 0.002 + animal.phase) * 0.08;
    animal.legs.forEach((leg, index) => {
      leg.rotation.x = index % 2 === 0 ? stride : -stride;
    });
    if (animal.head) {
      animal.head.rotation.x = Math.sin(now * 0.0018 + animal.phase) * 0.06;
    }
    animal.hitFlash = Math.max(0, animal.hitFlash - dt);
    const hitWobble = animal.hitFlash > 0 ? Math.sin(now * 0.04 + animal.phase) * animal.hitFlash * 0.55 : 0;
    animal.group.rotation.z = THREE.MathUtils.lerp(animal.group.rotation.z, hitWobble, 0.35);
    animal.group.position.set(animal.x, animal.y + Math.sin(now * 0.003 + animal.phase) * 0.018 + animal.hitFlash * 0.08, animal.z);
    updateAnimalHealthBar(animal);

    animal.soundTimer -= dt;
    if (animal.soundTimer <= 0) {
      const playerDistance = Math.hypot(player.x - animal.x, player.z - animal.z);
      animal.soundTimer = 4 + animal.rand() * 8;
      if (playerDistance < 18 && animal.rand() > 0.25) {
        playAnimalSound(animal.type, playerDistance);
      }
    }
  }
}

function removeHuman(id) {
  const human = humans.get(id);
  if (!human) {
    return false;
  }
  if (selectedHumanHit?.id === id) {
    selectedHumanHit = null;
  }
  humanGroup.remove(human.group);
  human.group.traverse((child) => {
    if (child.isMesh) {
      child.geometry.dispose();
    }
  });
  chunks.get(human.chunkKey)?.humans.delete(id);
  humans.delete(id);
  return true;
}

function killHuman(id) {
  const human = humans.get(id);
  if (!human) {
    return false;
  }
  spawnDrop("meat_villager", human.x, human.y + 0.58, human.z, 1);
  removeHuman(id);
  playBreakSound(2, true);
  readout.textContent = "Villager dropped meat";
  speakEnglishWord("meat", { force: true });
  updateTarget();
  return true;
}

function hitHuman(id) {
  const human = humans.get(id);
  if (!human) {
    return false;
  }

  human.health = Math.max(0, (human.health ?? HUMAN_MAX_HEALTH) - 1);
  human.talkTimer = 0.55;
  playBreakSound(2, true);
  if (human.health <= 0) {
    return killHuman(id);
  }

  readout.textContent = `Villager HP ${human.health}/${HUMAN_MAX_HEALTH}`;
  return true;
}

const humanGreetings = ["hello", "friend", "village"];

function greetHuman(id) {
  const human = humans.get(id);
  if (!human) {
    return false;
  }
  const word = humanGreetings[(id + Math.floor(state.timeOfDay)) % humanGreetings.length];
  human.talkTimer = 1.2;
  readout.textContent = `Villager: ${word}`;
  speakEnglishWord(word, { force: true });
  return true;
}

function chooseHumanTarget(human) {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const angle = human.rand() * Math.PI * 2;
    const distance = 1 + human.rand() * 4.5;
    const targetX = human.homeX + Math.cos(angle) * distance;
    const targetZ = human.homeZ + Math.sin(angle) * distance;
    if (animalGroundAt(targetX, targetZ, { nearGround: human.y, requireGrass: false }) !== null) {
      human.targetX = targetX;
      human.targetZ = targetZ;
      human.wanderTimer = 1.4 + human.rand() * 2.4;
      return;
    }
  }
  human.targetX = human.homeX;
  human.targetZ = human.homeZ;
  human.wanderTimer = 1 + human.rand() * 1.2;
}

function updateHumanChunk(human) {
  const nextChunkKey = chunkKeyForBlock(Math.round(human.x), Math.round(human.z));
  if (nextChunkKey === human.chunkKey) {
    return true;
  }
  if (!chunks.has(nextChunkKey)) {
    removeHuman(human.id);
    return false;
  }
  chunks.get(human.chunkKey)?.humans.delete(human.id);
  chunks.get(nextChunkKey)?.humans.add(human.id);
  human.chunkKey = nextChunkKey;
  return true;
}

function updateHumans(dt, now) {
  for (const human of [...humans.values()]) {
    human.wanderTimer -= dt;
    human.talkTimer = Math.max(0, human.talkTimer - dt);
    const dx = human.targetX - human.x;
    const dz = human.targetZ - human.z;
    const distance = Math.hypot(dx, dz);
    if (human.wanderTimer <= 0 || distance < 0.18) {
      chooseHumanTarget(human);
    }

    const nextDx = human.targetX - human.x;
    const nextDz = human.targetZ - human.z;
    const nextDistance = Math.hypot(nextDx, nextDz);
    const moving = nextDistance > 0.14 && human.talkTimer <= 0;
    if (moving) {
      const step = Math.min(nextDistance, human.speed * dt);
      const moveX = (nextDx / nextDistance) * step;
      const moveZ = (nextDz / nextDistance) * step;
      const ground = animalGroundAt(human.x + moveX, human.z + moveZ, { nearGround: human.y, requireGrass: false });
      if (ground === null) {
        human.wanderTimer = 0;
      } else {
        human.x += moveX;
        human.z += moveZ;
        human.y = THREE.MathUtils.lerp(human.y, ground, 0.18);
        human.group.rotation.y = THREE.MathUtils.lerp(human.group.rotation.y, Math.atan2(-moveX, -moveZ), 0.18);
      }
    }

    if (!updateHumanChunk(human)) {
      continue;
    }

    const stride = moving ? Math.sin(now * 0.01 * human.speed + human.phase) * 0.34 : 0;
    human.legs.forEach((leg, index) => {
      leg.rotation.x = index % 2 === 0 ? stride : -stride;
    });
    human.arms.forEach((arm, index) => {
      arm.rotation.x = index % 2 === 0 ? -stride * 0.45 : stride * 0.45;
    });
    if (human.head) {
      human.head.rotation.y = human.talkTimer > 0 ? Math.sin(now * 0.012 + human.phase) * 0.18 : Math.sin(now * 0.0015 + human.phase) * 0.08;
    }
    human.group.position.set(human.x, human.y, human.z);
  }
}

function playZombieSound(distance = 0) {
  const falloff = THREE.MathUtils.clamp(1 - distance / 18, 0, 1);
  playVocal(92, 54, 0.48, 0.03 + falloff * 0.07, "sawtooth");
}

function removeZombie(id) {
  const zombie = zombies.get(id);
  if (!zombie) {
    return false;
  }
  if (selectedZombieHit?.id === id) {
    selectedZombieHit = null;
  }
  zombieGroup.remove(zombie.group);
  zombie.group.traverse((child) => {
    if (child.isMesh) {
      child.geometry.dispose();
    }
  });
  zombies.delete(id);
  return true;
}

function clearZombies() {
  for (const id of [...zombies.keys()]) {
    removeZombie(id);
  }
}

function spawnZombieAt(x, z) {
  if (zombies.size >= MAX_ZOMBIES) {
    return false;
  }
  const ground = animalGroundAt(x, z, { requireGrass: false });
  if (ground === null) {
    return false;
  }

  const model = buildZombieModel();
  const id = nextZombieId;
  nextZombieId += 1;
  const rand = mulberry32(chunkSeed(Math.round(x * 10), Math.round(z * 10), id * 131));
  model.group.position.set(x, ground, z);
  model.group.rotation.y = rand() * Math.PI * 2;
  model.group.userData.zombieId = id;
  model.group.traverse((part) => {
    part.userData.zombieId = id;
  });
  zombieGroup.add(model.group);

  zombies.set(id, {
    id,
    group: model.group,
    legs: model.legs,
    arms: model.arms,
    head: model.head,
    x,
    z,
    y: ground,
    health: 4,
    speed: 1.55 + rand() * 0.35,
    attackTimer: 0.8 + rand() * 0.6,
    soundTimer: 2 + rand() * 4,
    phase: rand() * Math.PI * 2,
  });
  return true;
}

function spawnZombieAroundPlayer() {
  if (!state.isNight || zombies.size >= MAX_ZOMBIES) {
    return;
  }

  const rand = mulberry32(Math.floor(performance.now()) ^ Math.round(player.x * 97) ^ Math.round(player.z * 131));
  for (let attempt = 0; attempt < 18; attempt += 1) {
    const angle = rand() * Math.PI * 2;
    const distance = 9 + rand() * 16;
    const x = Math.round(player.x + Math.cos(angle) * distance) + (rand() - 0.5) * 0.4;
    const z = Math.round(player.z + Math.sin(angle) * distance) + (rand() - 0.5) * 0.4;
    if (Math.hypot(player.x - x, player.z - z) < 8) {
      continue;
    }
    if (spawnZombieAt(x, z)) {
      readout.textContent = "夜晚有僵尸靠近";
      return;
    }
  }
}

function damagePlayer(amount = ZOMBIE_HIT_DAMAGE) {
  const hit = Math.max(1, Math.round(amount));
  state.health = Math.max(0, state.health - hit);
  playBreakSound(3, true);
  readout.textContent = `僵尸攻击，HP ${state.health}/${MAX_HEALTH}`;
  updateSurvivalBadge();

  if (state.health <= 0) {
    clearZombies();
    state.health = MAX_HEALTH;
    state.energy = Math.max(50, state.energy);
    movePlayerToSpawn();
    player.velocityY = 0;
    player.onGround = true;
    rememberSafePosition();
    readout.textContent = "HP 用完，已回到安全位置";
    updateSurvivalBadge();
  }
}

function hitZombie(id) {
  const zombie = zombies.get(id);
  if (!zombie) {
    return false;
  }

  const selectedItem = itemById.get(state.selectedBlock);
  const damage = selectedItem?.kind === "tool" ? (selectedItem.tool === "axe" ? 2.4 : 1.8) : 1;
  zombie.health -= damage;
  playBreakSound(2, true);
  if (zombie.health <= 0) {
    spawnDrop("meat_rotten", zombie.x, zombie.y + 0.58, zombie.z, 1);
    removeZombie(id);
    readout.textContent = "击退僵尸";
    updateTarget();
  } else {
    readout.textContent = "击中僵尸";
  }
  return true;
}

function updateZombies(dt, now) {
  if (!state.isNight && zombies.size) {
    clearZombies();
    return;
  }

  for (const zombie of [...zombies.values()]) {
    const dx = player.x - zombie.x;
    const dz = player.z - zombie.z;
    const distance = Math.hypot(dx, dz);
    if (distance > 72) {
      removeZombie(zombie.id);
      continue;
    }

    const moving = distance > ZOMBIE_ATTACK_RANGE;
    if (moving && distance > 0.01) {
      const step = Math.min(distance, zombie.speed * dt);
      const moveX = (dx / distance) * step;
      const moveZ = (dz / distance) * step;
      const ground = animalGroundAt(zombie.x + moveX, zombie.z + moveZ, { nearGround: zombie.y, requireGrass: false });
      if (ground !== null) {
        zombie.x += moveX;
        zombie.z += moveZ;
        zombie.y = THREE.MathUtils.lerp(zombie.y, ground, 0.22);
        zombie.group.rotation.y = THREE.MathUtils.lerp(zombie.group.rotation.y, Math.atan2(-moveX, -moveZ), 0.18);
      }
    } else {
      zombie.attackTimer -= dt;
      if (zombie.attackTimer <= 0) {
        zombie.attackTimer = ZOMBIE_ATTACK_INTERVAL;
        damagePlayer();
        playZombieSound(distance);
      }
    }

    zombie.soundTimer -= dt;
    if (zombie.soundTimer <= 0 && distance < 20) {
      zombie.soundTimer = 4 + Math.random() * 6;
      playZombieSound(distance);
    }

    const stride = moving ? Math.sin(now * 0.01 * zombie.speed + zombie.phase) * 0.45 : 0;
    zombie.legs.forEach((leg, index) => {
      leg.rotation.x = index % 2 === 0 ? stride : -stride;
    });
    zombie.arms.forEach((arm, index) => {
      arm.rotation.x = -0.85 + (index % 2 === 0 ? -stride * 0.35 : stride * 0.35);
    });
    zombie.head.rotation.y = Math.sin(now * 0.002 + zombie.phase) * 0.12;
    zombie.group.position.set(zombie.x, zombie.y, zombie.z);
  }
}

function updateDayNight(dt) {
  const mod = currentWorldMod();
  const wasNight = state.isNight;
  state.timeOfDay = (state.timeOfDay + dt) % FULL_DAY_SECONDS;
  state.isNight = state.timeOfDay >= DAY_SECONDS;

  let nightStrength = 0;
  if (state.timeOfDay < DAY_SECONDS - 8) {
    nightStrength = 0;
  } else if (state.timeOfDay < DAY_SECONDS) {
    nightStrength = (state.timeOfDay - (DAY_SECONDS - 8)) / 8;
  } else if (state.timeOfDay < FULL_DAY_SECONDS - 8) {
    nightStrength = 1;
  } else {
    nightStrength = 1 - (state.timeOfDay - (FULL_DAY_SECONDS - 8)) / 8;
  }

  skyMixColor.copy(daySkyColor).lerp(nightSkyColor, nightStrength);
  fogMixColor.copy(dayFogColor).lerp(nightFogColor, nightStrength);
  scene.background = skyMixColor;
  scene.fog.color.copy(fogMixColor);
  scene.fog.density = THREE.MathUtils.lerp(mod.fogDensity ?? 0.012, mod.nightFogDensity ?? 0.03, nightStrength);
  hemi.intensity = 1.42 - nightStrength * 0.72;
  sun.intensity = 2.35 - nightStrength * 1.75;
  sun.position.set(18 - nightStrength * 26, 30 - nightStrength * 16, 12 - nightStrength * 22);

  if (!wasNight && state.isNight) {
    readout.textContent = "夜晚来了，僵尸会出现";
    state.zombieSpawnTimer = 0.6;
  } else if (wasNight && !state.isNight) {
    readout.textContent = "天亮了，僵尸退去";
    clearZombies();
  }

  if (state.isNight) {
    state.zombieSpawnTimer -= dt;
    if (state.zombieSpawnTimer <= 0) {
      state.zombieSpawnTimer = ZOMBIE_SPAWN_INTERVAL;
      spawnZombieAroundPlayer();
    }
  }

  updateSurvivalBadge();
}

function updateGadgetEffects(dt) {
  state.gadgetLightTimer = Math.max(0, state.gadgetLightTimer - dt);
  state.magnetTimer = Math.max(0, state.magnetTimer - dt);

  if (state.gadgetLightTimer > 0) {
    gadgetLight.intensity = state.isNight ? 2.7 : 1.35;
    gadgetLight.distance = state.isNight ? 24 : 15;
    gadgetLight.position.set(player.x, player.feetY + 1.15, player.z);
  } else {
    gadgetLight.intensity = 0;
  }
}

function updateUtilityBlocks(dt, now) {
  state.warmTimer = Math.max(0, state.warmTimer - dt);
  let nearWarmFurnace = false;

  for (const [key, entry] of [...activeFurnaces.entries()]) {
    if (getBlock(entry.coord.x, entry.coord.y, entry.coord.z)?.type !== 29) {
      removeUtilityEntry(activeFurnaces, key);
      continue;
    }
    const flicker = 0.72 + Math.sin(now * 0.011 + entry.phase) * 0.14 + Math.sin(now * 0.023 + entry.phase) * 0.08;
    entry.light.intensity = Math.max(0.45, flicker);
    const distance = Math.hypot(player.x - entry.coord.x, player.z - entry.coord.z);
    const heightClose = Math.abs(player.feetY + 0.5 - entry.coord.y) < 2.4;
    if (distance <= 3.2 && heightClose) {
      nearWarmFurnace = true;
    }
  }

  for (const [key, entry] of [...activeLamps.entries()]) {
    if (getBlock(entry.coord.x, entry.coord.y, entry.coord.z)?.type !== 30) {
      removeUtilityEntry(activeLamps, key);
      continue;
    }
    entry.light.intensity = 1.05 + Math.sin(now * 0.004 + entry.phase) * 0.08;
  }

  if (nearWarmFurnace) {
    state.warmTimer = 1.2;
    state.energy = Math.min(100, state.energy + dt * (state.isNight ? 4.2 : 2.6));
    if (state.health < MAX_HEALTH && state.energy > 25) {
      state.health = Math.min(MAX_HEALTH, state.health + dt * 0.1);
    }
    if (now - lastWarmReadoutAt > 2600) {
      lastWarmReadoutAt = now;
      readout.textContent = "Warm";
    }
  }
}

function updateFurnitureUse(dt) {
  if (state.seatedAt && getBlock(state.seatedAt.x, state.seatedAt.y, state.seatedAt.z)?.type !== 24) {
    state.seatedAt = null;
  }

  if (!state.sleepingAt) {
    return;
  }

  if (getBlock(state.sleepingAt.x, state.sleepingAt.y, state.sleepingAt.z)?.type !== 28) {
    state.sleepingAt = null;
    state.sleepTimer = 0;
    readout.textContent = "Bed missing";
    return;
  }

  state.sleepTimer = Math.max(0, state.sleepTimer - dt);
  if (state.sleepTimer <= 0) {
    skipNightAfterSleep();
  }
}

function buildHotbar() {
  hotbar.innerHTML = "";
  for (let index = 0; index < HOTBAR_SIZE; index += 1) {
    const slot = hotbarSlots[index];
    const item = slot.type === null ? null : itemById.get(slot.type);
    const button = document.createElement("button");
    button.className = `slot${item ? "" : " empty"}`;
    button.type = "button";
    button.dataset.key = String(index + 1);
    button.dataset.label = item ? shortItemLabel(item) : "";
    button.dataset.count = item && slot.count > 1 ? String(slot.count) : "";
    button.dataset.item = item ? String(item.id) : "";
    button.ariaLabel = item ? `${item.label} ${slot.count} 个` : `空快捷栏 ${index + 1}`;

    if (item) {
      button.append(createItemIcon(item, "block-swatch"));
      if (slot.count > 1) {
        const count = document.createElement("span");
        count.className = "slot-count";
        count.textContent = String(slot.count);
        button.append(count);
      }
      button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        event.stopPropagation();
        selectItem(item.id);
      });
    }
    hotbar.append(button);
  }
  updateSelectedItemUi();
}

function addToHotbar(type, amount = 1) {
  const item = itemById.get(type);
  if (!item || !["block", "food", "gadget"].includes(item.kind) || item.unbreakable) {
    return false;
  }

  const matchingSlot = hotbarSlots.find((slot) => slot.type === type);
  if (matchingSlot) {
    matchingSlot.count += amount;
    buildHotbar();
    saveInventoryState();
    return true;
  }

  const emptySlot = hotbarSlots.find((slot) => slot.type === null);
  if (emptySlot) {
    emptySlot.type = type;
    emptySlot.count = amount;
    buildHotbar();
    saveInventoryState();
    return true;
  }

  return false;
}

function addToBackpack(type, amount = 1) {
  const item = itemById.get(type);
  if (!item || !["block", "food", "gadget"].includes(item.kind) || item.unbreakable) {
    return;
  }

  backpack.set(type, (backpack.get(type) || 0) + amount);
  renderBackpack();
  saveInventoryState();
}

function consumeInventoryItem(type) {
  const hotbarSlot = hotbarSlots.find((slot) => slot.type === type && slot.count > 0);
  if (hotbarSlot) {
    hotbarSlot.count -= 1;
    if (hotbarSlot.count <= 0) {
      hotbarSlot.type = null;
      hotbarSlot.count = 0;
    }
    buildHotbar();
    saveInventoryState();
    return true;
  }

  const backpackCount = backpack.get(type) || 0;
  if (backpackCount > 0) {
    if (backpackCount === 1) {
      backpack.delete(type);
    } else {
      backpack.set(type, backpackCount - 1);
    }
    renderBackpack();
    saveInventoryState();
    return true;
  }

  return false;
}

function storeCraftedItem(type, amount = 1) {
  const item = itemById.get(type);
  if (!item || !["block", "food", "gadget"].includes(item.kind) || item.unbreakable) {
    return false;
  }
  if (addToHotbar(type, amount)) {
    return true;
  }
  addToBackpack(type, amount);
  return true;
}

function eatSelectedFood() {
  const item = itemById.get(state.selectedBlock);
  if (!item || item.kind !== "food") {
    readout.textContent = "先选中肉";
    return false;
  }

  if (!consumeInventoryItem(item.id)) {
    readout.textContent = "没有可吃的肉";
    return false;
  }

  state.energy = Math.min(100, state.energy + (item.energy || 24));
  playEatSound();
  readout.textContent = `吃了${item.label}，体力 ${Math.round(state.energy)}`;
  updateSelectedItemUi();
  return true;
}

function useSelectedGadget() {
  const item = itemById.get(state.selectedBlock);
  if (!item || item.kind !== "gadget") {
    readout.textContent = "先选中小道具";
    return false;
  }

  if (item.gadget === "heal") {
    state.health = Math.min(MAX_HEALTH, state.health + 2);
    playPickupSound();
    readout.textContent = `急救包使用，HP ${state.health}/${MAX_HEALTH}`;
  } else if (item.gadget === "energy") {
    state.energy = Math.min(100, state.energy + 45);
    playPickupSound();
    readout.textContent = `能量星使用，体力 ${Math.round(state.energy)}`;
  } else if (item.gadget === "light") {
    state.gadgetLightTimer = 24;
    playPlaceSound(30);
    readout.textContent = "随身灯亮起来了";
  } else if (item.gadget === "magnet") {
    state.magnetTimer = 24;
    playPickupSound();
    readout.textContent = "磁铁开始吸附近物品";
  } else if (item.gadget === "safe-stone") {
    playPickupSound();
    rescuePlayer("回家石带你回到安全位置");
  }

  consumeInventoryItem(item.id);
  updateSurvivalBadge();
  updateSelectedItemUi();
  updateGadgetButton();
  return true;
}

function furnitureDistance(coord) {
  return Math.hypot(player.x - coord.x, player.z - coord.z) + Math.abs(player.feetY + 0.5 - coord.y) * 0.35;
}

function findNearbyFurniture(type, maxDistance = 2.45) {
  if (selectedHit && getBlock(selectedHit.coord.x, selectedHit.coord.y, selectedHit.coord.z)?.type === type) {
    const coord = selectedHit.coord;
    if (furnitureDistance(coord) <= maxDistance) {
      return { x: coord.x, y: coord.y, z: coord.z };
    }
  }

  const centerX = Math.round(player.x);
  const centerY = Math.round(player.feetY + 0.5);
  const centerZ = Math.round(player.z);
  let best = null;
  let bestDistance = Infinity;
  for (let y = centerY - 1; y <= centerY + 2; y += 1) {
    for (let dx = -2; dx <= 2; dx += 1) {
      for (let dz = -2; dz <= 2; dz += 1) {
        const coord = { x: centerX + dx, y, z: centerZ + dz };
        if (getBlock(coord.x, coord.y, coord.z)?.type !== type) {
          continue;
        }
        const distance = furnitureDistance(coord);
        if (distance <= maxDistance && distance < bestDistance) {
          best = coord;
          bestDistance = distance;
        }
      }
    }
  }
  return best;
}

function leaveSeat() {
  state.seatedAt = null;
  state.touchMove.x = 0;
  state.touchMove.y = 0;
  joystickKnob.style.transform = "translate(0, 0)";
  readout.textContent = "Stand up";
  rememberSafePosition();
  return true;
}

function sitOnChair() {
  if (state.seatedAt) {
    return leaveSeat();
  }

  const chair = findNearbyFurniture(24);
  if (!chair) {
    return false;
  }

  state.sleepingAt = null;
  state.sleepTimer = 0;
  state.seatedAt = chair;
  state.touchMove.x = 0;
  state.touchMove.y = 0;
  joystickKnob.style.transform = "translate(0, 0)";
  player.velocityY = 0;
  player.onGround = true;
  playPlaceSound(24);
  readout.textContent = "Sit";
  return true;
}

function skipNightAfterSleep() {
  state.timeOfDay = 0;
  state.isNight = false;
  state.sleepingAt = null;
  state.sleepTimer = 0;
  state.seatedAt = null;
  state.zombieSpawnTimer = 1.4;
  clearZombies();
  updateDayNight(0);
  updateSurvivalBadge();
  readout.textContent = "Good morning";
}

function sleepOnBed() {
  const bed = findNearbyFurniture(28, 2.75);
  if (!bed) {
    return false;
  }
  if (!state.isNight) {
    readout.textContent = "晚上才能睡";
    return true;
  }

  state.seatedAt = null;
  state.sleepingAt = bed;
  state.sleepTimer = 1;
  state.touchMove.x = 0;
  state.touchMove.y = 0;
  joystickKnob.style.transform = "translate(0, 0)";
  player.velocityY = 0;
  player.onGround = true;
  playPlaceSound(28);
  readout.textContent = "Sleeping...";
  return true;
}

function useTable() {
  const table = findNearbyFurniture(25);
  if (!table) {
    return false;
  }
  openCraftingPanel();
  playPlaceSound(25);
  readout.textContent = "Craft table";
  return true;
}

function openChest() {
  const chest = findNearbyFurniture(26);
  if (!chest) {
    return false;
  }
  openCraftingPanel();
  playPickupSound();
  readout.textContent = "Chest open";
  return true;
}

function readBookshelf() {
  const shelf = findNearbyFurniture(27);
  if (!shelf) {
    return false;
  }
  const words = [
    { word: "book", zh: "书" },
    { word: "read", zh: "读" },
    { word: "learn", zh: "学习" },
    { word: "page", zh: "书页" },
    { word: "story", zh: "故事" },
  ];
  const pick = words[Math.floor(hashNoise(shelf.x * 5.3 + performance.now() * 0.001, shelf.z * 6.1) * words.length)] || words[0];
  if (lessonPrompt && lessonWord) {
    lessonPrompt.textContent = `书架单词：${pick.zh}`;
    lessonWord.textContent = pick.word;
  }
  speakEnglishWord(pick.word, { force: true });
  playPickupSound();
  readout.textContent = `Read: ${pick.word}`;
  return true;
}

function toggleUtilityBlock(type) {
  const coord = findNearbyFurniture(type, type === 29 ? 2.85 : 2.55);
  if (!coord) {
    return false;
  }

  const key = keyOf(coord.x, coord.y, coord.z);
  const map = type === 29 ? activeFurnaces : activeLamps;
  const wasActive = map.has(key);
  if (wasActive) {
    setUtilityBlockActive(type, coord, false);
    readout.textContent = type === 29 ? "Furnace off" : "Lamp off";
  } else {
    setUtilityBlockActive(type, coord, true);
    readout.textContent = type === 29 ? "Furnace on" : "Lamp on";
  }
  playPlaceSound(type);
  return true;
}

function interactWithSelectedFurniture(item) {
  if (state.seatedAt) {
    return leaveSeat();
  }
  if (item.id === 24) {
    return sitOnChair();
  }
  if (item.id === 25) {
    return useTable();
  }
  if (item.id === 26) {
    return openChest();
  }
  if (item.id === 27) {
    return readBookshelf();
  }
  if (item.id === 28) {
    return sleepOnBed();
  }
  if (item.id === 29 || item.id === 30) {
    return toggleUtilityBlock(item.id);
  }
  return false;
}

function useSelectedItemAction() {
  const item = itemById.get(state.selectedBlock);
  if (!item) {
    readout.textContent = "No item";
    return false;
  }
  if (item.kind === "block") {
    if (interactWithSelectedFurniture(item)) {
      return true;
    }
    placeBlock();
    return true;
  }
  if (item.kind === "tool") {
    attackAction();
    return true;
  }
  if (item.kind === "food") {
    return eatSelectedFood();
  }
  if (item.kind === "gear") {
    equipGear(item);
    updateSelectedItemUi();
    return true;
  }
  if (item.kind === "gadget") {
    return useSelectedGadget();
  }
  readout.textContent = "No action";
  return false;
}

function renderBackpack() {
  backpackInventory.innerHTML = "";
  const entries = [...backpack.entries()].filter(([, count]) => count > 0);
  if (entries.length === 0) {
    const empty = document.createElement("div");
    empty.className = "backpack-empty";
    empty.textContent = "空";
    backpackInventory.append(empty);
    return;
  }

  for (const [type, count] of entries) {
    const item = itemById.get(type);
    if (!item) {
      continue;
    }

    const button = document.createElement("button");
    button.className = "item-slot backpack-slot";
    button.type = "button";
    button.dataset.label = shortItemLabel(item);
    button.dataset.count = String(count);
    button.dataset.item = String(item.id);
    button.ariaLabel = `${item.label} ${count} 个`;

    button.append(createItemIcon(item, "block-swatch"));
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      event.stopPropagation();
      selectItem(item.id);
    });
    backpackInventory.append(button);
  }
  updateSelectedItemUi();
}

function createFoodDropObject(item) {
  const group = new THREE.Group();
  const mainMaterial =
    item.id === "meat_pork"
      ? foodMaterials.pork
      : item.id === "meat_chicken"
        ? foodMaterials.chicken
        : item.id === "meat_villager"
          ? foodMaterials.villager
          : item.id === "meat_rotten"
            ? foodMaterials.rotten
            : foodMaterials.rawMeat;
  const meat = new THREE.Mesh(meatGeometry, mainMaterial);
  meat.castShadow = true;
  meat.receiveShadow = true;
  meat.rotation.z = -0.18;
  group.add(meat);

  const fat = new THREE.Mesh(meatFatGeometry, foodMaterials.fat);
  fat.position.set(0.04, 0.12, -0.02);
  fat.rotation.z = -0.18;
  fat.castShadow = true;
  fat.receiveShadow = true;
  group.add(fat);
  return group;
}

function createDropObject(item) {
  if (item.kind === "food") {
    return createFoodDropObject(item);
  }
  if (item.kind === "gadget") {
    return createGadgetDropObject(item);
  }
  return createBlockDropObject(item);
}

function spawnDrop(type, x, y, z, amount = 1) {
  const item = itemById.get(type);
  if (!item || item.unbreakable || !["block", "food", "gadget"].includes(item.kind)) {
    return;
  }

  const id = nextDropId;
  nextDropId += 1;
  const mesh = createDropObject(item);
  mesh.position.set(x, y + 0.18, z);
  dropsGroup.add(mesh);
  drops.set(id, {
    id,
    type,
    amount,
    x,
    y,
    z,
    baseY: y + 0.18,
    phase: hashNoise(x * 9.7 + id, z * 7.3) * Math.PI * 2,
    mesh,
  });
}

function collectDrop(drop) {
  drops.delete(drop.id);
  dropsGroup.remove(drop.mesh);
  playPickupSound();
  if (!addToHotbar(drop.type, drop.amount)) {
    addToBackpack(drop.type, drop.amount);
  }
  const item = itemById.get(drop.type);
  if (item) {
    readout.textContent = `${item.label}${drop.amount > 1 ? ` ×${drop.amount}` : ""} 已拾取`;
  }
}

function updateDrops(now) {
  for (const drop of [...drops.values()]) {
    drop.mesh.rotation.y += 0.035;
    drop.mesh.rotation.x = Math.sin(now * 0.002 + drop.phase) * 0.12;
    drop.mesh.position.y = drop.baseY + Math.sin(now * 0.004 + drop.phase) * 0.12;

    const horizontal = Math.hypot(player.x - drop.x, player.z - drop.z);
    const vertical = Math.abs(player.feetY + 0.8 - drop.y);
    const pickupRadius = state.magnetTimer > 0 ? MAGNET_PICKUP_RADIUS : PICKUP_RADIUS;
    if (horizontal <= pickupRadius && vertical <= 2.0) {
      collectDrop(drop);
    }
  }
}

function buildCraftInventory() {
  craftInventory.innerHTML = "";
  getCatalogItems().forEach((item, index) => {
    const button = document.createElement("button");
    button.className = "item-slot";
    button.type = "button";
    button.dataset.key = index < 9 ? String(index + 1) : index === 9 ? "0" : "";
    button.dataset.label = shortItemLabel(item);
    button.ariaLabel = item.label;
    button.dataset.item = String(item.id);

    button.append(createItemIcon(item, "block-swatch"));

    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      event.stopPropagation();
      selectItem(item.id);
    });
    craftInventory.append(button);
  });
  updateSelectedItemUi();
}

function updateSelectedItemUi() {
  for (const slot of document.querySelectorAll(".item-slot")) {
    slot.classList.toggle("selected", slot.dataset.item === String(state.selectedBlock));
  }
  for (const slot of hotbar.querySelectorAll(".slot")) {
    slot.classList.toggle("selected", slot.dataset.item === String(state.selectedBlock) && slot.dataset.item !== "");
  }
  updateGadgetButton();
}

function selectedItemAction(item) {
  if (!item) {
    return null;
  }
  if (item.kind === "block" && item.placeable !== false) {
    return { label: "PUT", aria: `放置${item.label}`, title: item.label };
  }
  if (item.kind === "tool") {
    return { label: "DIG", aria: `使用${item.label}`, title: item.label };
  }
  if (item.kind === "food") {
    return { label: "EAT", aria: `吃${item.label}`, title: item.label };
  }
  if (item.kind === "gear") {
    return { label: "WEAR", aria: `装备${item.label}`, title: item.label };
  }
  if (item.kind === "gadget") {
    return { label: "USE", aria: `使用${item.label}`, title: item.label };
  }
  return null;
}

function updateGadgetButton() {
  const item = itemById.get(state.selectedBlock);
  const action = selectedItemAction(item);
  itemActionButton?.classList.toggle("hidden", !action);
  if (itemActionButton) {
    itemActionButton.disabled = !action;
    itemActionButton.textContent = action?.label || "USE";
    itemActionButton.ariaLabel = action?.aria || "使用物品";
    itemActionButton.title = action?.title || "";
  }
}

function selectItem(type, options = {}) {
  const item = itemById.get(type);
  if (!item) {
    return;
  }
  state.selectedBlock = type;
  saveInventoryState();
  readout.textContent =
    item.kind === "tool"
      ? `${item.label} 已选中，按 DIG`
      : item.kind === "food"
        ? `${item.label} 已选中，按 EAT`
        : item.kind === "gadget"
          ? `${item.label} 已选中，按 USE`
          : item.kind === "gear"
            ? `${item.label} 已选中，按 WEAR`
            : item.kind === "block"
              ? `${item.label} 已选中，按 PUT`
              : item.label;
  updateSelectedItemUi();
  if (options.closePanel || ((item.kind === "tool" || item.kind === "gear" || item.kind === "food" || item.kind === "gadget") && state.craftingOpen)) {
    closeCraftingPanel();
  }
}

function selectBlock(type) {
  selectItem(type);
}

function renderCraftBlock(element, type) {
  element.innerHTML = "";
  const item = itemById.get(type);
  element.dataset.label = item ? shortItemLabel(item) : "";
  element.classList.toggle("filled", Boolean(item));
  element.ariaLabel = item ? item.label : "空合成格";

  if (!item) {
    return;
  }

  element.append(createItemIcon(item, "craft-swatch"));
}

function matchesTwoByTwoRecipe(ingredient) {
  const squares = [
    [0, 1, 3, 4],
    [1, 2, 4, 5],
    [3, 4, 6, 7],
    [4, 5, 7, 8],
  ];
  return squares.some((square) =>
    craftingGrid.every((type, index) => (square.includes(index) ? type === ingredient : type === null)),
  );
}

function matchesPattern(pattern) {
  return pattern.every((type, index) => craftingGrid[index] === type);
}

function getCraftingResultType() {
  const matchedRecipe = craftingRecipes.find((recipe) => matchesPattern(recipe.pattern));
  if (matchedRecipe) {
    return matchedRecipe.result;
  }

  const ingredients = craftingGrid.filter((type) => type !== null);
  if (ingredients.length === 0 || ingredients.some((type) => type !== ingredients[0])) {
    return null;
  }

  const result = oreToMineralBlock.get(ingredients[0]);
  if (!result) {
    return null;
  }

  if (ingredients.length === 9 || matchesTwoByTwoRecipe(ingredients[0])) {
    return result;
  }

  return null;
}

function updateCraftingPanel() {
  craftCells.forEach((cell, index) => renderCraftBlock(cell, craftingGrid[index]));

  const resultType = getCraftingResultType();
  renderCraftBlock(craftOutput, resultType);
  craftOutput.disabled = !resultType;
  craftOutput.classList.toggle("ready", Boolean(resultType));
  craftOutput.ariaLabel = resultType ? `${itemById.get(resultType).label} 合成结果` : "没有合成结果";
}

function clearCraftingGrid() {
  craftingGrid.fill(null);
  updateCraftingPanel();
}

function fillCraftingRecipe(recipe) {
  recipe.pattern.forEach((type, index) => {
    craftingGrid[index] = type;
  });
  updateCraftingPanel();
}

function setCraftingCell(index) {
  const selectedItem = itemById.get(state.selectedBlock);
  if (!selectedItem || selectedItem.kind !== "block" || selectedItem.placeable === false) {
    return;
  }

  craftingGrid[index] = craftingGrid[index] === state.selectedBlock ? null : state.selectedBlock;
  updateCraftingPanel();
}

function buildRecipeBook() {
  recipeBook.innerHTML = "";
  craftingRecipes.forEach((recipe) => {
    const item = itemById.get(recipe.result);
    if (!item) {
      return;
    }

    const button = document.createElement("button");
    button.className = "recipe-card";
    button.type = "button";
    button.dataset.label = shortItemLabel(item);
    button.ariaLabel = item.label;

    button.append(createItemIcon(item, "craft-swatch"));
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      event.stopPropagation();
      fillCraftingRecipe(recipe);
    });
    recipeBook.append(button);
  });
}

function craftOutputBlock() {
  const resultType = getCraftingResultType();
  if (!resultType) {
    return;
  }

  const resultItem = itemById.get(resultType);
  if (resultItem && ["block", "food", "gadget"].includes(resultItem.kind)) {
    storeCraftedItem(resultType, 1);
  }
  selectItem(resultType, { closePanel: true });
  clearCraftingGrid();
  if (resultItem) {
    const action = selectedItemAction(resultItem);
    readout.textContent = action ? `${resultItem.label} 已做好，按 ${action.label}` : `${resultItem.label} 已做好`;
  }
}

function openCraftingPanel() {
  if (!state.started) {
    return;
  }

  state.craftingOpen = true;
  state.keys.clear();
  state.touchMove.x = 0;
  state.touchMove.y = 0;
  joystickKnob.style.transform = "translate(0, 0)";
  if (document.pointerLockElement) {
    document.exitPointerLock?.();
  }
  craftPanel.classList.remove("hidden");
  updateCraftingPanel();
}

function closeCraftingPanel() {
  state.craftingOpen = false;
  craftPanel.classList.add("hidden");
}

function toggleCraftingPanel() {
  if (state.craftingOpen) {
    closeCraftingPanel();
  } else {
    openCraftingPanel();
  }
}

function updateWorldToggle() {
  if (!worldToggle) {
    return;
  }
  const mod = currentWorldMod();
  worldToggle.textContent = "WORLD";
  worldToggle.dataset.world = mod.label;
  worldToggle.title = mod.zh;
  worldToggle.ariaLabel = `切换世界，当前${mod.zh}`;
}

function applyWorldVisuals() {
  const mod = currentWorldMod();
  daySkyColor.setHex(mod.daySky ?? 0x8fc2e5);
  dayFogColor.setHex(mod.dayFog ?? 0x9fc9df);
  nightSkyColor.setHex(mod.nightSky ?? 0x071027);
  nightFogColor.setHex(mod.nightFog ?? 0x111a35);
  hemi.color.setHex(mod.hemiSky ?? 0xcdeaff);
  hemi.groundColor.setHex(mod.hemiGround ?? 0x4d3b25);
  sun.color.setHex(mod.sunColor ?? 0xfff0ba);
  scene.background = daySkyColor;
  scene.fog.color.copy(dayFogColor);
  scene.fog.density = mod.fogDensity ?? 0.012;
  updateWorldToggle();
}

function switchWorld() {
  if (!state.started) {
    return;
  }
  saveWorldEditsState();
  state.worldIndex = (state.worldIndex + 1) % WORLD_MODS.length;
  state.keys.clear();
  state.touchMove.x = 0;
  state.touchMove.y = 0;
  joystickKnob.style.transform = "translate(0, 0)";
  closeCraftingPanel();
  initializeWorld();
  readout.textContent = `World: ${currentWorldMod().label}`;
}

function hasFinitePlayerPosition() {
  return Number.isFinite(player.x) && Number.isFinite(player.feetY) && Number.isFinite(player.z);
}

function rememberSafePosition() {
  if (!hasFinitePlayerPosition()) {
    return;
  }

  state.lastSafePosition = {
    x: player.x,
    feetY: player.feetY,
    z: player.z,
    yaw: state.yaw,
    pitch: state.pitch,
  };
}

function prepareSafeLandingPad(x, y, z) {
  const centerX = Math.round(x);
  const centerZ = Math.round(z);
  const groundY = Math.round(y);
  let changed = false;

  for (let dx = -1; dx <= 1; dx += 1) {
    for (let dz = -1; dz <= 1; dz += 1) {
      const blockX = centerX + dx;
      const blockZ = centerZ + dz;
      const topType = worldTopBlockAt(blockX, blockZ, groundY, false);
      setBlock(blockX, groundY, blockZ, topType, { record: true });
      changed = true;
      for (let clearY = groundY + 1; clearY <= groundY + 3; clearY += 1) {
        if (getBlock(blockX, clearY, blockZ)) {
          removeBlock(blockX, clearY, blockZ, { record: true });
          changed = true;
        }
        if (getWater(blockX, clearY, blockZ)) {
          removeWater(blockX, clearY, blockZ);
          changed = true;
        }
      }
    }
  }

  return { x: centerX + 0.2, feetY: groundY + 0.5, z: centerZ + 0.2, changed };
}

function isStandingSpotSafe(x, feetY, z) {
  if (!Number.isFinite(x) || !Number.isFinite(feetY) || !Number.isFinite(z)) {
    return false;
  }

  ensureChunksAround(x, z);
  const ground = groundAt(x, z, feetY + 0.45);
  return Math.abs(feetY - ground) < 0.28 && hasPlayerClearance(x, ground, z);
}

function movePlayerToSpawn() {
  ensureChunksAround(2, 7);
  const spawn = findGoodSpawn();
  const landing = prepareSafeLandingPad(spawn.x, spawn.y, spawn.z);
  player.x = landing.x;
  player.z = landing.z;
  player.feetY = landing.feetY;
  ensureChunksAround(player.x, player.z);
  return landing.changed;
}

function rescuePlayer(message = "已回到安全位置", options = {}) {
  state.seatedAt = null;
  state.sleepingAt = null;
  state.sleepTimer = 0;
  const target = state.lastSafePosition;
  let changed = false;
  if (!options.forceSpawn && target && isStandingSpotSafe(target.x, target.feetY, target.z)) {
    player.x = target.x;
    player.feetY = target.feetY;
    player.z = target.z;
    state.yaw = target.yaw;
    state.pitch = target.pitch;
    ensureChunksAround(player.x, player.z);
  } else {
    changed = movePlayerToSpawn();
  }

  player.velocityY = 0;
  player.onGround = true;
  state.touchMove.x = 0;
  state.touchMove.y = 0;
  joystickKnob.style.transform = "translate(0, 0)";
  state.stuckTimer = 0;
  state.airTimer = 0;
  state.rescueCooldown = 0.9;
  readout.textContent = message;
  rememberSafePosition();
  if (changed) {
    settleWater(3);
    rebuildMeshes();
    rebuildWater();
  }
  updateTarget();
}

function columnTopAt(x, z) {
  for (let y = MAX_SCAN_Y; y >= BASE_Y; y -= 1) {
    if (isSolidWorldBlock(getBlock(x, y, z))) {
      return y;
    }
  }
  return BASE_Y - 1;
}

function columnSupportAt(x, z, maxFeetY) {
  const startY = Math.floor(maxFeetY - 0.5);
  for (let y = startY; y >= BASE_Y; y -= 1) {
    if (isSolidWorldBlock(getBlock(x, y, z))) {
      return y + 0.5;
    }
  }
  return BASE_Y - 1 + 0.5;
}

function playerBlockColumns(worldX, worldZ) {
  const offsets = [
    [0, 0],
    [PLAYER_RADIUS, PLAYER_RADIUS],
    [-PLAYER_RADIUS, PLAYER_RADIUS],
    [PLAYER_RADIUS, -PLAYER_RADIUS],
    [-PLAYER_RADIUS, -PLAYER_RADIUS],
  ];
  const columns = new Map();
  for (const [ox, oz] of offsets) {
    const x = Math.round(worldX + ox);
    const z = Math.round(worldZ + oz);
    columns.set(`${x},${z}`, { x, z });
  }
  return [...columns.values()];
}

function hasPlayerClearance(worldX, feetY, worldZ) {
  const bodyBottom = feetY + 0.02;
  const bodyTop = feetY + PLAYER_HEIGHT - 0.04;
  const minY = Math.floor(bodyBottom - 0.5);
  const maxY = Math.ceil(bodyTop + 0.5);
  for (const { x, z } of playerBlockColumns(worldX, worldZ)) {
    for (let y = minY; y <= maxY; y += 1) {
      const block = getBlock(x, y, z);
      if (!isSolidWorldBlock(block)) {
        continue;
      }
      const blockBottom = y - 0.5;
      const blockTop = y + 0.5;
      if (blockBottom < bodyTop && blockTop > bodyBottom) {
        return false;
      }
    }
  }
  return true;
}

function groundAt(worldX, worldZ, maxFeetY = player.feetY + 0.35) {
  const candidates = new Set();
  for (const { x, z } of playerBlockColumns(worldX, worldZ)) {
    candidates.add(columnSupportAt(x, z, maxFeetY));
  }

  const sorted = [...candidates].sort((a, b) => b - a);
  for (const ground of sorted) {
    if (hasPlayerClearance(worldX, ground, worldZ)) {
      return ground;
    }
  }
  return BASE_Y - 1 + 0.5;
}

function blockOverlapsPlayer(x, y, z, options = {}) {
  const horizontal = Math.abs(player.x - x) < 0.82 && Math.abs(player.z - z) < 0.82;
  const blockBottom = y - 0.5;
  const blockTop = y + 0.5;
  const playerBottom = player.feetY;
  const playerTop = player.feetY + PLAYER_HEIGHT - (options.allowOverhead ? 0.92 : 0);
  return horizontal && blockBottom < playerTop && blockTop > playerBottom;
}

function dominantNormal(normal) {
  const x = Math.abs(normal.x);
  const y = Math.abs(normal.y);
  const z = Math.abs(normal.z);
  if (y >= x && y >= z) {
    return { x: 0, y: normal.y >= 0 ? 1 : -1, z: 0 };
  }
  if (x >= z) {
    return { x: normal.x >= 0 ? 1 : -1, y: 0, z: 0 };
  }
  return { x: 0, y: 0, z: normal.z >= 0 ? 1 : -1 };
}

function hitNormal(hit) {
  if (!hit.face) {
    return { x: 0, y: 1, z: 0 };
  }
  return dominantNormal(hit.face.normal.clone().transformDirection(hit.object.matrixWorld));
}

function doorActionDistance(coord) {
  return Math.hypot(player.x - coord.x, player.z - coord.z) + Math.abs(player.feetY + 0.8 - coord.y) * 0.32;
}

function findDoorActionCoord() {
  if (selectedHit && getBlock(selectedHit.coord.x, selectedHit.coord.y, selectedHit.coord.z)?.type === 33) {
    const coord = selectedHit.coord;
    if (doorActionDistance(coord) <= 2.5) {
      return { x: coord.x, y: coord.y, z: coord.z };
    }
  }

  const centerX = Math.round(player.x);
  const centerY = Math.round(player.feetY + 0.8);
  const centerZ = Math.round(player.z);
  let best = null;
  let bestDistance = Infinity;
  for (let y = centerY - 1; y <= centerY + 2; y += 1) {
    for (let dx = -2; dx <= 2; dx += 1) {
      for (let dz = -2; dz <= 2; dz += 1) {
        const coord = { x: centerX + dx, y, z: centerZ + dz };
        if (getBlock(coord.x, coord.y, coord.z)?.type !== 33) {
          continue;
        }
        const distance = doorActionDistance(coord);
        if (distance <= 2.5 && distance < bestDistance) {
          best = coord;
          bestDistance = distance;
        }
      }
    }
  }
  return best;
}

function updateDoorButton() {
  selectedDoorCoord = findDoorActionCoord();
  const hasDoor = Boolean(selectedDoorCoord);
  doorActionButton?.classList.toggle("hidden", !hasDoor);
  if (!doorActionButton) {
    return;
  }
  doorActionButton.disabled = !hasDoor;
  if (!hasDoor) {
    return;
  }
  const opened = openDoors.has(keyOf(selectedDoorCoord.x, selectedDoorCoord.y, selectedDoorCoord.z));
  doorActionButton.textContent = opened ? "SHUT" : "OPEN";
  doorActionButton.ariaLabel = opened ? "关门" : "开门";
}

function updateTarget() {
  camera.getWorldDirection(rayDirection);
  raycaster.set(camera.position, rayDirection);
  const hits = raycaster.intersectObjects([...blockMeshes, animalGroup, humanGroup, zombieGroup], true);
  if (!hits.length) {
    selectedHit = null;
    selectedAnimalHit = null;
    selectedZombieHit = null;
    selectedHumanHit = null;
    highlight.visible = false;
    updateDoorButton();
    return;
  }

  const hit = hits[0];
  const zombieId = hit.object.userData.zombieId;
  if (zombieId && zombies.has(zombieId)) {
    const zombie = zombies.get(zombieId);
    selectedHit = null;
    selectedAnimalHit = null;
    selectedZombieHit = { id: zombieId };
    selectedHumanHit = null;
    highlight.position.set(zombie.x, zombie.y + 0.9, zombie.z);
    highlight.scale.set(0.96, 1.75, 0.96);
    highlight.visible = true;
    updateDoorButton();
    return;
  }

  const animalId = hit.object.userData.animalId;
  if (animalId && animals.has(animalId)) {
    const animal = animals.get(animalId);
    const maxHealth = animalStats(animal.type).health;
    selectedHit = null;
    selectedZombieHit = null;
    selectedAnimalHit = { id: animalId };
    selectedHumanHit = null;
    highlight.position.set(animal.x, animal.y + 0.62, animal.z);
    highlight.scale.set(1.28, animal.type === "chicken" ? 0.88 : 1.08, 1.28);
    highlight.visible = true;
    readout.textContent = `Animal HP ${animal.health}/${maxHealth}`;
    updateDoorButton();
    return;
  }

  const humanId = hit.object.userData.humanId;
  if (humanId && humans.has(humanId)) {
    const human = humans.get(humanId);
    selectedHit = null;
    selectedAnimalHit = null;
    selectedZombieHit = null;
    selectedHumanHit = { id: humanId };
    highlight.position.set(human.x, human.y + 0.86, human.z);
    highlight.scale.set(0.78, 1.72, 0.78);
    highlight.visible = true;
    updateDoorButton();
    return;
  }

  const propCoord = hit.object.userData.coord;
  if (propCoord) {
    const normal = hitNormal(hit);
    selectedAnimalHit = null;
    selectedZombieHit = null;
    selectedHumanHit = null;
    selectedHit = { coord: propCoord, normal };
    highlight.position.set(propCoord.x, propCoord.y, propCoord.z);
    highlight.scale.set(1, 1, 1);
    highlight.visible = true;
    updateDoorButton();
    return;
  }

  const coord = hit.object.userData.coords[hit.instanceId];
  const normal = hitNormal(hit);
  selectedAnimalHit = null;
  selectedZombieHit = null;
  selectedHumanHit = null;
  selectedHit = { coord, normal };
  highlight.position.set(coord.x, coord.y, coord.z);
  highlight.scale.set(1, 1, 1);
  highlight.visible = true;
  updateDoorButton();
}

const pickaxeBreakTypes = new Set([3, 7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 18, 19, 20, 21, 22, ...realMineralIds, 29, 32]);
const shovelBreakTypes = new Set([1, 2, 6, 31]);
const axeBreakTypes = new Set([4, 5, 23, 24, 25, 26, 27, 28, 33]);

function removeBreakableBlockAt(x, y, z, allowedTypes) {
  const block = getBlock(x, y, z);
  if (!block || blockById.get(block.type)?.unbreakable || (allowedTypes && !allowedTypes.has(block.type))) {
    return false;
  }

  spawnDrop(block.type, x, y, z);
  removeBlock(x, y, z, { record: true });
  return true;
}

function breakWithTool(tool, coord) {
  const targetRemoved = removeBreakableBlockAt(coord.x, coord.y, coord.z);
  if (tool === "pickaxe") {
    const offsets = [
      [0, 1, 0],
      [0, -1, 0],
      [1, 0, 0],
      [-1, 0, 0],
      [0, 0, 1],
      [0, 0, -1],
    ];
    let changed = targetRemoved;
    for (const [dx, dy, dz] of offsets) {
      changed = removeBreakableBlockAt(coord.x + dx, coord.y + dy, coord.z + dz, pickaxeBreakTypes) || changed;
    }
    return changed;
  }

  if (tool === "shovel") {
    const offsets = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    let changed = targetRemoved;
    for (const [dx, dz] of offsets) {
      changed = removeBreakableBlockAt(coord.x + dx, coord.y, coord.z + dz, shovelBreakTypes) || changed;
    }
    return changed;
  }

  if (tool === "axe") {
    const offsets = [
      [0, 1, 0],
      [1, 0, 0],
      [-1, 0, 0],
      [0, 0, 1],
      [0, 0, -1],
    ];
    let changed = targetRemoved;
    for (const [dx, dy, dz] of offsets) {
      changed = removeBreakableBlockAt(coord.x + dx, coord.y + dy, coord.z + dz, axeBreakTypes) || changed;
    }
    return changed;
  }

  return targetRemoved;
}

function breakBlock() {
  if (selectedZombieHit) {
    hitZombie(selectedZombieHit.id);
    return;
  }
  if (selectedAnimalHit) {
    hitAnimalByPlayer(selectedAnimalHit.id);
    return;
  }
  if (selectedHumanHit) {
    hitHuman(selectedHumanHit.id);
    return;
  }
  if (!selectedHit) {
    return;
  }
  const { x, y, z } = selectedHit.coord;
  const targetBlock = getBlock(x, y, z);
  const selectedItem = itemById.get(state.selectedBlock);
  if (selectedItem?.kind === "tool") {
    if (breakWithTool(selectedItem.tool, selectedHit.coord)) {
      playBreakSound(targetBlock?.type, true);
      settleWater(10);
      rebuildMeshes();
      updateTarget();
    }
    return;
  }

  const block = targetBlock;
  if (!block || blockById.get(block.type)?.unbreakable) {
    return;
  }
  playBreakSound(block.type);
  spawnDrop(block.type, x, y, z);
  removeBlock(x, y, z, { record: true });
  settleWater(10);
  rebuildMeshes();
  updateTarget();
}

function attackAction() {
  if (selectedZombieHit || selectedAnimalHit || selectedHumanHit || selectedHit) {
    breakBlock();
    return;
  }
  readout.textContent = "No target";
}

function toggleDoor() {
  const coord = selectedDoorCoord || findDoorActionCoord();
  if (!coord || getBlock(coord.x, coord.y, coord.z)?.type !== 33) {
    readout.textContent = "No door";
    updateDoorButton();
    return;
  }

  const key = keyOf(coord.x, coord.y, coord.z);
  const opened = openDoors.has(key);
  if (opened) {
    if (blockOverlapsPlayer(coord.x, coord.y, coord.z)) {
      readout.textContent = "Move away";
      updateDoorButton();
      return;
    }
    openDoors.delete(key);
    readout.textContent = "Door shut";
  } else {
    openDoors.add(key);
    readout.textContent = "Door open";
  }
  playPlaceSound(33);
  rebuildMeshes();
  updateTarget();
}

function placeBlock() {
  const selectedItem = itemById.get(state.selectedBlock);
  if (selectedZombieHit) {
    if (selectedItem?.kind === "tool") {
      hitZombie(selectedZombieHit.id);
    }
    return;
  }
  if (selectedAnimalHit) {
    if (selectedItem?.kind === "tool") {
      breakBlock();
    }
    return;
  }
  if (selectedHumanHit) {
    greetHuman(selectedHumanHit.id);
    return;
  }
  if (!selectedHit) {
    return;
  }
  if (selectedItem?.kind === "tool") {
    breakBlock();
    return;
  }
  const selectedBlock = blockById.get(state.selectedBlock);
  if (!selectedBlock || selectedBlock.placeable === false) {
    return;
  }
  const target = {
    x: selectedHit.coord.x + selectedHit.normal.x,
    y: selectedHit.coord.y + selectedHit.normal.y,
    z: selectedHit.coord.z + selectedHit.normal.z,
  };
  if (
    getBlock(target.x, target.y, target.z) ||
    ((selectedBlock.id === 33 || !selectedBlock.passable) &&
      blockOverlapsPlayer(target.x, target.y, target.z, { allowOverhead: true }))
  ) {
    return;
  }
  if (!consumeInventoryItem(state.selectedBlock)) {
    readout.textContent = `${selectedBlock.label} 没有了`;
    updateSelectedItemUi();
    return;
  }
  setBlock(target.x, target.y, target.z, state.selectedBlock, { record: true });
  playPlaceSound(state.selectedBlock);
  rebuildWater();
  rebuildMeshes();
  updateTarget();
}

function jump() {
  if (player.onGround) {
    playJumpSound();
    state.energy = Math.max(0, state.energy - 0.8);
    player.velocityY = 8.2;
    player.onGround = false;
  }
}

function tryMoveHorizontal(dx, dz) {
  if (dx === 0 && dz === 0) {
    return;
  }

  const currentGround = groundAt(player.x, player.z, player.feetY + 0.35);
  const nextX = player.x + dx;
  const nextZ = player.z + dz;

  const nextGround = groundAt(nextX, nextZ, player.feetY + 1.12);
  const stepUp = player.onGround && nextGround > player.feetY ? nextGround : player.feetY;
  const stepTooHigh = player.onGround && nextGround - currentGround > PLAYER_STEP_HEIGHT;
  if (!stepTooHigh && hasPlayerClearance(nextX, stepUp, nextZ)) {
    player.x = nextX;
    player.z = nextZ;
    if (player.onGround && nextGround > player.feetY) {
      player.feetY = nextGround;
    }
  }
}

function updatePlayer(dt) {
  if (!state.started) {
    camera.position.set(player.x, player.feetY + PLAYER_EYE, player.z);
    camera.rotation.y = state.yaw;
    camera.rotation.x = state.pitch;
    return;
  }

  state.rescueCooldown = Math.max(0, state.rescueCooldown - dt);
  if (!hasFinitePlayerPosition()) {
    rescuePlayer("已回到安全位置");
  }

  if (state.seatedAt || state.sleepingAt) {
    state.touchMove.x = 0;
    state.touchMove.y = 0;
    joystickKnob.style.transform = "translate(0, 0)";
    player.velocityY = 0;
    player.onGround = true;
    state.stuckTimer = 0;
    state.airTimer = 0;
    camera.position.set(player.x, player.feetY + (state.sleepingAt ? 0.86 : 1.22), player.z);
    camera.rotation.y = state.yaw;
    camera.rotation.x = state.sleepingAt ? Math.max(state.pitch, -0.25) : state.pitch;
    return;
  }

  const previousX = player.x;
  const previousZ = player.z;
  const wasOnGround = player.onGround;
  const fallingSpeed = player.velocityY;
  const inputLocked = state.craftingOpen;
  const forwardInput = inputLocked
    ? 0
    : Number(state.keys.has("KeyW") || state.keys.has("ArrowUp")) -
      Number(state.keys.has("KeyS") || state.keys.has("ArrowDown")) -
      state.touchMove.y;
  const rightInput = inputLocked
    ? 0
    : Number(state.keys.has("KeyD") || state.keys.has("ArrowRight")) -
      Number(state.keys.has("KeyA") || state.keys.has("ArrowLeft")) +
      state.touchMove.x;

  const forward = new THREE.Vector3(-Math.sin(state.yaw), 0, -Math.cos(state.yaw));
  const right = new THREE.Vector3(Math.cos(state.yaw), 0, -Math.sin(state.yaw));
  const move = new THREE.Vector3();
  move.addScaledVector(forward, forwardInput);
  move.addScaledVector(right, rightInput);

  if (move.lengthSq() > 0.0001) {
    move.normalize();
    const tiredMultiplier = state.energy < 18 ? 0.82 : 1;
    const speed = (state.keys.has("ShiftLeft") || state.keys.has("ShiftRight") ? 8.3 : 5.6) * tiredMultiplier;
    tryMoveHorizontal(move.x * speed * dt, 0);
    tryMoveHorizontal(0, move.z * speed * dt);
  }

  player.velocityY -= 21 * dt;
  player.feetY += player.velocityY * dt;

  const ground = groundAt(player.x, player.z, player.feetY + Math.max(0.45, Math.abs(player.velocityY) * dt + 0.2));
  if (player.feetY <= ground) {
    player.feetY = ground;
    player.velocityY = 0;
    player.onGround = true;
    if (!wasOnGround && fallingSpeed < -4.2) {
      playLandingSound(blockUnderPlayerType(), Math.min(0.12, Math.abs(fallingSpeed) / 120));
    }
  } else {
    player.onGround = false;
  }

  const clearNow = hasPlayerClearance(player.x, player.feetY, player.z);
  if (player.onGround && clearNow && Math.abs(player.feetY - ground) < 0.12) {
    state.stuckTimer = 0;
    state.airTimer = 0;
    rememberSafePosition();
  } else {
    state.stuckTimer = !clearNow ? state.stuckTimer + dt : 0;
    state.airTimer = player.onGround ? 0 : state.airTimer + dt;
  }

  if (state.rescueCooldown <= 0 && state.stuckTimer > STUCK_RESCUE_SECONDS) {
    rescuePlayer("卡住了，已回到安全位置");
  }

  const horizontalTravel = Math.hypot(player.x - previousX, player.z - previousZ);
  if (player.onGround && horizontalTravel > 0.001) {
    const energyCost = horizontalTravel * (state.keys.has("ShiftLeft") || state.keys.has("ShiftRight") ? 0.08 : 0.035);
    state.energy = Math.max(0, state.energy - energyCost);
    footstepDistance += horizontalTravel;
    const strideLength = state.keys.has("ShiftLeft") || state.keys.has("ShiftRight") ? 1.75 : 1.28;
    if (footstepDistance >= strideLength) {
      footstepDistance = 0;
      playFootstep(blockUnderPlayerType());
    }
  } else if (!player.onGround) {
    footstepDistance = 0;
  }

  if (player.feetY < BASE_Y - 4) {
    rescuePlayer("掉太深，已回到安全位置");
  } else if (state.rescueCooldown <= 0 && state.airTimer > LOST_RESCUE_SECONDS && player.feetY < BASE_Y - 1) {
    rescuePlayer("已回到安全位置");
  }

  if (ensureChunksAround(player.x, player.z)) {
    settleWater(3);
    rebuildMeshes();
    rebuildWater();
  }

  camera.position.set(player.x, player.feetY + PLAYER_EYE, player.z);
  camera.rotation.y = state.yaw;
  camera.rotation.x = state.pitch;
}

function applyLook(deltaX, deltaY) {
  state.yaw -= deltaX * 0.0032;
  state.pitch -= deltaY * 0.0028;
  state.pitch = THREE.MathUtils.clamp(state.pitch, -1.36, 1.16);
}

function requestPointerLockSafely() {
  if (!canvas.requestPointerLock) {
    return;
  }
  const result = canvas.requestPointerLock();
  if (result && typeof result.catch === "function") {
    result.catch(() => {});
  }
}

function startGame() {
  void ensureAudioReady();
  warmSpeechSynthesis();
  state.started = true;
  startLayer.classList.add("hidden");
  closeCraftingPanel();
  canvas.focus();
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  if (!coarse) {
    requestPointerLockSafely();
  }
}

function setupInput() {
  const preventDefault = (event) => event.preventDefault();
  document.addEventListener("dblclick", preventDefault, { passive: false });
  document.addEventListener("gesturestart", preventDefault, { passive: false });
  document.addEventListener("gesturechange", preventDefault, { passive: false });
  document.addEventListener("gestureend", preventDefault, { passive: false });

  let lastTouchEnd = 0;
  document.addEventListener(
    "touchend",
    (event) => {
      const now = performance.now();
      if (now - lastTouchEnd < 360) {
        event.preventDefault();
      }
      lastTouchEnd = now;
    },
    { passive: false },
  );

  startButton.addEventListener("click", startGame);
  lessonBadge?.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    event.stopPropagation();
    const word = lessonWord?.textContent?.trim();
    if (word && word !== "?") {
      speakEnglishWord(word, { force: true });
    }
  });
  craftToggle.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    event.stopPropagation();
    toggleCraftingPanel();
  });
  soundToggle?.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    event.stopPropagation();
    void setSoundEnabled(!sound.enabled);
  });
  worldToggle?.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    event.stopPropagation();
    switchWorld();
  });
  clearInventoryButton?.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    event.stopPropagation();
    requestClearInventory();
  });
  resetWorldButton?.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    event.stopPropagation();
    requestResetWorldEdits();
  });
  craftClose.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    event.stopPropagation();
    closeCraftingPanel();
  });
  craftPanel.addEventListener("pointerdown", (event) => event.stopPropagation());
  craftCells.forEach((cell, index) => {
    cell.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      event.stopPropagation();
      setCraftingCell(index);
    });
  });
  craftOutput.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    event.stopPropagation();
    craftOutputBlock();
  });

  const movementKeys = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "ShiftLeft", "ShiftRight"]);

  document.addEventListener("keydown", (event) => {
    if (event.repeat && event.code !== "Space") {
      return;
    }

    if (event.code === "KeyC" || event.code === "KeyE") {
      event.preventDefault();
      toggleCraftingPanel();
      return;
    }

    if (event.code === "Escape" && state.craftingOpen) {
      event.preventDefault();
      closeCraftingPanel();
      return;
    }

    if (state.craftingOpen && movementKeys.has(event.code)) {
      event.preventDefault();
      return;
    }

    if (event.code === "KeyR" && !state.craftingOpen) {
      event.preventDefault();
      eatSelectedFood();
      return;
    }

    if (event.code === "KeyU" && !state.craftingOpen) {
      event.preventDefault();
      useSelectedItemAction();
      return;
    }

    if (event.code === "KeyN" && !state.craftingOpen) {
      event.preventDefault();
      switchWorld();
      return;
    }

    state.keys.add(event.code);
    if (event.code === "Space") {
      event.preventDefault();
      jump();
    }
    if (event.code.startsWith("Digit")) {
      const digit = Number(event.code.replace("Digit", ""));
      const index = digit === 0 ? 9 : digit - 1;
      const item = getCatalogItems()[index];
      if (item) {
        selectItem(item.id);
      }
    }
    if (event.code === "KeyQ") {
      const items = getCatalogItems();
      const currentIndex = items.findIndex((item) => item.id === state.selectedBlock);
      const next = items[(currentIndex + 1) % items.length];
      selectItem(next.id);
    }
  });

  document.addEventListener("keyup", (event) => {
    state.keys.delete(event.code);
  });

  document.addEventListener("pointerlockchange", () => {
    if (document.pointerLockElement !== canvas && state.started && !state.craftingOpen && !window.matchMedia("(pointer: coarse)").matches) {
      startLayer.classList.remove("hidden");
    }
  });

  document.addEventListener("mousemove", (event) => {
    if (document.pointerLockElement === canvas) {
      applyLook(event.movementX, event.movementY);
    }
  });

  canvas.addEventListener("contextmenu", (event) => event.preventDefault());

  canvas.addEventListener("pointerdown", (event) => {
    if (!state.started || state.craftingOpen) {
      return;
    }

    if (event.pointerType === "touch") {
      state.lookPointer = event.pointerId;
      state.lookX = event.clientX;
      state.lookY = event.clientY;
      canvas.setPointerCapture(event.pointerId);
      return;
    }

    if (document.pointerLockElement !== canvas) {
      requestPointerLockSafely();
      return;
    }

    if (event.button === 0) {
      breakBlock();
    } else if (event.button === 2) {
      placeBlock();
    }
  });

  canvas.addEventListener("pointermove", (event) => {
    if (state.craftingOpen) {
      return;
    }
    if (event.pointerId !== state.lookPointer) {
      return;
    }
    applyLook(event.clientX - state.lookX, event.clientY - state.lookY);
    state.lookX = event.clientX;
    state.lookY = event.clientY;
  });

  const releaseLook = (event) => {
    if (event.pointerId === state.lookPointer) {
      state.lookPointer = null;
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
    }
  };
  canvas.addEventListener("pointerup", releaseLook);
  canvas.addEventListener("pointercancel", releaseLook);

  document.querySelectorAll("[data-action]").forEach((button) => {
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      if (state.craftingOpen) {
        return;
      }
      const action = button.dataset.action;
      if (action === "jump") {
        jump();
      } else if (action === "attack") {
        attackAction();
      } else if (action === "break") {
        breakBlock();
      } else if (action === "place") {
        placeBlock();
      } else if (action === "safe") {
        rescuePlayer("已回到地面安全点", { forceSpawn: true });
      } else if (action === "eat") {
        eatSelectedFood();
      } else if (action === "use") {
        useSelectedItemAction();
      } else if (action === "door") {
        toggleDoor();
      }
    });
  });

  setupJoystick();
}

function setupJoystick() {
  let pointerId = null;
  const max = 42;

  function updateJoystick(event) {
    const rect = joystick.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = event.clientX - cx;
    let dy = event.clientY - cy;
    const length = Math.hypot(dx, dy);
    if (length > max) {
      dx = (dx / length) * max;
      dy = (dy / length) * max;
    }
    state.touchMove.x = dx / max;
    state.touchMove.y = dy / max;
    joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  function resetJoystick() {
    pointerId = null;
    state.touchMove.x = 0;
    state.touchMove.y = 0;
    joystickKnob.style.transform = "translate(0, 0)";
  }

  joystick.addEventListener("pointerdown", (event) => {
    if (state.craftingOpen) {
      return;
    }
    pointerId = event.pointerId;
    joystick.setPointerCapture(pointerId);
    updateJoystick(event);
  });

  joystick.addEventListener("pointermove", (event) => {
    if (event.pointerId === pointerId) {
      updateJoystick(event);
    }
  });

  joystick.addEventListener("pointerup", resetJoystick);
  joystick.addEventListener("pointercancel", resetJoystick);
}

function resize() {
  const pixelRatio = Math.min(window.devicePixelRatio || 1, window.innerWidth < 900 ? 1.45 : 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}

window.addEventListener("resize", resize);
window.addEventListener("orientationchange", () => setTimeout(resize, 180));

initializeWorld();
loadInventoryState();
buildHotbar();
buildCraftInventory();
renderBackpack();
buildRecipeBook();
updateCraftingPanel();
updateSoundToggle();
updateLessonBadge();
updateSurvivalBadge();
setupInput();
resize();

function getGameTextState() {
  const mod = currentWorldMod();
  const selectedItem = itemById.get(state.selectedBlock);
  const selectedAction = selectedItemAction(selectedItem);
  return {
    mode: state.started ? "play" : "start",
    world: mod.label,
    worldId: mod.id,
    day: state.isNight ? "night" : "day",
    health: Math.round(state.health),
    player: {
      x: Number(player.x.toFixed(2)),
      y: Number(player.feetY.toFixed(2)),
      z: Number(player.z.toFixed(2)),
    },
    selected: String(state.selectedBlock),
    furniture: {
      seated: Boolean(state.seatedAt),
      sleeping: Boolean(state.sleepingAt),
      sleepTimer: Number(state.sleepTimer.toFixed(2)),
    },
    gadgets: {
      light: Number(state.gadgetLightTimer.toFixed(1)),
      magnet: Number(state.magnetTimer.toFixed(1)),
      useReady: Boolean(selectedAction),
      itemAction: selectedAction?.label || "",
    },
    utility: {
      furnaces: activeFurnaces.size,
      lamps: activeLamps.size,
      warm: state.warmTimer > 0,
    },
    inventory: {
      hotbarFilled: hotbarSlots.filter((slot) => slot.type !== null && slot.count > 0).length,
      backpackKinds: backpack.size,
      backpackTotal: [...backpack.values()].reduce((total, count) => total + count, 0),
    },
    chunks: chunks.size,
    edits: edits.size,
    drops: drops.size,
    animals: animals.size,
    animalFights: state.animalFightCount,
    animalHp: [...animals.values()]
      .slice(0, 8)
      .map((animal) => `${animal.type}:${animal.health}/${animalStats(animal.type).health}`),
    humans: humans.size,
    humanHp: [...humans.values()].slice(0, 6).map((human) => human.health ?? HUMAN_MAX_HEALTH),
    zombies: zombies.size,
  };
}

function syncDebugDataset() {
  if (!game) {
    return;
  }
  const payload = getGameTextState();
  game.dataset.mode = payload.mode;
  game.dataset.world = payload.worldId;
  game.dataset.day = payload.day;
  game.dataset.animals = String(payload.animals);
  game.dataset.animalFights = String(payload.animalFights);
  game.dataset.animalHp = payload.animalHp.join(",");
  game.dataset.humans = String(payload.humans);
  game.dataset.zombies = String(payload.zombies);
  game.dataset.chunks = String(payload.chunks);
  game.dataset.edits = String(payload.edits);
  game.dataset.drops = String(payload.drops);
  game.dataset.humanHp = payload.humanHp.join(",");
  game.dataset.seated = String(payload.furniture.seated);
  game.dataset.sleeping = String(payload.furniture.sleeping);
  game.dataset.sleepTimer = String(payload.furniture.sleepTimer);
  game.dataset.gadgetLight = String(payload.gadgets.light);
  game.dataset.gadgetMagnet = String(payload.gadgets.magnet);
  game.dataset.gadgetUseReady = String(payload.gadgets.useReady);
  game.dataset.activeFurnaces = String(payload.utility.furnaces);
  game.dataset.activeLamps = String(payload.utility.lamps);
  game.dataset.warm = String(payload.utility.warm);
}

function renderGameToText() {
  return JSON.stringify(getGameTextState());
}

window.render_game_to_text = renderGameToText;

function stepSimulation(dt, now) {
  updateDayNight(dt);
  updateGadgetEffects(dt);
  updateUtilityBlocks(dt, now);
  updateFurnitureUse(dt);
  updatePlayer(dt);
  updateTarget();
  updateDrops(now);
  updateAnimals(dt, now);
  updateHumans(dt, now);
  updateZombies(dt, now);
  updateWaterAmbience(dt);
  waterFlowTimer += dt;
  if (waterFlowTimer >= WATER_FLOW_INTERVAL) {
    waterFlowTimer = 0;
    if (simulateWaterFlow()) {
      rebuildWater();
    }
  }
  clouds.position.x = player.x + Math.sin(now * 0.00008) * 3.8;
  clouds.position.z = player.z;
  if (waterMesh) {
    waterMesh.position.y = Math.sin(now * 0.002) * 0.018;
    waterMaterial.opacity = 0.52 + Math.sin(now * 0.003) * 0.04;
  }
  debugSyncTimer -= dt;
  if (debugSyncTimer <= 0) {
    debugSyncTimer = 0.25;
    syncDebugDataset();
  }
  renderer.render(scene, camera);
}

let last = performance.now();
window.advanceTime = (ms) => {
  const steps = Math.max(1, Math.round(ms / (1000 / 60)));
  for (let step = 0; step < steps; step += 1) {
    last += 1000 / 60;
    stepSimulation(1 / 60, last);
  }
};

function animate(now) {
  const dt = Math.min((now - last) / 1000, 0.045);
  last = now;
  stepSimulation(dt, now);
  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
