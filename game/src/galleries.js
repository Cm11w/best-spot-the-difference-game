// Museum of Almost: gallery definitions, exhibit slots and the difference taxonomy.
// Eight galleries, eight labelled differences in each: 64 differences in total.
// Every gallery contains one difference of each taxonomy kind, so a careful
// curator learns to check for all eight ways a forgery can betray itself.

export const TAXONOMY = [
  { kind: 'missing', label: 'VANISHED', note: 'an exhibit is gone' },
  { kind: 'recolor', label: 'REPAINTED', note: 'a colour was changed' },
  { kind: 'moved', label: 'SHIFTED', note: 'an exhibit moved' },
  { kind: 'swapped', label: 'SWAPPED', note: 'a different exhibit stands there' },
  { kind: 'resized', label: 'RESIZED', note: 'an exhibit grew or shrank' },
  { kind: 'mirrored', label: 'MIRRORED', note: 'an exhibit faces the other way' },
  { kind: 'text', label: 'RELABELLED', note: 'a plaque says something else' },
  { kind: 'shadow', label: 'SHADOWED', note: 'a shadow falls the wrong way' },
];

// Fifteen exhibit plinths per gallery: three shelves of five.
export const SLOTS = [];
for (let row = 0; row < 3; row++) {
  for (let col = 0; col < 5; col++) {
    SLOTS.push({ x: 78 + col * 116, y: 128 + row * 122, row, col });
  }
}

// Which plinths carry a difference, and which kind, per gallery. Spread over
// all three shelves so the eye must travel the whole room.
const DIFF_PLAN = [
  [[1, 'recolor'], [3, 'missing'], [5, 'shadow'], [7, 'text'], [9, 'moved'], [10, 'swapped'], [12, 'mirrored'], [14, 'resized']],
  [[0, 'text'], [2, 'mirrored'], [4, 'resized'], [6, 'missing'], [8, 'recolor'], [11, 'shadow'], [12, 'moved'], [13, 'swapped']],
  [[0, 'swapped'], [2, 'shadow'], [4, 'moved'], [5, 'recolor'], [7, 'resized'], [9, 'mirrored'], [11, 'missing'], [14, 'text']],
  [[1, 'moved'], [3, 'text'], [4, 'missing'], [6, 'swapped'], [8, 'shadow'], [10, 'resized'], [12, 'recolor'], [13, 'mirrored']],
  [[0, 'resized'], [2, 'missing'], [3, 'mirrored'], [6, 'text'], [7, 'swapped'], [9, 'shadow'], [11, 'recolor'], [14, 'moved']],
  [[1, 'shadow'], [2, 'swapped'], [5, 'mirrored'], [6, 'moved'], [8, 'text'], [10, 'missing'], [12, 'resized'], [13, 'recolor']],
  [[0, 'mirrored'], [3, 'resized'], [4, 'text'], [5, 'moved'], [7, 'missing'], [9, 'recolor'], [11, 'swapped'], [14, 'shadow']],
  [[1, 'missing'], [2, 'text'], [4, 'shadow'], [6, 'recolor'], [7, 'moved'], [10, 'mirrored'], [12, 'swapped'], [13, 'resized']],
];

export const GALLERIES = [
  {
    name: 'Hall of the Sun King', era: 'Ancient Egypt · 1279 BC', motif: 'sun',
    wall: ['#7a4a21', '#5d3717'], panel: '#8a5a2b', floor: '#4a2c12', accent: '#f2c14e', trim: '#2e7f86',
    props: ['mask', 'scarab', 'vase', 'cat', 'gem', 'scroll', 'statue', 'potion', 'shield', 'owl', 'crown', 'book', 'fossil', 'harp', 'globe'],
    plaques: ['RAMSES', 'SCARAB', 'AMPHORA', 'BASTET', 'LAPIS', 'PAPYRUS', 'SCRIBE', 'ELIXIR', 'AEGIS', 'IBIS', 'UREAUS', 'BOOK OF DEAD', 'TRILOBITE', 'LYRE', 'ORB'],
    palette: ['#f2c14e', '#2e7f86', '#c0392b', '#e8dcc0', '#3f6fb5', '#d98a3d'],
  },
  {
    name: 'Marble Court of Athena', era: 'Classical Greece · 440 BC', motif: 'columns',
    wall: ['#33506e', '#243a52'], panel: '#40638a', floor: '#1d2c3e', accent: '#e8e3d3', trim: '#c9a227',
    props: ['statue', 'vase', 'helmet', 'shield', 'owl', 'harp', 'scroll', 'gem', 'sword', 'painting', 'plant', 'book', 'crown', 'mask', 'globe'],
    plaques: ['ATHENA', 'KRATER', 'CORINTHIAN', 'HOPLON', 'GLAUKOS', 'KITHARA', 'ILIAD', 'SAPPHIRE', 'XIPHOS', 'FRESCO', 'OLIVE', 'LOGOS', 'LAUREL', 'THEATRE', 'SPHERE'],
    palette: ['#e8e3d3', '#c9a227', '#b54434', '#5b84ae', '#7fa05a', '#d9c9a3'],
  },
  {
    name: 'Viking Hoard Vault', era: 'Norse Seas · AD 950', motif: 'waves',
    wall: ['#3d2c1e', '#2c1f14'], panel: '#54402c', floor: '#211710', accent: '#d97b36', trim: '#7d9b76',
    props: ['ship', 'helmet', 'sword', 'shield', 'gem', 'crown', 'book', 'potion', 'fossil', 'mask', 'globe', 'statue', 'scroll', 'cat', 'harp'],
    plaques: ['LONGSHIP', 'GJERMUNDBU', 'ULFBERHT', 'ROUND SHIELD', 'AMBER', 'JARL', 'SAGA', 'MEAD', 'WALRUS', 'ODIN', 'WORLD SERPENT', 'THOR', 'RUNES', 'FREYJA', 'SKALD'],
    palette: ['#d97b36', '#7d9b76', '#a63d2f', '#d9c9a3', '#4a6b8a', '#c9a227'],
  },
  {
    name: 'The Knight\u2019s Armoury', era: 'Medieval Europe · AD 1340', motif: 'banners',
    wall: ['#4a2430', '#371a24'], panel: '#5f3040', floor: '#2a141c', accent: '#d8b45a', trim: '#8a2f3a',
    props: ['armor', 'sword', 'shield', 'crown', 'painting', 'book', 'gem', 'helmet', 'potion', 'scroll', 'harp', 'owl', 'statue', 'vase', 'globe'],
    plaques: ['PLATE ARMOUR', 'LONGSWORD', 'HEATER SHIELD', 'CORONET', 'TAPESTRY', 'BESTIARY', 'RUBY', 'BASCINET', 'TONIC', 'CHARTER', 'MINSTREL', 'FALCON', 'EFFIGY', 'CHALICE', 'ASTROLABE'],
    palette: ['#b8bcc4', '#d8b45a', '#8a2f3a', '#3f5a7a', '#6b7f4e', '#e0d3ae'],
  },
  {
    name: 'Renaissance Cabinet', era: 'Florence · AD 1503', motif: 'arches',
    wall: ['#5a4632', '#43331f'], panel: '#6e583e', floor: '#33261a', accent: '#e3c878', trim: '#7a3b2e',
    props: ['painting', 'globe', 'statue', 'book', 'telescope', 'vase', 'butterfly', 'fossil', 'gem', 'clock', 'plant', 'mask', 'scroll', 'owl', 'crown'],
    plaques: ['MADONNA', 'TERRESTRIAL', 'DAVID STUDY', 'CODEX', 'GALILEO', 'MAIOLICA', 'MORPHO', 'AMMONITE', 'EMERALD', 'HOROLOGE', 'HERBARIUM', 'CARNIVAL', 'VITRUVIAN', 'NOCTUA', 'DUCAL'],
    palette: ['#e3c878', '#7a3b2e', '#4e6e5d', '#c96f4a', '#5b84ae', '#e8dcc0'],
  },
  {
    name: 'Edo Tea House Wing', era: 'Edo Japan · AD 1680', motif: 'waves',
    wall: ['#274b4a', '#1b3837'], panel: '#33605e', floor: '#142a29', accent: '#e8b4b8', trim: '#c0392b',
    props: ['teapot', 'fan', 'painting', 'plant', 'cat', 'vase', 'book', 'mask', 'butterfly', 'sword', 'scroll', 'gem', 'owl', 'statue', 'clock'],
    plaques: ['TETSUBIN', 'SENSU', 'UKIYO-E', 'BONSAI', 'MANEKI', 'IMARI', 'HAIKU', 'ONI', 'CHO', 'KATANA', 'EMAKI', 'JADE', 'FUKURO', 'JIZO', 'WADOKEI'],
    palette: ['#e8b4b8', '#c0392b', '#e8dcc0', '#5b84ae', '#7fa05a', '#d98a3d'],
  },
  {
    name: 'Inventor\u2019s Workshop', era: 'Victorian London · AD 1889', motif: 'gears',
    wall: ['#3a3f4a', '#2a2e38'], panel: '#4a5060', floor: '#1e2129', accent: '#d9a441', trim: '#8a5a2b',
    props: ['clock', 'telescope', 'globe', 'book', 'potion', 'gem', 'fossil', 'plant', 'butterfly', 'helmet', 'statue', 'vase', 'painting', 'owl', 'armor'],
    plaques: ['CHRONOMETER', 'REFRACTOR', 'ARMILLARY', 'PATENTS', 'REAGENT', 'QUARTZ', 'ICHTHYOSAUR', 'FERNERY', 'ATLAS MOTH', 'DIVING HELM', 'AUTOMATON', 'RETORT', 'BLUEPRINT', 'BARN OWL', 'EXOSUIT'],
    palette: ['#d9a441', '#8a5a2b', '#5b84ae', '#a63d2f', '#7fa05a', '#d9c9a3'],
  },
  {
    name: 'Gallery of Tomorrow', era: 'Space Age · AD 2169', motif: 'stars',
    wall: ['#232946', '#171b33'], panel: '#30365e', floor: '#10142a', accent: '#7ee0d2', trim: '#e86a92',
    props: ['rocket', 'helmet', 'globe', 'gem', 'statue', 'plant', 'butterfly', 'clock', 'telescope', 'mask', 'cat', 'book', 'fossil', 'crown', 'painting'],
    plaques: ['AURORA-9', 'EVA HELM', 'EARTHRISE', 'MOONSTONE', 'FIRST STEP', 'HYDROPONIC', 'ORBITAL', 'SHIP TIME', 'DEEP FIELD', 'VISOR', 'SHIP CAT', 'STAR CHARTS', 'METEORITE', 'CAPTAIN', 'NEBULA'],
    palette: ['#7ee0d2', '#e86a92', '#e8e3d3', '#f2c14e', '#5b84ae', '#a78bfa'],
  },
];

// The 64 differences, resolved once: gallery, plinth, kind, label and centre.
export const DIFFERENCES = GALLERIES.flatMap((gallery, g) =>
  DIFF_PLAN[g].map(([slot, kind], i) => ({
    id: g * 8 + i,
    gallery: g,
    slot,
    kind,
    label: TAXONOMY.find((t) => t.kind === kind).label,
    x: SLOTS[slot].x,
    y: SLOTS[slot].y,
    r: 46,
  })),
);

export function differencesIn(galleryIndex) {
  return DIFFERENCES.filter((d) => d.gallery === galleryIndex);
}
