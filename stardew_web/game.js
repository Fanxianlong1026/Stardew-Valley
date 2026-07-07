/* ============================================================
   星露谷农场 · 田园手账   game.js
   可走动的「美丽小人」 + 多区域地图探索（农场 / 秘林 / 小镇）
   纯 vanilla JS + Canvas，无外部素材即可运行。
   想换真实贴图：把 PNG 放进 stardew_web/assets/，在下方 ASSETS 填路径。
   ============================================================ */
(() => {
'use strict';

// ---------- 常量 ----------
const TILE = 48;
const VIEW_W = 528, VIEW_H = 480;          // 画布尺寸（11×10 可视，加高以对齐右侧面板）
const SEASONS = ['spring', 'summer', 'fall', 'winter'];
const SEASON_CN = { spring: '春', summer: '夏', fall: '秋', winter: '冬' };
const SEASON_ICO = { spring: '🌸', summer: '🌻', fall: '🍂', winter: '❄️' };
const SEASON_ACCENT = { spring: '#e89ab0', summer: '#e8b53c', fall: '#d2742e', winter: '#7fa8c9' };
const DAYS_PER_SEASON = 28;
const DAY_START = 6 * 60, DAY_COLLAPSE = 26 * 60, MIN_PER_SEC = 5;
const PLAYER_SPEED = 132;                   // px/秒
const DIRV = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };

// 作物
const CROPS = {
  parsnip:    { cn: '防风草', emoji: '🥕', grow: 4,  buy: 20,  sell: 35,  seasons: ['spring'], hue: '#e0a94a' },
  potato:     { cn: '土豆',   emoji: '🥔', grow: 6,  buy: 50,  sell: 95,  seasons: ['spring'], hue: '#c89a5a' },
  cauliflower:{ cn: '花椰菜', emoji: '🥦', grow: 11, buy: 80,  sell: 180, seasons: ['spring'], hue: '#cfe0a0' },
  strawberry: { cn: '草莓',   emoji: '🍓', grow: 8,  regrow: 4, buy: 100, sell: 130, seasons: ['spring'], hue: '#e86a7a' },
  melon:      { cn: '甜瓜',   emoji: '🍈', grow: 12, buy: 80,  sell: 260, seasons: ['summer'], hue: '#9fd07a' },
  tomato:     { cn: '番茄',   emoji: '🍅', grow: 9,  regrow: 4, buy: 50,  sell: 70,  seasons: ['summer'], hue: '#e0533c' },
  blueberry:  { cn: '蓝莓',   emoji: '🫐', grow: 13, regrow: 4, yield: 2, buy: 80,  sell: 90,  seasons: ['summer'], hue: '#5a7ad0' },
  corn:       { cn: '玉米',   emoji: '🌽', grow: 14, buy: 150, sell: 60,  seasons: ['summer', 'fall'], hue: '#e0c14a' },
  pumpkin:    { cn: '南瓜',   emoji: '🎃', grow: 13, buy: 100, sell: 340, seasons: ['fall'], hue: '#e08a2c' },
  grape:      { cn: '葡萄',   emoji: '🍇', grow: 10, regrow: 3, buy: 60,  sell: 90,  seasons: ['fall'], hue: '#9a6ac0' },
  eggplant:   { cn: '茄子',   emoji: '🍆', grow: 5,  regrow: 5, buy: 20,  sell: 65,  seasons: ['fall'], hue: '#8a5ac0' },
  wheat:      { cn: '小麦',   emoji: '🌾', grow: 4,  buy: 10,  sell: 28,  seasons: ['summer', 'fall'], hue: '#d8b85a' },
  winterRoot: { cn: '冬根',   emoji: '🧅', grow: 7,  buy: 30,  sell: 80,  seasons: ['winter'], hue: '#dcd0b0' },
  cactus:     { cn: '仙人掌果', emoji: '🌵', grow: 8,  buy: 120, sell: 180, seasons: ['summer', 'fall'], hue: '#4fa45e' },
  pineapple:  { cn: '菠萝',   emoji: '🍍', grow: 14, regrow: 7, buy: 240, sell: 300, seasons: ['summer'], hue: '#d9b64a' },
};
// 野外采集物（不种植，走过自动采）
const FORAGE = {
  berry:    { cn: '野莓',   emoji: '🍒', sell: 28 },
  mushroom: { cn: '蘑菇',   emoji: '🍄', sell: 42 },
  flowerF:  { cn: '野花',   emoji: '🌷', sell: 32 },
  acorn:    { cn: '橡果',   emoji: '🌰', sell: 16 },
  herb:     { cn: '香草',   emoji: '🌿', sell: 24 },
  cactusFruit: { cn: '沙漠仙人掌果', emoji: '🌵', sell: 75 },
  coconut:  { cn: '椰子',   emoji: '🥥', sell: 90 },
  mountainHerb: { cn: '高山草药', emoji: '🌱', sell: 85 },
  glowFern: { cn: '发光蕨', emoji: '🌿', sell: 120 },
};
// 鱼（在水边抛竿钓上来）。weight 越大越常见
const FISH = {
  carp:    { cn: '鲤鱼',   emoji: '🐟', sell: 30,  weight: 32 },
  bream:   { cn: '鳊鱼',   emoji: '🐠', sell: 55,  weight: 24 },
  catfish: { cn: '鲶鱼',   emoji: '🐡', sell: 90,  weight: 14 },
  eel:     { cn: '鳗鱼',   emoji: '🐍', sell: 120, weight: 8 },
  squid:   { cn: '乌贼',   emoji: '🦑', sell: 150, weight: 6 },
  puffish: { cn: '河豚',   emoji: '🐡', sell: 210, weight: 3 },
  sandfish:{ cn: '沙鱼',   emoji: '🐟', sell: 180, weight: 7 },
  springKoi:{ cn: '温泉锦鲤', emoji: '🐠', sell: 150, weight: 10 },
  skyTrout:{ cn: '云鳟鱼', emoji: '🐟', sell: 220, weight: 5 },
  tuna:    { cn: '海岛金枪鱼', emoji: '🐟', sell: 240, weight: 6 },
  glowCarp:{ cn: '荧光鲤', emoji: '🐠', sell: 260, weight: 4 },
  boot:    { cn: '旧靴子', emoji: '🥾', sell: 6,  weight: 9 },  // 杂物，钓鱼的小遗憾
};
// 矿洞产物
const MINERALS = {
  stone:     { cn: '石头',   emoji: '🪨', sell: 2 },
  coal:      { cn: '煤炭',   emoji: '⚫', sell: 15 },
  copperOre: { cn: '铜矿石', emoji: '🟠', sell: 18 },
  ironOre:   { cn: '铁矿石', emoji: '⚙️', sell: 35 },
  quartz:    { cn: '石英',   emoji: '💎', sell: 60 },
  geode:     { cn: '晶球',   emoji: '🪩', sell: 90 },
  goldOre:   { cn: '金矿石', emoji: '🟡', sell: 70 },
  iridiumOre:{ cn: '铱矿石', emoji: '💠', sell: 140 },
  volcanoShard:{ cn: '火山碎片', emoji: '🔥', sell: 180 },
};
// 动物产品
const ANIMAL_PRODUCTS = {
  egg:       { cn: '鸡蛋',   emoji: '🥚', sell: 50 },
  largeEgg:  { cn: '大鸡蛋', emoji: '🥚', sell: 95 },
  milk:      { cn: '牛奶',   emoji: '🥛', sell: 125 },
  largeMilk: { cn: '大牛奶', emoji: '🥛', sell: 210 },
};
// 加工品
const ARTISAN = {
  mayonnaise: { cn: '蛋黄酱', emoji: '🫙', sell: 190 },
  goldMayo:   { cn: '浓香蛋黄酱', emoji: '🫙', sell: 285 },
  cheese:     { cn: '奶酪', emoji: '🧀', sell: 230 },
  goldCheese: { cn: '醇厚奶酪', emoji: '🧀', sell: 345 },
  copperBar:  { cn: '铜锭', emoji: '🧱', sell: 90 },
  ironBar:    { cn: '铁锭', emoji: '🔩', sell: 180 },
  refinedQuartz: { cn: '精炼石英', emoji: '💠', sell: 150 },
};
// 料理（右键食用恢复体力）
const FOOD = {
  fieldSalad: { cn: '田园沙拉', emoji: '🥗', sell: 120, energy: 35 },
  farmerBreakfast: { cn: '农夫早餐', emoji: '🍳', sell: 260, energy: 75 },
  fishStew: { cn: '鲜鱼炖汤', emoji: '🍲', sell: 220, energy: 65 },
  cheesePlate: { cn: '奶酪拼盘', emoji: '🧀', sell: 360, energy: 95 },
  minersLunch: { cn: '矿工便当', emoji: '🍱', sell: 300, energy: 85 },
};
const ANIMAL_TYPES = {
  chicken: { cn: '小鸡', emoji: '🐔', cost: 800, grow: 3, product: 'egg', bigProduct: 'largeEgg' },
  cow:     { cn: '小牛', emoji: '🐄', cost: 1500, grow: 5, product: 'milk', bigProduct: 'largeMilk' },
};
const QUALITY = {
  normal: { cn: '', star: '', mult: 1 },
  silver: { cn: '银星', star: '☆', mult: 1.25 },
  gold: { cn: '金星', star: '★', mult: 1.5 },
};
function rollFish() {
  const total = Object.values(FISH).reduce((s, f) => s + f.weight, 0);
  let x = Math.random() * total;
  for (const k in FISH) { x -= FISH[k].weight; if (x <= 0) return k; }
  return 'carp';
}
const AREA_FISH = {
  desert: ['sandfish', 'carp', 'boot'],
  hotspring: ['springKoi', 'carp', 'bream'],
  mountain: ['skyTrout', 'bream', 'carp'],
  island: ['tuna', 'squid', 'puffish', 'boot'],
  deepforest: ['glowCarp', 'catfish', 'eel'],
};
function rollAreaFish(areaKey) {
  const pool = AREA_FISH[areaKey];
  if (!pool) return rollFish();
  const total = pool.reduce((s, k) => s + (FISH[k]?.weight || 1), 0);
  let x = Math.random() * total;
  for (const k of pool) { x -= (FISH[k]?.weight || 1); if (x <= 0) return k; }
  return pool[0];
}
function splitItemId(id) {
  const [base, quality = 'normal'] = String(id).split('#');
  return { base, quality: QUALITY[quality] ? quality : 'normal' };
}
function itemKey(base, quality = 'normal') { return quality === 'normal' ? base : `${base}#${quality}`; }
function itemDef(id) {
  const { base, quality } = splitItemId(id);
  const def = CROPS[base] || FORAGE[base] || FISH[base] || MINERALS[base] || ANIMAL_PRODUCTS[base] || ARTISAN[base] || FOOD[base] || SPECIAL[base];
  if (!def) return null;
  const q = QUALITY[quality];
  return {
    ...def,
    id: base,
    quality,
    cn: q.cn ? `${q.cn}${def.cn}` : def.cn,
    sell: Math.round(def.sell * q.mult),
    star: q.star,
  };
}
function addInv(id, n = 1) { S.inventory[id] = (S.inventory[id] || 0) + n; }
function countInvBase(base) {
  let n = 0;
  for (const k in S.inventory) if (splitItemId(k).base === base) n += S.inventory[k];
  return n;
}
function removeInvBase(base, n) {
  for (const q of ['normal', 'silver', 'gold']) {
    const k = itemKey(base, q), take = Math.min(n, S.inventory[k] || 0);
    if (!take) continue;
    S.inventory[k] -= take; if (S.inventory[k] <= 0) delete S.inventory[k];
    n -= take; if (n <= 0) return true;
  }
  return n <= 0;
}
function hasItems(need) { return Object.entries(need).every(([k, n]) => (S.inventory[k] || 0) >= n); }
function removeItems(need) {
  for (const [k, n] of Object.entries(need)) {
    S.inventory[k] -= n;
    if (S.inventory[k] <= 0) delete S.inventory[k];
  }
}
function invCount(obj) { return Object.values(obj || {}).reduce((s, n) => s + n, 0); }
function invValue(obj) {
  let total = 0;
  for (const k in obj || {}) total += (itemDef(k)?.sell || 0) * obj[k];
  return total;
}

const FERTILIZER_COST = 35;
const HAY_COST = 20;
const ANIMAL_NAMES = ['豆豆', '奶泡', '栗子', '小雪', '团团', '花花', '阿咕', '咩咩'];
const MACHINE_RECIPES = {
  mayoMachine: {
    name: '蛋黄酱机',
    recipes: {
      egg: { out: 'mayonnaise', need: { egg: 1 } },
      largeEgg: { out: 'goldMayo', need: { largeEgg: 1 } },
    },
  },
  cheesePress: {
    name: '奶酪压榨机',
    recipes: {
      milk: { out: 'cheese', need: { milk: 1 } },
      largeMilk: { out: 'goldCheese', need: { largeMilk: 1 } },
    },
  },
  furnace: {
    name: '熔炉',
    recipes: {
      copperOre: { out: 'copperBar', need: { copperOre: 5, coal: 1 } },
      ironOre: { out: 'ironBar', need: { ironOre: 5, coal: 1 } },
      quartz: { out: 'refinedQuartz', need: { quartz: 1, coal: 1 } },
    },
  },
};
const COOK_RECIPES = [
  { id: 'fieldSalad', name: '田园沙拉', need: { flowerF: 1, herb: 1, tomato: 1 } },
  { id: 'farmerBreakfast', name: '农夫早餐', need: { egg: 1, potato: 1, wheat: 1 } },
  { id: 'fishStew', name: '鲜鱼炖汤', need: { carp: 1, mushroom: 1, tomato: 1 } },
  { id: 'cheesePlate', name: '奶酪拼盘', need: { cheese: 1, grape: 1 } },
  { id: 'minersLunch', name: '矿工便当', need: { eggplant: 1, corn: 1, coal: 1 } },
];
const BUNDLES = [
  {
    id: 'spring_crop', name: '春日作物收集包', icon: '🌸',
    req: { parsnip: 2, potato: 1, cauliflower: 1 },
    reward: { money: 350, seeds: { strawberry: 3 }, msg: '草莓种子×3' },
  },
  {
    id: 'forest_forage', name: '秘林采集收集包', icon: '🌿',
    req: { berry: 2, mushroom: 1, flowerF: 1, herb: 1 },
    reward: { money: 220, fertilizer: 5, msg: '基础肥料×5' },
  },
  {
    id: 'angler', name: '垂钓收集包', icon: '🎣',
    req: { carp: 1, bream: 1, catfish: 1 },
    reward: { money: 500, maxEnergy: 10, msg: '体力上限 +10' },
  },
  {
    id: 'miner', name: '矿洞收集包', icon: '⛏️',
    req: { copperOre: 5, ironOre: 3, coal: 2, quartz: 1 },
    reward: { money: 600, items: { geode: 2 }, msg: '晶球×2' },
  },
  {
    id: 'animal', name: '牧场收集包', icon: '🐮',
    req: { egg: 1, milk: 1, mayonnaise: 1, cheese: 1 },
    reward: { money: 800, hay: 10, msg: '干草×10' },
  },
  {
    id: 'artisan', name: '工坊收集包', icon: '⚙️',
    req: { copperBar: 1, ironBar: 1, refinedQuartz: 1, goldMayo: 1 },
    reward: { money: 1200, maxEnergy: 15, msg: '体力上限 +15' },
  },
];
const PICKAXE_UPGRADES = [
  null,
  { name: '铜镐', money: 400, need: { copperOre: 10, stone: 25 }, cost: 3 },
  { name: '铁镐', money: 900, need: { ironOre: 8, coal: 6 }, cost: 2 },
];
const FESTIVALS = { '春-13': '春季种子集市', '夏-20': '夏夜钓鱼赛', '秋-16': '秋收展览会', '冬-25': '冬星礼物节' };

// 特别的恋爱道具（在皮埃尔杂货铺解锁购买，右键拿在手上送给心仪对象）
const SPECIAL = {
  bouquet: { cn: '花束', emoji: '💐', sell: 0, special: true },
  pendant: { cn: '美人鱼吊坠', emoji: '💗', sell: 0, special: true },
};
const BOUQUET_COST = 800;          // 8 颗心后可买，送出开始交往
const PENDANT_COST = 5000;         // 交往且 10 颗心后可买，送出求婚
const HEART_PT = 25;               // 每颗心的好感点数
const MAX_HEART_PT = 250;          // 普通关系上限：10 颗心
const SPOUSE_HEART_PT = 350;       // 配偶 / 室友上限：14 颗心
const CHILD_NAMES = ['麦麦', '星星', '小满', '糖豆', '阿苗', '团子'];
const PLAYER_LOOK = { skin: '#f0c49a', dress: '#6f9a4a', hair: '#5a3a22' };

/* ============================================================
   鹈鹕镇居民档案 RESIDENTS
   每位都有：身份 t / 性别 g / 是否可结婚 marry / 居所 home / 生日 bday
   外观 skin·dress·hair / 喜好 love·like·dislike
   简介 intro（陌生时）/ 隐藏故事 story（6 心解锁）/ 作息 sched
   分层台词 lines{n 普通, hi 亲密, date 恋人, wed 配偶}
   心动剧情 events[{h 触发心数, id, scene:[{s 说话人, e 表情, t 台词}]}]
   说话人 '你'=农场主，'旁白'=旁白
   ============================================================ */
const RESIDENTS = {
  // ===== 12 位可结婚的恋爱对象（不限性别）=====
  '莉莉': { t: '画家', g: 'f', marry: true, home: 'forest', bday: '冬-23', skin: '#f0c49a', dress: '#7c9a58', hair: '#7a4a22',
    love: ['flowerF', 'herb', 'fieldSalad'], like: ['berry', 'mushroom', 'grape'], dislike: ['boot', 'stone'],
    intro: '住在秘林木屋的画家，靠采集和雕塑过日子，总爱往林子里跑。',
    story: '她曾在大城市的画廊里被人左右画风，最终背起画架逃来乡下。她说，能自由地画一棵歪脖子树，比什么都珍贵。',
    sched: '清晨在林中采风，午后在木屋作画，傍晚偶尔去酒馆喝一杯。',
    lines: { n: ['这片林子的光线最适合写生了。', '你农场的颜色，很适合入画呢。', '走路当心，别踩到我的颜料。'],
      hi: ['有你在，灵感都多了起来。', '改天给你画一幅肖像吧？'],
      date: ['和你在一起的日子，像一幅暖色调的画。', '今晚……要不要来木屋看我的新作？'],
      wed: ['醒来第一眼是你，真好。', '我把工作室搬来农场啦，随时给你画像。'] },
    events: [
      { h: 4, id: 'leah_4', scene: [
        { s: '旁白', t: '你推开莉莉的木屋门，地上散落着撕碎的画稿。' },
        { s: '莉莉', e: 'sad', t: '……啊，是你。别看啦，画得一团糟。' },
        { s: '你', e: 'neutral', t: '我觉得这张歪脖子树挺好的。' },
        { s: '莉莉', e: 'surprise', t: '你是第一个这么说的人。城里那些人，只想要我画他们想要的。' },
        { s: '莉莉', e: 'smile', t: '谢谢你……来，帮我把这些重新挂起来好吗？' } ] },
      { h: 8, id: 'leah_8', scene: [
        { s: '旁白', t: '林间空地上立起一座新雕塑，盖着布。' },
        { s: '莉莉', e: 'blush', t: '我办了场小小的展览……其实只请了你一个人。' },
        { s: '莉莉', e: 'smile', t: '揭幕吧。' },
        { s: '旁白', t: '布落下——是你在农场劳作的身影，被木头温柔地刻了下来。' },
        { s: '莉莉', e: 'blush', t: '我画了很多人，但只想一直刻下你。' } ] },
    ] },
  '艾米丽': { t: '酒馆裁缝', g: 'f', marry: true, home: 'saloon', bday: '夏-11', skin: '#f4cda4', dress: '#c46a9a', hair: '#3a2b3f',
    love: ['quartz', 'flowerF', 'cheesePlate'], like: ['berry', 'herb', 'fieldSalad'], dislike: ['boot'],
    intro: '酒馆的服务员，闲下来就缝衣服、研究水晶，相信万物都有色彩与节律。',
    story: '她做着古怪的梦——梦里水晶会唱歌。别人当笑话听，她却照着梦缝出了一整柜衣裳，每件都对应一种心情。',
    sched: '白天在酒馆招呼客人，深夜在后屋缝纫，遇晴天去广场晒水晶。',
    lines: { n: ['你的气场是暖橙色的，今天运气不错哦~', '我新缝了件衣裳，要不要试试？', '水晶会记住你的心情呢。'],
      hi: ['和你聊天，颜色都鲜亮起来了。', '我梦见你了，梦里你在发光。'],
      date: ['我给你留了角落最好的位子。', '下班后，陪我看星星好吗？'],
      wed: ['早安，我的颜色因你而完整。', '今天也给你缝了点小惊喜~'] },
    events: [
      { h: 4, id: 'emily_4', scene: [
        { s: '旁白', t: '酒馆打烊后，艾米丽对着一柜子衣裳出神。' },
        { s: '艾米丽', e: 'calm', t: '每件衣服都是一个梦。这件……是我没说出口的话。' },
        { s: '你', e: 'neutral', t: '那它想说什么？' },
        { s: '艾米丽', e: 'blush', t: '它想说：谢谢你愿意听一个「怪人」讲她的梦。' } ] },
      { h: 8, id: 'emily_8', scene: [
        { s: '旁白', t: '艾米丽拉你到广场中央，月光下水晶排成一圈。' },
        { s: '艾米丽', e: 'smile', t: '闭上眼，听见了吗？水晶在唱歌。' },
        { s: '你', e: 'surprise', t: '……好像，真的有。' },
        { s: '艾米丽', e: 'blush', t: '它们在唱你的名字。我也是。' } ] },
    ] },
  '阿比盖尔': { t: '冒险者', g: 'f', marry: true, home: 'town', bday: '秋-9', skin: '#f0c49a', dress: '#7a5aa8', hair: '#9a6ac0',
    love: ['quartz', 'geode', 'pumpkin'], like: ['grape', 'eggplant', 'coal'], dislike: ['milk'],
    intro: '皮埃尔的女儿，紫发，背着剑想去矿洞冒险，被爸爸念叨「要继承杂货铺」。',
    story: '她偷偷把零花钱换成了一把剑，练习了三年。她不想守一辈子柜台——她想知道矿洞最深处到底有什么。',
    sched: '上午在杂货铺帮忙，午后溜去矿洞口练剑，雨天在家弹尤克里里。',
    lines: { n: ['我才不要一辈子站柜台！', '矿洞深处据说有发光的怪物，刺激吧？', '你去过矿洞最底层吗？带我一个！'],
      hi: ['下次探险算我一份，说好了！', '你是镇上唯一不觉得我疯的人。'],
      date: ['和你并肩，再深的矿洞我都不怕。', '今晚溜出去看流星，敢不敢？'],
      wed: ['老公/老婆，今天去哪冒险？', '柜台我不守了，我要守着你和这片农场。'] },
    events: [
      { h: 4, id: 'abi_4', scene: [
        { s: '旁白', t: '杂货铺后院，阿比盖尔正对着稻草人挥剑。' },
        { s: '阿比盖尔', e: 'angry', t: '爸爸又说「女孩子家舞刀弄枪像什么样」。哼！' },
        { s: '你', e: 'neutral', t: '我觉得你这一剑挺帅的。' },
        { s: '阿比盖尔', e: 'surprise', t: '真的？！那……那你愿意当我的练剑搭子吗？' } ] },
      { h: 8, id: 'abi_8', scene: [
        { s: '旁白', t: '阿比盖尔把你拽到矿洞口，星光下她忽然安静下来。' },
        { s: '阿比盖尔', e: 'calm', t: '其实我怕的不是怪物，是没人陪我一起怕。' },
        { s: '阿比盖尔', e: 'blush', t: '有你在，我好像……哪里都敢去了。' } ] },
    ] },
  '海莉': { t: '摄影师', g: 'f', marry: true, home: 'town', bday: '夏-25', skin: '#f6d4ad', dress: '#e8b53c', hair: '#e0c14a',
    love: ['strawberry', 'melon', 'flowerF'], like: ['grape', 'blueberry'], dislike: ['stone', 'coal', 'boot'],
    intro: '镇上爱打扮的女孩，手里总举着相机，乍看高傲，其实只是怕被看穿。',
    story: '她用挑剔的妆容当盔甲。镜头后面，她偷偷拍下每个人最松弛的瞬间——那是她羡慕、却学不会的自在。',
    sched: '上午对镜梳妆，午后在镇上各处取景，黄昏追着夕阳拍照。',
    lines: { n: ['哎呀，别站在我镜头里啦……算了，你还挺上镜。', '今天的云，是草莓奶昔色的。', '土?泥巴?离我远点!……开玩笑的。'],
      hi: ['我拍了好多你劳作的照片，别问为什么。', '你身上有阳光晒过的味道，我喜欢。'],
      date: ['今天的主角只有你一个，看镜头~', '我把最好看的那张，压在枕头下了。'],
      wed: ['早安，让我拍下你睡乱的头发。', '我们的相册，又要厚一本了。'] },
    events: [
      { h: 4, id: 'haley_4', scene: [
        { s: '旁白', t: '海莉蹲在泥地里，相机摔在一旁，眼眶发红。' },
        { s: '海莉', e: 'cry', t: '摔坏了……这是我最重要的东西，里面全是照片。' },
        { s: '你', e: 'neutral', t: '别急，零件我帮你找回来。' },
        { s: '海莉', e: 'surprise', t: '你……不嫌我满身泥？谢谢你，真的。' } ] },
      { h: 8, id: 'haley_8', scene: [
        { s: '旁白', t: '海莉把一本相册推到你面前，封面写着「自在的人们」。' },
        { s: '海莉', e: 'blush', t: '翻到最后一页。' },
        { s: '旁白', t: '最后一张，是你回头笑的样子。' },
        { s: '海莉', e: 'blush', t: '我学不会你那种自在……所以想把你留在身边。' } ] },
    ] },
  '玛鲁': { t: '工程师', g: 'f', marry: true, home: 'town', bday: '夏-3', skin: '#caa07a', dress: '#5aa0c4', hair: '#2a2a2a',
    love: ['refinedQuartz', 'quartz', 'geode'], like: ['copperBar', 'ironBar', 'cauliflower'], dislike: ['boot'],
    intro: '白天在诊所当护士，晚上在车间造机器人的理工少女，好奇心爆棚。',
    story: '她想造一个能替人值夜班的机器人，这样爸爸就不用熬夜修东西、妈妈也能多陪陪她。她的发明全是为了「多一点相处的时间」。',
    sched: '白天在诊所协助哈维，傍晚在车间敲敲打打，深夜观星。',
    lines: { n: ['我的新机器人会煎蛋了，就是偶尔会爆炸。', '科学不会骗人，但偶尔会冒烟。', '你农场的水管，要我帮你改良吗？'],
      hi: ['和你讨论问题，比解开方程还开心。', '我把望远镜对准了你家农场，嘘。'],
      date: ['今晚有流星雨，我架好望远镜等你。', '你是我目前为止，最想理解的「课题」。'],
      wed: ['早安，咖啡机我给你升级过了。', '我们的孩子以后一定既会种地又会编程！'] },
    events: [
      { h: 4, id: 'maru_4', scene: [
        { s: '旁白', t: '车间里火花四溅，玛鲁的机器人又冒了烟。' },
        { s: '玛鲁', e: 'sad', t: '失败第 87 次……也许我真的只是在浪费零件。' },
        { s: '你', e: 'neutral', t: '第 87 次，说明你试了 87 次。' },
        { s: '玛鲁', e: 'smile', t: '……你这句话，比任何公式都管用。再来第 88 次！' } ] },
      { h: 8, id: 'maru_8', scene: [
        { s: '旁白', t: '夜空下，玛鲁的小机器人端来两杯热可可。' },
        { s: '玛鲁', e: 'blush', t: '它终于成功了！我给它设的第一个任务，就是照顾你。' },
        { s: '玛鲁', e: 'blush', t: '因为……我想在我不在的时候，也有人替我对你好。' } ] },
    ] },
  '佩妮': { t: '教师', g: 'f', marry: true, home: 'saloon', bday: '秋-2', skin: '#f0c49a', dress: '#c8643c', hair: '#d2742e',
    love: ['parsnip', 'melon', 'fieldSalad'], like: ['wheat', 'tomato', 'flowerF'], dislike: ['boot', 'geode'],
    intro: '在镇上义务教孩子读书的温柔姑娘，和母亲帕姆住在拖车里。',
    story: '她在并不温暖的家里长大，于是拼命想给镇上的孩子一个好童年。她最大的梦想朴素得让人心疼：一个安稳、整洁、有书香的家。',
    sched: '上午在广场教孩子认字，午后整理图书，傍晚照顾醉酒的母亲。',
    lines: { n: ['孩子们今天学会了一首新童谣呢。', '读书能带你去任何地方，哪怕你走不出小镇。', '你也要好好吃饭，别学我妈。'],
      hi: ['有你在，我觉得自己也值得被照顾。', '谢谢你从不嫌弃我那个家。'],
      date: ['等存够钱，我想要一个真正的家……有你在的那种。', '今天孩子们问我为什么笑，我没敢说是因为你。'],
      wed: ['早安，我从没想过家可以这么温暖。', '孩子们都羡慕我有你这样的伴侣呢。'] },
    events: [
      { h: 4, id: 'penny_4', scene: [
        { s: '旁白', t: '拖车外，佩妮正把醉倒的母亲扶回屋，回头时强作镇定。' },
        { s: '佩妮', e: 'sad', t: '让你看笑话了……我家就是这样。' },
        { s: '你', e: 'neutral', t: '你把孩子们照顾得那么好，你值得更好的。' },
        { s: '佩妮', e: 'cry', t: '……这是第一次有人对我说这句话。' } ] },
      { h: 8, id: 'penny_8', scene: [
        { s: '旁白', t: '佩妮拿出一张皱巴巴的画，是孩子们画的「佩妮老师的家」。' },
        { s: '佩妮', e: 'blush', t: '他们把你也画进去了，站在门口。' },
        { s: '佩妮', e: 'blush', t: '我盯着这张画看了一整晚……原来我想要的家，是有你的。' } ] },
    ] },
  '萧恩': { t: '养鸡人', g: 'm', marry: true, home: 'saloon', bday: '春-20', skin: '#f0c49a', dress: '#5a7a8a', hair: '#2a2a2a',
    love: ['egg', 'largeEgg', 'pumpkin'], like: ['cheese', 'fishStew', 'mayonnaise'], dislike: ['flowerF'],
    intro: '白天在牧场养鸡、杂货店搬货，晚上泡在酒馆。话不多，眼神总是疲惫。',
    story: '他被困在一份看不到头的工作和一片灰色的情绪里。是一群鸡，和侄女杰斯，把他一点点从悬崖边拉了回来。他正在学着，重新喜欢早晨。',
    sched: '清晨喂鸡，白天牧场打工，傍晚独自在酒馆角落喝闷酒。',
    lines: { n: ['……有事吗。', '别管我，我就喝一杯。', '那群鸡，是我唯一不嫌烦的东西。'],
      hi: ['你……今天还好吗。我是说，认真问的。', '谢谢你没把我当怪人。'],
      date: ['和你在一起的时候，早晨好像没那么难熬了。', '我在试着……变好。为了你，也为了我自己。'],
      wed: ['早安。能醒来看见你，是我以前不敢想的事。', '走，去看看咱们的鸡。它们也想你了。'] },
    events: [
      { h: 4, id: 'shane_4', scene: [
        { s: '旁白', t: '悬崖边，萧恩独自坐着，脚边是几个空酒罐。' },
        { s: '萧恩', e: 'sad', t: '你来干嘛。这种破日子，过一天算一天罢了。' },
        { s: '你', e: 'neutral', t: '那就让我陪你过这一天。明天的，明天再说。' },
        { s: '萧恩', e: 'surprise', t: '……你这人，真奇怪。' },
        { s: '萧恩', e: 'calm', t: '……不过，谢了。坐会儿吧。' } ] },
      { h: 8, id: 'shane_8', scene: [
        { s: '旁白', t: '牧场鸡舍前，萧恩抱着一只蓝色羽毛的小鸡，眼里有了光。' },
        { s: '萧恩', e: 'smile', t: '我给它取名叫「查理」。我决定，要好好活着，看它长大。' },
        { s: '萧恩', e: 'blush', t: '这个决定里……也有你的一份。是你让我想起，早晨可以是期待。' } ] },
    ] },
  '阿历克斯': { t: '运动员', g: 'm', marry: true, home: 'town', bday: '夏-13', skin: '#e0ad83', dress: '#3a6a8a', hair: '#caa05a',
    love: ['farmerBreakfast', 'largeEgg', 'cheese'], like: ['egg', 'milk', 'corn'], dislike: ['herb', 'mushroom'],
    intro: '镇上的阳光运动员，张口闭口都是格里德球，梦想成为职业球星。',
    story: '他用肌肉和大嗓门掩盖一个事实：他读书很吃力，也害怕除了运动一无所长。他其实最想被人看见的，是努力，而不是分数。',
    sched: '清晨在广场晨练，午后练球，傍晚陪爷爷奶奶散步。',
    lines: { n: ['看我这记扣球！呃，球呢？', '总有一天我要打职业联赛！', '锻炼身体，种地也得有好体格嘛。'],
      hi: ['和你聊天，比赢球还带劲。', '其实……我没那么自信，别告诉别人。'],
      date: ['今天的训练为你加练了一组！', '你是我唯一想在终点线看到的人。'],
      wed: ['早安！陪我跑两圈再吃早饭？', '有你当啦啦队，我感觉能赢下全世界。'] },
    events: [
      { h: 4, id: 'alex_4', scene: [
        { s: '旁白', t: '广场长椅上，阿历克斯盯着一本翻烂的书发愁。' },
        { s: '阿历克斯', e: 'sad', t: '这些字……我看半天也记不住。别笑我。' },
        { s: '你', e: 'neutral', t: '不笑。要不要我陪你一起念？' },
        { s: '阿历克斯', e: 'surprise', t: '你愿意？……以前从没人问过我需不需要帮忙。' } ] },
      { h: 8, id: 'alex_8', scene: [
        { s: '旁白', t: '阿历克斯举着一张及格的考卷冲过来，像赢了冠军。' },
        { s: '阿历克斯', e: 'smile', t: '我过了！靠的不是肌肉，是……被你看见的那股劲。' },
        { s: '阿历克斯', e: 'blush', t: '以后我努力的样子，能一直让你看着吗？' } ] },
    ] },
  '艾里欧特': { t: '作家', g: 'm', marry: true, home: 'beach', bday: '秋-5', skin: '#f0c49a', dress: '#7a4a4a', hair: '#9a6a3a',
    love: ['squid', 'puffish', 'grape'], like: ['bream', 'catfish', 'cheesePlate'], dislike: ['boot'],
    intro: '住在海滩小屋的长发作家，靠潮声和咸风写一本永远写不完的小说。',
    story: '他卖掉了城里的一切，赌上全部积蓄租下这间漏风的海边小屋，只为写一本「真正属于自己」的书。他怕的不是穷，是写出来无人问津。',
    sched: '清晨听浪写作，午后在镇上买墨水，黄昏在海边踱步构思。',
    lines: { n: ['听，海浪是最古老的韵脚。', '我的小说写到第七章卡住了……', '咸咸的海风，是缪斯的味道。'],
      hi: ['你来访的日子，文思格外顺畅。', '我想把你写进我的故事里，可以吗？'],
      date: ['为你写的那一章，是全书最温柔的部分。', '陪我在退潮的沙滩上走一段吧。'],
      wed: ['早安，我的灵感，我的归宿。', '新书扉页我写了：献给把我从孤独里捞起来的人。'] },
    events: [
      { h: 4, id: 'elliott_4', scene: [
        { s: '旁白', t: '海滩小屋里，艾里欧特把一沓退稿信塞进抽屉。' },
        { s: '艾里欧特', e: 'sad', t: '又被退了。也许我只是个自我感动的笨蛋。' },
        { s: '你', e: 'neutral', t: '上次你念给我听的那段，我记到现在。' },
        { s: '艾里欧特', e: 'surprise', t: '你记得？……那或许，我的字真的抵达过谁。' } ] },
      { h: 8, id: 'elliott_8', scene: [
        { s: '旁白', t: '黄昏的海滩，艾里欧特借着晚霞，为你朗读新写的篇章。' },
        { s: '艾里欧特', e: 'calm', t: '「她走来时，连退潮都为她停了一拍。」' },
        { s: '艾里欧特', e: 'blush', t: '这一段……写的是你。我终于写出了想写的东西。' } ] },
    ] },
  '哈维': { t: '医生', g: 'm', marry: true, home: 'town', bday: '冬-14', skin: '#e0b48a', dress: '#d8d8e0', hair: '#3a2a1a',
    love: ['fieldSalad', 'minersLunch', 'cheesePlate'], like: ['milk', 'herb', 'berry'], dislike: ['squid'],
    intro: '镇上诊所的医生，温和、操心，总叮嘱大家多喝水早点睡。',
    story: '他怕高、怕针、怕自己救不了人——一个浑身都是恐惧的医生。可每当有人推门求诊，他的手就稳如磐石。他守护别人，胜过守护自己。',
    sched: '全天在诊所候诊，午休听旧唱片，深夜还在核对病历。',
    lines: { n: ['今天量血压了吗？要规律作息哦。', '种地辛苦，腰要当心。', '别熬夜，我说真的。'],
      hi: ['看到你健康的样子，我就放心了。', '其实，我也需要有人提醒我休息……'],
      date: ['今晚的复诊，主治医生想多陪你一会儿。', '你是我唯一治不好的「心跳过速」。'],
      wed: ['早安，今天也请好好爱惜身体——也爱我。', '听诊器里，最好听的还是你的心跳。'] },
    events: [
      { h: 4, id: 'harvey_4', scene: [
        { s: '旁白', t: '诊所屋顶，哈维扶着栏杆，脸色发白。' },
        { s: '哈维', e: 'sad', t: '风向标坏了……我得修，可我怕高，怕得发抖。' },
        { s: '你', e: 'neutral', t: '我扶着你，慢慢来。' },
        { s: '哈维', e: 'surprise', t: '……奇怪，有你在旁边，腿好像没那么软了。' } ] },
      { h: 8, id: 'harvey_8', scene: [
        { s: '旁白', t: '哈维罕见地关了诊所的灯，只留一盏暖黄。' },
        { s: '哈维', e: 'blush', t: '我替全镇人量过心跳，却第一次……被自己的吓到。' },
        { s: '哈维', e: 'blush', t: '一靠近你，它就乱跳。这病，我不想治好。' } ] },
    ] },
  '山姆': { t: '乐队少年', g: 'm', marry: true, home: 'town', bday: '夏-17', skin: '#f0c49a', dress: '#e0533c', hair: '#e0c14a',
    love: ['pumpkin', 'cheese', 'farmerBreakfast'], like: ['egg', 'corn', 'fieldSalad'], dislike: ['mushroom', 'herb'],
    intro: '抱着吉他、踩着滑板的金发少年，组了支没什么名气的乐队。',
    story: '爸爸常年在外，他把「家里的男子汉」扛在肩上：照顾年幼的弟弟、安慰担忧的妈妈。音乐是他唯一能放声喊出心事的地方。',
    sched: '上午练吉他，午后和乐队排练，傍晚陪弟弟文森特玩。',
    lines: { n: ['听听我新写的副歌！哒哒——', '滑板新动作，差点摔进河里，哈哈！', '我弟今天又把我吵醒了。'],
      hi: ['这首歌的灵感，是你给的哦。', '你来看我们演出好不好？就差你了。'],
      date: ['下一张专辑，主打歌想用你的名字。', '台下有你，破音我都不怕。'],
      wed: ['早安！给你弹首晨间限定的歌。', '我们家以后，永远不缺音乐和笑声。'] },
    events: [
      { h: 4, id: 'sam_4', scene: [
        { s: '旁白', t: '车库里，山姆对着没拉满的观众席（其实只有空椅子）叹气。' },
        { s: '山姆', e: 'sad', t: '又没人来看排练。也许我们的歌，真的没人听。' },
        { s: '你', e: 'neutral', t: '我来了。给我唱一首？' },
        { s: '山姆', e: 'smile', t: '哈！那这场专属演出，献给我唯一的观众！' } ] },
      { h: 8, id: 'sam_8', scene: [
        { s: '旁白', t: '山姆紧张地把耳机塞到你手里，是一首还没发布的歌。' },
        { s: '山姆', e: 'blush', t: '歌名叫……《农场来的那个人》。' },
        { s: '山姆', e: 'blush', t: '我写歌从不卡壳，可写到你，每个字都想反复修改到最好。' } ] },
    ] },
  '塞巴斯蒂安': { t: '程序员', g: 'm', marry: true, home: 'netcafe', bday: '冬-10', skin: '#e8d0c0', dress: '#46506e', hair: '#1a1a1a',
    love: ['quartz', 'geode', 'refinedQuartz'], like: ['coal', 'eel', 'catfish'], dislike: ['flowerF', 'cheese'],
    intro: '泡在网咖角落写代码的自由程序员，喜欢摩托、雨天和谁都不打扰的安静。',
    story: '他觉得自己是家里「多出来」的那个——继父和妹妹是完整的一家，他像住在地下室的房客。他想攒钱买辆摩托，去一个没人认识他、可以重新开始的城市。',
    sched: '昼伏夜出，深夜在网咖写代码，雨天在屋檐下抽烟发呆。',
    lines: { n: ['……别站太近，我在编译。', '雨天最好，没人会来烦我。', '哦，是你啊。坐吧，随意。'],
      hi: ['你是少数我不介意被打扰的人。', '改天……带你去兜风？我有辆摩托。'],
      date: ['抓紧我，发动机要轰鸣了。', '和你在一起，我好像没那么想逃走了。'],
      wed: ['早……几点了？算了，有你在哪几点都行。', '我不走了。我的「重新开始」，原来就在这。'] },
    events: [
      { h: 4, id: 'seb_4', scene: [
        { s: '旁白', t: '网咖后巷，塞巴斯蒂安盯着手机里的城市夜景图。' },
        { s: '塞巴斯蒂安', e: 'sad', t: '总有一天我要离开这。这里没我的位置。' },
        { s: '你', e: 'neutral', t: '在我看来，这里有你才热闹。' },
        { s: '塞巴斯蒂安', e: 'surprise', t: '……你别乱说。会让我舍不得走的。' } ] },
      { h: 8, id: 'seb_8', scene: [
        { s: '旁白', t: '雨夜，塞巴斯蒂安发动摩托，回头朝你伸出手。' },
        { s: '塞巴斯蒂安', e: 'calm', t: '上来。带你去看看我一直想逃去的地方。' },
        { s: '塞巴斯蒂安', e: 'blush', t: '……不过开到半路我发现，我想去的地方，是有你的地方。' } ] },
    ] },

  // ===== 非婚配的镇民（聊天、送礼、隐藏故事）=====
  '邮差 阿吉': { t: '邮差', g: 'm', home: 'farm', bday: '春-3', giftBack: true, skin: '#e6b58a', dress: '#3a6a8a', hair: '#4a3322',
    love: ['grape', 'fieldSalad'], like: ['berry', 'parsnip', 'wheat'],
    intro: '每天穿梭小镇送信的邮差，消息最灵通的人。',
    story: '他记得每一封信的去向，也记得每一个收信人脸上的表情。他说，送信就是送牵挂。',
    sched: '清晨开始挨家送信，午后在你农场歇脚，傍晚回镇上分拣。',
    lines: { n: ['今天有你的信哦~', '农场打理得不错嘛！', '镇上新开了家网咖，去看看？'], hi: ['有你在，这条邮路也有趣多了。'] } },
  '老约翰': { t: '长者', g: 'm', home: 'town', bday: '冬-22', skin: '#e6b58a', dress: '#6f7a55', hair: '#9a9a9a',
    love: ['catfish', 'corn'], like: ['potato', 'pumpkin', 'carp'],
    intro: '坐在镇口的老人，爱讲「想当年」的故事。',
    story: '他年轻时也曾想离开小镇闯荡，最终留下来守着这片土地。他不后悔，只是偶尔望着远方出神。',
    sched: '上午在镇口晒太阳，午后下棋，傍晚早早回家。',
    lines: { n: ['酒馆的热饭能回满体力，就是得花点钱。', '东南那口池塘鱼不少，记得带上耐心。', '年轻人，种地要趁早。'], hi: ['你让我想起年轻时的自己，好样的。'] } },
  '小薇': { t: '镇上的孩子', g: 'f', kid: true, home: 'town', bday: '春-12', skin: '#f4cda4', dress: '#e0a0c0', hair: '#6b3f24',
    love: ['flowerF', 'blueberry'], like: ['berry', 'strawberry'],
    intro: '镇上活泼的小女孩，最爱野花和亮晶晶的东西。',
    story: '她把每一颗在喷泉里捞到的玻璃珠都当成宝石，藏在小铁盒里。',
    sched: '上午跟佩妮老师认字，午后在广场追蝴蝶。',
    lines: { n: ['喷泉里好像有亮晶晶的东西！', '姐姐能陪我玩吗？', '我最喜欢野花啦~'] } },
  '铁匠 克林特': { t: '铁匠', g: 'm', home: 'town', bday: '冬-26', skin: '#e0ad83', dress: '#6f6f7a', hair: '#4a3322',
    love: ['geode', 'quartz'], like: ['copperOre', 'ironOre', 'coal'],
    intro: '镇上的铁匠，能帮你升级工具，可在艾米丽面前总是笨嘴拙舌。',
    story: '他暗恋艾米丽很多年，每次想表白都被自己「下次一定」的怯懦打败。他打得了最硬的铁，却开不了口。',
    sched: '全天守在铁匠铺，傍晚偷偷绕去酒馆只为看艾米丽一眼。',
    lines: { n: ['矿洞里的石头够硬，带好镐子。', '攒够矿石和金币，我能帮你升级镐子。', '铁镐敲矿更省力。'], hi: ['你说……我该怎么跟艾米丽开口？算了，下次吧。'] } },
  '牧场主 玛妮': { t: '牧场主', g: 'f', home: 'town', bday: '秋-18', skin: '#efbd8e', dress: '#b86a6a', hair: '#7a4a2a',
    love: ['largeEgg', 'largeMilk'], like: ['egg', 'milk', 'corn'],
    intro: '经营牧场的开朗女人，把每只动物都当家人。',
    story: '她独自拉扯着侄女杰斯和外甥萧恩，把牧场的烟火气一肩扛起，从不喊累。',
    sched: '清晨喂遍牲口，白天看店卖动物，傍晚给孩子们做饭。',
    lines: { n: ['动物每天都要吃干草，也喜欢被摸摸头。', '鸡长大后会下蛋，牛长大后会产奶。', '想添动物就来牧场看看吧。'], hi: ['你对动物这么上心，玛妮我没看错人！'] } },
  '矿工 老莫': { t: '矿工', g: 'm', home: 'mine', bday: '冬-8', skin: '#d6a87c', dress: '#7a6a4a', hair: '#6a4a2a',
    love: ['geode', 'quartz', 'coal'], like: ['copperOre', 'ironOre', 'stone'],
    intro: '在矿洞里待了大半辈子的老矿工，熟悉每一条矿脉。',
    story: '他曾在塌方里失去过工友，从此再不让任何新人独自下矿。他的唠叨，是另一种守护。',
    sched: '几乎住在矿洞，只在补给耗尽时上来一趟。',
    lines: { n: ['越往里走矿脉越多，不过这里先练练手就好。', '敲矿会消耗体力，别熬到太晚。', '晶球可是好东西，能卖不少钱。'], hi: ['有你做伴，这矿洞都没那么阴冷了。'] } },
  '酒保 格斯': { t: '酒保', g: 'm', home: 'saloon', bday: '夏-8', skin: '#e8b88a', dress: '#7a4a4a', hair: '#3a2a1a',
    love: ['cheesePlate', 'fishStew'], like: ['cheese', 'goldCheese', 'mayonnaise', 'fieldSalad'],
    intro: '星之谷酒馆的老板，热饭管饱，听得了所有人的烦心事。',
    story: '他把酒馆当成全镇的客厅，记得每个常客的口味，也替每个醉汉留过过夜的沙发。',
    sched: '全天守在吧台，深夜替最后一位客人留灯。',
    lines: { n: ['想吃点什么？热饭管饱！', '面朝吧台按空格就能点单哦。', '今天的炖菜很不错。'], hi: ['你是这儿的常客啦，给你留了好位子。'] } },
  '帕姆': { t: '老司机', g: 'f', home: 'saloon', bday: '春-18', skin: '#e6b58a', dress: '#8a6f55', hair: '#9a7a4a',
    love: ['fishStew', 'minersLunch'], like: ['corn', 'wheat'], dislike: ['flowerF'],
    intro: '佩妮的母亲，爱喝两杯的前公交司机，嗓门大、心其实软。',
    story: '失业后她躲进酒杯里，却也偷偷为女儿佩妮的未来攒着每一枚硬币——虽然她永远嘴硬不承认。',
    sched: '白天在拖车补觉，傍晚雷打不动泡在酒馆。',
    lines: { n: ['嗝……再来一杯！', '这酒……不错……', '我闺女佩妮，是镇上最好的姑娘。'] } },
  '网管 阿强': { t: '网咖店长', g: 'm', home: 'netcafe', bday: '秋-24', skin: '#e8b88a', dress: '#3a4a6a', hair: '#1a1a1a',
    love: ['cheesePlate', 'minersLunch'], like: ['fieldSalad', 'corn'],
    intro: '像素网咖的店长，通宵套餐永远最划算。',
    story: '他用打工攒的第一桶金盘下这家网咖，只为给镇上没处去的年轻人一个不被赶走的角落。',
    sched: '昼夜颠倒守着网咖，凌晨给熬夜的客人煮泡面。',
    lines: { n: ['欢迎光临像素网咖~', '随便找台机器，面朝电脑按空格就能玩。', '通宵套餐最划算啦！'], hi: ['你来，店里都热闹三分。'] } },
  '皮埃尔': { t: '杂货商', g: 'm', home: 'town', bday: '春-26', skin: '#e6b58a', dress: '#3a7a5a', hair: '#5a3a2a',
    love: ['strawberry', 'cauliflower'], like: ['parsnip', 'potato', 'melon'],
    intro: '杂货铺老板，阿比盖尔的爸爸，精打细算又顾家。',
    story: '他嘴上念叨着生意经，账本最后一页却记着女儿阿比盖尔每年想要的生日礼物，一个都没落下。',
    sched: '全天看店，午休偷偷盘账，傍晚陪卡洛琳散步。',
    lines: { n: ['新到的种子，要不要看看？', '支持本地小店哦~', '阿比盖尔那孩子……唉，随她吧。'], hi: ['你是我的优质客户，也是好邻居。'] } },
  '卡洛琳': { t: '主妇', g: 'f', home: 'town', bday: '冬-7', skin: '#f0c49a', dress: '#5a9a8a', hair: '#3a7a6a',
    love: ['flowerF', 'fieldSalad'], like: ['berry', 'herb', 'tomato'],
    intro: '皮埃尔的妻子，阿比盖尔的母亲，爱练瑜伽、泡花草茶。',
    story: '她有一间无人知晓的小温室，在那里独处时，她偶尔会想起年轻时没走的那条路。',
    sched: '清晨练瑜伽，午后打理温室花草，傍晚做家务。',
    lines: { n: ['喝杯花草茶吗？', '我家阿比盖尔，其实很善良的。', '温室里的花又开了。'], hi: ['谢谢你照看阿比盖尔，那孩子很黏你。'] } },
  '罗宾': { t: '木匠', g: 'f', home: 'town', bday: '秋-21', skin: '#efbd8e', dress: '#9a6a3a', hair: '#c8643c',
    love: ['ironBar', 'copperBar'], like: ['acorn', 'quartz', 'refinedQuartz'],
    intro: '镇上的木匠，玛鲁的母亲，能给你盖房子、扩建小屋。',
    story: '她最自豪的作品不是任何一栋大房子，而是亲手为女儿玛鲁打的那张小书桌——女儿的发明，都是从那张桌子上飞出去的。',
    sched: '白天在工坊锯木打钉，午后接活看图纸，傍晚回家。',
    lines: { n: ['想扩建房子，尽管来找我。', '好木料可遇不可求啊。', '玛鲁那些机器，吵是吵了点，我喜欢。'], hi: ['给你家添置点家具？算我送的。'] } },
  '镇长': { t: '镇长', g: 'm', home: 'town', bday: '春-7', skin: '#e6b58a', dress: '#7a5a3a', hair: '#bcbcbc',
    love: ['cauliflower', 'pumpkin'], like: ['parsnip', 'corn', 'wheat'],
    intro: '鹈鹕镇的老镇长，操心着小镇的大小事和每年的节日。',
    story: '他把小镇的体面看得比什么都重，独自珍藏着一些「镇长不该有」的小秘密，比如对玛妮说不出口的心意。',
    sched: '全天在镇上巡视，节日前夜忙到很晚布置广场。',
    lines: { n: ['欢迎来到鹈鹕镇！', '社区中心若能修复，就是小镇之幸。', '节日那天，可别忘了来广场。'], hi: ['有你这样的新农场主，小镇有福了。'] } },
  '莱纳斯': { t: '林中隐者', g: 'm', home: 'forest', bday: '冬-3', skin: '#d8b48a', dress: '#5a6a4a', hair: '#8a8a8a',
    love: ['mushroom', 'herb', 'berry'], like: ['acorn', 'flowerF', 'fieldSalad'],
    intro: '住在林边帐篷里的流浪老人，靠采集和垂钓为生，眼神安宁。',
    story: '镇上有人怕他、躲他，他却毫不在意。他说，他选择了这样的生活——不被高墙和账单困住，与森林为邻。这份豁达，比任何房子都坚固。',
    sched: '清晨在林间觅食，午后垂钓，入夜守着小小的篝火。',
    lines: { n: ['森林会照顾愿意尊重它的人。', '我不需要太多东西，就很富足了。', '谢谢你不躲着我。'], hi: ['你看人，看的是心，不是住处。这很难得。'] },
    events: [
      { h: 6, id: 'linus_6', scene: [
        { s: '旁白', t: '莱纳斯的帐篷被夜里的大风掀翻了，你赶来帮他收拾。' },
        { s: '你', e: 'neutral', t: '要不要……搬去镇上住？会暖和些。' },
        { s: '莱纳斯', e: 'calm', t: '谢谢你。但我留在这里，不是因为走投无路。' },
        { s: '莱纳斯', e: 'smile', t: '是我自己选的。没有账单、没有高墙，星星就是屋顶。' },
        { s: '莱纳斯', e: 'calm', t: '人们怕我活得「不体面」，可我从没像现在这样自由。' },
        { s: '旁白', t: '风停了。你忽然觉得，这顶小帐篷里，住着镇上最富足的人。' } ] },
    ] },
  '威利': { t: '渔夫', g: 'm', home: 'beach', bday: '夏-24', skin: '#d6a87c', dress: '#3a6a6a', hair: '#8a8a8a',
    love: ['puffish', 'squid', 'catfish'], like: ['carp', 'bream', 'eel'],
    intro: '海滩渔具店的老渔夫，一口烟斗，满肚子大海的故事。',
    story: '他出过海、翻过船，对大海又敬又爱。如今他守着小小的渔具店，把毕生的钓技，留给愿意听的年轻人。',
    sched: '清晨出海打鱼，午后在码头补网，傍晚在店里修渔具。',
    lines: { n: ['大海什么都肯给，就看你有没有耐心。', '海滩的鱼，可比河里的有劲。', '来根鱼竿？我这手艺还在。'], hi: ['你是块当渔夫的料，孩子。'] } },
  '杰斯': { t: '牧场的孩子', g: 'f', kid: true, home: 'town', bday: '夏-4', skin: '#f4cda4', dress: '#c0a0e0', hair: '#3a2b1f',
    love: ['flowerF', 'strawberry'], like: ['berry', 'milk'],
    intro: '玛妮的外甥女，萧恩的小侄女，安静又乖巧的小女孩。',
    story: '她和好朋友文森特约定，长大后要一起去看海。她偷偷觉得，萧恩舅舅最近笑得多了。',
    sched: '上午跟佩妮老师上课，午后和文森特在广场玩。',
    lines: { n: ['萧恩舅舅最近会笑了呢。', '我和文森特要一起去看海！', '玛妮姨姨做的饭最好吃。'] } },
  '文森特': { t: '乐队少年的弟弟', g: 'm', kid: true, home: 'town', bday: '春-10', skin: '#f0c49a', dress: '#6aa0d0', hair: '#e0c14a',
    love: ['acorn', 'berry'], like: ['flowerF', 'strawberry'],
    intro: '山姆的弟弟，活泼好动，最爱抓虫子和等爸爸的来信。',
    story: '他把爸爸寄来的每一封信都压在枕头下，数着哪天能再见到爸爸。哥哥山姆，是他眼里第二厉害的人。',
    sched: '上午上课，午后满镇子追虫子，傍晚等邮差送信。',
    lines: { n: ['我抓到一只好大的甲虫！', '哥哥的乐队超酷的！', '爸爸什么时候回来呀……'] } },

  // ===== 隐藏角色：影子怪人 科布斯（可成为室友）=====
  '科布斯': { t: '影子怪人', g: 'x', home: 'mine', roommateOnly: true, skin: '#3a3550', dress: '#2a2640', hair: '#6a5a8a',
    love: ['geode', 'quartz', 'refinedQuartz'], like: ['coal', 'stone'], dislike: ['flowerF'],
    intro: '矿洞深处怕光的影子怪人，说着古怪的语言，其实善良又孤独。',
    story: '它是族群里最后一个还愿意和「阳光生物」打交道的影子。它收集亮晶晶的矿石，却最想要一样东西——一个不害怕它的朋友。',
    sched: '终日待在矿洞最深处的阴影里，怕见阳光。',
    lines: { n: ['……（它警惕地打量你）唔，亮晶晶的，你有吗？', '影子也会孤独，你信吗。', '别把我的事告诉镇上的人……'],
      hi: ['你是第一个不举着火把冲我喊的人。', '如果……我是说如果，我能住进你的农场吗？'],
      wed: ['（科布斯成了你的室友）阴凉的角落，我很满足。', '我帮你看着夜里的农场，你尽管睡。'] },
    events: [
      { h: 2, id: 'krobus_2', scene: [
        { s: '旁白', t: '矿洞最深的阴影里，一双发光的眼睛怯生生地望着你。' },
        { s: '科布斯', e: 'sad', t: '……别、别用火把照我！我不咬人……' },
        { s: '你', e: 'neutral', t: '我只是路过。你收集这些矿石做什么？' },
        { s: '科布斯', e: 'calm', t: '亮晶晶的，能照亮一点点黑。像……朋友。' },
        { s: '科布斯', e: 'smile', t: '你不怕我。要不要……交换亮晶晶的东西？' } ] },
    ] },
};

// 由居民档案自动生成生日表（日历与生日提醒共用）
const BIRTHDAYS = {};
for (const nm in RESIDENTS) if (RESIDENTS[nm].bday) BIRTHDAYS[RESIDENTS[nm].bday] = nm;
function residentTastes(name) { const r = RESIDENTS[name]; return r ? { love: r.love || [], like: r.like || [], dislike: r.dislike || [] } : { love: [], like: [], dislike: [] }; }

// 用居民档案造一个可走动的 NPC 实例；opts 覆盖位置 / 巡逻路线 / 特殊标记
function mkNpc(name, opts = {}) {
  const r = RESIDENTS[name] || {};
  const base = {
    name, x: 0, y: 0, dir: 'down', anim: 0, moving: false, pause: 0, giftDay: 0,
    gift: !!r.giftBack,
    skin: r.skin || '#f0c49a', dress: r.dress || '#7bb0c4', hair: r.hair || '#4a3322', wi: 0,
    lines: (r.lines && r.lines.n) ? r.lines.n.slice() : ['你好呀。'],
    kid: !!r.kid,
  };
  return Object.assign(base, opts);
}

// 工具
const TOOLS = [
  { id: 'hoe',    key: '1', ico: '⛏️', name: '锄头', sub: '翻地', cost: 2 },
  { id: 'seed',   key: '2', ico: '🌰', name: '种子', sub: '播种', cost: 1 },
  { id: 'can',    key: '3', ico: '💧', name: '喷壶', sub: '浇水', cost: 1 },
  { id: 'scythe', key: '4', ico: '🌾', name: '镰刀', sub: '收获', cost: 0 },
  { id: 'shovel', key: '5', ico: '🧹', name: '铲子', sub: '清理', cost: 1 },
  { id: 'fert',   key: '6', ico: '✨', name: '肥料', sub: '提质', cost: 1 },
  { id: 'pickaxe', key: '7', ico: '⛏️', name: '镐子', sub: '采矿', cost: 4 },
  { id: 'layout', key: '8', ico: '🧱', name: '布局', sub: '装饰', cost: 0 },
  { id: 'map', key: '9', ico: '🗺️', name: '大地图', sub: '全域', cost: 0 },
];

const LAYOUT_ITEMS = [
  { id: 'path', name: '石板路', ico: '▣', ground: 'path' },
  { id: 'flower', name: '花丛', ico: '🌷', obj: { type: 'flower' }, solid: false },
  { id: 'planter', name: '花盆', ico: '🪴', obj: { type: 'planter' }, solid: true },
  { id: 'fence', name: '篱笆', ico: '▥', obj: { type: 'fence' }, solid: true },
  { id: 'lamp', name: '路灯', ico: '✦', obj: { type: 'lamp' }, solid: true },
  { id: 'bench', name: '长椅', ico: '▰', obj: { type: 'bench' }, solid: true },
  { id: 'scarecrow', name: '稻草人', ico: '♟', obj: { type: 'scarecrow' }, solid: true },
  { id: 'erase', name: '橡皮擦', ico: '⌫', erase: true },
];
let layoutIndex = 0;

// 可选 PNG 贴图（null = 程序化绘制）。详见 assets/README.txt
const ASSETS = { grass: null, soil: null, character: null };
const IMG = {};
for (const k in ASSETS) if (ASSETS[k]) { const im = new Image(); im.onload = () => (im.ok = true); im.src = ASSETS[k]; IMG[k] = im; }

// ---------- 区域配置 ----------
const AREA_META = {
  farm:    { cn: '我 的 农 场', build: buildFarm },
  home:    { cn: '温 馨 小 屋', build: buildHome },
  forest:  { cn: '秘 林',       build: buildForest },
  town:    { cn: '鹈 鹕 镇',     build: buildTown },
  mine:    { cn: '旧 矿 洞',     build: buildMine },
  saloon:  { cn: '星 之 谷 酒 馆', build: buildSaloon },
  netcafe: { cn: '像 素 网 咖',  build: buildNetcafe },
  beach:   { cn: '鹈 鹕 海 滩',  build: buildBeach },
  busstop: { cn: '巴 士 站',     build: buildBusStop },
  desert:  { cn: '卡 利 科 沙 漠', build: buildDesert },
  hotspring:{ cn: '山 间 温 泉',  build: buildHotSpring },
  mountain:{ cn: '星 落 山 顶',   build: buildMountain },
  island:  { cn: '姜 香 岛',      build: buildIsland },
  deepforest:{ cn: '秘 林 深 处', build: buildDeepForest },
};

const WORLD_MAP_NODES = {
  home:       { x: 95,  y: 120, label: '小屋', icon: '🏠', color: '#d9b77e' },
  farm:       { x: 95,  y: 190, label: '农场', icon: '🌾', color: '#7fb85d' },
  forest:     { x: 210, y: 190, label: '秘林', icon: '🌲', color: '#4f934c' },
  deepforest: { x: 330, y: 190, label: '秘林深处', icon: '✦', color: '#356b45' },
  town:       { x: 210, y: 285, label: '鹈鹕镇', icon: '🏘️', color: '#c2ac8c' },
  mine:       { x: 310, y: 282, label: '旧矿洞', icon: '⛏️', color: '#5e5a62' },
  saloon:     { x: 145, y: 330, label: '酒馆', icon: '🍺', color: '#b07a4a' },
  netcafe:    { x: 265, y: 335, label: '网咖', icon: '🎮', color: '#46506e' },
  beach:      { x: 360, y: 325, label: '海滩', icon: '🏖️', color: '#e6d099' },
  island:     { x: 430, y: 365, label: '姜香岛', icon: '🏝️', color: '#5aa865' },
  busstop:    { x: 90,  y: 285, label: '巴士站', icon: '🚌', color: '#cf9b2f' },
  desert:     { x: 70,  y: 370, label: '沙漠', icon: '🌵', color: '#d4a957' },
  hotspring:  { x: 175, y: 68,  label: '温泉', icon: '♨️', color: '#79c8c0' },
  mountain:   { x: 300, y: 72,  label: '山顶', icon: '🔭', color: '#87979a' },
};
const WORLD_MAP_LINKS = [
  ['home', 'farm'], ['farm', 'forest'], ['forest', 'deepforest'], ['farm', 'town'],
  ['town', 'mine'], ['town', 'saloon'], ['town', 'netcafe'], ['town', 'beach'],
  ['beach', 'island'], ['town', 'busstop'], ['busstop', 'desert'],
  ['busstop', 'hotspring'], ['busstop', 'mountain'], ['hotspring', 'mountain'],
];

// ---------- 状态 ----------
const S = {
  money: 500, energy: 100, maxEnergy: 100,
  day: 1, seasonIdx: 0, time: DAY_START,
  inventory: {}, shipping: {}, seeds: { parsnip: 5 }, fertilizer: 0, hay: 5,
  weather: 'sunny', rainTomorrow: false,
  tool: 'hoe', seed: 'parsnip',
  quest: null,                         // 镇上布告栏的每日委托
  pickaxeLevel: 0, animals: [], animalSeq: 0,
  bundles: {},
  heldItem: null, friendship: {}, giftedToday: {}, mail: [], lastMailDay: 0, lastMailSeasonIdx: -1,
  // 社交 / 恋爱 / 婚姻
  relationships: {},        // 名字 -> { dating, spouse, roommate }
  spouse: null, roommate: null, children: [], seenEvents: {},
  weddingPending: null, weddingDay: 0, krobusFound: false, lastFamilyDay: 0,
  areaLoot: {},
};
const MEAL_COST = 60;                  // 酒馆一顿热饭的价格（回满体力）
const player = { area: 'farm', x: 4.5 * TILE, y: 8 * TILE, dir: 'down', anim: 0, moving: false };
const cam = { x: 0, y: 0 };
const world = {};
const keys = {};
let warpLock = 0, flash = 0;
let fishing = null;   // { phase:'cast'|'bite', t, biteAt, window, cx, cy }
let minimapOpen = false;
let launchOpen = true;

const particles = [], floats = [], fireflies = [], raindrops = [];

const els = {};
['season-ico','season-name','day-num','weather-ico','clock','coin','energy-fill','energy-num',
 'inventory','hotbar','toast','field-caption','area-banner','shop-mask','shop-grid','shop-coin',
 'shipping-box','mail-mask','mail-list','calendar-list','ranch-mask','ranch-grid','ranch-coin',
 'bundle-mask','bundle-list','cook-mask','cook-grid',
 'social-mask','social-list','social-summary','scene-mask','scene-portrait','scene-name','scene-text','scene-hint',
 'help-mask','fade-sleep','sleep-title','sleep-report'].forEach(id => els[id] = document.getElementById(id));

const canvas = document.getElementById('farm');
const g = canvas.getContext('2d');

function season() { return SEASONS[S.seasonIdx]; }
function area() { return world[player.area]; }
function hash(c, r) { return ((c * 73856093) ^ (r * 19349663) ^ ((c + 3) * (r + 7) * 83492791)) >>> 0; }

// ---------- 区域生成 ----------
function blank(cols, rows, ground) {
  const tiles = [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) row.push({ ground, solid: false, obj: null, tilled: false, watered: false, fertilized: false, crop: null, h: hash(c, r) });
    tiles.push(row);
  }
  return { cols, rows, tiles };
}
function set(a, c, r, props) { if (a.tiles[r] && a.tiles[r][c]) Object.assign(a.tiles[r][c], props); }
function obj(a, c, r, o, solid = true) { set(a, c, r, { obj: o, solid }); }
function feature(a, c0, r0, w, h, o, solid = true) {
  for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++) {
    set(a, c, r, { obj: { ...o, anchor: c === c0 && r === r0, ax: c0, ay: r0, w, h }, solid });
  }
}
// 盖一栋矩形房子（顶排为屋顶），返回门所在底排行号
function house(a, c0, r0, w, h, opts = {}) {
  for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++)
    obj(a, c, r, { type: 'building', roof: r === r0, tint: opts.tint, shop: opts.shop }, true);
  return r0 + h - 1;
}

function buildFarm() {
  const a = blank(32, 22, 'grass');
  // 边界树墙（留两个出口）
  for (let c = 0; c < a.cols; c++) { tree(a, c, 0); tree(a, c, a.rows - 1); }
  for (let r = 0; r < a.rows; r++) { tree(a, 0, r); tree(a, a.cols - 1, r); }

  // 主路：从家门口到农田、鸡舍、池塘、小镇和秘林
  for (let c = 2; c <= 29; c++) set(a, c, 10, { ground: 'path' });
  for (let r = 4; r <= 20; r++) { set(a, 5, r, { ground: 'path' }); set(a, 6, r, { ground: 'path' }); }
  for (let r = 10; r <= 20; r++) set(a, 15, r, { ground: 'path' });
  for (let c = 13; c <= 17; c++) set(a, c, 18, { ground: 'path' });
  for (let r = 5; r <= 10; r++) set(a, 24, r, { ground: 'path' });
  for (let r = 9; r <= 11; r++) for (let c = 13; c <= 17; c++) set(a, c, r, { ground: 'path' });

  // 右侧通往秘林的门
  set(a, a.cols - 1, 10, { obj: { type: 'warp', to: 'forest', tx: 1, ty: 7 }, solid: false, ground: 'path' });
  set(a, a.cols - 2, 10, { obj: null, solid: false, ground: 'path' });
  set(a, a.cols - 3, 10, { ground: 'path' });
  // 底部通往小镇的门
  set(a, 15, a.rows - 1, { obj: { type: 'warp', to: 'town', tx: 13, ty: 15 }, solid: false, ground: 'path' });
  set(a, 16, a.rows - 1, { obj: null, solid: false, ground: 'path' });
  set(a, 15, a.rows - 2, { ground: 'path' }); set(a, 16, a.rows - 2, { ground: 'path' });

  // 农舍与出货区：多格设施更清楚，也更像真的建筑
  feature(a, 1, 1, 5, 4, { type: 'farmhouse' }, true);
  set(a, 3, 5, { obj: { type: 'warp', to: 'home', tx: 8, ty: 8 }, solid: false, ground: 'path' });
  for (const [c, r] of [[2, 5], [4, 5], [2, 6], [3, 6], [4, 6]]) set(a, c, r, { ground: 'path' });
  feature(a, 6, 3, 2, 2, { type: 'shippingbin' }, true);

  // 住宅小院装饰
  obj(a, 3, 7, { type: 'bench' }, true);
  for (const [c, r] of [[1, 5], [5, 6], [8, 5], [2, 8], [8, 9]]) set(a, c, r, { obj: { type: 'flower' }, solid: false });
  for (const [c, r] of [[8, 2], [11, 2], [10, 5]]) tree(a, c, r);
  for (const [c, r] of [[7, 9], [14, 9], [23, 9], [15, 17], [28, 12]]) obj(a, c, r, { type: 'lamp' }, true);
  feature(a, 14, 9, 3, 3, { type: 'fountain' }, true);
  for (const [c, r] of [[13, 9], [17, 9], [13, 11], [17, 11], [14, 12], [16, 12]]) set(a, c, r, { obj: { type: 'flower' }, solid: false });

  // 加工工坊：动物产品和矿物在这里变成高价值加工品
  feature(a, 9, 6, 5, 2, { type: 'workshop' }, true);
  for (const [c, r, type] of [[10, 8, 'furnace'], [11, 8, 'mayoMachine'], [12, 8, 'cheesePress']]) obj(a, c, r, { type }, true);
  for (const [c, r] of [[10, 9], [11, 9], [12, 9], [9, 8], [13, 8]]) set(a, c, r, { ground: 'path' });

  // 鸡舍与宽敞围栏
  feature(a, 21, 2, 6, 4, { type: 'animalhouse' }, true);
  for (let c = 20; c <= 29; c++) { obj(a, c, 6, { type: 'fence' }, true); obj(a, c, 12, { type: 'fence' }, true); }
  for (let r = 6; r <= 11; r++) { obj(a, 20, r, { type: 'fence' }, true); obj(a, 29, r, { type: 'fence' }, true); }
  set(a, 24, 12, { obj: null, solid: false, ground: 'grass' }); set(a, 25, 12, { obj: null, solid: false, ground: 'grass' });
  for (const [c, r] of [[22, 7], [27, 8], [23, 11], [28, 7]]) set(a, c, r, { obj: { type: 'flower' }, solid: false });

  // 两片规整农田，中间留路和灌溉空间
  for (let r = 12; r <= 17; r++) for (let c = 2; c <= 12; c++) if (c !== 6) set(a, c, r, { ground: 'grass' });
  for (let r = 12; r <= 17; r++) for (let c = 18; c <= 25; c++) if (c !== 22) set(a, c, r, { ground: 'grass' });
  for (const [c, r] of [[1, 12], [13, 12], [1, 17], [13, 17], [17, 12], [26, 12], [17, 17], [26, 17]]) set(a, c, r, { obj: { type: 'flower' }, solid: false });

  // 果园 / 林荫角
  for (const [c, r] of [[2, 19], [4, 19], [8, 19], [10, 19], [22, 19], [25, 19], [28, 19], [29, 15], [29, 18]]) tree(a, c, r);

  // 大池塘和岸边装饰
  for (let r = 14; r <= 18; r++) for (let c = 27; c <= 30; c++) set(a, c, r, { ground: 'water', solid: true, obj: null });
  for (const [c, r] of [[26, 14], [26, 17], [30, 13], [27, 19]]) set(a, c, r, { obj: { type: 'flower' }, solid: false });
  obj(a, 24, 18, { type: 'bench' }, true);

  // 来串门的邮差
  a.npcs = [
    mkNpc('邮差 阿吉', { x: 8.5 * TILE, y: 10.5 * TILE, dir: 'right',
      wps: [{ x: 6 * TILE, y: 10.5 * TILE }, { x: 18 * TILE, y: 10.5 * TILE }] }),
  ];
  a.spawn = { x: 6.5 * TILE, y: 10.5 * TILE };
  return a;
}

function buildForest() {
  const a = blank(20, 15, 'forest');
  for (let c = 0; c < a.cols; c++) { tree(a, c, 0); tree(a, c, a.rows - 1); }
  for (let r = 0; r < a.rows; r++) { tree(a, 0, r); tree(a, a.cols - 1, r); }
  // 入口（左侧）回农场
  set(a, 0, 7, { obj: { type: 'warp', to: 'farm', tx: 29, ty: 9 }, solid: false, ground: 'path' });
  set(a, 1, 7, { ground: 'path', solid: false, obj: null });
  set(a, a.cols - 1, 7, { obj: { type: 'warp', to: 'deepforest', tx: 2, ty: 8 }, solid: false, ground: 'path' });
  set(a, a.cols - 2, 7, { ground: 'path', solid: false, obj: null });
  // 内部树丛：哈希散布，但保留十字通道与中央空地
  for (let r = 2; r < a.rows - 2; r++) for (let c = 2; c < a.cols - 2; c++) {
    const openRow = r >= 6 && r <= 8, openCol = c === 4 || c === 10 || c === 15;
    if (!openRow && !openCol && (hash(c, r) % 10) < 4) tree(a, c, r);
  }
  // 小池塘
  for (let r = 3; r <= 4; r++) for (let c = 13; c <= 15; c++) if (!a.tiles[r][c].solid) set(a, c, r, { ground: 'water', solid: true, obj: null });
  scatterForage(a, 11);
  // 林中木屋的画家莉莉，与林边帐篷的隐者莱纳斯
  a.npcs = [
    mkNpc('莉莉', { x: 6.5 * TILE, y: 7.5 * TILE, dir: 'right',
      wps: [{ x: 5 * TILE, y: 7.5 * TILE }, { x: 14 * TILE, y: 7.5 * TILE }] }),
    mkNpc('莱纳斯', { x: 4.5 * TILE, y: 11 * TILE, dir: 'down',
      wps: [{ x: 4.5 * TILE, y: 9.5 * TILE }, { x: 4.5 * TILE, y: 12 * TILE }] }),
  ];
  a.spawn = { x: 1.5 * TILE, y: 8 * TILE };
  return a;
}

function buildTown() {
  const a = blank(34, 22, 'grass');
  // 边界树墙
  for (let c = 0; c < a.cols; c++) { tree(a, c, 0); tree(a, c, a.rows - 1); }
  for (let r = 0; r < a.rows; r++) { tree(a, 0, r); tree(a, a.cols - 1, r); }
  // 十字主街（横向 r10/11 贯穿东西，纵向 c13/14）
  for (let c = 1; c < a.cols - 1; c++) { set(a, c, 10, { ground: 'path' }); set(a, c, 11, { ground: 'path' }); }
  for (let r = 1; r < a.rows - 1; r++) { set(a, 13, r, { ground: 'path' }); set(a, 14, r, { ground: 'path' }); }
  // 南口回农场（在树墙上开口）
  set(a, 13, a.rows - 1, { obj: { type: 'warp', to: 'farm', tx: 15, ty: 19 }, solid: false, ground: 'path' });
  set(a, 14, a.rows - 1, { obj: null, solid: false, ground: 'path' });
  // 西口去巴士站：从这里开始扩展远行交通
  set(a, 1, 10, { obj: { type: 'warp', to: 'busstop', tx: 16, ty: 8 }, solid: false, ground: 'path' });
  set(a, 1, 11, { ground: 'path' });
  // 北侧一排店铺/房屋（门在底排 r6，玩家在 r7 朝上互动）
  house(a, 2, 3, 5, 4, { shop: true });                     // 皮埃尔杂货铺
  set(a, 4, 6, { obj: { type: 'shopdoor' }, solid: true });
  house(a, 8, 3, 4, 4, { tint: '#b07a4a' });                // 星之谷酒馆
  set(a, 9, 6, { obj: { type: 'saloondoor' }, solid: true });
  house(a, 17, 3, 4, 4, { tint: '#46506e' });               // 像素网咖
  set(a, 18, 6, { obj: { type: 'cafedoor' }, solid: true });
  house(a, 15, 13, 4, 4, { tint: '#8a8f72' });              // 社区中心
  set(a, 16, 16, { obj: { type: 'communitydoor' }, solid: true });
  house(a, 2, 13, 4, 4, { tint: '#9a7044' });               // 玛妮牧场
  set(a, 3, 16, { obj: { type: 'ranchdoor' }, solid: true });
  house(a, 22, 3, 4, 4, { tint: '#6f8a9a' });               // 铁匠铺
  set(a, 23, 6, { obj: { type: 'blacksmithdoor' }, solid: true });
  set(a, 26, 10, { obj: { type: 'warp', to: 'mine', tx: 2, ty: 8 }, solid: false, ground: 'path' });
  set(a, 25, 10, { ground: 'path' }); set(a, 26, 11, { ground: 'path' });
  // 东侧新增居民住宅区（让小镇更热闹、房屋更多）
  house(a, 28, 3, 4, 4, { tint: '#8a6a9a' });               // 北住宅（山姆 / 阿历克斯家）
  house(a, 28, 14, 4, 4, { tint: '#5f8a72' });              // 南住宅（海莉 / 玛鲁家）
  house(a, 26, 17, 4, 3, { tint: '#a06a5a' });              // 东南住宅（佩妮的拖车旁）
  for (const [c, r] of [[29, 7], [29, 13], [25, 19]]) set(a, c, r, { obj: { type: 'flower' }, solid: false });
  // 东口通往海滩（沿东西主街一直向东走到尽头）
  set(a, 32, 11, { obj: { type: 'warp', to: 'beach', tx: 11, ty: 3 }, solid: false, ground: 'path' });
  set(a, 31, 11, { ground: 'path' }); set(a, 32, 10, { ground: 'path' });
  obj(a, 31, 9, { type: 'lamp' }, true);
  // 西南喷泉广场（铺石）
  for (let r = 13; r <= 16; r++) for (let c = 5; c <= 10; c++) set(a, c, r, { ground: 'path' });
  obj(a, 7, 14, { type: 'fountain' }, true);                // 喷泉
  obj(a, 10, 14, { type: 'questboard' }, true);             // 委托布告栏
  obj(a, 5, 13, { type: 'bench' }, true); obj(a, 9, 16, { type: 'bench' }, true);
  // 东南钓鱼池
  for (let r = 13; r <= 16; r++) for (let c = 20; c <= 24; c++) set(a, c, r, { ground: 'water', solid: true });
  // 路灯 + 花圃 + 行道树点缀
  for (const [c, r] of [[4, 9], [24, 9], [8, 18], [16, 18]]) obj(a, c, r, { type: 'lamp' }, true);
  for (const [c, r] of [[2, 12], [25, 12], [6, 18], [17, 18]]) set(a, c, r, { obj: { type: 'flower' }, solid: false });
  for (const [c, r] of [[16, 8], [25, 8], [2, 18], [27, 18], [11, 18], [3, 13]]) if (a.tiles[r][c].ground === 'grass' && !a.tiles[r][c].solid) tree(a, c, r);
  // 小镇居民（不再含莉莉，她已搬去秘林木屋）
  a.npcs = [
    mkNpc('老约翰', { x: 13.5 * TILE, y: 4.5 * TILE, dir: 'down', wps: [{ x: 13.5 * TILE, y: 3.5 * TILE }, { x: 13.5 * TILE, y: 16.5 * TILE }] }),
    mkNpc('小薇', { x: 16.5 * TILE, y: 15.5 * TILE, dir: 'right', wps: [{ x: 15 * TILE, y: 15.5 * TILE }, { x: 17.5 * TILE, y: 15.5 * TILE }] }),
    mkNpc('铁匠 克林特', { x: 23.5 * TILE, y: 8.5 * TILE, dir: 'left', wps: [{ x: 21.5 * TILE, y: 8.5 * TILE }, { x: 25 * TILE, y: 8.5 * TILE }] }),
    mkNpc('牧场主 玛妮', { x: 3.5 * TILE, y: 12.2 * TILE, dir: 'down', wps: [{ x: 2.5 * TILE, y: 12.2 * TILE }, { x: 6.5 * TILE, y: 12.2 * TILE }] }),
    mkNpc('皮埃尔', { x: 4.5 * TILE, y: 7.5 * TILE, dir: 'down', wps: [{ x: 3.5 * TILE, y: 7.5 * TILE }, { x: 6 * TILE, y: 7.5 * TILE }] }),
    mkNpc('卡洛琳', { x: 7 * TILE, y: 8.5 * TILE, dir: 'down', wps: [{ x: 5.5 * TILE, y: 8.5 * TILE }, { x: 8.5 * TILE, y: 8.5 * TILE }] }),
    mkNpc('阿比盖尔', { x: 10.5 * TILE, y: 8.5 * TILE, dir: 'right', wps: [{ x: 8.5 * TILE, y: 8.5 * TILE }, { x: 12 * TILE, y: 8.5 * TILE }] }),
    mkNpc('哈维', { x: 16.5 * TILE, y: 8.5 * TILE, dir: 'down', wps: [{ x: 15.5 * TILE, y: 8.5 * TILE }, { x: 19 * TILE, y: 8.5 * TILE }] }),
    mkNpc('海莉', { x: 7.5 * TILE, y: 15.5 * TILE, dir: 'right', wps: [{ x: 6 * TILE, y: 15.5 * TILE }, { x: 9.5 * TILE, y: 15.5 * TILE }] }),
    mkNpc('山姆', { x: 11.5 * TILE, y: 12.5 * TILE, dir: 'right', wps: [{ x: 10 * TILE, y: 12.5 * TILE }, { x: 12.5 * TILE, y: 12.5 * TILE }] }),
    mkNpc('阿历克斯', { x: 16.5 * TILE, y: 12.5 * TILE, dir: 'right', wps: [{ x: 15.5 * TILE, y: 12.5 * TILE }, { x: 17.5 * TILE, y: 12.5 * TILE }] }),
    mkNpc('玛鲁', { x: 24.5 * TILE, y: 12.5 * TILE, dir: 'left', wps: [{ x: 23 * TILE, y: 12.5 * TILE }, { x: 26 * TILE, y: 12.5 * TILE }] }),
    mkNpc('罗宾', { x: 27.5 * TILE, y: 12.5 * TILE, dir: 'down', wps: [{ x: 26.5 * TILE, y: 12.5 * TILE }, { x: 28.5 * TILE, y: 12.5 * TILE }] }),
    mkNpc('镇长', { x: 12.5 * TILE, y: 17.5 * TILE, dir: 'right', wps: [{ x: 11 * TILE, y: 17.5 * TILE }, { x: 14 * TILE, y: 17.5 * TILE }] }),
    mkNpc('杰斯', { x: 6.5 * TILE, y: 16.5 * TILE, dir: 'right', wps: [{ x: 5.5 * TILE, y: 16.5 * TILE }, { x: 8 * TILE, y: 16.5 * TILE }] }),
    mkNpc('文森特', { x: 9.5 * TILE, y: 16.5 * TILE, dir: 'left', wps: [{ x: 8.5 * TILE, y: 16.5 * TILE }, { x: 11 * TILE, y: 16.5 * TILE }] }),
  ];
  a.spawn = { x: 13.5 * TILE, y: 15 * TILE };
  return a;
}

function buildBeach() {
  const a = blank(24, 16, 'sand');
  // 上、左、右是礁石树墙，下半部分整片大海
  for (let c = 0; c < a.cols; c++) tree(a, c, 0);
  for (let r = 0; r < a.rows; r++) { tree(a, 0, r); tree(a, a.cols - 1, r); }
  for (let r = 10; r < a.rows; r++) for (let c = 1; c < a.cols - 1; c++) set(a, c, r, { ground: 'water', solid: true, obj: null });
  // 顶部回鹈鹕镇的入口
  set(a, 11, 1, { obj: { type: 'warp', to: 'town', tx: 31, ty: 11 }, solid: false, ground: 'sand' });
  set(a, 11, 2, { ground: 'sand' }); set(a, 12, 2, { ground: 'sand' });
  // 艾里欧特的海边小屋（左）与威利的渔具店（右）
  house(a, 2, 3, 4, 4, { tint: '#7a6a8a' });
  house(a, 18, 3, 4, 4, { tint: '#3a6a6a' });
  // 木栈道伸进海里，尽头可垂钓
  for (let r = 8; r <= 12; r++) { set(a, 11, r, { ground: 'path', solid: false, obj: null }); set(a, 12, r, { ground: 'path', solid: false, obj: null }); }
  obj(a, 13, 12, { type: 'boat', to: 'island', fare: 150 }, true);
  // 沙滩装饰：贝壳花、篝火、海星采集
  for (const [c, r] of [[6, 7], [9, 5], [15, 6], [16, 8]]) set(a, c, r, { obj: { type: 'flower' }, solid: false });
  obj(a, 7, 4, { type: 'bench' }, true); obj(a, 15, 4, { type: 'lamp' }, true);
  scatterForage(a, 6);
  a.npcs = [
    mkNpc('艾里欧特', { x: 4.5 * TILE, y: 7.5 * TILE, dir: 'down', wps: [{ x: 3.5 * TILE, y: 7.5 * TILE }, { x: 8 * TILE, y: 7.5 * TILE }] }),
    mkNpc('威利', { x: 18.5 * TILE, y: 7.5 * TILE, dir: 'down', wps: [{ x: 16 * TILE, y: 7.5 * TILE }, { x: 19.5 * TILE, y: 7.5 * TILE }] }),
  ];
  a.spawn = { x: 11.5 * TILE, y: 3 * TILE };
  return a;
}

function buildMine() {
  const a = blank(24, 18, 'mine');
  for (let c = 0; c < a.cols; c++) { obj(a, c, 0, { type: 'minewall' }, true); obj(a, c, a.rows - 1, { type: 'minewall' }, true); }
  for (let r = 0; r < a.rows; r++) { obj(a, 0, r, { type: 'minewall' }, true); obj(a, a.cols - 1, r, { type: 'minewall' }, true); }
  set(a, 1, 8, { obj: { type: 'warp', to: 'town', tx: 25, ty: 10 }, solid: false, ground: 'path' });
  set(a, 2, 8, { ground: 'path' }); set(a, 3, 8, { ground: 'path' });
  for (let r = 2; r < a.rows - 2; r++) for (let c = 2; c < a.cols - 2; c++) {
    const corridor = r === 8 || c === 4 || (r > 5 && r < 12 && c > 9 && c < 14);
    if (corridor) { if ((c + r) % 3 === 0) set(a, c, r, { ground: 'path' }); continue; }
    const h = hash(c + S.day, r + S.seasonIdx * 17) % 100;
    if (h < 31) obj(a, c, r, { type: 'mineRock', ore: h < 7 ? 'copperOre' : h < 12 ? 'ironOre' : h < 16 ? 'coal' : null, hp: h < 12 ? 2 : 1, v: hash(c, r) }, true);
  }
  // 清空深处一小片空地，安放怕光的影子怪人科布斯
  for (let r = 7; r <= 9; r++) for (let c = 19; c <= 21; c++) set(a, c, r, { obj: null, solid: false, ground: 'path' });
  a.npcs = [
    mkNpc('矿工 老莫', { x: 5.5 * TILE, y: 8.5 * TILE, dir: 'right',
      wps: [{ x: 4.5 * TILE, y: 8.5 * TILE }, { x: 8 * TILE, y: 8.5 * TILE }] }),
    mkNpc('科布斯', { x: 20.5 * TILE, y: 8.5 * TILE, dir: 'down' }),
  ];
  a.spawn = { x: 2.5 * TILE, y: 8.5 * TILE };
  return a;
}

function buildBusStop() {
  const a = blank(22, 14, 'grass');
  for (let c = 0; c < a.cols; c++) { tree(a, c, 0); tree(a, c, a.rows - 1); }
  for (let r = 0; r < a.rows; r++) { tree(a, 0, r); tree(a, a.cols - 1, r); }
  for (let c = 1; c < a.cols - 1; c++) { set(a, c, 7, { ground: 'path' }); set(a, c, 8, { ground: 'path' }); }
  for (let r = 1; r < a.rows - 1; r++) set(a, 16, r, { ground: 'path' });
  set(a, 17, 8, { obj: { type: 'warp', to: 'town', tx: 2, ty: 10 }, solid: false, ground: 'path' });
  set(a, 16, 1, { obj: { type: 'warp', to: 'hotspring', tx: 8, ty: 12 }, solid: false, ground: 'path' });
  set(a, 20, 7, { obj: { type: 'warp', to: 'mountain', tx: 2, ty: 9 }, solid: false, ground: 'path' });
  feature(a, 4, 5, 5, 2, { type: 'bus', to: 'desert', fare: 100 }, true);
  obj(a, 10, 6, { type: 'signpost', text: '巴士：100 金币去卡利科沙漠；北边是温泉，东边上山。' }, true);
  obj(a, 14, 6, { type: 'bench' }, true);
  a.npcs = [
    mkNpc('司机 潘姆', { x: 9.5 * TILE, y: 8.5 * TILE, dir: 'left', gift: false,
      lines: ['车修好了，想去沙漠就上车吧。', '卡利科沙漠很干，记得带点吃的。'] }),
  ];
  a.spawn = { x: 16.5 * TILE, y: 8.5 * TILE };
  return a;
}

function buildDesert() {
  const a = blank(28, 18, 'desert');
  for (let c = 0; c < a.cols; c++) { obj(a, c, 0, { type: 'rock' }, true); obj(a, c, a.rows - 1, { type: 'rock' }, true); }
  for (let r = 0; r < a.rows; r++) { obj(a, 0, r, { type: 'rock' }, true); obj(a, a.cols - 1, r, { type: 'rock' }, true); }
  for (let c = 2; c <= 24; c++) set(a, c, 8, { ground: 'path' });
  set(a, 2, 8, { obj: { type: 'warp', to: 'busstop', tx: 5, ty: 8 }, solid: false, ground: 'path' });
  for (let r = 4; r <= 6; r++) for (let c = 18; c <= 22; c++) set(a, c, r, { ground: 'water', solid: true, obj: null });
  for (const [c, r] of [[7, 5], [11, 11], [15, 4], [24, 13], [20, 10]]) obj(a, c, r, { type: 'cactus' }, true);
  for (const [c, r, ore] of [[21, 12, 'goldOre'], [22, 13, 'goldOre'], [23, 12, 'iridiumOre'], [24, 14, null]]) obj(a, c, r, { type: 'mineRock', ore, hp: ore === 'iridiumOre' ? 3 : 2, v: hash(c, r) }, true);
  obj(a, 12, 7, { type: 'seedCache', crop: 'cactus', n: 2 }, true);
  obj(a, 16, 8, { type: 'signpost', text: '绿洲水边能钓到沙鱼，东南石阵偶尔露出金矿和铱矿。' }, true);
  scatterForageKinds(a, 8, ['cactusFruit', 'coconut']);
  a.npcs = [
    mkNpc('沙漠商人 桑迪', { x: 10.5 * TILE, y: 8.5 * TILE, dir: 'down', gift: false,
      lines: ['欢迎来到卡利科沙漠，仙人掌果今天很甜。', '那边的种子箱里有耐旱作物，拿一点回去试试。'] }),
  ];
  a.spawn = { x: 3.5 * TILE, y: 8.5 * TILE };
  return a;
}

function buildHotSpring() {
  const a = blank(18, 15, 'forest');
  for (let c = 0; c < a.cols; c++) { tree(a, c, 0); tree(a, c, a.rows - 1); }
  for (let r = 0; r < a.rows; r++) { tree(a, 0, r); tree(a, a.cols - 1, r); }
  for (let r = 2; r <= 12; r++) set(a, 8, r, { ground: 'path' });
  set(a, 8, a.rows - 1, { obj: { type: 'warp', to: 'busstop', tx: 16, ty: 2 }, solid: false, ground: 'path' });
  set(a, 16, 7, { obj: { type: 'warp', to: 'mountain', tx: 4, ty: 9 }, solid: false, ground: 'path' });
  for (let r = 4; r <= 8; r++) for (let c = 5; c <= 11; c++) {
    const edge = r === 4 || r === 8 || c === 5 || c === 11;
    set(a, c, r, { ground: edge ? 'stone' : 'hotwater', solid: edge, obj: edge ? { type: 'rock' } : null });
  }
  obj(a, 12, 6, { type: 'signpost', text: '面朝温泉水按空格泡一会儿，能恢复大量体力。' }, true);
  obj(a, 3, 10, { type: 'bench' }, true);
  scatterForageKinds(a, 5, ['mountainHerb', 'mushroom']);
  a.npcs = [
    mkNpc('温泉管理员 泉子', { x: 12.5 * TILE, y: 9.5 * TILE, dir: 'left', gift: false,
      lines: ['山泉很温柔，泡一泡再继续冒险吧。'] }),
  ];
  a.spawn = { x: 8.5 * TILE, y: 12.5 * TILE };
  return a;
}

function buildMountain() {
  const a = blank(24, 16, 'summit');
  for (let c = 0; c < a.cols; c++) { obj(a, c, 0, { type: 'rock' }, true); obj(a, c, a.rows - 1, { type: 'rock' }, true); }
  for (let r = 0; r < a.rows; r++) { obj(a, 0, r, { type: 'rock' }, true); obj(a, a.cols - 1, r, { type: 'rock' }, true); }
  for (let c = 1; c < 22; c++) set(a, c, 9, { ground: 'path' });
  set(a, 1, 9, { obj: { type: 'warp', to: 'busstop', tx: 20, ty: 7 }, solid: false, ground: 'path' });
  set(a, 4, 10, { obj: { type: 'warp', to: 'hotspring', tx: 15, ty: 7 }, solid: false, ground: 'path' });
  for (let r = 5; r <= 7; r++) for (let c = 15; c <= 19; c++) set(a, c, r, { ground: 'water', solid: true, obj: null });
  for (const [c, r, ore] of [[8, 5, 'goldOre'], [10, 4, 'geode'], [12, 6, 'iridiumOre']]) obj(a, c, r, { type: 'mineRock', ore, hp: 2, v: hash(c, r) }, true);
  obj(a, 18, 4, { type: 'signpost', text: '山顶湖能钓到云鳟鱼，矿脉里偶尔有铱矿。' }, true);
  obj(a, 6, 8, { type: 'viewpoint' }, true);
  scatterForageKinds(a, 6, ['mountainHerb', 'acorn']);
  a.npcs = [
    mkNpc('登山者 阿岳', { x: 7.5 * TILE, y: 9.5 * TILE, dir: 'right', gift: false,
      lines: ['从这里看下去，整座山谷都像一张展开的大地图。'] }),
  ];
  a.spawn = { x: 2.5 * TILE, y: 9.5 * TILE };
  return a;
}

function buildIsland() {
  const a = blank(26, 18, 'jungle');
  for (let c = 0; c < a.cols; c++) { set(a, c, 0, { ground: 'water', solid: true }); set(a, c, a.rows - 1, { ground: 'water', solid: true }); }
  for (let r = 0; r < a.rows; r++) { set(a, 0, r, { ground: 'water', solid: true }); set(a, a.cols - 1, r, { ground: 'water', solid: true }); }
  for (let r = 12; r <= 16; r++) for (let c = 2; c <= 23; c++) set(a, c, r, { ground: 'sand', solid: false });
  set(a, 12, 15, { obj: { type: 'boat', to: 'beach', fare: 0 }, solid: true, ground: 'sand' });
  for (let r = 4; r <= 7; r++) for (let c = 18; c <= 21; c++) set(a, c, r, { ground: 'lava', solid: true, obj: null });
  for (const [c, r, ore] of [[17, 8, 'volcanoShard'], [19, 8, 'volcanoShard'], [21, 9, 'iridiumOre']]) obj(a, c, r, { type: 'mineRock', ore, hp: 3, v: hash(c, r) }, true);
  for (const [c, r] of [[5, 5], [8, 4], [10, 7], [4, 10], [14, 5]]) obj(a, c, r, { type: 'palm' }, true);
  obj(a, 9, 12, { type: 'seedCache', crop: 'pineapple', n: 2 }, true);
  obj(a, 18, 11, { type: 'signpost', text: '岛上海水能钓金枪鱼，火山口附近有火山碎片。' }, true);
  scatterForageKinds(a, 8, ['coconut', 'flowerF', 'herb']);
  a.npcs = [
    mkNpc('岛民 可可', { x: 7.5 * TILE, y: 12.5 * TILE, dir: 'right', gift: false,
      lines: ['欢迎上岛！椰子树下常有好东西。', '火山边很热，但矿石很值钱。'] }),
  ];
  a.spawn = { x: 12.5 * TILE, y: 14.5 * TILE };
  return a;
}

function buildDeepForest() {
  const a = blank(24, 18, 'deepforest');
  for (let c = 0; c < a.cols; c++) { tree(a, c, 0); tree(a, c, a.rows - 1); }
  for (let r = 0; r < a.rows; r++) { tree(a, 0, r); tree(a, a.cols - 1, r); }
  set(a, 1, 8, { obj: { type: 'warp', to: 'forest', tx: 17, ty: 7 }, solid: false, ground: 'path' });
  for (let c = 1; c <= 15; c++) set(a, c, 8, { ground: 'path' });
  for (let r = 4; r <= 12; r++) set(a, 15, r, { ground: 'path' });
  for (let r = 5; r <= 7; r++) for (let c = 18; c <= 21; c++) set(a, c, r, { ground: 'water', solid: true, obj: null });
  for (const [c, r, ore] of [[13, 5, 'geode'], [14, 11, 'iridiumOre'], [16, 12, 'quartz']]) obj(a, c, r, { type: 'mineRock', ore, hp: 2, v: hash(c, r) }, true);
  obj(a, 16, 4, { type: 'ancientShrine' }, true);
  obj(a, 10, 9, { type: 'signpost', text: '古树后面是秘林深处。水里有荧光鲤，祭坛会回应森林采集物。' }, true);
  scatterForageKinds(a, 10, ['glowFern', 'mushroom', 'berry']);
  a.npcs = [
    mkNpc('树灵 米露', { x: 12.5 * TILE, y: 8.5 * TILE, dir: 'down', gift: false,
      lines: ['别怕，这里只是比秘林更安静一点。', '把发光蕨带给祭坛，它会回赠森林的礼物。'] }),
  ];
  a.spawn = { x: 2.5 * TILE, y: 8.5 * TILE };
  return a;
}

function buildHome() {
  const a = blank(16, 11, 'floor');
  // 四周墙体（顶墙开 3 扇窗）
  for (let c = 0; c < a.cols; c++) { obj(a, c, 0, { type: 'wall', window: c === 4 || c === 8 || c === 12 }, true); obj(a, c, a.rows - 1, { type: 'wall' }, true); }
  for (let r = 0; r < a.rows; r++) { obj(a, 0, r, { type: 'wall' }, true); obj(a, a.cols - 1, r, { type: 'wall' }, true); }
  // 底部中间的门：走上去回到农场门口
  set(a, 8, a.rows - 1, { obj: { type: 'warp', to: 'farm', tx: 2, ty: 6 }, solid: false, ground: 'floor' });
  set(a, 8, a.rows - 2, { ground: 'floor', obj: { type: 'mat' }, solid: false });   // 地垫
  // 卧室（左上）：床 + 床头灯 + 盆栽 + 婴儿床（婚后育儿用）
  obj(a, 1, 1, { type: 'bed' }, true);
  obj(a, 2, 1, { type: 'hlamp' }, true);
  obj(a, 1, 3, { type: 'hplant' }, true);
  obj(a, 3, 1, { type: 'crib' }, true);
  // 餐厅（中上）：餐桌 + 两椅
  obj(a, 5, 2, { type: 'htable' }, true);
  obj(a, 4, 2, { type: 'hchair', face: 'right' }, true);
  obj(a, 6, 2, { type: 'hchair', face: 'left' }, true);
  // 书房 + 厨房（右上一整排）：书架 → 橱柜 → 水槽 → 灶台
  obj(a, 10, 1, { type: 'hshelf' }, true);
  obj(a, 11, 1, { type: 'hshelf' }, true);
  obj(a, 12, 1, { type: 'counter' }, true);
  obj(a, 13, 1, { type: 'counter', sink: true }, true);
  obj(a, 14, 1, { type: 'hstove' }, true);
  // 客厅（中下）：沙发 → 地毯 → 电视，正对成一组
  obj(a, 4, 7, { type: 'sofa' }, true);
  obj(a, 5, 7, { type: 'sofa' }, true);
  set(a, 4, 8, { obj: { type: 'hrug' }, solid: false });
  set(a, 5, 8, { obj: { type: 'hrug' }, solid: false });
  obj(a, 4, 9, { type: 'htv' }, true);
  // 角落落地灯 + 盆栽
  obj(a, 13, 8, { type: 'hlamp' }, true);
  obj(a, 14, 8, { type: 'hplant' }, true);
  a.spawn = { x: 2.5 * TILE, y: 3 * TILE };   // 起床位置（床边）
  return a;
}

function buildSaloon() {
  const a = blank(14, 10, 'floor');
  for (let c = 0; c < a.cols; c++) { obj(a, c, 0, { type: 'wall', window: c === 2 || c === 11 }, true); obj(a, c, a.rows - 1, { type: 'wall' }, true); }
  for (let r = 0; r < a.rows; r++) { obj(a, 0, r, { type: 'wall' }, true); obj(a, a.cols - 1, r, { type: 'wall' }, true); }
  // 出口回鹈鹕镇（酒馆门外）
  set(a, 7, a.rows - 1, { obj: { type: 'warp', to: 'town', tx: 9, ty: 7 }, solid: false, ground: 'floor' });
  set(a, 7, a.rows - 2, { obj: { type: 'mat' }, solid: false });
  // 吧台区：后墙酒瓶柜 + 吧台 + 高脚凳（留 c2/c4 给玩家站位点单）
  for (const c of [1, 2, 4, 5]) obj(a, c, 1, { type: 'bottles' }, true);
  for (let c = 1; c <= 5; c++) obj(a, c, 2, { type: 'bar' }, true);
  for (const c of [1, 3, 5]) obj(a, c, 3, { type: 'barstool' }, true);
  // 壁炉（右上）+ 点唱机（左下）暖一暖气氛
  obj(a, 12, 1, { type: 'fireplace' }, true);
  obj(a, 1, 8, { type: 'jukebox' }, true);
  // 两组餐桌
  obj(a, 9, 4, { type: 'htable' }, true); obj(a, 8, 4, { type: 'hchair', face: 'right' }, true); obj(a, 10, 4, { type: 'hchair', face: 'left' }, true);
  obj(a, 9, 7, { type: 'htable' }, true); obj(a, 8, 7, { type: 'hchair', face: 'right' }, true); obj(a, 10, 7, { type: 'hchair', face: 'left' }, true);
  // 中央地毯 + 盆栽 + 壁灯
  set(a, 6, 5, { obj: { type: 'hrug' }, solid: false }); set(a, 7, 5, { obj: { type: 'hrug' }, solid: false });
  set(a, 6, 6, { obj: { type: 'hrug' }, solid: false }); set(a, 7, 6, { obj: { type: 'hrug' }, solid: false });
  obj(a, 12, 8, { type: 'hplant' }, true); obj(a, 12, 5, { type: 'hlamp' }, true);
  a.npcs = [
    mkNpc('酒保 格斯', { x: 3.5 * TILE, y: 1.5 * TILE, dir: 'down' }),
    mkNpc('帕姆', { x: 2.5 * TILE, y: 3.6 * TILE, dir: 'up' }),
    mkNpc('萧恩', { x: 11 * TILE, y: 4.5 * TILE, dir: 'left' }),
    mkNpc('艾米丽', { x: 11 * TILE, y: 7.5 * TILE, dir: 'left' }),
    mkNpc('佩妮', { x: 6.5 * TILE, y: 5.5 * TILE, dir: 'down', wps: [{ x: 5.5 * TILE, y: 5.5 * TILE }, { x: 7.5 * TILE, y: 5.5 * TILE }] }),
  ];
  a.spawn = { x: 7.5 * TILE, y: 8 * TILE };
  return a;
}

function buildNetcafe() {
  const a = blank(14, 12, 'floor');
  for (let c = 0; c < a.cols; c++) { obj(a, c, 0, { type: 'wall', neon: c === 6 || c === 7 }, true); obj(a, c, a.rows - 1, { type: 'wall' }, true); }
  for (let r = 0; r < a.rows; r++) { obj(a, 0, r, { type: 'wall' }, true); obj(a, a.cols - 1, r, { type: 'wall' }, true); }
  // 出口回鹈鹕镇（网咖门外）
  set(a, 6, a.rows - 1, { obj: { type: 'warp', to: 'town', tx: 18, ty: 7 }, solid: false, ground: 'floor' });
  set(a, 6, a.rows - 2, { obj: { type: 'mat' }, solid: false });
  // 前台
  obj(a, 1, 1, { type: 'bar' }, true); obj(a, 2, 1, { type: 'bar' }, true);
  obj(a, 12, 2, { type: 'hplant' }, true); obj(a, 12, 10, { type: 'hplant' }, true);
  const npcs = [
    { name: '网管 阿强', x: 2.5 * TILE, y: 2.6 * TILE, dir: 'down', anim: 0, moving: false, gift: false, skin: '#e8b88a', dress: '#3a4a6a', hair: '#1a1a1a',
      lines: ['欢迎光临像素网咖~', '随便找台机器，面朝电脑按空格就能玩。', '通宵套餐最划算啦！'] },
  ];
  const cols = [3, 5, 7, 9, 11];
  const names = ['小明', '阿杰', '大壮', '闷油瓶', '咸鱼王', '夜猫子', '键盘侠', '奶茶', '皮卡丘', '007'];
  const dresses = ['#5a7a8a', '#7a5a8a', '#8a5a5a', '#5a8a6a', '#8a7a4a'];
  const hairs = ['#2a2a2a', '#3a2b1f', '#5a3a2a'];
  let gi = 0;
  for (const row of [3, 6]) {                              // 两排电脑桌，每排坐满人
    for (const c of cols) {
      obj(a, c, row, { type: 'pc' }, true);
      if (gi === 0) {                                       // 角落那台机器坐着程序员塞巴斯蒂安
        npcs.push(mkNpc('塞巴斯蒂安', { x: (c + 0.5) * TILE, y: (row + 2) * TILE, dir: 'up', sit: true }));
      } else {
        npcs.push({ name: names[gi % names.length], x: (c + 0.5) * TILE, y: (row + 2) * TILE, dir: 'up', anim: 0, moving: false, sit: true, gift: false,
          skin: '#f0c49a', dress: dresses[gi % dresses.length], hair: hairs[gi % hairs.length],
          lines: ['正团战呢，别打扰我！', '这把稳了！', '差一点就上分了…', '哈哈哈赢了！', '网咖的夜晚永不眠~'] });
      }
      gi++;
    }
  }
  // 玩家专用电竞位：面朝它们按空格直接启动本地游戏
  obj(a, 4, 9, { type: 'pc', game: 'ball', label: '球球' }, true);
  obj(a, 7, 9, { type: 'pc', game: 'tank', label: '坦克' }, true);
  obj(a, 10, 9, { type: 'pc', game: 'shooter', label: '射击' }, true);
  a.npcs = npcs;
  a.spawn = { x: 6.5 * TILE, y: 10.5 * TILE };
  return a;
}

function tree(a, c, r) { obj(a, c, r, { type: 'tree', v: hash(c, r) }, true); }

function scatterForage(a, n) {
  scatterForageKinds(a, n, Object.keys(FORAGE));
}
function scatterForageKinds(a, n, kinds) {
  for (let r = 0; r < a.rows; r++) for (let c = 0; c < a.cols; c++) if (a.tiles[r][c].obj && a.tiles[r][c].obj.type === 'forage') set(a, c, r, { obj: null });
  let placed = 0, guard = 0;
  while (placed < n && guard++ < 500) {
    const c = 1 + Math.floor(Math.random() * (a.cols - 2));
    const r = 1 + Math.floor(Math.random() * (a.rows - 2));
    const t = a.tiles[r][c];
    if (!t.solid && !t.obj && t.ground !== 'water') { t.obj = { type: 'forage', item: kinds[Math.floor(Math.random() * kinds.length)], bob: Math.random() * 6 }; placed++; }
  }
}

function buildWorld() { for (const k in AREA_META) world[k] = AREA_META[k].build(); }

// ---------- 碰撞 ----------
function isSolidTile(a, c, r) {
  if (c < 0 || r < 0 || c >= a.cols || r >= a.rows) return true;
  const t = a.tiles[r][c];
  return t.solid || t.ground === 'water';
}
function boxHitsSolid(a, cx, feetY) {
  // 脚部碰撞盒：宽 22，高 12，中心 x=cx，底 feetY
  const left = cx - 11, right = cx + 11, top = feetY - 12, bot = feetY - 1;
  for (let r = Math.floor(top / TILE); r <= Math.floor(bot / TILE); r++)
    for (let c = Math.floor(left / TILE); c <= Math.floor(right / TILE); c++)
      if (isSolidTile(a, c, r)) return true;
  return false;
}

// ---------- 角色移动 ----------
function updatePlayer(dt) {
  let dx = 0, dy = 0;
  if (keys['arrowleft'] || keys['a']) dx -= 1;
  if (keys['arrowright'] || keys['d']) dx += 1;
  if (keys['arrowup'] || keys['w']) dy -= 1;
  if (keys['arrowdown'] || keys['s']) dy += 1;
  player.moving = (dx || dy) && !scene && !modalOpen() && els['fade-sleep'].hidden;
  if (!player.moving) { player.anim = 0; return; }
  if (dx && dy) { dx *= 0.707; dy *= 0.707; }
  if (Math.abs(dx) >= Math.abs(dy)) player.dir = dx < 0 ? 'left' : 'right';
  else player.dir = dy < 0 ? 'up' : 'down';
  const running = (keys['shift'] && S.energy > 0);
  const a = area(), step = PLAYER_SPEED * (running ? 1.6 : 1) * dt;
  const nx = player.x + dx * step;
  if (!boxHitsSolid(a, nx, player.y)) player.x = nx;
  const ny = player.y + dy * step;
  if (!boxHitsSolid(a, player.x, ny)) player.y = ny;
  player.x = Math.max(14, Math.min(a.cols * TILE - 14, player.x));
  player.y = Math.max(20, Math.min(a.rows * TILE - 2, player.y));
  player.anim += dt * (running ? 13 : 9);
}

function feetTile() { return { c: Math.floor(player.x / TILE), r: Math.floor((player.y - 4) / TILE) }; }
function facedTile() { const f = feetTile(), v = DIRV[player.dir]; return { c: f.c + v[0], r: f.r + v[1] }; }

function updateCamera() {
  const a = area();
  cam.x = Math.max(0, Math.min(a.cols * TILE - VIEW_W, player.x - VIEW_W / 2));
  cam.y = Math.max(0, Math.min(a.rows * TILE - VIEW_H, player.y - VIEW_H * 0.6));
}

// ---------- 采集 / 传送 ----------
function checkForage() {
  const a = area(), f = feetTile(), t = a.tiles[f.r] && a.tiles[f.r][f.c];
  if (t && t.obj && t.obj.type === 'forage') {
    const def = FORAGE[t.obj.item];
    addInv(t.obj.item);
    sparkle(f.c * TILE + TILE / 2, f.r * TILE + TILE / 2, '#fff0b0');
    float(f.c * TILE + TILE / 2, f.r * TILE + TILE / 2, '+1 ' + def.emoji);
    t.obj = null; sfx('pop'); toast('采到 ' + def.cn); renderInventory(); save();
  }
}
function checkWarp(dt) {
  if (warpLock > 0) { warpLock -= dt; return; }
  const a = area(), f = feetTile(), t = a.tiles[f.r] && a.tiles[f.r][f.c];
  if (t && t.obj && t.obj.type === 'warp') warpTo(t.obj.to, t.obj.tx, t.obj.ty);
}
function warpTo(to, tx, ty) {
  player.area = to;
  if (tx === undefined) { const sp = world[to].spawn; player.x = sp.x; player.y = sp.y; player.dir = 'down'; }
  else { player.x = (tx + 0.5) * TILE; player.y = (ty + 1) * TILE; }
  warpLock = 0.5; flash = 0.45;
  banner(AREA_META[to].cn);
  updateCamera(); save();
}
function banner(text) {
  els['area-banner'].textContent = text;
  els['area-banner'].classList.remove('show'); void els['area-banner'].offsetWidth;
  els['area-banner'].classList.add('show');
}

// ---------- 互动 ----------
function interactFront() {
  if (scene || modalOpen() || !els['fade-sleep'].hidden) return;
  const a = area(), f = facedTile();
  const animal = player.area === 'farm' && facingAnimal(); if (animal) { interactAnimal(animal); return; }
  const npc = a.npcs && a.npcs.find(n => facingNpc(n)); if (npc) { talkNpc(npc); return; }
  const t = a.tiles[f.r] && a.tiles[f.r][f.c];
  const hf = feetTile(), here = a.tiles[hf.r] && a.tiles[hf.r][hf.c];
  if (here && here.ground === 'hotwater') { soakHotSpring(); return; }
  if (S.tool === 'layout') { editLayout(f.c, f.r); return; }
  if (t && t.obj) {
    if (t.obj.type === 'bed') { sleep(false); return; }
    if (t.obj.type === 'shopdoor') { openShop(); return; }
    if (t.obj.type === 'saloondoor') { warpTo('saloon'); return; }
    if (t.obj.type === 'cafedoor') { warpTo('netcafe'); return; }
    if (t.obj.type === 'questboard') { questBoard(); return; }
    if (t.obj.type === 'bar') { enterSaloon(); return; }
    if (t.obj.type === 'pc') { playPC(t.obj); return; }
    if (t.obj.type === 'hstove') { openCook(); return; }
    if (t.obj.type === 'shippingbin') { shipHeldOrReport(); return; }
    if (t.obj.type === 'blacksmithdoor') { upgradePickaxe(); return; }
    if (t.obj.type === 'ranchdoor') { openRanch(); return; }
    if (t.obj.type === 'communitydoor') { openBundles(); return; }
    if (t.obj.type === 'animalhouse') { animalHouseReport(); return; }
    if (t.obj.type === 'fountain') { fountainWish(); return; }
    if (t.obj.type === 'bench') { restOnBench(); return; }
    if (t.obj.type === 'scarecrow') { toast('稻草人守着这片地，鸟儿不敢靠近。'); return; }
    if (t.obj.type === 'bus' || t.obj.type === 'boat') { travelByVehicle(t.obj); return; }
    if (t.obj.type === 'seedCache') { useSeedCache(t.obj, f.c, f.r); return; }
    if (t.obj.type === 'signpost') { readSign(t.obj); return; }
    if (t.obj.type === 'viewpoint') { admireView(); return; }
    if (t.obj.type === 'ancientShrine') { ancientShrine(f.c, f.r); return; }
    if (t.obj.type === 'mineRock') { interactMine(f.c, f.r); return; }
    if (t.obj.type === 'crib') { cribInteract(); return; }
    if (MACHINE_RECIPES[t.obj.type]) { useMachine(t.obj.type); return; }
  }
  if (t && t.ground === 'hotwater') { soakHotSpring(); return; }
  if (t && t.ground === 'water') { startFishing(f.c, f.r); return; }
  if (player.area === 'farm') interactFarm(f.c, f.r);
  if (player.area === 'mine') interactMine(f.c, f.r);
}

function currentLayoutItem() { return LAYOUT_ITEMS[layoutIndex] || LAYOUT_ITEMS[0]; }
function cycleLayoutItem(step = 1) {
  layoutIndex = (layoutIndex + step + LAYOUT_ITEMS.length) % LAYOUT_ITEMS.length;
  renderHotbar(); updateCaption(); toast('布局物件：' + currentLayoutItem().name);
}
function coreFarmObj(o) {
  return o && (['warp', 'farmhouse', 'shippingbin', 'animalhouse', 'workshop'].includes(o.type) || MACHINE_RECIPES[o.type]);
}
function editLayout(c, r) {
  if (player.area !== 'farm') { toast('布局编辑只能在农场使用'); return; }
  const a = world.farm, t = a.tiles[r] && a.tiles[r][c]; if (!t) return;
  const item = currentLayoutItem();
  if (item.erase) {
    if (t.obj && t.obj.layout) { t.obj = null; t.solid = false; sparkle(c * TILE + TILE / 2, r * TILE + TILE / 2, '#f4d6a0'); save(); return; }
    if (t.layoutGround) { t.ground = 'grass'; t.layoutGround = false; sparkle(c * TILE + TILE / 2, r * TILE + TILE / 2, '#b7e07a'); save(); return; }
    toast('这里只能清除你摆放的装饰'); return;
  }
  if (coreFarmObj(t.obj) || t.crop || t.tilled || t.ground === 'water') { toast('这个位置不能编辑'); return; }
  if (item.ground) {
    if (t.obj && !t.obj.layout) { toast('先换个空地再铺路'); return; }
    if (t.obj && t.obj.layout) { t.obj = null; t.solid = false; }
    t.ground = item.ground; t.layoutGround = true;
  } else if (item.obj) {
    if (t.obj && !t.obj.layout) { toast('这里已经有设施了'); return; }
    t.obj = { ...item.obj, layout: true };
    t.solid = !!item.solid;
  }
  sfx('pop'); sparkle(c * TILE + TILE / 2, r * TILE + TILE / 2, '#fff0b0'); save();
}
function fountainWish() {
  if (S.money < 10) { toast('泉水闪闪发光，投 10 金币可以许愿'); return; }
  S.money -= 10; S.energy = Math.min(S.maxEnergy, S.energy + 8);
  sparkle(player.x, player.y - 24, '#b9e6ff'); sfx('coin'); toast('你向喷泉许愿，精神好了些。+8 体力');
  updateHUD(); save();
}
function restOnBench() {
  S.energy = Math.min(S.maxEnergy, S.energy + 5);
  toast('在长椅上歇了一会儿。+5 体力'); updateHUD(); save();
}
function travelByVehicle(o) {
  if (!o || !o.to) return;
  const fare = o.fare || 0;
  if (fare && S.money < fare) { toast(`远行票价 🪙${fare}，金币不够`); return; }
  if (fare) S.money -= fare;
  sfx('coin'); toast(fare ? `买票出发，花费 🪙${fare}` : '返程出发！');
  updateHUD(); warpTo(o.to);
}
function useSeedCache(o, c, r) {
  const crop = o.crop, def = CROPS[crop]; if (!def) return;
  const key = `${player.area}:${c}:${r}:${S.seasonIdx}:${S.day}`;
  if (S.areaLoot[key]) { toast('这个种子箱今天已经拿过了'); return; }
  S.areaLoot[key] = true; S.seeds[crop] = (S.seeds[crop] || 0) + (o.n || 1);
  sfx('pop'); sparkle(c * TILE + TILE / 2, r * TILE + TILE / 2, '#ffe07a');
  toast(`找到 ${def.cn}种子 ×${o.n || 1}`);
  renderHotbar(); save();
}
function soakHotSpring() {
  S.energy = Math.min(S.maxEnergy, S.energy + 30);
  droplets(player.x, player.y - 18); sfx('water'); toast('温泉暖洋洋的，体力恢复 +30');
  updateHUD(); save();
}
function ancientShrine(c, r) {
  if (countInvBase('glowFern') <= 0) { toast('古老祭坛低声回响：带来一株发光蕨吧。'); return; }
  const key = `${player.area}:shrine:${S.seasonIdx}:${S.day}`;
  if (S.areaLoot[key]) { toast('祭坛今天已经回应过你了'); return; }
  removeInvBase('glowFern', 1);
  S.areaLoot[key] = true; addInv(Math.random() < 0.55 ? 'iridiumOre' : 'geode');
  sparkle(c * TILE + TILE / 2, r * TILE + TILE / 2, '#b9ffcf'); sfx('harvest');
  toast('祭坛收下发光蕨，回赠了森林深处的矿物。');
  renderInventory(); save();
}
function readSign(o) { toast(o.text || '木牌上写着：前方可探索。'); }
function admireView() {
  S.energy = Math.min(S.maxEnergy, S.energy + 12);
  sparkle(player.x, player.y - 24, '#d8edff'); toast('山风吹过，整座山谷尽收眼底。+12 体力');
  updateHUD(); save();
}

// ---------- 酒馆：花钱回满体力 ----------
function enterSaloon() {
  if (S.energy >= S.maxEnergy) { toast('🍺 你精神饱满，不用吃东西'); return; }
  if (S.money < MEAL_COST) { toast(`🍺 一份热饭要 🪙${MEAL_COST}，金币不够`); return; }
  S.money -= MEAL_COST; S.energy = S.maxEnergy;
  sfx('coin'); float(player.x, player.y - 30, '⚡满'); toast(`🍺 在星之谷酒馆饱餐一顿，体力回满！-🪙${MEAL_COST}`);
  updateHUD(); save();
}

// ---------- 网吧：坐下玩一把（小彩蛋） ----------
const PC_LINES = ['你打了一把《星之谷大乱斗》，痛快！🎮', '隔壁的人喊：「这把我 carry！」', '网速飞快，你顺手刷了会儿视频～', '你围观了一场激烈的团战，热血沸腾！', '「再来一局！」你忍不住又点了开始。'];
const LOCAL_GAME_NAMES = { ball: '球球大作战', tank: '坦克大战', shooter: '3D 射击训练场' };
function playPC(o) {
  if (o && o.game) { launchLocalGame(o.game); return; }
  toast('🎮 ' + PC_LINES[Math.floor(Math.random() * PC_LINES.length)]); sfx('pop');
}
function launchLocalGame(game) {
  const nm = LOCAL_GAME_NAMES[game] || game;
  toast('🎮 正在启动《' + nm + '》…'); sfx('pop');
  fetch('/launch?game=' + encodeURIComponent(game)).then(r => r.json()).then(d => {
    toast(d && d.ok ? ('🎮《' + nm + '》已在新窗口启动！') : ('启动失败：' + ((d && d.error) || '未知')));
  }).catch(() => toast('启动失败：请用本地服务 serve.py 打开本页'));
}

// ---------- 布告栏：每日委托 ----------
function genQuest() {
  const pool = [...Object.keys(CROPS), ...Object.keys(FORAGE), ...Object.keys(FISH).filter(k => k !== 'boot'), ...Object.keys(MINERALS).filter(k => k !== 'stone'), ...Object.keys(ANIMAL_PRODUCTS), ...Object.keys(ARTISAN), ...Object.keys(FOOD)];
  const item = pool[Math.floor(Math.random() * pool.length)];
  const need = 1 + Math.floor(Math.random() * 3);
  S.quest = { item, need, reward: Math.round(itemDef(item).sell * need * 1.8 + 20), day: S.day, done: false };
}
function questBoard() {
  if (!S.quest || S.quest.day !== S.day) genQuest();
  const q = S.quest, def = itemDef(q.item);
  if (q.done) { toast('📋 今日委托已完成，明天再来~'); return; }
  const have = countInvBase(q.item);
  if (have >= q.need) {
    removeInvBase(q.item, q.need);
    S.money += q.reward; q.done = true;
    sfx('coin'); sparkle(player.x, player.y - 24, '#ffe07a'); float(player.x, player.y - 30, '+🪙' + q.reward);
    toast(`📋 委托完成！交 ${q.need}${def.emoji} ${def.cn}，赏金 🪙${q.reward}`);
    renderInventory(); updateHUD(); save();
  } else {
    toast(`📋 今日委托：交 ${q.need} 个 ${def.cn}${def.emoji}（你有 ${have}）→ 赏金 🪙${q.reward}`);
  }
}

// ---------- 出货箱 ----------
function shipOne(id) {
  if (!S.inventory[id]) return;
  if (itemDef(id) && itemDef(id).special) { toast('这是特别的礼物，不能出货——右键拿起送人吧。'); return; }
  S.inventory[id]--; if (S.inventory[id] <= 0) { delete S.inventory[id]; if (S.heldItem === id) S.heldItem = null; }
  S.shipping[id] = (S.shipping[id] || 0) + 1;
  const def = itemDef(id);
  sfx('pop'); toast(`📦 放入出货箱：${def.cn}（夜里结算 🪙${def.sell}）`);
  renderInventory(); save();
}
function shipAll() {
  let n = 0;
  for (const k in S.inventory) {
    if (itemDef(k) && itemDef(k).special) continue;   // 花束 / 吊坠不出货
    S.shipping[k] = (S.shipping[k] || 0) + S.inventory[k]; n += S.inventory[k]; delete S.inventory[k];
  }
  if (S.heldItem && !S.inventory[S.heldItem]) S.heldItem = null;
  if (!n) { toast('没有可出货的物品'); renderInventory(); return; }
  toast(`📦 已把 ${n} 件物品放入出货箱，睡觉后结算`);
  renderInventory(); save();
}
function shipHeldOrReport() {
  if (S.heldItem && S.inventory[S.heldItem]) { shipOne(S.heldItem); S.heldItem = null; return; }
  const n = invCount(S.shipping), total = invValue(S.shipping);
  toast(n ? `📦 出货箱里有 ${n} 件物品，预计夜里收入 🪙${total}` : '📦 出货箱空空的');
}

// ---------- 铁匠铺 / 采矿 ----------
function upgradePickaxe() {
  const next = S.pickaxeLevel + 1, up = PICKAXE_UPGRADES[next];
  if (!up) { toast('铁匠 克林特：你的镐子已经升到最高级了。'); return; }
  if (S.money < up.money) { toast(`铁匠 克林特：升级${up.name}要 🪙${up.money}，金币不够。`); return; }
  if (!hasItems(up.need)) {
    const req = Object.entries(up.need).map(([k, n]) => `${itemDef(k).cn}×${n}`).join('、');
    toast(`铁匠 克林特：升级${up.name}还需要 ${req}`);
    return;
  }
  S.money -= up.money; removeItems(up.need); S.pickaxeLevel = next;
  sfx('coin'); sparkle(player.x, player.y - 24, '#d8d8ff'); toast(`铁匠 克林特：升级完成！获得${up.name}，采矿更省力。`);
  renderInventory(); renderHotbar(); updateHUD(); save();
}
function interactMine(c, r) {
  const a = area();
  if (c < 0 || r < 0 || c >= a.cols || r >= a.rows) return;
  const t = a.tiles[r][c], o = t.obj;
  if (!o || o.type !== 'mineRock') { toast('这里没有能敲的矿石'); return; }
  if (S.tool !== 'pickaxe') { toast('要用镐子敲矿石'); return; }
  const level = S.pickaxeLevel || 0, tool = TOOLS.find(x => x.id === 'pickaxe');
  const cost = PICKAXE_UPGRADES[level]?.cost || tool.cost;
  if (!spend(cost)) return;
  o.hp -= 1 + level;
  const cx = c * TILE + TILE / 2, cy = r * TILE + TILE / 2;
  puff(cx, cy, '#9a9aa2', 8); sfx('dig');
  if (o.hp > 0) { toast('矿石裂开了，再敲一下'); updateHUD(); save(); return; }
  const drops = rollMineDrops(o.ore, level);
  for (const [id, n] of drops) addInv(id, n);
  t.obj = null; t.solid = false;
  sparkle(cx, cy, o.ore ? '#ffd07a' : '#c8c8d0');
  float(cx, cy, drops.map(([id, n]) => `+${n} ${itemDef(id).emoji}`).join(' '));
  toast('采到 ' + drops.map(([id, n]) => `${itemDef(id).cn}×${n}`).join('、'));
  renderInventory(); updateHUD(); save();
}
function rollMineDrops(ore, level) {
  const out = [['stone', 1 + Math.floor(Math.random() * (2 + level))]];
  if (ore) out.push([ore, 1 + (Math.random() < 0.18 + level * 0.1 ? 1 : 0)]);
  if (Math.random() < 0.14 + level * 0.06) out.push(['coal', 1]);
  if (Math.random() < 0.08 + level * 0.04) out.push([Math.random() < 0.65 ? 'quartz' : 'geode', 1]);
  return out;
}

// ---------- 加工机器 ----------
function useMachine(type) {
  const machine = MACHINE_RECIPES[type];
  if (!machine) return;
  const held = S.heldItem && splitItemId(S.heldItem).base;
  const recipe = held && machine.recipes[held];
  if (!recipe) {
    const list = Object.keys(machine.recipes).map(k => itemDef(k).cn).join(' / ');
    toast(`${machine.name}：右键拿起 ${list} 后再来加工`);
    return;
  }
  if (!hasItems(recipe.need)) {
    const req = Object.entries(recipe.need).map(([k, n]) => `${itemDef(k).cn}×${n}`).join('、');
    toast(`${machine.name} 需要 ${req}`);
    return;
  }
  removeItems(recipe.need);
  if (S.heldItem && !S.inventory[S.heldItem]) S.heldItem = null;
  addInv(recipe.out);
  const out = itemDef(recipe.out);
  sparkle(player.x, player.y - 24, '#ffe07a'); sfx('harvest');
  toast(`${machine.name}产出 ${out.emoji}${out.cn} · 价值 🪙${out.sell}`);
  renderInventory(); save();
}

// ---------- 厨房 / 烹饪 ----------
function openCook() {
  if (!els['cook-mask']) return;
  const grid = els['cook-grid']; grid.innerHTML = '';
  for (const r of COOK_RECIPES) {
    const def = itemDef(r.id), ready = recipeReady(r);
    const card = document.createElement('div'); card.className = 'shop-card';
    const req = Object.entries(r.need).map(([id, n]) => {
      const d = itemDef(id), have = countInvBase(id);
      return `${d.emoji}${d.cn} ${have}/${n}`;
    }).join('<br>');
    card.innerHTML = `<div class="sc-emoji">${def.emoji}</div><div class="sc-name">${r.name}</div><div class="sc-info">${req}<br>恢复⚡${def.energy} · 售${def.sell}</div><button ${ready ? '' : 'disabled'}>烹饪</button>`;
    card.querySelector('button').onclick = () => cookRecipe(r.id);
    grid.appendChild(card);
  }
  els['cook-mask'].hidden = false;
}
function recipeReady(r) { return Object.entries(r.need).every(([id, n]) => countInvBase(id) >= n); }
function cookRecipe(id) {
  const r = COOK_RECIPES.find(x => x.id === id);
  if (!r || !recipeReady(r)) return;
  for (const [item, n] of Object.entries(r.need)) removeInvBase(item, n);
  addInv(id);
  const def = itemDef(id);
  sparkle(player.x, player.y - 24, '#ffd27a'); sfx('harvest');
  toast(`做出了 ${def.emoji}${def.cn} · 右键食用恢复 ⚡${def.energy}`);
  renderInventory(); openCook(); save();
}
function eatFood(id) {
  const def = itemDef(id);
  if (!def || !def.energy || !S.inventory[id]) return false;
  if (S.energy >= S.maxEnergy) { toast('体力已经满了，先留着吧'); return true; }
  S.inventory[id]--; if (S.inventory[id] <= 0) delete S.inventory[id];
  if (S.heldItem === id) S.heldItem = null;
  S.energy = Math.min(S.maxEnergy, S.energy + def.energy);
  sfx('pop'); float(player.x, player.y - 30, `⚡+${def.energy}`);
  toast(`吃下 ${def.cn}，恢复 ⚡${def.energy}`);
  renderInventory(); updateHUD(); save();
  return true;
}

// ---------- 社区中心收集包 ----------
function openBundles() {
  if (!els['bundle-mask']) return;
  const list = els['bundle-list']; list.innerHTML = '';
  for (const b of BUNDLES) {
    const done = !!S.bundles[b.id];
    const ready = !done && bundleReady(b);
    const card = document.createElement('div'); card.className = 'bundle-card' + (done ? ' done' : ready ? ' ready' : '');
    const req = Object.entries(b.req).map(([id, n]) => {
      const have = countInvBase(id), def = itemDef(id);
      return `<span class="${have >= n ? 'ok' : ''}">${def.emoji}${def.cn} ${have}/${n}</span>`;
    }).join('');
    card.innerHTML = `<div class="bundle-top"><b>${b.icon} ${b.name}</b><span>${done ? '已完成' : ready ? '可提交' : '收集中'}</span></div><div class="bundle-req">${req}</div><button ${ready ? '' : 'disabled'}>${done ? '已完成' : '提交收集包'}</button><p>奖励：🪙${b.reward.money || 0} · ${b.reward.msg || '小镇感谢'}</p>`;
    card.querySelector('button').onclick = () => completeBundle(b.id);
    list.appendChild(card);
  }
  els['bundle-mask'].hidden = false;
}
function bundleReady(b) { return Object.entries(b.req).every(([id, n]) => countInvBase(id) >= n); }
function completeBundle(id) {
  const b = BUNDLES.find(x => x.id === id);
  if (!b || S.bundles[id] || !bundleReady(b)) return;
  for (const [item, n] of Object.entries(b.req)) removeInvBase(item, n);
  grantBundleReward(b.reward);
  S.bundles[id] = true;
  sparkle(player.x, player.y - 28, '#ffe07a'); sfx('coin');
  toast(`社区中心完成：${b.name}！奖励 ${b.reward.msg || ''}`);
  renderInventory(); updateHUD(); openBundles(); save();
}
function grantBundleReward(r) {
  if (r.money) S.money += r.money;
  if (r.fertilizer) S.fertilizer += r.fertilizer;
  if (r.hay) S.hay += r.hay;
  if (r.maxEnergy) { S.maxEnergy += r.maxEnergy; S.energy = Math.min(S.maxEnergy, S.energy + r.maxEnergy); }
  if (r.seeds) for (const k in r.seeds) S.seeds[k] = (S.seeds[k] || 0) + r.seeds[k];
  if (r.items) for (const k in r.items) addInv(k, r.items[k]);
  renderHotbar();
}

// ---------- 钓鱼 ----------
function startFishing(c, r) {
  if (fishing) return;
  if (S.energy < 2) { toast('😵 太累了，钓不动鱼'); return; }
  S.energy -= 2; updateHUD(); save();
  fishing = { phase: 'cast', t: 0, biteAt: 0.9 + Math.random() * 2.6, window: 0, cx: c * TILE + TILE / 2, cy: r * TILE + TILE / 2, area: player.area };
  toast('🎣 抛竿…静待鱼儿上钩');
}
function updateFishing(dt) {
  if (!fishing) return;
  if (player.moving) { fishing = null; toast('收竿了'); return; }
  fishing.t += dt;
  if (fishing.phase === 'cast' && fishing.t >= fishing.biteAt) { fishing.phase = 'bite'; fishing.t = 0; fishing.window = 0.85; sfx('pop'); toast('❗ 上钩了！快按空格'); }
  else if (fishing.phase === 'bite' && fishing.t >= fishing.window) { fishing = null; toast('🐟 鱼跑掉了…'); }
}
function reelFishing() {
  if (!fishing) return;
  if (fishing.phase === 'bite') {
    const k = rollAreaFish(fishing.area), def = FISH[k];
    addInv(k);
    sparkle(fishing.cx, fishing.cy, '#aee0ff'); float(fishing.cx, fishing.cy, '+1 ' + def.emoji);
    sfx('harvest'); toast(k === 'boot' ? '咦，钓上来一只' + def.cn + '…' : '🎉 钓到 ' + def.cn + '！'); renderInventory(); save();
  } else { toast('提前收竿，什么都没钓到'); }
  fishing = null;
}

// ---------- 村民 ----------
function facingNpc(npc) {
  const dx = npc.x - player.x, dy = npc.y - player.y;
  if (Math.hypot(dx, dy) > TILE * 1.4) return false;
  const v = DIRV[player.dir];
  return (dx * v[0] + dy * v[1]) > 0;
}
function heartCap(name) { return (S.spouse === name || S.roommate === name) ? SPOUSE_HEART_PT : MAX_HEART_PT; }
function friendshipHearts(name) {
  const maxH = (S.spouse === name || S.roommate === name) ? 14 : 10;
  return Math.max(0, Math.min(maxH, Math.floor((S.friendship[name] || 0) / HEART_PT)));
}
function relOf(name) { return S.relationships[name] || (S.relationships[name] = {}); }
function addFriendship(name, delta) {
  S.friendship[name] = Math.max(0, Math.min(heartCap(name), (S.friendship[name] || 0) + delta));
}
function heartBar(name) { return '❤'.repeat(friendshipHearts(name)) || '♡'; }
function consumeHeld(base) {
  const k = base; if (!S.inventory[k]) return;
  S.inventory[k]--; if (S.inventory[k] <= 0) { delete S.inventory[k]; if (S.heldItem === k) S.heldItem = null; }
  renderInventory(); save();
}

function giftNpc(npc) {
  const id = S.heldItem;
  if (!id || !S.inventory[id]) return false;
  const { base } = splitItemId(id);
  if (base === 'bouquet') return giveBouquet(npc);
  if (base === 'pendant') return givePendant(npc);
  if (S.giftedToday[npc.name] === S.day) { toast(`${npc.name}：今天已经收过你的礼物啦 ${heartBar(npc.name)}`); return true; }
  const def = itemDef(id), taste = residentTastes(npc.name);
  let delta = 8, line = '谢谢你，我会好好收下。';
  if (taste.love.includes(base)) { delta = 45; line = '哇！这是我最喜欢的，你怎么知道的！'; }
  else if (taste.like.includes(base)) { delta = 22; line = '我很喜欢这个，谢谢你！'; }
  else if (taste.dislike.includes(base)) { delta = -18; line = '呃……谢谢，不过这不太合我的口味。'; }
  else if (base === 'boot') { delta = -12; line = '这个……还是你留着吧。'; }
  const bday = RESIDENTS[npc.name] && RESIDENTS[npc.name].bday === todayKey();
  if (bday && delta > 0) { delta *= 5; line = '今天是我生日，你居然记得！' + line; }
  S.inventory[id]--; if (S.inventory[id] <= 0) { delete S.inventory[id]; if (S.heldItem === id) S.heldItem = null; }
  S.giftedToday[npc.name] = S.day;
  addFriendship(npc.name, delta);
  if (npc.name === '科布斯') S.krobusFound = true;
  sparkle(npc.x, npc.y - 22, delta > 0 ? '#ffd6e6' : '#b8c0c8');
  renderInventory(); save();
  toast(`${npc.name}：${line}（${bday ? '🎂生日 · ' : ''}送出 ${def.cn}，好感 ${heartBar(npc.name)}）`);
  checkHeartEvents(npc.name);
  return true;
}

// 送花束 → 开始交往
function giveBouquet(npc) {
  const name = npc.name, r = RESIDENTS[name];
  if (!r || !r.marry) { toast(`${name}：这花很美……但我们还是做朋友吧。`); return true; }
  if (S.spouse) { toast('你已经结婚了，不该再向别人送花。'); return true; }
  if (relOf(name).dating) { toast(`${name}：我们已经在一起啦~`); return true; }
  if (friendshipHearts(name) < 8) { toast(`${name}：谢谢你的花……不过我们还没那么熟呢。（需 8 颗心）`); return true; }
  consumeHeld('bouquet'); relOf(name).dating = true; addFriendship(name, 25);
  sparkle(npc.x, npc.y - 24, '#ff8ab0'); sfx('coin');
  playScene([
    { who: '旁白', text: `你鼓起勇气，把一束花递到${name}面前。` },
    { who: name, expr: 'blush', text: (r.lines && r.lines.date) ? r.lines.date[0] : '我……我愿意和你在一起。' },
    { who: '旁白', text: `你和${name}开始交往了。攒够 10 颗心、买下美人鱼吊坠，就能求婚。` },
  ]);
  return true;
}
// 送美人鱼吊坠 → 求婚（婚礼在次日清晨）
function givePendant(npc) {
  const name = npc.name, r = RESIDENTS[name];
  if (!r || !r.marry) { toast(`${name}：这么贵重的东西，我不能收。`); return true; }
  if (S.spouse) { toast('你已经有了人生伴侣。'); return true; }
  if (!relOf(name).dating) { toast(`${name}：这是……求婚吗？可我们还没开始交往呢。（先送花束）`); return true; }
  if (friendshipHearts(name) < 10) { toast(`${name}：我需要再多一点时间……（需 10 颗心）`); return true; }
  consumeHeld('pendant'); S.weddingPending = name;
  sparkle(npc.x, npc.y - 24, '#ff6a9a'); sfx('coin'); save();
  playScene([
    { who: '旁白', text: '你单膝跪地，举起闪着微光的美人鱼吊坠。' },
    { who: name, expr: 'surprise', text: '这是……！' },
    { who: '你', text: '愿意和我，在这片农场共度一生吗？' },
    { who: name, expr: 'blush', text: '我愿意！我太愿意了！' },
    { who: '旁白', text: '婚礼将在明天清晨举行。回家好好睡一觉吧。' },
  ]);
  return true;
}

function talkNpc(npc) {
  npc.pause = 1.2; npc.moving = false;
  if (!npc.sit) npc.dir = npc.x < player.x ? 'right' : 'left';   // 坐着的人不转身
  if (giftNpc(npc)) { sfx('pop'); return; }
  let extra = '';
  if (npc.gift && npc.giftDay !== S.day) {                       // 邮差 / 隐者等会回赠采集物
    npc.giftDay = S.day;
    const kinds = Object.keys(FORAGE), gk = kinds[Math.floor(Math.random() * kinds.length)];
    addInv(gk);
    extra = '（回赠 ' + FORAGE[gk].emoji + FORAGE[gk].cn + '）';
    sparkle(npc.x, npc.y - 22, '#ffd6e6'); renderInventory();
  }
  if (npc.talkDay !== S.day) { npc.talkDay = S.day; addFriendship(npc.name, 2); }   // 每天首次聊天涨一点好感
  const hearts = friendshipHearts(npc.name);
  toast(npc.name + '：' + npcLine(npc) + (hearts ? ` ${'❤'.repeat(hearts)}` : '') + extra); sfx('pop'); save();
  checkHeartEvents(npc.name);
}
// 根据关系 / 心数挑选台词
function npcLine(npc) {
  const r = RESIDENTS[npc.name];
  if (!r || !r.lines) { const L = npc.lines || ['……']; return L[Math.floor(Math.random() * L.length)]; }
  const h = friendshipHearts(npc.name), rel = relOf(npc.name);
  let pool;
  if ((S.spouse === npc.name || S.roommate === npc.name) && r.lines.wed) pool = r.lines.wed;
  else if (rel.dating && r.lines.date) pool = r.lines.date;
  else if (h >= 6 && r.lines.hi) pool = (r.lines.n || []).concat(r.lines.hi);
  else pool = r.lines.n || ['……'];
  return pool[Math.floor(Math.random() * pool.length)];
}
// 达到心数门槛、尚未观看的剧情自动触发过场
function checkHeartEvents(name) {
  const r = RESIDENTS[name]; if (!r || !r.events) return;
  const h = friendshipHearts(name);
  for (const ev of r.events) {
    if (h >= ev.h && !S.seenEvents[ev.id]) {
      S.seenEvents[ev.id] = true;
      if (name === '科布斯') S.krobusFound = true;
      save();
      playScene(ev.scene.map(s => ({ who: s.s, expr: s.e, text: s.t })));
      return;   // 一次只放一个，余下的下次互动再触发
    }
  }
}

// ---------- 过场剧情（人物立绘 + 对白）----------
let scene = null;   // { steps:[{who,expr,text}], i }
function playScene(steps) {
  if (!els['scene-mask']) { toast(steps[steps.length - 1].text); return; }
  closeModals(); if (fishing) fishing = null;
  scene = { steps, i: 0 };
  els['scene-mask'].hidden = false;
  renderScene();
}
function renderScene() {
  if (!scene) return;
  const step = scene.steps[scene.i];
  els['scene-name'].textContent = step.who === '旁白' ? '旁白' : step.who;
  els['scene-name'].classList.toggle('narrator', step.who === '旁白');
  els['scene-text'].textContent = step.text;
  const pc = els['scene-portrait'];
  if (step.who === '旁白') pc.style.visibility = 'hidden';
  else { pc.style.visibility = 'visible'; drawPortrait(pc.getContext('2d'), step.who, step.expr || 'neutral'); }
  els['scene-hint'].textContent = scene.i >= scene.steps.length - 1 ? '点击结束 ▸' : '点击继续 ▸';
}
function advanceScene() {
  if (!scene) return;
  scene.i++;
  if (scene.i >= scene.steps.length) { scene = null; els['scene-mask'].hidden = true; updateHUD(); renderInventory(); save(); return; }
  sfx('pop'); renderScene();
}
function lookOf(who) {
  if (who === '你') return PLAYER_LOOK;
  const r = RESIDENTS[who];
  return r ? { skin: r.skin || '#f0c49a', dress: r.dress || '#7bb0c4', hair: r.hair || '#4a3322' } : PLAYER_LOOK;
}
// 在过场画布上画一张半身立绘，按 expr 调整表情
function drawPortrait(ctx, who, expr) {
  const W = ctx.canvas.width, H = ctx.canvas.height, cx = W / 2;
  ctx.clearRect(0, 0, W, H);
  const look = lookOf(who), shadow = R => R;
  // 柔和底圈
  ctx.fillStyle = 'rgba(255,247,224,.55)'; ctx.beginPath(); ctx.arc(cx, H * 0.5, W * 0.42, 0, 7); ctx.fill();
  // 肩 / 衣服
  ctx.fillStyle = look.dress;
  ctx.beginPath(); ctx.moveTo(cx - 34, H); ctx.lineTo(cx + 34, H); ctx.lineTo(cx + 22, H * 0.58); ctx.lineTo(cx - 22, H * 0.58); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(cx - 20, H * 0.58, 40, 4);
  // 脖子
  const headY = H * 0.40, headR = W * 0.22;
  ctx.fillStyle = look.skin; ctx.fillRect(cx - 6, headY, 12, headR * 0.7);
  // 后发
  ctx.fillStyle = look.hair; ctx.beginPath(); ctx.arc(cx, headY, headR * 1.12, 0, 7); ctx.fill();
  // 脸
  ctx.fillStyle = look.skin; ctx.beginPath(); ctx.arc(cx, headY + 2, headR, 0, 7); ctx.fill();
  // 刘海
  ctx.fillStyle = look.hair; ctx.beginPath(); ctx.arc(cx, headY - headR * 0.42, headR * 0.95, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, headY - headR * 0.9, headR * 0.32, 0, 7); ctx.fill();   // 发髻
  // 表情
  const ex = headR * 0.42, ey = headY + 2, eyeR = expr === 'surprise' ? 3.2 : 2.2;
  ctx.fillStyle = '#3b2a1c';
  if (expr === 'angry') { ctx.lineWidth = 2.2; ctx.strokeStyle = '#3b2a1c'; ctx.beginPath(); ctx.moveTo(cx - ex - 5, ey - 7); ctx.lineTo(cx - ex + 4, ey - 3); ctx.moveTo(cx + ex + 5, ey - 7); ctx.lineTo(cx + ex - 4, ey - 3); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(cx - ex, ey, eyeR, 0, 7); ctx.arc(cx + ex, ey, eyeR, 0, 7); ctx.fill();
  if (expr === 'wink') { ctx.fillStyle = look.skin; ctx.fillRect(cx + ex - 3, ey - 3, 6, 6); ctx.strokeStyle = '#3b2a1c'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(cx + ex - 3, ey); ctx.lineTo(cx + ex + 3, ey); ctx.stroke(); }
  // 腮红
  if (expr === 'blush' || expr === 'shy') { ctx.fillStyle = 'rgba(232,138,160,.55)'; ctx.beginPath(); ctx.arc(cx - ex - 2, ey + 8, 5, 0, 7); ctx.arc(cx + ex + 2, ey + 8, 5, 0, 7); ctx.fill(); }
  // 眼泪
  if (expr === 'cry') { ctx.fillStyle = '#7fc4ec'; ctx.beginPath(); ctx.arc(cx - ex, ey + 10, 2.4, 0, 7); ctx.arc(cx + ex, ey + 10, 2.4, 0, 7); ctx.fill(); }
  // 嘴
  ctx.strokeStyle = '#9a4a4a'; ctx.lineWidth = 2; ctx.beginPath();
  const my = ey + headR * 0.5;
  if (expr === 'smile' || expr === 'blush' || expr === 'wink') { ctx.arc(cx, my - 3, 6, 0.15 * Math.PI, 0.85 * Math.PI); }
  else if (expr === 'sad' || expr === 'cry') { ctx.arc(cx, my + 6, 6, 1.15 * Math.PI, 1.85 * Math.PI); }
  else if (expr === 'surprise') { ctx.arc(cx, my, 3.4, 0, 7); }
  else { ctx.moveTo(cx - 5, my); ctx.lineTo(cx + 5, my); }
  ctx.stroke();
}

// ---------- 婚姻 / 家庭 / 室友 ----------
function totalDay() { return S.seasonIdx * DAYS_PER_SEASON + S.day; }

// 把配偶 / 室友安置进农场、孩子安置进小屋；可重复调用（读档、刷新区域后同步）
function syncHousehold() {
  const moved = [S.spouse, S.roommate].filter(Boolean);
  for (const key in world) {
    const ar = world[key]; if (!ar.npcs) continue;
    if (key !== 'farm') ar.npcs = ar.npcs.filter(n => !moved.includes(n.name));
  }
  const farm = world.farm;
  farm.npcs = (farm.npcs || []).filter(n => !n.household);
  let i = 0;
  for (const name of moved) {
    farm.npcs.push(mkNpc(name, {
      x: (5 + i * 2) * TILE, y: 9.5 * TILE, dir: 'down', household: true, gift: false,
      wps: [{ x: 3.5 * TILE, y: 10.5 * TILE }, { x: 10.5 * TILE, y: 9.5 * TILE }],
    }));
    i++;
  }
  const home = world.home;
  if (home) {
    home.npcs = (home.npcs || []).filter(n => !n.child);
    S.children.forEach((ch, idx) => {
      home.npcs.push({ name: ch.name, x: (4 + idx * 1.4) * TILE, y: 2.6 * TILE, dir: 'down', anim: 0, moving: false,
        child: true, kid: true, stage: ch.stage, gift: false,
        skin: '#f4cda4', dress: idx % 2 ? '#9ad0e0' : '#f0b0c8', hair: '#6a4a2a',
        lines: childLines(ch) });
    });
  }
}
function childLines(ch) {
  return ch.stage === 'baby'
    ? ['（婴儿咿咿呀呀地笑）', '（宝宝紧紧抓住了你的手指）']
    : ['爸爸/妈妈，我们去农场玩吧！', '我今天学会了一个新词！', '我最喜欢你和' + (S.spouse || '家') + '啦~'];
}
// 次日清晨举行婚礼（在 sleep 里调用）
function doWedding() {
  const name = S.weddingPending; if (!name) return null;
  S.weddingPending = null; S.spouse = name;
  relOf(name).spouse = true; relOf(name).dating = false;
  S.weddingDay = totalDay();
  addFriendship(name, HEART_PT * 2);
  syncHousehold();
  return name;
}
// 婚后每天清晨，配偶 / 室友帮忙浇地、喂动物（在 sleep 推进日期后调用）
function householdChores() {
  const helpers = [S.spouse, S.roommate].filter(Boolean);
  if (!helpers.length) return null;
  const f = world.farm; let watered = 0, fed = 0;
  for (let r = 0; r < f.rows && watered < 8; r++) for (let c = 0; c < f.cols && watered < 8; c++) {
    const t = f.tiles[r][c];
    if (t.crop && t.tilled && !t.watered) { t.watered = true; watered++; }
  }
  for (const an of S.animals) if (!an.fed && S.hay > 0) { an.fed = true; S.hay--; fed++; }
  return { watered, fed, who: helpers[0] };
}
// 组建家庭条件：婚后满 7 天、配偶 12 颗心、孩子未满 2 个
function familyEligible() {
  return !!S.spouse && friendshipHearts(S.spouse) >= 12 && (totalDay() - S.weddingDay) >= 7 && S.children.length < 2 && S.lastFamilyDay !== totalDay();
}
function startFamily() {
  if (!familyEligible()) { toast('暂时还不能要孩子（需婚后 7 天、配偶 12 颗心、孩子少于 2 个）。'); return; }
  const used = S.children.map(c => c.name);
  const name = CHILD_NAMES.find(n => !used.includes(n)) || ('宝宝' + (S.children.length + 1));
  S.children.push({ name, stage: 'baby', age: 0 });
  S.lastFamilyDay = totalDay();
  syncHousehold(); save();
  playScene([
    { who: '旁白', text: `经过一番温柔的商量，你和${S.spouse}迎来了新的家庭成员。` },
    { who: S.spouse, expr: 'blush', text: `欢迎来到这个家，小${name}。` },
    { who: '旁白', text: `小${name}住进了小屋的婴儿床。看着 ta 慢慢长大吧。` },
  ]);
}
// 孩子每天长大一点（在 sleep 里调用）
function growChildren() {
  let grew = false;
  for (const ch of S.children) {
    ch.age = (ch.age || 0) + 1;
    if (ch.stage === 'baby' && ch.age >= 7) { ch.stage = 'toddler'; grew = true; }
  }
  if (grew) syncHousehold();
}
// 面朝婴儿床互动：组建家庭的入口
function cribInteract() {
  if (!S.spouse) { toast('婴儿床还空着。先和心爱的人结婚，才能组建家庭。'); return; }
  if (familyEligible()) { startFamily(); return; }
  if (S.children.length >= 2) { toast('家里已经有两个孩子啦，热闹得很~'); return; }
  toast('暂时还不能要孩子（需婚后满 7 天、配偶 12 颗心）。');
}
// 邀请科布斯做室友（与结婚二选一）
function inviteRoommate() {
  if (S.spouse) { toast('你已经结婚，无法再邀请室友。'); return; }
  if (S.roommate) { toast(`${S.roommate}已经是你的室友啦。`); return; }
  if (!S.krobusFound || friendshipHearts('科布斯') < 10) { toast('和科布斯还不够熟（去矿洞深处把它的好感养到 10 颗心）。'); return; }
  S.roommate = '科布斯'; relOf('科布斯').roommate = true;
  syncHousehold(); save();
  playScene([
    { who: '旁白', text: '矿洞最深处，科布斯怯生生地跟在你身后走向阳光。' },
    { who: '科布斯', expr: 'shy', text: '真的……可以住进你的农场吗？我会很安静的。' },
    { who: '你', text: '当然。农场有的是阴凉的角落。' },
    { who: '科布斯', expr: 'blush', text: '谢谢你……我终于，有家了。' },
  ]);
}

// ---------- 社交面板 ----------
function statusOf(name) {
  if (S.spouse === name) return { badge: '💍 配偶', cls: 'st-spouse' };
  if (S.roommate === name) return { badge: '🏠 室友', cls: 'st-spouse' };
  if (relOf(name).dating) return { badge: '💞 恋人', cls: 'st-dating' };
  const r = RESIDENTS[name] || {};
  if (r.kid) return { badge: '🧒 孩子', cls: 'st-kid' };
  if (r.marry) return { badge: '💗 可追求', cls: 'st-cand' };
  return { badge: '🙂 镇民', cls: 'st-town' };
}
function itemsEmoji(list) { return (list || []).map(b => { const d = itemDef(b); return d ? d.emoji : ''; }).join(' '); }
function socialCard(name) {
  const r = RESIDENTS[name] || {}, h = friendshipHearts(name);
  const maxH = (S.spouse === name || S.roommate === name) ? 14 : 10;
  const st = statusOf(name);
  const card = document.createElement('div'); card.className = 'social-card ' + st.cls;
  const cv = document.createElement('canvas'); cv.width = 84; cv.height = 84; cv.className = 'social-portrait';
  const expr = (S.spouse === name || relOf(name).dating) ? 'blush' : (h >= 6 ? 'smile' : 'neutral');
  drawPortrait(cv.getContext('2d'), name, expr);
  let hearts = ''; for (let i = 0; i < maxH; i++) hearts += i < h ? '❤' : '♡';
  const tasteHtml = h >= 2
    ? `<div class="sc-taste">😍 ${itemsEmoji(r.love)} &nbsp; 🙂 ${itemsEmoji(r.like)}${r.dislike && r.dislike.length ? ' &nbsp; 🙁 ' + itemsEmoji(r.dislike) : ''}</div>`
    : `<div class="sc-taste muted">聊天 / 送礼到 2 颗心，解锁喜好</div>`;
  const storyHtml = r.story
    ? (h >= 6 ? `<div class="sc-story">📖 ${r.story}</div>` : `<div class="sc-story muted">📖 隐藏故事：好感达 6 颗心解锁</div>`)
    : '';
  const bday = r.bday ? `🎂 ${r.bday.replace('-', '月')}日` : '';
  card.innerHTML = `
    <div class="sc-head"><b>${name}</b><span class="sc-badge">${st.badge}</span></div>
    <div class="sc-title">${r.t || ''}${bday ? ' · ' + bday : ''}</div>
    <div class="sc-hearts">${hearts}</div>
    <div class="sc-intro">${r.intro || ''}</div>
    ${tasteHtml}${storyHtml}
    ${r.sched ? `<div class="sc-sched">⏰ ${r.sched}</div>` : ''}`;
  card.prepend(cv);
  if (S.spouse === name && familyEligible()) {
    const b = document.createElement('button'); b.className = 'sc-action'; b.textContent = '👶 组建家庭';
    b.onclick = () => { closeModals(); startFamily(); }; card.appendChild(b);
  }
  if (name === '科布斯' && S.krobusFound && !S.spouse && !S.roommate && h >= 10) {
    const b = document.createElement('button'); b.className = 'sc-action'; b.textContent = '🏠 邀请做室友';
    b.onclick = () => { closeModals(); inviteRoommate(); }; card.appendChild(b);
  }
  return card;
}
function openSocial() {
  if (!els['social-mask']) return;
  closeModals();
  const list = els['social-list']; list.innerHTML = '';
  const sum = els['social-summary'];
  if (sum) {
    const parts = [];
    parts.push(S.spouse ? `💍 配偶：${S.spouse}（${friendshipHearts(S.spouse)}❤）` : (S.roommate ? `🏠 室友：${S.roommate}` : '💗 目前单身'));
    if (S.children.length) parts.push(`👶 孩子：${S.children.map(c => c.name + (c.stage === 'baby' ? '(婴儿)' : '(幼儿)')).join('、')}`);
    parts.push('送花束 💐 开始交往 · 美人鱼吊坠 💗 求婚');
    sum.textContent = parts.join('　·　');
  }
  const names = Object.keys(RESIDENTS).filter(n => !(RESIDENTS[n].roommateOnly && !S.krobusFound));
  const rank = n => (S.spouse === n || S.roommate === n) ? 0 : (relOf(n).dating ? 1 : (RESIDENTS[n].marry ? 2 : (RESIDENTS[n].kid ? 4 : 3)));
  names.sort((a, b) => (rank(a) - rank(b)) || (friendshipHearts(b) - friendshipHearts(a)));
  for (const n of names) list.appendChild(socialCard(n));
  els['social-mask'].hidden = false;
}

function updateNpc(npc, dt) {
  if (npc.sit || !npc.wps) { npc.moving = false; return; }   // 坐着 / 无巡逻路线的人原地待着
  if (npc.pause > 0) { npc.pause -= dt; npc.moving = false; return; }
  const tgt = npc.wps[npc.wi], dx = tgt.x - npc.x, dy = tgt.y - npc.y, dist = Math.hypot(dx, dy);
  if (dist < 2) { npc.wi = (npc.wi + 1) % npc.wps.length; npc.pause = 1 + Math.random() * 1.8; npc.moving = false; return; }
  const sp = 46 * dt; npc.x += dx / dist * sp; npc.y += dy / dist * sp;
  npc.dir = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
  npc.moving = true; npc.anim += dt * 8;
}
function interactFarm(c, r) {
  const a = world.farm;
  if (c < 0 || r < 0 || c >= a.cols || r >= a.rows) return;
  const t = a.tiles[r][c];
  const cx = c * TILE + TILE / 2, cy = r * TILE + TILE / 2;
  const tool = TOOLS.find(x => x.id === S.tool);
  const farmable = t.ground === 'grass' && !t.obj && !(t.solid && !t.tilled);

  if (S.tool === 'hoe') {
    if (!farmable) { toast('这里没法翻土'); return; }
    if (t.tilled) { toast('已经翻过了'); return; }
    if (!spend(tool.cost)) return;
    t.tilled = true; puff(cx, cy, '#8a5a32', 7); sfx('dig');
  } else if (S.tool === 'seed') {
    if (!t.tilled) { toast('要先用锄头翻地'); return; }
    if (t.crop) { toast('这块地已经种了'); return; }
    if (!CROPS[S.seed].seasons.includes(season())) { toast(`${CROPS[S.seed].cn} 本季种不了`); return; }
    if (!S.seeds[S.seed]) { toast(`没有 ${CROPS[S.seed].cn}种子，去商店买`); return; }
    if (!spend(tool.cost)) return;
    S.seeds[S.seed]--; t.crop = { type: S.seed, days: 0 }; puff(cx, cy, '#6fae4a', 6); sfx('pop'); renderHotbar();
  } else if (S.tool === 'can') {
    if (!t.tilled) { toast('喷壶只能浇在土地上'); return; }
    if (t.watered) return;
    if (!spend(tool.cost)) return;
    t.watered = true; droplets(cx, cy); sfx('water');
  } else if (S.tool === 'scythe') {
    if (!t.crop) { toast('这里没有作物'); return; }
    const def = CROPS[t.crop.type];
    if (t.crop.days < def.grow) { toast(`${def.cn} 还没成熟`); return; }
    const q = rollQuality(t.fertilized), qty = def.yield || 1, key = itemKey(t.crop.type, q), got = itemDef(key);
    addInv(key, qty);
    sparkle(cx, cy, def.hue); float(cx, cy, `+${qty} ${got.star || ''}${def.emoji}`); sfx('harvest');
    if (def.regrow && CROPS[t.crop.type].seasons.includes(season())) t.crop.days = Math.max(0, def.grow - def.regrow);
    else { t.crop = null; t.fertilized = false; }
    renderInventory();
  } else if (S.tool === 'shovel') {
    if (!t.crop && !t.tilled) { toast('这里没什么可清理的'); return; }
    if (!spend(tool.cost)) return;
    if (t.crop) { t.crop = null; t.fertilized = false; puff(cx, cy, '#9a6a4a', 6); } else { t.tilled = false; t.watered = false; t.fertilized = false; puff(cx, cy, '#6f9a4a', 6); }
  } else if (S.tool === 'fert') {
    if (!t.tilled) { toast('肥料只能撒在翻好的土地上'); return; }
    if (t.fertilized) { toast('这块地已经撒过肥料'); return; }
    if (S.fertilizer <= 0) { toast('没有肥料，去商店买'); return; }
    if (!spend(tool.cost)) return;
    S.fertilizer--; t.fertilized = true; sparkle(cx, cy, '#ffe07a'); sfx('pop'); renderHotbar();
  }
  updateHUD(); save();
}
function spend(cost) { if (S.energy < cost) { toast('😵 太累了，去睡一觉吧'); return false; } S.energy -= cost; return true; }
function rollQuality(fertilized) {
  const x = Math.random();
  if (fertilized) return x < 0.28 ? 'gold' : x < 0.72 ? 'silver' : 'normal';
  return x < 0.08 ? 'gold' : x < 0.28 ? 'silver' : 'normal';
}

// ---------- HUD / 工具栏 / 库存 / 商店 ----------
function setSeasonClass() {
  document.body.classList.remove('season-spring', 'season-summer', 'season-fall', 'season-winter');
  document.body.classList.add('season-' + season());
  els['season-ico'].textContent = SEASON_ICO[season()]; els['season-name'].textContent = SEASON_CN[season()];
}
function updateHUD() {
  els['day-num'].textContent = S.day; els['coin'].textContent = S.money;
  els['energy-num'].textContent = Math.max(0, Math.round(S.energy));
  const fill = els['energy-fill']; fill.style.width = (S.energy / S.maxEnergy * 100) + '%';
  fill.className = 'energy-fill' + (S.energy <= 20 ? ' crit' : S.energy <= 50 ? ' low' : '');
  const hh = Math.floor(S.time / 60) % 24, mm = Math.floor(S.time % 60);
  els['clock'].textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  els['weather-ico'].textContent = S.weather === 'rain' ? '🌧️' : (S.time >= 19 * 60 || S.time < 6 * 60 ? '🌙' : '☀️');
}
function renderHotbar() {
  els['hotbar'].innerHTML = '';
  for (const t of TOOLS) {
    const d = document.createElement('div');
    d.className = 'tool' + ((t.id === 'map' ? minimapOpen : S.tool === t.id) ? ' active' : '');
    let ico = t.ico, name = t.name, sub = t.sub;
    if (t.id === 'seed') { const def = CROPS[S.seed]; ico = def.emoji; name = def.cn; sub = '×' + (S.seeds[S.seed] || 0); }
    if (t.id === 'fert') sub = '×' + S.fertilizer;
    if (t.id === 'pickaxe' && S.pickaxeLevel > 0) sub = PICKAXE_UPGRADES[S.pickaxeLevel].name;
    if (t.id === 'layout') { const it = currentLayoutItem(); ico = it.ico; sub = it.name; }
    d.innerHTML = `<span class="t-key">${t.key}</span><span class="t-ico">${ico}</span><span class="t-name">${name}</span><span class="t-sub">${sub}</span>`;
    d.onclick = () => { if (S.tool === t.id && t.id === 'seed') cycleSeed(); else selectTool(t.id); };
    els['hotbar'].appendChild(d);
  }
}
function selectTool(id) {
  if (id === 'map') {
    minimapOpen = !minimapOpen;
    renderHotbar(); updateCaption();
    toast(minimapOpen ? '全区域大地图已打开' : '全区域大地图已关闭');
    return;
  }
  S.tool = id; renderHotbar(); updateCaption(); save();
}
function cycleSeed() {
  const owned = Object.keys(S.seeds).filter(k => S.seeds[k] > 0);
  if (!owned.length) { toast('🌰 没有种子，去商店买吧'); return; }
  S.seed = owned[(owned.indexOf(S.seed) + 1) % owned.length]; renderHotbar(); toast('已选种子：' + CROPS[S.seed].cn);
}
function updateCaption() {
  const map = { hoe: '锄头：走到空地按空格翻土', seed: `种子：在翻好的土上种「${CROPS[S.seed].cn}」`, can: '喷壶：给土地浇水，浇过的作物睡一觉才长', scythe: '镰刀：收割成熟的作物', shovel: '铲子：清除作物 / 把地复原', fert: '肥料：撒在耕地上，提高银星 / 金星品质', pickaxe: '镐子：在矿洞敲碎石头和矿脉', layout: `布局：当前「${currentLayoutItem().name}」；左键/空格放置，右键切换，橡皮擦清除` };
  els['field-caption'].textContent = (map[S.tool] || '') + ' · WASD 走动 · 空格互动' + (minimapOpen ? ' · 9 关闭大地图' : ' · 9 打开大地图');
}
function renderInventory() {
  const inv = els['inventory'], kk = Object.keys(S.inventory).filter(k => S.inventory[k] > 0);
  if (els['shipping-box']) {
    const n = invCount(S.shipping), total = invValue(S.shipping);
    els['shipping-box'].textContent = n ? `出货箱：${n} 件 · 今夜预计 🪙${total}` : '出货箱：空';
  }
  if (!kk.length) { inv.innerHTML = '<p class="empty-hint">还没有收获作物<br/>种地或去秘林采集吧～</p>'; return; }
  inv.innerHTML = '';
  for (const k of kk) {
    const def = itemDef(k); const d = document.createElement('div');
    d.className = 'inv-item' + (S.heldItem === k ? ' selected' : '');
    d.title = `${def.cn} · 单价 ${def.sell}（点击放入出货箱，右键选为礼物）`;
    d.innerHTML = `${def.emoji}<span class="quality">${def.star || ''}</span><span class="qty">${S.inventory[k]}</span>`;
    d.onclick = () => shipOne(k);
    d.oncontextmenu = e => {
      e.preventDefault();
      if (def.energy && eatFood(k)) return;
      S.heldItem = S.heldItem === k ? null : k;
      toast(S.heldItem ? `已拿起礼物：${def.cn}` : '放下礼物');
      renderInventory(); save();
    };
    inv.appendChild(d);
  }
}
function openShop() {
  els['shop-coin'].textContent = S.money; const grid = els['shop-grid']; grid.innerHTML = '';
  for (const k of Object.keys(CROPS).filter(k => CROPS[k].seasons.includes(season()))) {
    const def = CROPS[k], card = document.createElement('div'); card.className = 'shop-card';
    card.innerHTML = `<div class="sc-emoji">${def.emoji}</div><div class="sc-name">${def.cn}种子</div><div class="sc-info">🪙<b>${def.buy}</b> · 生长${def.grow}天 · 售${def.sell}</div><button>购买</button>`;
    const btn = card.querySelector('button'); btn.disabled = S.money < def.buy;
    btn.onclick = () => { if (S.money < def.buy) return; S.money -= def.buy; S.seeds[k] = (S.seeds[k] || 0) + 1; S.seed = k; sfx('pop'); els['shop-coin'].textContent = S.money; btn.disabled = S.money < def.buy; updateHUD(); renderHotbar(); save(); toast(`买了 ${def.cn}种子 · 余 🪙${S.money}`); };
    grid.appendChild(card);
  }
  const fert = document.createElement('div'); fert.className = 'shop-card';
  fert.innerHTML = `<div class="sc-emoji">✨</div><div class="sc-name">基础肥料</div><div class="sc-info">🪙<b>${FERTILIZER_COST}</b> · 提高品质 · 库存${S.fertilizer}</div><button>购买</button>`;
  const fbtn = fert.querySelector('button'); fbtn.disabled = S.money < FERTILIZER_COST;
  fbtn.onclick = () => { if (S.money < FERTILIZER_COST) return; S.money -= FERTILIZER_COST; S.fertilizer++; sfx('pop'); els['shop-coin'].textContent = S.money; fbtn.disabled = S.money < FERTILIZER_COST; fert.querySelector('.sc-info').innerHTML = `🪙<b>${FERTILIZER_COST}</b> · 提高品质 · 库存${S.fertilizer}`; updateHUD(); renderHotbar(); save(); toast(`买了基础肥料 · 余 🪙${S.money}`); };
  grid.appendChild(fert);
  // 恋爱道具：达到条件后才上架
  const anyHearts = m => Object.keys(RESIDENTS).some(n => RESIDENTS[n].marry && friendshipHearts(n) >= m);
  const datingTen = () => Object.keys(RESIDENTS).some(n => RESIDENTS[n].marry && relOf(n).dating && friendshipHearts(n) >= 10);
  if (!S.spouse && anyHearts(8)) addRomanceCard(grid, 'bouquet', '💐', '花束', BOUQUET_COST, '向 8 颗心的对象表白，开始交往');
  if (!S.spouse && datingTen()) addRomanceCard(grid, 'pendant', '💗', '美人鱼吊坠', PENDANT_COST, '向 10 颗心的恋人求婚');
  els['shop-mask'].hidden = false;
}
function addRomanceCard(grid, id, emoji, cn, price, desc) {
  const have = S.inventory[id] || 0, card = document.createElement('div'); card.className = 'shop-card';
  card.innerHTML = `<div class="sc-emoji">${emoji}</div><div class="sc-name">${cn}</div><div class="sc-info">🪙<b>${price}</b> · ${desc} · 持有${have}</div><button>购买</button>`;
  const btn = card.querySelector('button'); btn.disabled = S.money < price || have > 0;
  btn.onclick = () => {
    if (S.money < price || (S.inventory[id] || 0) > 0) return;
    S.money -= price; addInv(id); sfx('coin'); els['shop-coin'].textContent = S.money;
    updateHUD(); renderInventory(); save();
    toast(`买了 ${emoji}${cn} · 右键拿在手上，面朝心仪对象按空格送出`);
    openShop();
  };
  grid.appendChild(card);
}
// ---------- 牧场 / 动物 ----------
function openRanch() {
  if (!els['ranch-mask']) return;
  els['ranch-coin'].textContent = S.money;
  const grid = els['ranch-grid']; grid.innerHTML = '';
  const hay = document.createElement('div'); hay.className = 'shop-card';
  hay.innerHTML = `<div class="sc-emoji">🌾</div><div class="sc-name">干草</div><div class="sc-info">🪙<b>${HAY_COST}</b> · 现有${S.hay}</div><button>购买 5 份</button>`;
  const hbtn = hay.querySelector('button'); hbtn.disabled = S.money < HAY_COST * 5;
  hbtn.onclick = () => { const cost = HAY_COST * 5; if (S.money < cost) return; S.money -= cost; S.hay += 5; sfx('pop'); openRanch(); updateHUD(); save(); toast(`买了干草×5 · 余 🪙${S.money}`); };
  grid.appendChild(hay);
  for (const kind of Object.keys(ANIMAL_TYPES)) {
    const def = ANIMAL_TYPES[kind], card = document.createElement('div'); card.className = 'shop-card';
    card.innerHTML = `<div class="sc-emoji">${def.emoji}</div><div class="sc-name">${def.cn}</div><div class="sc-info">🪙<b>${def.cost}</b> · ${def.grow}天长大 · 容量${S.animals.length}/8</div><button>购买</button>`;
    const btn = card.querySelector('button'); btn.disabled = S.money < def.cost || S.animals.length >= 8;
    btn.onclick = () => buyAnimal(kind);
    grid.appendChild(card);
  }
  els['ranch-mask'].hidden = false;
}
function buyAnimal(kind) {
  const def = ANIMAL_TYPES[kind];
  if (!def || S.money < def.cost || S.animals.length >= 8) return;
  S.money -= def.cost; S.animalSeq++;
  const name = ANIMAL_NAMES[(S.animalSeq - 1) % ANIMAL_NAMES.length] + S.animalSeq;
  S.animals.push({ id: S.animalSeq, kind, name, age: 0, fed: false, pettedDay: 0 });
  sfx('coin'); toast(`玛妮：${name}已经送到你的农场啦！`);
  openRanch(); updateHUD(); save();
}
function animalPosition(i) {
  return { x: (22.5 + (i % 4) * 1.35) * TILE, y: (7 + Math.floor(i / 4) * 1.7) * TILE };
}
function facingAnimal() {
  const v = DIRV[player.dir];
  for (let i = 0; i < S.animals.length; i++) {
    const p = animalPosition(i), dx = p.x - player.x, dy = p.y - player.y;
    if (Math.hypot(dx, dy) <= TILE * 1.35 && (dx * v[0] + dy * v[1]) > 0) return { animal: S.animals[i], index: i, pos: p };
  }
  return null;
}
function interactAnimal(hit) {
  const a = hit.animal, def = ANIMAL_TYPES[a.kind];
  if (!a.fed) {
    if (S.hay <= 0) { toast(`${a.name}：${def.emoji} 没有干草了，去玛妮牧场买一些吧`); return; }
    S.hay--; a.fed = true; sfx('pop'); float(hit.pos.x, hit.pos.y - 18, '🌾');
    toast(`${a.name}吃饱了 · 干草剩 ${S.hay}`);
    save(); return;
  }
  if (a.pettedDay !== S.day) {
    a.pettedDay = S.day; sparkle(hit.pos.x, hit.pos.y - 18, '#ffd6e6'); sfx('pop');
    toast(`${a.name}很开心！${a.age >= def.grow ? '明早可能有好东西。' : `还要${def.grow - a.age}天长大。`}`);
    save(); return;
  }
  toast(`${a.name}今天状态很好 ${a.fed ? '已喂食' : '未喂食'} ${a.pettedDay === S.day ? '已抚摸' : ''}`);
}
function animalHouseReport() {
  toast(S.animals.length ? `鸡舍：${S.animals.length}/8 只动物 · 干草 ${S.hay}` : '鸡舍空着，去小镇南边找玛妮买动物吧');
}
function processAnimals(day = S.day) {
  let products = 0, babies = 0;
  for (const a of S.animals) {
    const def = ANIMAL_TYPES[a.kind];
    if (a.age < def.grow) { a.age++; babies++; }
    else if (a.fed) {
      const happy = a.pettedDay === day;
      const big = happy && Math.random() < 0.45;
      addInv(big ? def.bigProduct : def.product);
      products++;
    }
    a.fed = false; a.pettedDay = 0;
  }
  return { products, babies };
}

const MODAL_IDS = ['shop-mask', 'help-mask', 'mail-mask', 'ranch-mask', 'bundle-mask', 'cook-mask', 'social-mask'];
function modalOpen() { return MODAL_IDS.some(id => els[id] && !els[id].hidden); }
function closeModals() { for (const id of MODAL_IDS) if (els[id]) els[id].hidden = true; }

// ---------- 邮件 / 日历 ----------
function todayKey() { return `${SEASON_CN[season()]}-${S.day}`; }
function generateMail() {
  if (S.lastMailDay === S.day && S.lastMailSeasonIdx === S.seasonIdx) return [];
  const key = todayKey(), out = [];
  if (BIRTHDAYS[key]) out.push({ from: '镇长', text: `今天是${BIRTHDAYS[key]}的生日，送一份喜欢的礼物会让好感涨得更快。`, day: S.day, seasonIdx: S.seasonIdx });
  if (FESTIVALS[key]) out.push({ from: '节日公告', text: `今天是「${FESTIVALS[key]}」。广场的村民都在聊这件事，别忘了去镇上看看。`, day: S.day, seasonIdx: S.seasonIdx });
  if (S.day === 2 && season() === 'spring') out.push({ from: '邮差 阿吉', text: '欢迎来到农场！右键储物箱里的物品可以拿在手上，面朝村民按空格就能送礼。', day: S.day, seasonIdx: S.seasonIdx });
  const closeFriend = Object.entries(S.friendship).find(([, v]) => v >= 75 && Math.random() < 0.35);
  if (closeFriend) {
    addInv('berry');
    out.push({ from: closeFriend[0], text: '最近总觉得你把小镇照顾得很好。随信放了一点野莓，希望你喜欢。', day: S.day, seasonIdx: S.seasonIdx });
  }
  if (out.length) S.mail = [...out, ...S.mail].slice(0, 12);
  S.lastMailDay = S.day; S.lastMailSeasonIdx = S.seasonIdx;
  return out;
}
function openMail() {
  if (!els['mail-mask']) return;
  if (generateMail().length) renderInventory();
  els['mail-list'].innerHTML = S.mail.length ? '' : '<p class="empty-hint">今天没有新邮件。</p>';
  for (const m of S.mail) {
    const d = document.createElement('div'); d.className = 'mail-card';
    d.innerHTML = `<b>${m.from}</b><span>${SEASON_CN[SEASONS[m.seasonIdx]] || ''} ${m.day}日</span><p>${m.text}</p>`;
    els['mail-list'].appendChild(d);
  }
  els['calendar-list'].innerHTML = '';
  const keys = Object.keys({ ...BIRTHDAYS, ...FESTIVALS }).filter(k => k.startsWith(SEASON_CN[season()] + '-')).sort((a, b) => Number(a.split('-')[1]) - Number(b.split('-')[1]));
  for (const k of keys) {
    const d = document.createElement('div'); d.className = 'calendar-row' + (k === todayKey() ? ' today' : '');
    d.innerHTML = `<b>${k.split('-')[1]}日</b><span>${FESTIVALS[k] || (BIRTHDAYS[k] + '生日')}</span>`;
    els['calendar-list'].appendChild(d);
  }
  els['mail-mask'].hidden = false;
}

// ---------- 睡觉 ----------
function sleep(passedOut = false) {
  let grown = 0, withered = 0, ready = 0;
  const shippedCount = invCount(S.shipping), shippedGold = invValue(S.shipping);
  if (shippedGold) { S.money += shippedGold; S.shipping = {}; S.heldItem = null; }
  const f = world.farm;
  for (let r = 0; r < f.rows; r++) for (let c = 0; c < f.cols; c++) { const t = f.tiles[r][c]; if (t.crop && t.watered && t.crop.days < CROPS[t.crop.type].grow) { t.crop.days++; grown++; } t.watered = false; }
  const animalReport = processAnimals(S.day);
  S.day++; let seasonChanged = false;
  if (S.day > DAYS_PER_SEASON) { S.day = 1; S.seasonIdx = (S.seasonIdx + 1) % 4; seasonChanged = true; }
  if (seasonChanged) { for (let r = 0; r < f.rows; r++) for (let c = 0; c < f.cols; c++) { const t = f.tiles[r][c]; if (t.crop && !CROPS[t.crop.type].seasons.includes(season())) { t.crop = null; t.fertilized = false; withered++; } } setSeasonClass(); }
  S.giftedToday = {};
  S.weather = S.rainTomorrow ? 'rain' : 'sunny';
  S.rainTomorrow = Math.random() < (season() === 'winter' ? 0.18 : 0.30);
  if (S.weather === 'rain') for (let r = 0; r < f.rows; r++) for (let c = 0; c < f.cols; c++) if (f.tiles[r][c].tilled) f.tiles[r][c].watered = true;
  syncRain();
  scatterForage(world.forest, 11);                 // 秘林采集物每天刷新
  if (world.desert) scatterForageKinds(world.desert, 8, ['cactusFruit', 'coconut']);
  if (world.hotspring) scatterForageKinds(world.hotspring, 5, ['mountainHerb', 'mushroom']);
  if (world.mountain) scatterForageKinds(world.mountain, 6, ['mountainHerb', 'acorn']);
  if (world.island) scatterForageKinds(world.island, 8, ['coconut', 'flowerF', 'herb']);
  if (world.deepforest) scatterForageKinds(world.deepforest, 10, ['glowFern', 'mushroom', 'berry']);
  world.mine = buildMine();                         // 矿洞每天刷新矿石
  const wed = doWedding();                          // 昨晚求婚成功，今晨完婚
  const chores = householdChores();                 // 配偶 / 室友帮忙浇地喂食
  growChildren();                                   // 孩子长大一点
  if (S.spouse || S.roommate || S.children.length) syncHousehold();   // 矿洞已重建，确保家庭成员就位
  S.energy = passedOut ? Math.round(S.maxEnergy * 0.5) : S.maxEnergy;
  S.time = DAY_START;
  // 在卧室床边醒来
  player.area = 'home'; player.x = world.home.spawn.x; player.y = world.home.spawn.y; player.dir = 'down';
  for (let r = 0; r < f.rows; r++) for (let c = 0; c < f.cols; c++) { const t = f.tiles[r][c]; if (t.crop && t.crop.days >= CROPS[t.crop.type].grow) ready++; }
  const mail = generateMail();

  els['sleep-title'].textContent = passedOut ? '你累瘫了…😵' : (S.weather === 'rain' ? '雨声中睡去…🌧️' : '晚安…🌙');
  const lines = [];
  if (shippedCount) lines.push(`📦 出货 ${shippedCount} 件，收入 🪙${shippedGold}`);
  if (seasonChanged) lines.push(`季节更替 → ${SEASON_CN[season()]}天`);
  lines.push(`🌱 ${grown} 株作物长大了`);
  if (ready) lines.push(`✅ ${ready} 株可以收获`);
  if (withered) lines.push(`🥀 ${withered} 株过季枯萎`);
  if (animalReport.products) lines.push(`🥚 动物产出 ${animalReport.products} 件`);
  if (animalReport.babies) lines.push(`🐣 ${animalReport.babies} 只小动物长大了一点`);
  lines.push(S.weather === 'rain' ? '☔ 今天下雨，自动浇好了水' : (S.rainTomorrow ? '🌤️ 预报：明天有雨' : '☀️ 今天是好天气'));
  if (chores && (chores.watered || chores.fed)) lines.push(`💞 ${chores.who} 帮你浇了 ${chores.watered} 块地、喂了 ${chores.fed} 只动物`);
  if (mail.length) lines.push(`📬 新邮件：${mail.map(m => m.from).join('、')}`);
  els['sleep-report'].textContent = lines.join('\n');
  if (wed) els['sleep-title'].textContent = `💍 你和${wed}结婚了！`;
  els['fade-sleep'].hidden = false; closeModals();
  setTimeout(() => {
    els['fade-sleep'].hidden = true; banner(AREA_META.home.cn); updateHUD(); renderInventory(); renderHotbar(); save();
    if (wed) playScene([
      { who: '旁白', text: `星之谷的清晨，鹈鹕镇的人都来道贺。你和${wed}在喷泉边交换了誓言。` },
      { who: wed, expr: 'blush', text: '从今天起，这片农场就是我们共同的家了。' },
      { who: '旁白', text: `${wed}搬进了你的农场，往后每个清晨都会帮你照看作物与动物。` },
    ]);
  }, 2200);
}

// ---------- 天气 / 粒子 ----------
function syncRain() { raindrops.length = 0; if (S.weather === 'rain') for (let i = 0; i < 70; i++) raindrops.push({ x: Math.random() * VIEW_W, y: Math.random() * VIEW_H, v: 260 + Math.random() * 180, len: 8 + Math.random() * 8 }); }
function puff(x, y, color, n) { for (let i = 0; i < n; i++) particles.push(mkP(x, y, color, 70, 1)); }
function droplets(x, y) { for (let i = 0; i < 8; i++) particles.push(mkP(x, y - 8, '#6cb6e0', 90, 1.4)); }
function sparkle(x, y, color) { for (let i = 0; i < 16; i++) particles.push(mkP(x, y, i % 2 ? '#fff4c8' : color, 150, 1.2)); }
function mkP(x, y, color, sp, gg) { const a = Math.random() * Math.PI * 2, s = Math.random() * sp; return { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, life: 1, color, g: gg }; }
function float(x, y, text) { floats.push({ x, y, text, life: 1 }); }

// ---------- 绘制：地面 ----------
const GROUND = {
  grass: ['#8fc763', '#98ce6c'], forest: ['#6aa856', '#74b25f'], sand: ['#ecd9a6', '#e6d099'],
  path: ['#cdb79a', '#c2ac8c'], water: ['#5aa0d0', '#4f93c4'], floor: ['#caa97e', '#bfa074'], mine: ['#5e5a62', '#55515a'],
  desert: ['#e7c36f', '#dcb45e'], stone: ['#9a9288', '#8f877e'], hotwater: ['#7fc8c4', '#8fd8d0'],
  summit: ['#8ea0a2', '#9ba9a8'], jungle: ['#4f9a58', '#5aa865'], lava: ['#d75a2c', '#b93f25'], deepforest: ['#3f7b4f', '#356b45'],
};
function drawGround(c, r, t, sx, sy, time) {
  const pal = GROUND[t.ground] || GROUND.grass;
  if (t.ground === 'grass' && IMG.grass && IMG.grass.ok) { g.drawImage(IMG.grass, sx, sy, TILE, TILE); }
  else if (t.tilled && IMG.soil && IMG.soil.ok) { g.drawImage(IMG.soil, sx, sy, TILE, TILE); }
  else {
    g.fillStyle = pal[(c + r) % 2]; g.fillRect(sx, sy, TILE, TILE);
    if (t.ground === 'water' || t.ground === 'hotwater' || t.ground === 'lava') {
      const alpha = t.ground === 'lava' ? .34 : .22;
      for (let j = 0; j < 3; j++) { const wy = sy + 9 + j * 13 + Math.sin(time * 2 + c + j) * 3; g.strokeStyle = `rgba(255,255,255,${alpha})`; g.lineWidth = 2; g.beginPath(); g.moveTo(sx + 6, wy); g.lineTo(sx + TILE - 6, wy); g.stroke(); }
    } else if (['grass', 'forest', 'jungle', 'deepforest', 'summit'].includes(t.ground)) {
      g.strokeStyle = 'rgba(70,120,50,.4)'; g.lineWidth = 2; g.lineCap = 'round';
      for (let i = 0; i < 2; i++) { const bx = sx + 9 + ((t.h >> (i * 4)) & 28), by = sy + 14 + ((t.h >> (i * 5 + 2)) & 22); g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + 2, by - 6); g.stroke(); }
    } else if (t.ground === 'path') {
      g.strokeStyle = 'rgba(120,96,64,.3)'; g.strokeRect(sx + 4.5, sy + 4.5, TILE - 9, TILE - 9);
    } else if (t.ground === 'floor') {
      g.strokeStyle = 'rgba(120,86,50,.34)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(sx, sy + TILE - 0.5); g.lineTo(sx + TILE, sy + TILE - 0.5); g.stroke();   // 木板横缝
      const off = (r % 2) * (TILE / 2);
      g.beginPath(); g.moveTo(sx + off + 0.5, sy); g.lineTo(sx + off + 0.5, sy + TILE); g.stroke();      // 错缝竖纹
      g.strokeStyle = 'rgba(255,240,210,.10)'; g.beginPath(); g.moveTo(sx, sy + 0.5); g.lineTo(sx + TILE, sy + 0.5); g.stroke();
    } else if (t.ground === 'mine') {
      g.strokeStyle = 'rgba(25,22,28,.28)'; g.lineWidth = 1;
      g.strokeRect(sx + 4.5, sy + 4.5, TILE - 9, TILE - 9);
      g.fillStyle = 'rgba(210,205,190,.16)';
      if ((t.h % 5) === 0) g.fillRect(sx + 10, sy + 12, 5, 3);
      if ((t.h % 7) === 0) g.fillRect(sx + 30, sy + 30, 4, 2);
    }
  }
  // 耕地
  if (t.tilled && !(IMG.soil && IMG.soil.ok)) {
    g.fillStyle = t.watered ? '#583a25' : '#7c5538'; g.fillRect(sx + 2, sy + 2, TILE - 4, TILE - 4);
    g.strokeStyle = t.watered ? 'rgba(35,22,12,.55)' : 'rgba(58,38,20,.4)'; g.lineWidth = 2;
    for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(sx + 5, sy + k * TILE / 4); g.lineTo(sx + TILE - 5, sy + k * TILE / 4); g.stroke(); }
    if (t.watered) { g.fillStyle = 'rgba(90,150,200,.18)'; g.fillRect(sx + 2, sy + 2, TILE - 4, TILE - 4); }
    if (t.fertilized) {
      g.fillStyle = 'rgba(255,224,122,.55)';
      for (let i = 0; i < 5; i++) g.fillRect(sx + 8 + ((t.h >> i) & 24), sy + 8 + ((t.h >> (i + 5)) & 24), 2, 2);
    }
  }
}

// 平面物件（地面上，画在角色之前）
function drawFlat(t, sx, sy, time) {
  const o = t.obj;
  if (!o) { if (t.crop) drawCrop(sx, sy, t.crop); return; }
  if (o.type === 'warp') {
    const p = 0.5 + 0.5 * Math.sin(time * 3);
    g.fillStyle = `rgba(255,225,140,${0.16 + 0.12 * p})`; g.fillRect(sx, sy, TILE, TILE);
    g.font = `${Math.floor(TILE * 0.7)}px "Segoe UI Emoji",serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.globalAlpha = 0.85 + 0.15 * p; g.fillText('⛩️', sx + TILE / 2, sy + TILE / 2 - 2); g.globalAlpha = 1; g.textBaseline = 'alphabetic';
  } else if (o.type === 'forage') {
    const by = Math.sin(time * 2 + o.bob) * 2;
    g.fillStyle = 'rgba(255,240,170,.35)'; g.beginPath(); g.arc(sx + TILE / 2, sy + TILE / 2 + by, 13, 0, 7); g.fill();
    g.font = `${Math.floor(TILE * 0.6)}px "Segoe UI Emoji",serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(FORAGE[o.item].emoji, sx + TILE / 2, sy + TILE / 2 + by); g.textBaseline = 'alphabetic';
  } else if (o.type === 'flower') {
    g.font = '20px "Segoe UI Emoji",serif'; g.textAlign = 'center'; g.fillText('🌷', sx + TILE / 2, sy + TILE - 10);
  } else if (o.type === 'hrug') {
    g.fillStyle = '#b5546a'; g.fillRect(sx + 2, sy + 2, TILE - 4, TILE - 4);
    g.strokeStyle = '#e8c878'; g.lineWidth = 2.5; g.strokeRect(sx + 6, sy + 6, TILE - 12, TILE - 12);
    g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(sx + 2, sy + 2, TILE - 4, 3);
    g.fillStyle = '#e8c878'; g.beginPath(); g.arc(sx + TILE / 2, sy + TILE / 2, 3, 0, 7); g.fill();
  } else if (o.type === 'mat') {
    g.fillStyle = '#9a7b54'; g.fillRect(sx + 9, sy + 14, TILE - 18, TILE - 22);
    g.strokeStyle = 'rgba(60,42,24,.5)'; g.lineWidth = 1; g.strokeRect(sx + 9.5, sy + 14.5, TILE - 19, TILE - 23);
  }
}
function drawCrop(sx, sy, crop) {
  const def = CROPS[crop.type], cx = sx + TILE / 2, baseY = sy + TILE - 7, ratio = Math.min(1, crop.days / def.grow);
  if (crop.days >= def.grow) {
    g.fillStyle = 'rgba(255,240,170,.4)'; g.beginPath(); g.arc(cx, sy + TILE / 2 - 1, 15, 0, 7); g.fill();
    g.font = `${Math.floor(TILE * 0.62)}px "Segoe UI Emoji",serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(def.emoji, cx, sy + TILE / 2); g.textBaseline = 'alphabetic'; return;
  }
  const hgt = 5 + ratio * 22; g.strokeStyle = '#5b8f3e'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, baseY); g.lineTo(cx, baseY - hgt); g.stroke();
  const leaves = 1 + Math.floor(ratio * 3); g.fillStyle = ratio > 0.66 ? def.hue : '#6fae4a';
  for (let i = 0; i < leaves; i++) { const ly = baseY - 3 - i * (hgt / leaves), side = (i % 2) ? 1 : -1; g.save(); g.translate(cx + side * (4 + ratio * 3), ly); g.rotate(side * 0.5); g.beginPath(); g.ellipse(0, 0, 5 + ratio * 3, 3 + ratio * 1.5, 0, 0, 7); g.fill(); g.restore(); }
  if (ratio > 0.66) { g.fillStyle = def.hue; g.beginPath(); g.arc(cx, baseY - hgt, 4, 0, 7); g.fill(); }
}

function drawFarmFeature(o, sx, sy, time) {
  const w = (o.w || 1) * TILE, h = (o.h || 1) * TILE, cx = sx + w / 2, base = sy + h;
  g.fillStyle = 'rgba(55,35,20,.22)';
  g.beginPath(); g.ellipse(cx, base - 5, w * 0.43, 10, 0, 0, 7); g.fill();
  if (o.type === 'farmhouse') {
    g.fillStyle = '#8f4f3e'; g.beginPath(); g.moveTo(sx - 8, sy + TILE * 1.65); g.lineTo(cx, sy - 12); g.lineTo(sx + w + 8, sy + TILE * 1.65); g.fill();
    g.fillStyle = '#b9664f'; g.fillRect(sx + 10, sy + TILE * 1.2, w - 20, 16);
    g.fillStyle = '#d9b77e'; g.fillRect(sx + 10, sy + TILE * 1.6, w - 20, h - TILE * 1.55);
    g.strokeStyle = 'rgba(88,52,28,.28)'; g.lineWidth = 2;
    for (let y = sy + TILE * 1.85; y < base - 8; y += 16) { g.beginPath(); g.moveTo(sx + 14, y); g.lineTo(sx + w - 14, y); g.stroke(); }
    g.fillStyle = '#72452a'; g.fillRect(cx - 15, base - 48, 30, 44);
    g.fillStyle = '#f2d079'; g.beginPath(); g.arc(cx + 9, base - 27, 2.5, 0, 7); g.fill();
    for (const x of [sx + 45, sx + w - 67]) {
      g.fillStyle = '#8fc0d8'; g.fillRect(x, base - 82, 28, 24);
      g.strokeStyle = '#6b4327'; g.lineWidth = 3; g.strokeRect(x, base - 82, 28, 24);
      g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 14, base - 82); g.lineTo(x + 14, base - 58); g.moveTo(x, base - 70); g.lineTo(x + 28, base - 70); g.stroke();
    }
    g.fillStyle = '#5b3823'; g.fillRect(sx + w - 56, sy + 10, 18, 36);
    g.fillStyle = '#e4c16e'; g.font = 'bold 17px "Gaegu","Microsoft YaHei",sans-serif'; g.textAlign = 'center'; g.fillText('FARM', cx, sy + TILE * 1.48);
  } else if (o.type === 'animalhouse') {
    g.fillStyle = '#8a4b30'; g.beginPath(); g.moveTo(sx - 5, sy + TILE * 1.35); g.lineTo(cx, sy - 9); g.lineTo(sx + w + 5, sy + TILE * 1.35); g.fill();
    g.fillStyle = '#c2864f'; g.fillRect(sx + 10, sy + TILE * 1.25, w - 20, h - TILE * 1.2);
    g.strokeStyle = 'rgba(90,50,22,.35)'; g.lineWidth = 2;
    for (let x = sx + 24; x < sx + w - 8; x += 26) { g.beginPath(); g.moveTo(x, sy + TILE * 1.35); g.lineTo(x, base - 8); g.stroke(); }
    g.fillStyle = '#6b3f25'; g.fillRect(cx - 18, base - 52, 36, 48);
    g.fillStyle = '#2f251c'; g.fillRect(cx - 11, base - 38, 22, 34);
    g.fillStyle = '#fff0c0'; g.font = '22px "Segoe UI Emoji",serif'; g.textAlign = 'center'; g.fillText('🐔', cx, sy + TILE * 1.1);
    g.fillStyle = '#f0d18a'; g.fillRect(sx + 20, base - 43, 28, 21); g.fillStyle = '#8fc0d8'; g.fillRect(sx + w - 48, base - 43, 28, 21);
  } else if (o.type === 'shippingbin') {
    const lid = Math.sin(time * 2) * 1.5;
    g.fillStyle = '#5f3d27'; g.fillRect(sx + 10, sy + 32, w - 20, h - 38);
    g.fillStyle = '#8a5a34'; g.fillRect(sx + 5, sy + 24 + lid, w - 10, 16);
    g.fillStyle = '#d8c39a'; g.fillRect(sx + 20, sy + 48, w - 40, 30);
    g.strokeStyle = '#7a4a2a'; g.lineWidth = 3; g.strokeRect(sx + 20, sy + 48, w - 40, 30);
    g.fillStyle = '#f3d38a'; g.font = '24px "Segoe UI Emoji",serif'; g.textAlign = 'center'; g.fillText('📦', cx, base - 14);
  } else if (o.type === 'workshop') {
    g.fillStyle = '#6f4930'; g.beginPath(); g.moveTo(sx - 5, sy + TILE); g.lineTo(cx, sy - 7); g.lineTo(sx + w + 5, sy + TILE); g.fill();
    g.fillStyle = '#b98756'; g.fillRect(sx + 8, sy + TILE - 2, w - 16, h - TILE + 4);
    g.fillStyle = '#4a3222'; for (let x = sx + 22; x < sx + w; x += 42) g.fillRect(x, sy + TILE - 2, 6, h - TILE + 4);
    g.fillStyle = '#fff0c0'; g.font = '18px "Segoe UI Emoji",serif'; g.textAlign = 'center'; g.fillText('⚙️', cx, sy + TILE + 22);
  } else if (o.type === 'fountain') {
    const water = 0.5 + 0.5 * Math.sin(time * 4);
    g.fillStyle = '#8d949c'; g.beginPath(); g.ellipse(cx, base - 28, w * 0.38, 24, 0, 0, 7); g.fill();
    g.fillStyle = '#6f777f'; g.beginPath(); g.ellipse(cx, base - 28, w * 0.31, 17, 0, 0, 7); g.fill();
    g.fillStyle = '#5aa0d0'; g.beginPath(); g.ellipse(cx, base - 31, w * 0.27, 13, 0, 0, 7); g.fill();
    g.fillStyle = '#8f969e'; g.fillRect(cx - 7, sy + 42, 14, 58);
    g.fillStyle = `rgba(185,225,250,${0.55 + water * 0.25})`; g.beginPath(); g.ellipse(cx, sy + 38, 7 + water * 2, 22 + water * 5, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(235,250,255,.62)'; g.lineWidth = 2;
    for (const dx of [-22, 22]) { g.beginPath(); g.moveTo(cx, sy + 52); g.quadraticCurveTo(cx + dx, sy + 74, cx + dx * 0.9, base - 38); g.stroke(); }
  } else if (o.type === 'bus') {
    g.fillStyle = '#cf9b2f'; g.fillRect(sx + 12, sy + 30, w - 24, h - 44);
    g.fillStyle = '#f0c45a'; g.fillRect(sx + 18, sy + 18, w - 36, 28);
    g.fillStyle = '#385a75'; for (let x = sx + 32; x < sx + w - 48; x += 36) g.fillRect(x, sy + 24, 24, 17);
    g.fillStyle = '#6a3f25'; g.fillRect(sx + w - 48, sy + 48, 28, h - 66);
    g.fillStyle = '#2f2f34'; for (const x of [sx + 36, sx + w - 48]) { g.beginPath(); g.arc(x, base - 18, 12, 0, 7); g.fill(); }
    g.fillStyle = '#f6e7b0'; g.font = 'bold 16px "Gaegu","Microsoft YaHei",sans-serif'; g.textAlign = 'center'; g.fillText('BUS', cx, sy + 38);
  }
}

// 立体物件（与角色一起按 y 排序）
function drawTall(o, sx, sy, time) {
  if (o.ax !== undefined && !o.anchor) return;
  if (['farmhouse', 'animalhouse', 'shippingbin', 'workshop', 'fountain', 'bus'].includes(o.type) && o.w > 1) {
    drawFarmFeature(o, sx, sy, time);
    return;
  }
  const cx = sx + TILE / 2;
  if (o.type === 'tree') {
    const sway = Math.sin(time * 1.4 + o.v) * 2;
    g.fillStyle = '#6b4a2e'; g.fillRect(cx - 4, sy + TILE - 22, 8, 22);
    for (const [dy, rr, col] of [[-6, 19, '#3f7a3a'], [-18, 16, '#4f9148'], [-28, 11, '#5da256']]) {
      g.fillStyle = col; g.beginPath(); g.arc(cx + sway, sy + TILE + dy - 12, rr, 0, 7); g.fill();
    }
  } else if (o.type === 'bush') {
    g.fillStyle = '#4f9148'; g.beginPath(); g.arc(cx, sy + TILE - 14, 16, 0, 7); g.fill(); g.fillStyle = '#5da256'; g.beginPath(); g.arc(cx - 5, sy + TILE - 18, 9, 0, 7); g.fill();
  } else if (o.type === 'rock') {
    g.fillStyle = '#8a8f96'; g.beginPath(); g.moveTo(sx + 8, sy + TILE - 4); g.lineTo(sx + 14, sy + 16); g.lineTo(sx + TILE - 12, sy + 14); g.lineTo(sx + TILE - 6, sy + TILE - 4); g.fill(); g.fillStyle = '#a8aeb6'; g.fillRect(sx + 16, sy + 18, 12, 8);
  } else if (o.type === 'minewall') {
    g.fillStyle = '#3d3942'; g.fillRect(sx, sy, TILE, TILE);
    g.fillStyle = '#504b55'; g.fillRect(sx + 3, sy + 4, TILE - 6, TILE - 8);
    g.strokeStyle = 'rgba(20,18,24,.45)'; g.lineWidth = 2; g.strokeRect(sx + 4, sy + 5, TILE - 8, TILE - 10);
  } else if (o.type === 'mineRock') {
    const oreCol = { copperOre: '#c8753d', ironOre: '#b8c0ca', coal: '#2a2a2d', goldOre: '#d8b13d', iridiumOre: '#9ad6e8', volcanoShard: '#e05a32', geode: '#b8a0d8', quartz: '#e8e8ff' }[o.ore];
    g.fillStyle = '#777982'; g.beginPath();
    g.moveTo(sx + 7, sy + TILE - 5); g.lineTo(sx + 12, sy + 18); g.lineTo(sx + 24, sy + 9); g.lineTo(sx + TILE - 10, sy + 17); g.lineTo(sx + TILE - 5, sy + TILE - 6); g.fill();
    g.fillStyle = '#9699a2'; g.fillRect(sx + 15, sy + 19, 13, 7);
    if (oreCol) {
      g.fillStyle = oreCol;
      g.beginPath(); g.arc(sx + 18, sy + 25, 3.2, 0, 7); g.arc(sx + 31, sy + 20, 2.8, 0, 7); g.arc(sx + 34, sy + 32, 2.4, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(sx + 17, sy + 23, 3, 1);
    }
  } else if (o.type === 'cactus') {
    g.fillStyle = '#2f8a4f'; g.fillRect(cx - 6, sy + 12, 12, TILE - 14);
    g.fillRect(cx - 18, sy + 26, 8, 18); g.fillRect(cx + 10, sy + 20, 8, 22);
    g.fillStyle = '#49ad67'; g.fillRect(cx - 3, sy + 14, 3, TILE - 19);
    g.fillStyle = '#e88aa0'; g.beginPath(); g.arc(cx + 1, sy + 10, 4, 0, 7); g.fill();
  } else if (o.type === 'palm') {
    g.fillStyle = '#8a5a34'; g.save(); g.translate(cx, sy + TILE - 4); g.rotate(-0.15); g.fillRect(-5, -34, 10, 34); g.restore();
    for (let i = 0; i < 6; i++) {
      const ang = i / 6 * Math.PI * 2 + Math.sin(time) * 0.04;
      g.fillStyle = i % 2 ? '#3f8a48' : '#4fa45e';
      g.beginPath(); g.ellipse(cx + Math.cos(ang) * 14, sy + 12 + Math.sin(ang) * 9, 20, 6, ang, 0, 7); g.fill();
    }
    g.fillStyle = '#8a5a34'; g.beginPath(); g.arc(cx - 5, sy + 18, 4, 0, 7); g.arc(cx + 4, sy + 17, 4, 0, 7); g.fill();
  } else if (o.type === 'boat') {
    g.fillStyle = '#6b4327'; g.beginPath(); g.moveTo(sx + 5, sy + TILE - 18); g.lineTo(sx + TILE - 5, sy + TILE - 18); g.lineTo(sx + TILE - 13, sy + TILE - 4); g.lineTo(sx + 13, sy + TILE - 4); g.fill();
    g.fillStyle = '#d8c39a'; g.fillRect(cx - 3, sy + 10, 6, 25);
    g.fillStyle = '#f4e6be'; g.beginPath(); g.moveTo(cx + 3, sy + 12); g.lineTo(cx + 22, sy + 25); g.lineTo(cx + 3, sy + 34); g.fill();
  } else if (o.type === 'signpost') {
    g.fillStyle = '#6b4327'; g.fillRect(cx - 3, sy + 15, 6, TILE - 17);
    g.fillStyle = '#b07a48'; g.fillRect(sx + 6, sy + 9, TILE - 12, 18);
    g.strokeStyle = '#6b4327'; g.lineWidth = 2; g.strokeRect(sx + 6, sy + 9, TILE - 12, 18);
    g.fillStyle = '#fff0c0'; g.font = 'bold 12px "Gaegu","Microsoft YaHei",sans-serif'; g.textAlign = 'center'; g.fillText('?', cx, sy + 23);
  } else if (o.type === 'seedCache') {
    g.fillStyle = '#6b4327'; g.fillRect(sx + 8, sy + 18, TILE - 16, TILE - 20);
    g.fillStyle = '#9a6238'; g.fillRect(sx + 6, sy + 14, TILE - 12, 9);
    const def = CROPS[o.crop]; g.font = '18px "Segoe UI Emoji",serif'; g.textAlign = 'center'; g.fillText(def ? def.emoji : '🌰', cx, sy + TILE - 10);
  } else if (o.type === 'viewpoint') {
    g.fillStyle = '#707982'; g.beginPath(); g.ellipse(cx, sy + TILE - 12, 19, 9, 0, 0, 7); g.fill();
    g.fillStyle = '#d8edff'; g.font = '22px "Segoe UI Emoji",serif'; g.textAlign = 'center'; g.fillText('🔭', cx, sy + TILE - 15);
  } else if (o.type === 'ancientShrine') {
    const pulse = 0.5 + 0.5 * Math.sin(time * 3);
    g.fillStyle = '#5e6b52'; g.fillRect(sx + 9, sy + 16, TILE - 18, TILE - 18);
    g.fillStyle = `rgba(150,255,185,${0.2 + pulse * 0.25})`; g.beginPath(); g.arc(cx, sy + 23, 15, 0, 7); g.fill();
    g.fillStyle = '#b9ffcf'; g.font = '18px "Segoe UI Emoji",serif'; g.textAlign = 'center'; g.fillText('✦', cx, sy + 29);
  } else if (o.type === 'furnace') {
    const glow = 0.45 + 0.35 * Math.sin(time * 6 + sx);
    g.fillStyle = '#5a4e48'; g.fillRect(sx + 7, sy + 8, TILE - 14, TILE - 10);
    g.fillStyle = '#3a3030'; g.fillRect(sx + 12, sy + 17, TILE - 24, TILE - 18);
    g.fillStyle = `rgba(255,120,42,${0.25 + glow * 0.35})`; g.beginPath(); g.arc(cx, sy + TILE - 17, 12, 0, 7); g.fill();
    g.fillStyle = '#ff7a2c'; g.beginPath(); g.moveTo(cx - 6, sy + TILE - 9); g.quadraticCurveTo(cx, sy + TILE - 27 - glow * 5, cx + 6, sy + TILE - 9); g.fill();
    g.fillStyle = '#d1c4b8'; g.fillRect(sx + 9, sy + 8, TILE - 18, 4);
  } else if (o.type === 'mayoMachine') {
    g.fillStyle = '#e8ddc4'; g.fillRect(sx + 8, sy + 8, TILE - 16, TILE - 10);
    g.fillStyle = '#b86a4a'; g.fillRect(sx + 12, sy + 12, TILE - 24, 7);
    g.fillStyle = '#f5f0d8'; g.beginPath(); g.arc(cx, sy + TILE - 18, 11, 0, 7); g.fill();
    g.fillStyle = '#d0a64a'; g.beginPath(); g.arc(cx, sy + TILE - 18, 5, 0, 7); g.fill();
    g.fillStyle = '#6b4327'; g.fillRect(sx + 14, sy + TILE - 10, TILE - 28, 5);
  } else if (o.type === 'cheesePress') {
    g.fillStyle = '#8a5a34'; g.fillRect(sx + 8, sy + 11, TILE - 16, TILE - 12);
    g.fillStyle = '#6b4327'; g.fillRect(sx + 11, sy + 7, TILE - 22, 6);
    g.fillStyle = '#f0c95a'; g.beginPath(); g.ellipse(cx, sy + TILE - 18, 13, 9, 0, 0, 7); g.fill();
    g.fillStyle = '#d8a93d'; g.beginPath(); g.arc(cx - 4, sy + TILE - 18, 2, 0, 7); g.arc(cx + 5, sy + TILE - 20, 2, 0, 7); g.fill();
    g.fillStyle = '#4a2e1c'; g.fillRect(cx - 2, sy + 3, 4, 12);
  } else if (o.type === 'lamp') {
    g.fillStyle = '#3a2c22'; g.fillRect(cx - 3, sy + 10, 6, TILE - 12); const lit = time >= 19 * 60 || time < 6 * 60;
    g.fillStyle = lit ? '#ffe79a' : '#9a8c5a'; g.beginPath(); g.arc(cx, sy + 10, 7, 0, 7); g.fill(); if (lit) { g.fillStyle = 'rgba(255,231,154,.3)'; g.beginPath(); g.arc(cx, sy + 10, 16, 0, 7); g.fill(); }
  } else if (o.type === 'bed') {
    g.fillStyle = '#7a4a8a'; g.fillRect(sx + 4, sy + 6, TILE - 8, TILE - 10);
    g.fillStyle = '#f0e6d2'; g.fillRect(sx + 6, sy + 8, TILE - 12, 12); g.fillStyle = '#c98aa6'; g.fillRect(sx + 6, sy + 22, TILE - 12, TILE - 30);
    g.fillStyle = '#5a3568'; g.fillRect(sx + 4, sy + 6, TILE - 8, 4);
  } else if (o.type === 'crib') {
    g.fillStyle = '#b8895a'; g.fillRect(sx + 8, sy + 12, TILE - 16, TILE - 18);
    g.fillStyle = '#fff2dc'; g.fillRect(sx + 11, sy + 16, TILE - 22, 8);
    g.strokeStyle = '#8a6038'; g.lineWidth = 1.4;
    for (let i = 0; i <= 4; i++) { const bx = sx + 8 + i * (TILE - 16) / 4; g.beginPath(); g.moveTo(bx, sy + 12); g.lineTo(bx, sy + 22); g.stroke(); }
    g.font = '13px "Segoe UI Emoji",serif'; g.textAlign = 'center'; g.fillText('🧸', cx, sy + TILE - 8);
  } else if (o.type === 'shopdoor') {
    g.fillStyle = '#8a5a36'; g.fillRect(sx + 6, sy + 4, TILE - 12, TILE - 6); g.fillStyle = '#caa06a'; g.fillRect(sx + 10, sy + 8, TILE - 20, TILE - 12);
    g.fillStyle = '#3a2a1c'; g.font = '14px "Segoe UI Emoji",sans-serif'; g.textAlign = 'center'; g.fillText('🛒', cx, sy + TILE - 14);
  } else if (o.type === 'ranchdoor') {
    g.fillStyle = '#6a4428'; g.fillRect(sx + 6, sy + 4, TILE - 12, TILE - 6);
    g.fillStyle = '#a06a3d'; g.fillRect(sx + 10, sy + 8, TILE - 20, TILE - 12);
    g.fillStyle = '#fff0c0'; g.font = '14px "Segoe UI Emoji",sans-serif'; g.textAlign = 'center'; g.fillText('🐮', cx, sy + TILE - 13);
  } else if (o.type === 'communitydoor') {
    g.fillStyle = '#5c644f'; g.fillRect(sx + 6, sy + 4, TILE - 12, TILE - 6);
    g.fillStyle = '#8a8f72'; g.fillRect(sx + 10, sy + 8, TILE - 20, TILE - 12);
    g.fillStyle = '#f3e4a8'; g.font = '14px "Segoe UI Emoji",sans-serif'; g.textAlign = 'center'; g.fillText('🏛️', cx, sy + TILE - 13);
  } else if (o.type === 'animalhouse') {
    g.fillStyle = '#7a4a2a'; g.fillRect(sx + 8, sy + 8, TILE - 16, TILE - 8);
    g.fillStyle = '#c08a52'; g.fillRect(sx + 12, sy + 14, TILE - 24, TILE - 14);
    g.fillStyle = '#fff0c0'; g.font = '14px "Segoe UI Emoji",sans-serif'; g.textAlign = 'center'; g.fillText('🐔', cx, sy + TILE - 12);
  } else if (o.type === 'blacksmithdoor') {
    g.fillStyle = '#4f5662'; g.fillRect(sx + 6, sy + 4, TILE - 12, TILE - 6);
    g.fillStyle = '#6a707a'; g.fillRect(sx + 10, sy + 8, TILE - 20, TILE - 12);
    g.fillStyle = '#f0c15a'; g.font = '14px "Segoe UI Emoji",sans-serif'; g.textAlign = 'center'; g.fillText('⚒️', cx, sy + TILE - 13);
  } else if (o.type === 'shippingbin') {
    g.fillStyle = '#6b4327'; g.fillRect(sx + 5, sy + 12, TILE - 10, TILE - 12);
    g.fillStyle = '#8a5a34'; g.fillRect(sx + 3, sy + 9, TILE - 6, 8);
    g.fillStyle = '#d8c39a'; g.fillRect(sx + 9, sy + 18, TILE - 18, 14);
    g.fillStyle = '#7a4a2a'; g.fillRect(sx + 11, sy + 20, TILE - 22, 2);
    g.fillStyle = '#f3d38a'; g.font = '13px "Segoe UI Emoji",sans-serif'; g.textAlign = 'center'; g.fillText('📦', cx, sy + TILE - 8);
  } else if (o.type === 'building') {
    if (o.roof) { g.fillStyle = o.shop ? '#b85c4a' : (o.tint || '#9a5c4a'); g.beginPath(); g.moveTo(sx - 2, sy + TILE); g.lineTo(cx, sy - 8); g.lineTo(sx + TILE + 2, sy + TILE); g.fill(); }
    else { g.fillStyle = o.tint ? shade(o.tint, 30) : '#d8c39a'; g.fillRect(sx, sy, TILE, TILE); g.strokeStyle = 'rgba(90,60,30,.3)'; g.strokeRect(sx + 2, sy + 2, TILE - 4, TILE - 4); if (o.door) { g.fillStyle = '#6b4327'; g.fillRect(cx - 9, sy + 14, 18, TILE - 14); } else { g.fillStyle = '#9fc4d8'; g.fillRect(sx + 9, sy + 12, 12, 12); g.fillRect(sx + TILE - 21, sy + 12, 12, 12); } }
  } else if (o.type === 'wall') {
    g.fillStyle = '#b98e74'; g.fillRect(sx, sy, TILE, TILE);
    g.fillStyle = 'rgba(255,240,220,.08)'; for (let x = sx + 7; x < sx + TILE; x += 11) g.fillRect(x, sy + 3, 2, TILE - 9);   // 壁纸竖条
    g.fillStyle = '#a87c62'; g.fillRect(sx, sy, TILE, 3);                 // 顶沿
    g.fillStyle = '#8a6047'; g.fillRect(sx, sy + TILE - 6, TILE, 6);      // 踢脚线
    if (o.window) {
      const day = time >= 6 * 60 && time < 18 * 60;
      g.fillStyle = day ? '#8fc0e0' : '#26314e'; g.fillRect(sx + 8, sy + 8, TILE - 16, TILE - 22);
      g.fillStyle = day ? 'rgba(255,255,255,.40)' : '#f4e89a'; g.fillRect(sx + 11, sy + 11, 8, 6);   // 高光 / 月
      g.strokeStyle = '#6b4a32'; g.lineWidth = 3; g.strokeRect(sx + 8, sy + 8, TILE - 16, TILE - 22);
      g.lineWidth = 2; g.beginPath(); g.moveTo(cx, sy + 8); g.lineTo(cx, sy + TILE - 14); g.moveTo(sx + 8, sy + 19); g.lineTo(sx + TILE - 8, sy + 19); g.stroke();
    } else if (o.neon) {
      const pulse = 0.6 + 0.4 * Math.sin(time * 4 + sx);
      g.fillStyle = `rgba(90,200,255,${0.22 + 0.25 * pulse})`; g.fillRect(sx + 3, sy + 7, TILE - 6, 12);   // 辉光
      g.fillStyle = `rgba(180,240,255,${0.7 + 0.3 * pulse})`; g.fillRect(sx + 6, sy + 10, TILE - 12, 6);   // 霓虹条
      g.fillStyle = `rgba(255,120,220,${0.6 + 0.3 * pulse})`; g.fillRect(sx + 8, sy + 12, TILE - 16, 2);
    }
  } else if (o.type === 'hshelf') {
    g.fillStyle = '#7a512e'; g.fillRect(sx + 4, sy + 3, TILE - 8, TILE - 5);
    const seg = (TILE - 8) / 3, bookCols = ['#c0524a', '#4a78c0', '#4aa06a', '#d0a040', '#9a5cb0'];
    for (let i = 0; i < 3; i++) {
      const by = sy + 6 + i * seg; g.fillStyle = '#5e3d22'; g.fillRect(sx + 4, by + seg - 4, TILE - 8, 3);
      for (let b = 0; b < 5; b++) { g.fillStyle = bookCols[(i * 5 + b) % bookCols.length]; g.fillRect(sx + 7 + b * 6.5, by, 5, seg - 5); }
    }
  } else if (o.type === 'hstove') {
    g.fillStyle = '#4a4e56'; g.fillRect(sx + 5, sy + 6, TILE - 10, TILE - 8);
    g.fillStyle = '#2a2d33'; g.fillRect(sx + 10, sy + 14, TILE - 20, TILE - 20);
    const fl = 0.6 + 0.4 * Math.sin(time * 8 + sx);
    g.fillStyle = 'rgba(255,150,60,.22)'; g.beginPath(); g.arc(cx, sy + TILE - 14, 14, 0, 7); g.fill();
    g.fillStyle = '#ff7a2c'; g.beginPath(); g.moveTo(cx - 6, sy + TILE - 8); g.quadraticCurveTo(cx, sy + TILE - 24 - fl * 6, cx + 6, sy + TILE - 8); g.fill();
    g.fillStyle = '#ffd24a'; g.beginPath(); g.moveTo(cx - 3, sy + TILE - 8); g.quadraticCurveTo(cx, sy + TILE - 16 - fl * 4, cx + 3, sy + TILE - 8); g.fill();
  } else if (o.type === 'htable') {
    g.fillStyle = '#6b4327'; g.fillRect(cx - 3, sy + TILE - 16, 6, 14);
    g.fillStyle = '#9a6238'; g.beginPath(); g.ellipse(cx, sy + TILE - 18, 19, 11, 0, 0, 7); g.fill();
    g.fillStyle = '#b07a48'; g.beginPath(); g.ellipse(cx, sy + TILE - 20, 19, 11, 0, 0, 7); g.fill();
    g.fillStyle = '#dfe9ef'; g.fillRect(cx - 3, sy + TILE - 30, 6, 8);
    g.fillStyle = '#e07a90'; g.beginPath(); g.arc(cx - 2, sy + TILE - 32, 2.4, 0, 7); g.arc(cx + 2, sy + TILE - 33, 2.4, 0, 7); g.fill();
  } else if (o.type === 'hchair') {
    const f = o.face === 'left' ? -1 : 1;
    g.fillStyle = '#7a512e'; g.fillRect(cx - 7, sy + TILE - 16, 14, 12);
    g.fillStyle = '#6b4327'; g.fillRect(cx + f * 6 - 2, sy + TILE - 26, 4, 12);
  } else if (o.type === 'htv') {
    g.fillStyle = '#6b4327'; g.fillRect(sx + 4, sy + TILE - 16, TILE - 8, 14);
    g.fillStyle = '#2a2d33'; g.fillRect(sx + 8, sy + TILE - 32, TILE - 16, 18);
    const on = time >= 18 * 60 || time < 7 * 60;
    g.fillStyle = on ? '#7fd0e0' : '#10141a'; g.fillRect(sx + 11, sy + TILE - 29, TILE - 22, 12);
    if (on) { g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(sx + 11, sy + TILE - 29, TILE - 22, 4); }
  } else if (o.type === 'hplant') {
    g.fillStyle = '#a8643c'; g.beginPath(); g.moveTo(sx + 14, sy + TILE - 4); g.lineTo(sx + TILE - 14, sy + TILE - 4); g.lineTo(sx + TILE - 17, sy + TILE - 16); g.lineTo(sx + 17, sy + TILE - 16); g.fill();
    g.fillStyle = '#3f8a48'; for (const [dx, dy, rr] of [[-6, -22, 8], [6, -22, 8], [0, -28, 9]]) { g.beginPath(); g.arc(cx + dx, sy + TILE + dy, rr, 0, 7); g.fill(); }
    g.fillStyle = '#5da256'; g.beginPath(); g.arc(cx, sy + TILE - 30, 6, 0, 7); g.fill();
  } else if (o.type === 'planter') {
    g.fillStyle = '#8a5634'; g.fillRect(sx + 10, sy + TILE - 15, TILE - 20, 11);
    g.fillStyle = '#b86b42'; g.fillRect(sx + 7, sy + TILE - 21, TILE - 14, 9);
    g.fillStyle = '#3f8a48';
    for (const [dx, dy, rr] of [[-9, -28, 8], [0, -33, 9], [9, -28, 8]]) { g.beginPath(); g.arc(cx + dx, sy + TILE + dy, rr, 0, 7); g.fill(); }
    g.fillStyle = '#e07a90'; for (const dx of [-8, 7]) { g.beginPath(); g.arc(cx + dx, sy + TILE - 35, 3, 0, 7); g.fill(); }
  } else if (o.type === 'hlamp') {
    const lit = time >= 18 * 60 || time < 7 * 60;
    g.fillStyle = '#5a3d22'; g.fillRect(cx - 2, sy + TILE - 22, 4, 18);
    if (lit) { g.fillStyle = 'rgba(255,231,154,.28)'; g.beginPath(); g.arc(cx, sy + TILE - 26, 16, 0, 7); g.fill(); }
    g.fillStyle = lit ? '#ffe79a' : '#d8cba6'; g.beginPath(); g.moveTo(cx - 8, sy + TILE - 22); g.lineTo(cx + 8, sy + TILE - 22); g.lineTo(cx + 5, sy + TILE - 32); g.lineTo(cx - 5, sy + TILE - 32); g.fill();
  } else if (o.type === 'saloondoor') {
    g.fillStyle = '#5e3a22'; g.fillRect(sx + 6, sy + 4, TILE - 12, TILE - 6);
    g.fillStyle = '#7a4f2e'; g.fillRect(sx + 9, sy + 7, TILE - 18, TILE - 12);          // 双开木门
    g.strokeStyle = '#3a2414'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx, sy + 7); g.lineTo(cx, sy + TILE - 5); g.stroke();
    g.fillStyle = '#e6c463'; g.beginPath(); g.arc(cx - 4, sy + TILE / 2, 1.6, 0, 7); g.arc(cx + 4, sy + TILE / 2, 1.6, 0, 7); g.fill();
    g.font = '13px "Segoe UI Emoji",sans-serif'; g.textAlign = 'center'; g.fillText('🍺', cx, sy + 4);
  } else if (o.type === 'questboard') {
    g.fillStyle = '#6b4327'; g.fillRect(cx - 3, sy + TILE - 16, 6, 14);                  // 立柱
    g.fillStyle = '#8a5a34'; g.fillRect(sx + 4, sy + 6, TILE - 8, TILE - 22);            // 木框
    g.fillStyle = '#e9dcc0'; g.fillRect(sx + 7, sy + 9, TILE - 14, TILE - 28);           // 公告纸
    g.fillStyle = '#9a8a6a'; for (let i = 0; i < 3; i++) g.fillRect(sx + 10, sy + 13 + i * 5, TILE - 22, 2);
    g.fillStyle = '#c0524a'; g.fillRect(sx + TILE - 14, sy + 11, 4, 4);                   // 红图钉
    g.fillStyle = '#4a342a'; g.fillRect(sx + 2, sy + 4, TILE - 4, 3);                     // 小屋檐
  } else if (o.type === 'bench') {
    g.fillStyle = '#7a512e'; g.fillRect(sx + 5, sy + TILE - 16, TILE - 10, 6);           // 坐板
    g.fillStyle = '#6b4327'; g.fillRect(sx + 5, sy + TILE - 24, TILE - 10, 4);           // 靠背
    g.fillRect(sx + 7, sy + TILE - 14, 3, 12); g.fillRect(sx + TILE - 10, sy + TILE - 14, 3, 12);  // 腿
  } else if (o.type === 'fountain') {
    g.fillStyle = '#9aa0a8'; g.beginPath(); g.ellipse(cx, sy + TILE - 8, 18, 10, 0, 0, 7); g.fill();   // 石盆外圈
    g.fillStyle = '#7f868f'; g.beginPath(); g.ellipse(cx, sy + TILE - 8, 18, 10, 0, 0, 7); g.lineWidth = 2; g.strokeStyle = '#6a7077'; g.stroke();
    g.fillStyle = '#5aa0d0'; g.beginPath(); g.ellipse(cx, sy + TILE - 8, 13, 6.5, 0, 0, 7); g.fill();   // 水面
    for (let j = 0; j < 2; j++) { const wy = sy + TILE - 10 + j * 4 + Math.sin(time * 3 + j) * 1.2; g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx - 8, wy); g.lineTo(cx + 8, wy); g.stroke(); }
    g.fillStyle = '#8f969e'; g.fillRect(cx - 2.5, sy + TILE - 26, 5, 14);                                 // 中柱
    const sp = 2 + Math.sin(time * 5) * 1.4;                                                              // 喷水
    g.fillStyle = 'rgba(170,215,245,.85)'; g.beginPath(); g.ellipse(cx, sy + TILE - 28, 2.4 + sp * 0.3, 5 + sp, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(200,235,255,.7)'; for (const dx of [-5, 5]) { g.beginPath(); g.arc(cx + dx, sy + TILE - 20, 1.6, 0, 7); g.fill(); }
  } else if (o.type === 'bar') {
    g.fillStyle = '#6b4327'; g.fillRect(sx, sy + TILE - 22, TILE, 22);                    // 柜体
    g.fillStyle = '#8a5a34'; g.fillRect(sx, sy + TILE - 26, TILE, 6);                     // 台面
    g.fillStyle = 'rgba(255,240,210,.18)'; g.fillRect(sx, sy + TILE - 26, TILE, 2);
    g.strokeStyle = 'rgba(40,26,14,.35)'; g.lineWidth = 1; g.strokeRect(sx + 0.5, sy + TILE - 20, TILE - 1, 18);
  } else if (o.type === 'pc') {
    g.fillStyle = '#4a3a2e'; g.fillRect(sx + 3, sy + TILE - 16, TILE - 6, 14);            // 桌
    g.fillStyle = '#222'; g.fillRect(sx + 9, sy + TILE - 34, TILE - 18, 20);             // 显示器外框
    if (o.game) {                                                                         // 电竞机：固定游戏主题
      const TH = { ball: ['#ff9a3c', '⚽'], tank: ['#7a9a3a', '🛡'], shooter: ['#d23c3c', '🎯'] }[o.game] || ['#55aadd', '🎮'];
      g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.arc(cx, sy + TILE - 25, 16, 0, 7); g.fill();
      g.fillStyle = TH[0]; g.fillRect(sx + 11, sy + TILE - 32, TILE - 22, 14);
      g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(sx + 11, sy + TILE - 32, TILE - 22, 4);
      g.font = '12px "Segoe UI Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(TH[1], cx, sy + TILE - 24); g.textBaseline = 'alphabetic';
      g.fillStyle = '#2a2f44'; g.fillRect(sx + 5, sy + TILE - 45, TILE - 10, 9);          // 顶部游戏名牌
      g.fillStyle = '#cfe6ff'; g.font = 'bold 9px "Microsoft YaHei",sans-serif'; g.fillText(o.label || '游戏', cx, sy + TILE - 38);
    } else {                                                                              // 氛围机：随机彩光
      const hue = Math.floor(time * 40 + sx * 2) % 360;
      g.fillStyle = `hsla(${hue},80%,65%,.18)`; g.beginPath(); g.arc(cx, sy + TILE - 25, 16, 0, 7); g.fill();
      g.fillStyle = `hsl(${hue},70%,58%)`; g.fillRect(sx + 11, sy + TILE - 32, TILE - 22, 14);
      g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(sx + 11, sy + TILE - 32, TILE - 22, 4);
    }
    g.fillStyle = '#3a3a40'; g.fillRect(sx + 10, sy + TILE - 12, TILE - 20, 5);           // 键盘
  } else if (o.type === 'sofa') {
    g.fillStyle = '#5a6f9a'; g.fillRect(sx + 2, sy + TILE - 22, TILE - 4, 18);            // 座垫
    g.fillStyle = '#6a7faa'; g.fillRect(sx + 2, sy + TILE - 30, TILE - 4, 10);            // 靠背
    g.fillStyle = '#4a5f8a'; g.fillRect(sx + 1, sy + TILE - 24, 5, 16); g.fillRect(sx + TILE - 6, sy + TILE - 24, 5, 16);  // 扶手
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(sx + 6, sy + TILE - 21, TILE - 12, 3);
  } else if (o.type === 'counter') {
    g.fillStyle = '#c8b290'; g.fillRect(sx + 2, sy + 8, TILE - 4, TILE - 12);             // 柜体
    g.fillStyle = '#e8dcc4'; g.fillRect(sx + 2, sy + 6, TILE - 4, 5);                     // 台面
    g.strokeStyle = 'rgba(90,60,30,.3)'; g.lineWidth = 1; g.strokeRect(sx + 4, sy + 13, TILE - 8, TILE - 18);
    if (o.sink) { g.fillStyle = '#9fb6c4'; g.fillRect(sx + 12, sy + 8, TILE - 24, 7); g.fillStyle = '#cfe0ea'; g.fillRect(sx + 13, sy + 9, TILE - 26, 2); }
    else { g.fillStyle = '#7a5a3a'; g.fillRect(sx + 10, sy + 16, TILE - 20, 6); }         // 抽屉
  } else if (o.type === 'cafedoor') {
    g.fillStyle = '#2a2f44'; g.fillRect(sx + 6, sy + 4, TILE - 12, TILE - 6);
    g.fillStyle = '#3a4a7a'; g.fillRect(sx + 9, sy + 7, TILE - 18, TILE - 12);            // 玻璃门
    g.fillStyle = 'rgba(120,200,255,.5)'; g.fillRect(sx + 9, sy + 7, TILE - 18, 5);
    g.strokeStyle = '#7fd0ff'; g.lineWidth = 1.5; g.strokeRect(sx + 9, sy + 7, TILE - 18, TILE - 12);
    g.fillStyle = '#cfe6ff'; g.font = '13px "Segoe UI Emoji",sans-serif'; g.textAlign = 'center'; g.fillText('🎮', cx, sy + 4);
  } else if (o.type === 'bottles') {
    g.fillStyle = '#5a3a22'; g.fillRect(sx + 3, sy + 5, TILE - 6, TILE - 14);             // 酒瓶柜
    g.fillStyle = '#3e2816'; g.fillRect(sx + 3, sy + 5 + (TILE - 14) / 2 - 1, TILE - 6, 2);  // 隔板
    const bc = ['#7ac0a0', '#c08a4a', '#a05a8a', '#5a8ac0', '#c05a5a'];
    for (let i = 0; i < 5; i++) { g.fillStyle = bc[i % 5]; g.fillRect(sx + 5 + i * 6, sy + 7, 4, 9); g.fillRect(sx + 5 + i * 6, sy + 7 + (TILE - 14) / 2, 4, 9); }
  } else if (o.type === 'barstool') {
    g.fillStyle = '#6b4327'; g.fillRect(cx - 2, sy + TILE - 16, 4, 14);                    // 凳柱
    g.fillStyle = '#8a5a34'; g.beginPath(); g.ellipse(cx, sy + TILE - 17, 7, 4, 0, 0, 7); g.fill();  // 坐垫
    g.strokeStyle = '#5a3a22'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx - 5, sy + TILE - 5); g.lineTo(cx + 5, sy + TILE - 5); g.stroke();  // 脚环
  } else if (o.type === 'fireplace') {
    g.fillStyle = '#8a8f96'; g.fillRect(sx + 2, sy + 4, TILE - 4, TILE - 6);              // 石砌
    g.fillStyle = '#6a6e76'; g.fillRect(sx + 1, sy + 2, TILE - 2, 5);                     // 壁炉架
    g.fillStyle = '#1a1410'; g.fillRect(sx + 8, sy + 14, TILE - 16, TILE - 18);           // 炉膛
    const fl = 0.6 + 0.4 * Math.sin(time * 8 + sx);
    g.fillStyle = 'rgba(255,140,50,.30)'; g.beginPath(); g.arc(cx, sy + TILE - 12, 14, 0, 7); g.fill();
    g.fillStyle = '#ff7a2c'; g.beginPath(); g.moveTo(cx - 7, sy + TILE - 6); g.quadraticCurveTo(cx, sy + TILE - 26 - fl * 7, cx + 7, sy + TILE - 6); g.fill();
    g.fillStyle = '#ffd24a'; g.beginPath(); g.moveTo(cx - 4, sy + TILE - 6); g.quadraticCurveTo(cx, sy + TILE - 18 - fl * 4, cx + 4, sy + TILE - 6); g.fill();
  } else if (o.type === 'jukebox') {
    g.fillStyle = '#6a3a2a'; g.fillRect(sx + 6, sy + 6, TILE - 12, TILE - 8);             // 机身
    g.fillStyle = '#2a1a14'; g.fillRect(sx + 9, sy + 9, TILE - 18, 10);                   // 弧窗
    const p = 0.5 + 0.5 * Math.sin(time * 5 + sx);
    for (let i = 0; i < 3; i++) { g.fillStyle = `hsl(${(time * 60 + i * 90) % 360},80%,${50 + 20 * p}%)`; g.fillRect(sx + 10 + i * 6, sy + 10, 4, 8); }
    g.fillStyle = '#caa06a'; g.fillRect(sx + 9, sy + TILE - 14, TILE - 18, 6);            // 喇叭格栅
  } else if (o.type === 'fence') {
    g.fillStyle = '#6b4327';
    g.fillRect(sx + 7, sy + TILE - 24, 5, 22);
    g.fillRect(sx + TILE - 12, sy + TILE - 24, 5, 22);
    g.fillStyle = '#8a5a34';
    g.fillRect(sx + 5, sy + TILE - 22, TILE - 10, 5);
    g.fillRect(sx + 5, sy + TILE - 12, TILE - 10, 5);
  } else if (o.type === 'scarecrow') {
    const sway = Math.sin(time * 2 + sx) * 2;
    g.fillStyle = '#6b4327'; g.fillRect(cx - 3, sy + 10, 6, TILE - 12);
    g.fillRect(sx + 9, sy + 24, TILE - 18, 5);
    g.fillStyle = '#c58a3e'; g.beginPath(); g.moveTo(cx - 12 + sway, sy + 12); g.lineTo(cx + 12 + sway, sy + 12); g.lineTo(cx + 8 + sway, sy + 26); g.lineTo(cx - 8 + sway, sy + 26); g.fill();
    g.fillStyle = '#ecd083'; g.beginPath(); g.arc(cx + sway, sy + 20, 9, 0, 7); g.fill();
    g.fillStyle = '#5a3822'; g.beginPath(); g.moveTo(cx - 14 + sway, sy + 13); g.lineTo(cx + 14 + sway, sy + 13); g.lineTo(cx + sway, sy + 3); g.fill();
    g.fillStyle = '#3b2a1c'; g.fillRect(cx - 4 + sway, sy + 19, 2, 2); g.fillRect(cx + 4 + sway, sy + 19, 2, 2);
  }
}
function shade(hex, d) { const n = parseInt(hex.slice(1), 16); const r = Math.min(255, (n >> 16) + d), gg = Math.min(255, ((n >> 8) & 255) + d), b = Math.min(255, (n & 255) + d); return `rgb(${r},${gg},${b})`; }

// ---------- 绘制：美丽小人 ----------
function drawPlayer(sx, sy, dir, phase, moving, time) {
  if (IMG.character && IMG.character.ok) { /* 预留：未来用精灵表绘制 */ }
  const bob = moving ? Math.abs(Math.sin(phase)) * 2.4 : Math.sin(time * 2) * 1.1;
  const legSwing = moving ? Math.sin(phase) * 3.2 : 0;
  const armSwing = moving ? Math.sin(phase) * 2.4 : Math.sin(time * 2) * 0.6;
  const blink = (Math.sin(time * 1.3) > 0.985) ? 1 : 0;
  const ribbon = SEASON_ACCENT[season()];
  const flip = dir === 'left' ? -1 : 1;
  const profile = dir === 'left' || dir === 'right';
  const back = dir === 'up';

  // 影子
  g.fillStyle = 'rgba(40,28,16,.25)'; g.beginPath(); g.ellipse(sx, sy, 13, 5, 0, 0, 7); g.fill();
  const y = sy - bob;

  // 腿
  g.fillStyle = '#6b4a2e';
  g.fillRect(sx - 7, y - 14 + (moving ? Math.max(0, legSwing) : 0), 6, 14);
  g.fillRect(sx + 1, y - 14 + (moving ? Math.max(0, -legSwing) : 0), 6, 14);

  // 连衣裙（梯形）
  const dressTop = y - 34, dressW = profile ? 11 : 13;
  g.fillStyle = '#e58aa6';
  g.beginPath(); g.moveTo(sx - dressW * 0.6, dressTop); g.lineTo(sx + dressW * 0.6, dressTop); g.lineTo(sx + dressW, y - 12); g.lineTo(sx - dressW, y - 12); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(sx - dressW + 1, y - 15, dressW * 2 - 2, 3);        // 裙摆边
  g.fillStyle = '#d97a98'; g.fillRect(sx - 2, dressTop, 4, y - 12 - dressTop);                           // 中线

  // 手臂
  g.fillStyle = '#f3c9a0';
  g.beginPath(); g.arc(sx - dressW * 0.7, dressTop + 4 + armSwing, 3.4, 0, 7); g.fill();
  g.beginPath(); g.arc(sx + dressW * 0.7, dressTop + 4 - armSwing, 3.4, 0, 7); g.fill();

  // 头
  const headY = y - 42;
  if (back) { // 背面：后脑勺 + 头发
    g.fillStyle = '#7a4a2b'; g.beginPath(); g.arc(sx, headY, 9.5, 0, 7); g.fill();
    g.fillStyle = '#6b3f24'; g.fillRect(sx - 4, headY + 4, 8, 10);                                       // 后发
  } else {
    g.fillStyle = '#7a4a2b'; g.beginPath(); g.arc(sx, headY, 10, 0, 7); g.fill();                        // 头发底
    g.fillStyle = '#f3c9a0'; g.beginPath(); g.arc(sx + (profile ? flip * 1.5 : 0), headY + 1, 8, 0, 7); g.fill(); // 脸
    // 眼睛 + 腮红 + 嘴
    g.fillStyle = '#3b2a1c';
    if (profile) {
      if (!blink) { g.beginPath(); g.arc(sx + flip * 4, headY, 1.5, 0, 7); g.fill(); }
      g.fillStyle = '#e89aa0'; g.beginPath(); g.arc(sx + flip * 5, headY + 4, 1.6, 0, 7); g.fill();
      g.strokeStyle = '#b5546a'; g.lineWidth = 1; g.beginPath(); g.arc(sx + flip * 5, headY + 4, 1.6, 0, Math.PI); g.stroke();
    } else {
      if (!blink) { g.beginPath(); g.arc(sx - 3, headY, 1.6, 0, 7); g.arc(sx + 3, headY, 1.6, 0, 7); g.fill(); }
      else { g.strokeStyle = '#3b2a1c'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(sx - 4.5, headY); g.lineTo(sx - 1.5, headY); g.moveTo(sx + 1.5, headY); g.lineTo(sx + 4.5, headY); g.stroke(); }
      g.fillStyle = '#f0a8b0'; g.beginPath(); g.arc(sx - 5, headY + 3, 1.8, 0, 7); g.arc(sx + 5, headY + 3, 1.8, 0, 7); g.fill();
      g.strokeStyle = '#b5546a'; g.lineWidth = 1; g.beginPath(); g.arc(sx, headY + 4, 2, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
    }
  }
  // 辫子（侧面/正面）
  if (!back) { g.fillStyle = '#7a4a2b'; const px = profile ? sx - flip * 7 : sx + 9; g.beginPath(); g.ellipse(px, headY + 6, 3, 7, 0, 0, 7); g.fill(); g.fillStyle = ribbon; g.beginPath(); g.arc(px, headY + 1, 2.4, 0, 7); g.fill(); }

  // 草帽
  g.fillStyle = '#e0c074'; g.beginPath(); g.ellipse(sx, headY - 6, 14, 5.5, 0, 0, 7); g.fill();           // 帽檐
  g.fillStyle = '#cBA85a'; g.fillStyle = '#c9a85a'; g.beginPath(); g.ellipse(sx, headY - 6, 14, 5.5, 0, 0, 7); g.lineWidth = 1; g.strokeStyle = '#b8964a'; g.stroke();
  g.fillStyle = '#e8ca80'; g.beginPath(); g.ellipse(sx, headY - 8, 7.5, 5, 0, 0, 7); g.fill();              // 帽顶
  g.fillStyle = ribbon; g.fillRect(sx - 7.5, headY - 8, 15, 2.4);                                          // 帽带
  g.beginPath(); g.moveTo(sx + 7, headY - 8); g.lineTo(sx + 12, headY - 11); g.lineTo(sx + 12, headY - 5); g.fill(); // 蝴蝶结
}

// ---------- 绘制：村民 ----------
function drawNpc(npc, sx, sy, time) {
  if (npc.sit) {
    const tap = Math.sin(time * 9 + sx * 0.13) * 1.4;                 // 敲键盘的小动作
    g.fillStyle = 'rgba(40,28,16,.18)'; g.beginPath(); g.ellipse(sx, sy, 10, 4, 0, 0, 7); g.fill();
    g.fillStyle = npc.dress; g.beginPath(); g.moveTo(sx - 8, sy - 4); g.lineTo(sx + 8, sy - 4); g.lineTo(sx + 6, sy - 23); g.lineTo(sx - 6, sy - 23); g.closePath(); g.fill();
    g.fillStyle = npc.skin;                                            // 前伸的双手
    g.beginPath(); g.arc(sx - 6, sy - 11 + tap, 3, 0, 7); g.fill();
    g.beginPath(); g.arc(sx + 6, sy - 11 - tap, 3, 0, 7); g.fill();
    const hy2 = sy - 29;
    g.fillStyle = npc.hair; g.beginPath(); g.arc(sx, hy2, 8.5, 0, 7); g.fill();
    if (npc.dir === 'up') { g.fillStyle = npc.hair; g.fillRect(sx - 4, hy2 + 3, 8, 9); }  // 背影后脑勺
    else {
      g.fillStyle = npc.skin; g.beginPath(); g.arc(sx, hy2 + 1, 6.5, 0, 7); g.fill();
      g.fillStyle = '#3b2a1c'; g.beginPath(); g.arc(sx - 2.2, hy2, 1.2, 0, 7); g.arc(sx + 2.2, hy2, 1.2, 0, 7); g.fill();
    }
    return;
  }
  const bob = npc.moving ? Math.abs(Math.sin(npc.anim)) * 2 : Math.sin(time * 2 + 1) * 0.9;
  const sw = npc.moving ? Math.sin(npc.anim) * 3 : 0;
  const y = sy - bob, back = npc.dir === 'up', flip = npc.dir === 'left' ? -1 : 1, profile = npc.dir === 'left' || npc.dir === 'right';
  // 影子
  g.fillStyle = 'rgba(40,28,16,.25)'; g.beginPath(); g.ellipse(sx, sy, 12, 5, 0, 0, 7); g.fill();
  // 腿
  g.fillStyle = '#5a4a6a'; g.fillRect(sx - 6, y - 13 + Math.max(0, sw), 5, 13); g.fillRect(sx + 1, y - 13 + Math.max(0, -sw), 5, 13);
  // 身体（披风裙）
  g.fillStyle = npc.dress; g.beginPath(); g.moveTo(sx - 8, y - 12); g.lineTo(sx + 8, y - 12); g.lineTo(sx + 6, y - 32); g.lineTo(sx - 6, y - 32); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(sx - 7, y - 14, 14, 2);
  // 头
  const hy = y - 40;
  g.fillStyle = npc.hair; g.beginPath(); g.arc(sx, hy, 9, 0, 7); g.fill();
  if (!back) {
    g.fillStyle = npc.skin; g.beginPath(); g.arc(sx + (profile ? flip * 1.5 : 0), hy + 1, 7, 0, 7); g.fill();
    g.fillStyle = '#3b2a1c'; const fx = profile ? flip * 2 : 0;
    g.beginPath(); g.arc(sx - 2.4 + fx, hy, 1.3, 0, 7); g.arc(sx + 2.4 + fx, hy, 1.3, 0, 7); g.fill();
    g.fillStyle = '#e89aa0'; g.beginPath(); g.arc(sx - 4 + fx, hy + 3, 1.4, 0, 7); g.arc(sx + 4 + fx, hy + 3, 1.4, 0, 7); g.fill();
  }
  // 发髻
  g.fillStyle = npc.hair; g.beginPath(); g.arc(sx, hy - 7, 4, 0, 7); g.fill();
}

function drawAnimal(a, sx, sy, time) {
  const def = ANIMAL_TYPES[a.kind], bob = Math.sin(time * 2 + a.id) * 1.2;
  g.fillStyle = 'rgba(40,28,16,.22)'; g.beginPath(); g.ellipse(sx, sy + 1, 14, 5, 0, 0, 7); g.fill();
  if (a.kind === 'chicken') {
    g.fillStyle = a.age >= def.grow ? '#fff5da' : '#ffe7a8';
    g.beginPath(); g.ellipse(sx, sy - 10 + bob, 12, 10, 0, 0, 7); g.fill();
    g.fillStyle = '#ffecc8'; g.beginPath(); g.arc(sx + 7, sy - 18 + bob, 7, 0, 7); g.fill();
    g.fillStyle = '#d84a3a'; g.beginPath(); g.arc(sx + 7, sy - 25 + bob, 3, 0, 7); g.fill();
    g.fillStyle = '#e2a638'; g.beginPath(); g.moveTo(sx + 13, sy - 18 + bob); g.lineTo(sx + 19, sy - 16 + bob); g.lineTo(sx + 13, sy - 14 + bob); g.fill();
    g.fillStyle = '#3b2a1c'; g.beginPath(); g.arc(sx + 9, sy - 19 + bob, 1.4, 0, 7); g.fill();
  } else {
    g.fillStyle = a.age >= def.grow ? '#f0ede6' : '#d8c6ad';
    g.beginPath(); g.ellipse(sx, sy - 13 + bob, 17, 12, 0, 0, 7); g.fill();
    g.fillStyle = '#3b2a1c'; g.fillRect(sx - 10, sy - 6 + bob, 4, 9); g.fillRect(sx + 7, sy - 6 + bob, 4, 9);
    g.fillStyle = '#f4d8c8'; g.beginPath(); g.ellipse(sx + 13, sy - 15 + bob, 8, 7, 0, 0, 7); g.fill();
    g.fillStyle = '#3b2a1c'; g.beginPath(); g.arc(sx + 15, sy - 17 + bob, 1.4, 0, 7); g.fill();
    g.fillStyle = '#7a5a42'; g.fillRect(sx - 5, sy - 22 + bob, 8, 5);
  }
  g.font = '12px "Segoe UI Emoji",serif'; g.textAlign = 'center';
  if (!a.fed) g.fillText('🌾', sx, sy - 34 + bob);
  else if (a.pettedDay === S.day) g.fillText('❤', sx, sy - 34 + bob);
}

// 互动提示气泡（坐标已是屏幕坐标）
function drawBubble(bx, by0, text, time) {
  const by = by0 - 6 + Math.sin(time * 4) * 2;
  g.fillStyle = '#fff7e0'; g.strokeStyle = '#3b2a1c'; g.lineWidth = 1.5;
  g.beginPath(); g.roundRect ? g.roundRect(bx - 16, by - 16, 32, 18, 5) : g.rect(bx - 16, by - 16, 32, 18); g.fill(); g.stroke();
  g.fillStyle = '#3b2a1c'; g.font = 'bold 13px "Segoe UI Emoji","Gaegu","Microsoft YaHei",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(text, bx, by - 3);
}

// ---------- 昼夜色调 ----------
function tintForTime(t) {
  const kf = [[0,18,24,64,.55],[5*60,20,28,70,.5],[6*60,235,150,90,.22],[8*60,255,240,200,0],[16*60,255,240,200,0],[18*60,240,150,90,.2],[20*60,120,80,120,.4],[22*60,30,36,80,.52],[30*60,18,24,64,.6]];
  let a = kf[0], b = kf[kf.length - 1];
  for (let i = 0; i < kf.length - 1; i++) if (t >= kf[i][0] && t <= kf[i + 1][0]) { a = kf[i]; b = kf[i + 1]; break; }
  const f = (t - a[0]) / Math.max(1, b[0] - a[0]);
  return { r: a[1] + (b[1] - a[1]) * f, g: a[2] + (b[2] - a[2]) * f, b: a[3] + (b[3] - a[3]) * f, a: a[4] + (b[4] - a[4]) * f };
}

// ---------- 主循环 ----------
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!launchOpen && els['fade-sleep'].hidden && !scene) {
    updatePlayer(dt); updateFishing(dt); checkForage(); checkWarp(dt);
    if (area().npcs) for (const n of area().npcs) updateNpc(n, dt);
    S.time += dt * MIN_PER_SEC; if (S.time >= DAY_COLLAPSE) sleep(true);
  }
  updateCamera();
  if (flash > 0) flash -= dt;
  for (let i = particles.length - 1; i >= 0; i--) { const p = particles[i]; p.life -= dt * 1.6; if (p.life <= 0) { particles.splice(i, 1); continue; } p.vy += 220 * p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  for (let i = floats.length - 1; i >= 0; i--) { floats[i].life -= dt * 0.8; floats[i].y -= 26 * dt; if (floats[i].life <= 0) floats.splice(i, 1); }
  const night = S.time >= 19 * 60 || S.time < 5.5 * 60;
  if (night && fireflies.length < 14 && Math.random() < 0.06) fireflies.push({ x: Math.random() * VIEW_W, y: Math.random() * VIEW_H, ph: Math.random() * 6, sp: 6 + Math.random() * 10 });
  if (!night) fireflies.length = 0;
  for (const ff of fireflies) { ff.ph += dt * 2; ff.x += Math.sin(ff.ph) * ff.sp * dt; ff.y += Math.cos(ff.ph * 0.7) * ff.sp * dt; }
  for (const d of raindrops) { d.y += d.v * dt; d.x -= d.v * 0.3 * dt; if (d.y > VIEW_H) { d.y = -10; d.x = Math.random() * VIEW_W * 1.3; } }
  draw();
  if (Math.floor(now / 1000) !== Math.floor((now - dt * 1000) / 1000)) updateHUD();
  requestAnimationFrame(loop);
}

function draw() {
  const a = area(), time = S.time;
  g.clearRect(0, 0, VIEW_W, VIEW_H);
  const c0 = Math.max(0, Math.floor(cam.x / TILE)), c1 = Math.min(a.cols - 1, Math.ceil((cam.x + VIEW_W) / TILE));
  const r0 = Math.max(0, Math.floor(cam.y / TILE)), r1 = Math.min(a.rows - 1, Math.ceil((cam.y + VIEW_H) / TILE));

  // 地面
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) drawGround(c, r, a.tiles[r][c], c * TILE - cam.x, r * TILE - cam.y, time);
  // 平面物件 + 作物
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const t = a.tiles[r][c]; if (t.obj || t.crop) drawFlat(t, c * TILE - cam.x, r * TILE - cam.y, time); }

  // 悬停高亮（面前格）
  if (!modalOpen() && !scene && !fishing) {
    const fc = facedTile(), t = a.tiles[fc.r] && a.tiles[fc.r][fc.c];
    if (t) {
      const sx = fc.c * TILE - cam.x, sy = fc.r * TILE - cam.y;
      const can = S.tool === 'layout' || (t.obj && ['bed', 'hstove', 'shopdoor', 'ranchdoor', 'communitydoor', 'animalhouse', 'blacksmithdoor', 'saloondoor', 'cafedoor', 'questboard', 'bar', 'pc', 'shippingbin', 'mineRock', 'furnace', 'mayoMachine', 'cheesePress', 'fountain', 'bench', 'scarecrow', 'bus', 'boat', 'signpost', 'seedCache', 'viewpoint', 'ancientShrine', 'crib'].includes(t.obj.type)) || t.ground === 'water' || t.ground === 'hotwater' || (player.area === 'farm' && t.ground === 'grass' && !t.obj);
      if (can) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; g.strokeRect(sx + 2, sy + 2, TILE - 4, TILE - 4); }
    }
  }

  // 立体物件 + 角色：按基线 y 排序
  const draws = [];
  const tc0 = Math.max(0, c0 - 6), tc1 = Math.min(a.cols - 1, c1 + 6);
  const tr0 = Math.max(0, r0 - 6), tr1 = Math.min(a.rows - 1, r1 + 6);
  for (let r = tr0; r <= tr1; r++) for (let c = tc0; c <= tc1; c++) {
    const t = a.tiles[r][c];
    if (t.obj && ['tree','bush','rock','minewall','mineRock','furnace','mayoMachine','cheesePress','lamp','bed','shopdoor','ranchdoor','communitydoor','animalhouse','blacksmithdoor','shippingbin','building','wall','hshelf','hstove','htable','hchair','htv','hplant','planter','hlamp','saloondoor','questboard','bench','fountain','cafedoor','bar','pc','sofa','counter','bottles','barstool','fireplace','jukebox','fence','crib','farmhouse','workshop','scarecrow','bus','boat','signpost','seedCache','viewpoint','ancientShrine','cactus','palm'].includes(t.obj.type)) {
      if (t.obj.ax !== undefined && !t.obj.anchor) continue;
      const by = t.obj.ax !== undefined ? (t.obj.ay + t.obj.h) * TILE : r * TILE + TILE;
      draws.push({ y: by, fn: () => drawTall(t.obj, c * TILE - cam.x, r * TILE - cam.y, time) });
    }
  }
  draws.push({ y: player.y, fn: () => drawPlayer(player.x - cam.x, player.y - cam.y, player.dir, player.anim, player.moving, time) });
  if (player.area === 'farm') for (let i = 0; i < S.animals.length; i++) { const p = animalPosition(i), a0 = S.animals[i]; draws.push({ y: p.y, fn: () => drawAnimal(a0, p.x - cam.x, p.y - cam.y, time) }); }
  if (a.npcs) for (const n of a.npcs) draws.push({ y: n.y, fn: () => drawNpc(n, n.x - cam.x, n.y - cam.y, time) });
  draws.sort((p, q) => p.y - q.y); for (const d of draws) d.fn();

  // 钓鱼：鱼线 + 浮标
  if (fishing) {
    const px = player.x - cam.x, py = player.y - cam.y - 30, bx = fishing.cx - cam.x, by = fishing.cy - cam.y;
    g.strokeStyle = 'rgba(240,244,255,.85)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(px, py); g.lineTo(bx, by); g.stroke();
    const fb = Math.sin(time * 6) * 2;
    g.fillStyle = fishing.phase === 'bite' ? '#ff5a5a' : '#fff'; g.strokeStyle = '#c0392b'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(bx, by + fb, 4, 0, 7); g.fill(); g.stroke();
    if (fishing.phase === 'bite') { g.fillStyle = '#ffe25a'; g.font = 'bold 18px "Gaegu","Microsoft YaHei",sans-serif'; g.textAlign = 'center'; g.fillText('!', bx, by - 12 + fb); }
  }

  // 互动气泡
  if (!modalOpen() && !scene && !fishing) {
    const fc = facedTile(), t = a.tiles[fc.r] && a.tiles[fc.r][fc.c];
    const fnpc = a.npcs && a.npcs.find(n => facingNpc(n));
    const fanimal = player.area === 'farm' && facingAnimal();
    if (fanimal) drawBubble(fanimal.pos.x - cam.x, fanimal.pos.y - cam.y - 36, '🌾', time);
    else if (fnpc) drawBubble(fnpc.x - cam.x, fnpc.y - cam.y - 46, '💬', time);
    else if (S.tool === 'layout') drawBubble(fc.c * TILE - cam.x + TILE / 2, fc.r * TILE - cam.y, currentLayoutItem().ico, time);
    else if (t && t.obj && ['bed', 'hstove', 'shopdoor', 'ranchdoor', 'communitydoor', 'animalhouse', 'blacksmithdoor', 'saloondoor', 'cafedoor', 'questboard', 'bar', 'pc', 'shippingbin', 'mineRock', 'furnace', 'mayoMachine', 'cheesePress', 'fountain', 'bench', 'scarecrow', 'bus', 'boat', 'signpost', 'seedCache', 'viewpoint', 'ancientShrine', 'crib'].includes(t.obj.type)) drawBubble(fc.c * TILE - cam.x + TILE / 2, fc.r * TILE - cam.y, '空格', time);
    else if (t && t.ground === 'hotwater') drawBubble(fc.c * TILE - cam.x + TILE / 2, fc.r * TILE - cam.y, '♨', time);
    else if (t && t.ground === 'water') drawBubble(fc.c * TILE - cam.x + TILE / 2, fc.r * TILE - cam.y, '🎣', time);
  }

  // 粒子
  for (const p of particles) { g.globalAlpha = Math.max(0, p.life); g.fillStyle = p.color; g.beginPath(); g.arc(p.x - cam.x, p.y - cam.y, 3, 0, 7); g.fill(); }
  g.globalAlpha = 1;

  // 昼夜
  const tn = tintForTime(time); if (tn.a > 0.001) { g.fillStyle = `rgba(${tn.r | 0},${tn.g | 0},${tn.b | 0},${tn.a})`; g.fillRect(0, 0, VIEW_W, VIEW_H); }
  // 萤火虫
  for (const ff of fireflies) { g.globalAlpha = 0.35 + 0.35 * Math.sin(ff.ph * 3); g.fillStyle = '#f5f0a0'; g.beginPath(); g.arc(ff.x, ff.y, 2.4, 0, 7); g.fill(); } g.globalAlpha = 1;
  // 雨
  if (raindrops.length) { g.strokeStyle = 'rgba(180,210,235,.55)'; g.lineWidth = 1.4; for (const d of raindrops) { g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x - d.len * 0.3, d.y + d.len); g.stroke(); } }
  // 飘字
  for (const fl of floats) { g.globalAlpha = Math.max(0, fl.life); g.font = '700 16px "Gaegu","Microsoft YaHei",sans-serif'; g.fillStyle = '#fff'; g.strokeStyle = '#3b2a1c'; g.lineWidth = 3; g.textAlign = 'center'; g.strokeText(fl.text, fl.x - cam.x, fl.y - cam.y); g.fillText(fl.text, fl.x - cam.x, fl.y - cam.y); } g.globalAlpha = 1;
  if (minimapOpen) drawMiniMap(a);
  // 传送闪白
  if (flash > 0) { g.fillStyle = `rgba(255,255,255,${Math.min(1, flash * 2)})`; g.fillRect(0, 0, VIEW_W, VIEW_H); }
}

function drawMiniMap() {
  const w = 484, h = 410, x = (VIEW_W - w) / 2, y = 34;
  g.save();
  g.globalAlpha = 0.96;
  g.fillStyle = 'rgba(32,22,14,.35)';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  g.fillStyle = '#fff4d8';
  g.strokeStyle = '#4d3320';
  g.lineWidth = 3;
  if (g.roundRect) { g.beginPath(); g.roundRect(x, y, w, h, 10); g.fill(); g.stroke(); }
  else { g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); }
  g.globalAlpha = 1;

  const gx = x + 18, gy = y + 54, gw = w - 36, gh = h - 95;
  const sky = g.createLinearGradient(0, gy, 0, gy + gh);
  sky.addColorStop(0, '#dcefcf'); sky.addColorStop(0.56, '#e9d59d'); sky.addColorStop(1, '#d8c18a');
  g.fillStyle = sky; g.fillRect(gx, gy, gw, gh);
  g.strokeStyle = 'rgba(77,51,32,.22)';
  g.lineWidth = 1;
  for (let xx = gx + 24; xx < gx + gw; xx += 24) { g.beginPath(); g.moveTo(xx, gy); g.lineTo(xx, gy + gh); g.stroke(); }
  for (let yy = gy + 24; yy < gy + gh; yy += 24) { g.beginPath(); g.moveTo(gx, yy); g.lineTo(gx + gw, yy); g.stroke(); }

  g.fillStyle = '#3b2a1c';
  g.font = 'bold 24px "Gaegu","Microsoft YaHei",sans-serif';
  g.textAlign = 'center';
  g.fillText('星露谷全区域大地图', x + w / 2, y + 31);
  g.font = 'bold 14px "Gaegu","Microsoft YaHei",sans-serif';
  g.fillStyle = '#6b5440';
  g.fillText('按 9 开关 · 红色高亮是当前位置 · 线路表示可到达路线', x + w / 2, y + h - 18);

  g.lineCap = 'round';
  for (const [a0, b0] of WORLD_MAP_LINKS) {
    const A = WORLD_MAP_NODES[a0], B = WORLD_MAP_NODES[b0]; if (!A || !B) continue;
    const active = player.area === a0 || player.area === b0;
    g.strokeStyle = active ? '#d45a3a' : '#8a765a';
    g.lineWidth = active ? 4 : 2.5;
    g.beginPath(); g.moveTo(x + A.x, y + A.y); g.lineTo(x + B.x, y + B.y); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.35)';
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(x + A.x, y + A.y - 1); g.lineTo(x + B.x, y + B.y - 1); g.stroke();
  }

  for (const id of Object.keys(WORLD_MAP_NODES)) {
    const n = WORLD_MAP_NODES[id], px = x + n.x, py = y + n.y, here = player.area === id;
    g.fillStyle = here ? 'rgba(212,90,58,.18)' : 'rgba(70,45,26,.12)';
    g.beginPath(); g.arc(px, py, here ? 27 : 23, 0, 7); g.fill();
    g.fillStyle = n.color;
    g.strokeStyle = here ? '#d45a3a' : '#4d3320';
    g.lineWidth = here ? 4 : 2;
    g.beginPath(); g.arc(px, py, here ? 20 : 17, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#fff8e6';
    g.font = '18px "Segoe UI Emoji",serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(n.icon, px, py + 1);
    g.textBaseline = 'alphabetic';
    g.fillStyle = here ? '#9f321f' : '#3b2a1c';
    g.font = 'bold 13px "Gaegu","Microsoft YaHei",sans-serif';
    g.fillText(n.label, px, py + 35);
  }

  const cur = WORLD_MAP_NODES[player.area];
  if (cur) {
    g.fillStyle = '#fff0c8';
    g.strokeStyle = '#d45a3a';
    g.lineWidth = 2;
    const bx = x + 23, by = y + h - 59, bw = 190, bh = 26;
    if (g.roundRect) { g.beginPath(); g.roundRect(bx, by, bw, bh, 8); g.fill(); g.stroke(); }
    else { g.fillRect(bx, by, bw, bh); g.strokeRect(bx, by, bw, bh); }
    g.fillStyle = '#9f321f';
    g.font = 'bold 15px "Gaegu","Microsoft YaHei",sans-serif';
    g.textAlign = 'left';
    g.fillText('当前位置：' + cur.label, bx + 12, by + 18);
  }
  g.restore();
}

// ---------- 音效 ----------
let actx = null;
function sfx(type) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), gn = actx.createGain();
    const f = { dig: 150, water: 520, pop: 660, coin: 880, harvest: 740 }[type] || 440;
    o.type = type === 'water' ? 'sine' : 'triangle'; o.frequency.value = f; gn.gain.value = 0.06;
    o.connect(gn); gn.connect(actx.destination); o.start();
    gn.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.18);
    if (type === 'coin' || type === 'harvest') o.frequency.exponentialRampToValueAtTime(f * 1.5, actx.currentTime + 0.12);
    o.stop(actx.currentTime + 0.2);
  } catch (e) {}
}

// ---------- toast ----------
let toastTimer = null;
function toast(msg) { els['toast'].textContent = msg; els['toast'].classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => els['toast'].classList.remove('show'), 1600); }

// ---------- 存档 ----------
function collectFarmLayout() {
  const out = [], f = world.farm;
  for (let r = 0; r < f.rows; r++) for (let c = 0; c < f.cols; c++) {
    const t = f.tiles[r][c];
    if (t.layoutGround || (t.obj && t.obj.layout)) out.push({
      c, r,
      ground: t.layoutGround ? t.ground : null,
      obj: t.obj && t.obj.layout ? { type: t.obj.type } : null,
      solid: !!t.solid,
    });
  }
  return out;
}
function applyFarmLayout(items) {
  if (!Array.isArray(items)) return;
  const f = world.farm;
  for (const it of items) {
    const t = f.tiles[it.r] && f.tiles[it.r][it.c]; if (!t || coreFarmObj(t.obj)) continue;
    if (it.ground) { t.ground = it.ground; t.layoutGround = true; }
    if (it.obj) { t.obj = { type: it.obj.type, layout: true }; t.solid = !!it.solid; }
  }
}
function save() {
  try {
    const f = world.farm, m = world.mine;
    localStorage.setItem('stardew_save_v2', JSON.stringify({
      farm: f.tiles.map(row => row.map(t => ({ tilled: t.tilled, watered: t.watered, fertilized: t.fertilized, crop: t.crop }))),
      farmLayout: collectFarmLayout(),
      mine: m.tiles.map(row => row.map(t => t.obj && t.obj.type === 'mineRock' ? { ore: t.obj.ore || null, hp: t.obj.hp || 1, v: t.obj.v || 0 } : null)),
      money: S.money, energy: S.energy, day: S.day, seasonIdx: S.seasonIdx, time: S.time,
      inventory: S.inventory, shipping: S.shipping, seeds: S.seeds, fertilizer: S.fertilizer, hay: S.hay,
      weather: S.weather, rainTomorrow: S.rainTomorrow, seed: S.seed, tool: S.tool,
      quest: S.quest, pickaxeLevel: S.pickaxeLevel, animals: S.animals, animalSeq: S.animalSeq, bundles: S.bundles,
      heldItem: S.heldItem, friendship: S.friendship, giftedToday: S.giftedToday,
      mail: S.mail, lastMailDay: S.lastMailDay, lastMailSeasonIdx: S.lastMailSeasonIdx,
      relationships: S.relationships, spouse: S.spouse, roommate: S.roommate, children: S.children,
      seenEvents: S.seenEvents, weddingPending: S.weddingPending, weddingDay: S.weddingDay,
      krobusFound: S.krobusFound, lastFamilyDay: S.lastFamilyDay, areaLoot: S.areaLoot,
      pArea: player.area, px: player.x, py: player.y, pdir: player.dir,
    }));
  } catch (e) {}
}
function load() {
  try {
    const raw = localStorage.getItem('stardew_save_v2'); if (!raw) return false;
    const d = JSON.parse(raw); const f = world.farm, m = world.mine;
    if (Array.isArray(d.farm)) for (let r = 0; r < f.rows; r++) for (let c = 0; c < f.cols; c++) { const s = d.farm[r] && d.farm[r][c]; if (s) { f.tiles[r][c].tilled = !!s.tilled; f.tiles[r][c].watered = !!s.watered; f.tiles[r][c].fertilized = !!s.fertilized; f.tiles[r][c].crop = s.crop || null; } }
    applyFarmLayout(d.farmLayout);
    if (Array.isArray(d.mine)) for (let r = 0; r < m.rows; r++) for (let c = 0; c < m.cols; c++) {
      const s = d.mine[r] && d.mine[r][c];
      if (s) { m.tiles[r][c].obj = { type: 'mineRock', ore: s.ore || null, hp: s.hp || 1, v: s.v || hash(c, r) }; m.tiles[r][c].solid = true; }
      else if (m.tiles[r][c].obj && m.tiles[r][c].obj.type === 'mineRock') { m.tiles[r][c].obj = null; m.tiles[r][c].solid = false; }
    }
    Object.assign(S, {
      money: d.money ?? 500, energy: d.energy ?? 100, day: d.day ?? 1, seasonIdx: d.seasonIdx ?? 0, time: d.time ?? DAY_START,
      inventory: d.inventory || {}, shipping: d.shipping || {}, seeds: d.seeds || { parsnip: 5 }, fertilizer: d.fertilizer || 0, hay: d.hay ?? 5,
      weather: d.weather || 'sunny', rainTomorrow: !!d.rainTomorrow, seed: d.seed || 'parsnip', tool: d.tool || 'hoe',
      quest: d.quest || null, pickaxeLevel: d.pickaxeLevel || 0, animals: d.animals || [], animalSeq: d.animalSeq || 0, bundles: d.bundles || {},
      heldItem: d.heldItem || null, friendship: d.friendship || {}, giftedToday: d.giftedToday || {},
      mail: d.mail || [], lastMailDay: d.lastMailDay || 0, lastMailSeasonIdx: d.lastMailSeasonIdx ?? -1,
      relationships: d.relationships || {}, spouse: d.spouse || null, roommate: d.roommate || null,
      children: d.children || [], seenEvents: d.seenEvents || {}, weddingPending: d.weddingPending || null,
      weddingDay: d.weddingDay || 0, krobusFound: !!d.krobusFound, lastFamilyDay: d.lastFamilyDay || 0,
      areaLoot: d.areaLoot || {},
    });
    if (d.pArea && world[d.pArea]) { player.area = d.pArea; player.x = d.px; player.y = d.py; player.dir = d.pdir || 'down'; }
    return true;
  } catch (e) { return false; }
}

// ---------- 事件 ----------
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k) || ['w','a','s','d'].includes(k)) e.preventDefault();
  if (launchOpen) { if (k === 'enter' || k === ' ') closeLaunch(); return; }
  keys[k] = true;
  if (scene) { if (k === ' ' || k === 'enter' || k === 'escape') advanceScene(); return; }   // 过场中：任意确认键推进对白
  if (k === ' ') { if (fishing) reelFishing(); else interactFront(); return; }
  if (k === 'c') { openSocial(); return; }                                                   // C 打开社交面板
  const t = TOOLS.find(tl => tl.key === e.key); if (t) selectTool(t.id);
  if (k === 'escape') closeModals();
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

canvas.addEventListener('click', e => {
  const rect = canvas.getBoundingClientRect();
  const wx = (e.clientX - rect.left) * (VIEW_W / rect.width) + cam.x;
  const wy = (e.clientY - rect.top) * (VIEW_H / rect.height) + cam.y;
  const c = Math.floor(wx / TILE), r = Math.floor(wy / TILE), a = area();
  const t = a.tiles[r] && a.tiles[r][c]; if (!t) return;
  if (S.tool === 'layout') { editLayout(c, r); return; }
  if (t.obj && t.obj.type === 'bed') { sleep(false); return; }
  if (t.obj && t.obj.type === 'shopdoor') { openShop(); return; }
  if (t.obj && t.obj.type === 'saloondoor') { warpTo('saloon'); return; }
  if (t.obj && t.obj.type === 'cafedoor') { warpTo('netcafe'); return; }
  if (t.obj && t.obj.type === 'questboard') { questBoard(); return; }
  if (t.obj && t.obj.type === 'bar') { enterSaloon(); return; }
  if (t.obj && t.obj.type === 'pc') { playPC(t.obj); return; }
  if (t.obj && t.obj.type === 'hstove') { openCook(); return; }
  if (t.obj && t.obj.type === 'shippingbin') { shipHeldOrReport(); return; }
  if (t.obj && t.obj.type === 'blacksmithdoor') { upgradePickaxe(); return; }
  if (t.obj && t.obj.type === 'ranchdoor') { openRanch(); return; }
  if (t.obj && t.obj.type === 'communitydoor') { openBundles(); return; }
  if (t.obj && t.obj.type === 'animalhouse') { animalHouseReport(); return; }
  if (t.obj && t.obj.type === 'fountain') { fountainWish(); return; }
  if (t.obj && t.obj.type === 'bench') { restOnBench(); return; }
  if (t.obj && t.obj.type === 'scarecrow') { toast('稻草人守着这片地，鸟儿不敢靠近。'); return; }
  if (t.obj && (t.obj.type === 'bus' || t.obj.type === 'boat')) { travelByVehicle(t.obj); return; }
  if (t.obj && t.obj.type === 'seedCache') { useSeedCache(t.obj, c, r); return; }
  if (t.obj && t.obj.type === 'signpost') { readSign(t.obj); return; }
  if (t.obj && t.obj.type === 'viewpoint') { admireView(); return; }
  if (t.obj && t.obj.type === 'ancientShrine') { ancientShrine(c, r); return; }
  if (t.obj && t.obj.type === 'mineRock') { interactMine(c, r); return; }
  if (t.obj && t.obj.type === 'crib') { cribInteract(); return; }
  if (t.obj && MACHINE_RECIPES[t.obj.type]) { useMachine(t.obj.type); return; }
  if (t.ground === 'hotwater') { soakHotSpring(); return; }
  if (t.ground === 'water') { startFishing(c, r); return; }
  if (player.area === 'farm') interactFarm(c, r);
  if (player.area === 'mine') interactMine(c, r);
});
canvas.addEventListener('contextmenu', e => { e.preventDefault(); if (S.tool === 'layout') cycleLayoutItem(); else cycleSeed(); });

document.getElementById('open-shop').onclick = openShop;
document.getElementById('sell-all').onclick = shipAll;
document.getElementById('sleep-btn').onclick = () => sleep(false);
document.getElementById('mail-btn').onclick = openMail;
document.getElementById('help-btn').onclick = () => { els['help-mask'].hidden = false; };
const socialBtn = document.getElementById('social-btn'); if (socialBtn) socialBtn.onclick = openSocial;
document.querySelectorAll('[data-close]').forEach(b => b.onclick = closeModals);
els['shop-mask'].addEventListener('click', e => { if (e.target === els['shop-mask']) closeModals(); });
els['help-mask'].addEventListener('click', e => { if (e.target === els['help-mask']) closeModals(); });
els['mail-mask'].addEventListener('click', e => { if (e.target === els['mail-mask']) closeModals(); });
els['ranch-mask'].addEventListener('click', e => { if (e.target === els['ranch-mask']) closeModals(); });
els['bundle-mask'].addEventListener('click', e => { if (e.target === els['bundle-mask']) closeModals(); });
els['cook-mask'].addEventListener('click', e => { if (e.target === els['cook-mask']) closeModals(); });
if (els['social-mask']) els['social-mask'].addEventListener('click', e => { if (e.target === els['social-mask']) closeModals(); });
if (els['scene-mask']) els['scene-mask'].addEventListener('click', advanceScene);

const launchScreen = document.getElementById('launch-screen');
const launchStart = document.getElementById('launch-start');
function closeLaunch() {
  if (!launchOpen) return;
  launchOpen = false;
  document.body.classList.remove('launch-lock');
  if (launchScreen) launchScreen.hidden = true;
  banner(AREA_META[player.area].cn);
}
if (launchStart) launchStart.onclick = closeLaunch;

// ---------- 启动 ----------
buildWorld();
if (!load()) { player.area = 'farm'; player.x = world.farm.spawn.x; player.y = world.farm.spawn.y; }
if (S.spouse || S.roommate || S.children.length) syncHousehold();   // 读档后让家庭成员就位
setSeasonClass(); updateHUD(); renderHotbar(); renderInventory(); updateCaption(); syncRain(); updateCamera();
banner(AREA_META[player.area].cn);
requestAnimationFrame(loop);

})();
