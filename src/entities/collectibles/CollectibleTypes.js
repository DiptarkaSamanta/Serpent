export const COLLECTIBLE_TYPES = {
  plasma: {
    id: 'plasma',
    name: 'Plasma Apple',
    color: 0xff7b00,
    emissive: 0xff4500,
    ringColor: 0xffaa33,
    score: 10,
    growth: 1,
    weight: 42,
    icon: 'ORB',
    desc: '+10 Score and +1 body segment.'
  },
  quantum: {
    id: 'quantum',
    name: 'Quantum Apple',
    color: 0x00f0ff,
    emissive: 0x0088ff,
    ringColor: 0x8efaff,
    score: 30,
    growth: 1,
    weight: 14,
    icon: 'QTM',
    desc: '+30 Score and temporary speed boost.'
  },
  time: {
    id: 'time',
    name: 'Time Apple',
    color: 0x4cc9f0,
    emissive: 0x3a0ca3,
    ringColor: 0xb5179e,
    score: 25,
    growth: 0,
    weight: 7,
    icon: 'REW',
    desc: 'Rewinds snake position back 5 seconds.'
  },
  golden: {
    id: 'golden',
    name: 'Golden Apple',
    color: 0xffd166,
    emissive: 0xff9f1c,
    ringColor: 0xfff3b0,
    score: 100,
    growth: 2,
    weight: 8,
    icon: 'GLD',
    desc: '+100 Score and +2 body segments.'
  },
  toxic: {
    id: 'toxic',
    name: 'Toxic Apple',
    color: 0x80ff00,
    emissive: 0x2b9348,
    ringColor: 0xccff33,
    score: 60,
    growth: 1,
    weight: 8,
    icon: 'TOX',
    desc: '+60 Bonus Score, temporarily reverses controls.'
  },
  frozen: {
    id: 'frozen',
    name: 'Frozen Apple',
    color: 0x90e0ef,
    emissive: 0x0077b6,
    ringColor: 0xe0fbfc,
    score: 35,
    growth: 1,
    weight: 9,
    icon: 'ICE',
    desc: 'Freezes moving hazards and slows time.'
  },
  fire: {
    id: 'fire',
    name: 'Fire Apple',
    color: 0xff2a00,
    emissive: 0xd00000,
    ringColor: 0xffba08,
    score: 40,
    growth: 1,
    weight: 9,
    icon: 'FIR',
    desc: 'Burns weak barriers and leaves a fire trail.'
  },
  life: {
    id: 'life',
    name: 'Life Apple',
    color: 0xff385c,
    emissive: 0xb51748,
    ringColor: 0xff8fa3,
    score: 25,
    growth: 0,
    weight: 6,
    icon: 'VIT',
    desc: 'Restores +1 Life and grants temporary shield.'
  },
  void: {
    id: 'void',
    name: 'Void Apple',
    color: 0x9d4edd,
    emissive: 0x480ca8,
    ringColor: 0xe0aaff,
    score: 35,
    growth: 1,
    weight: 7,
    icon: 'VOD',
    desc: 'Teleports the snake to a safe location.'
  },
  rainbow: {
    id: 'rainbow',
    name: 'Rainbow Apple',
    color: 0xff2a9d,
    emissive: 0x7209b7,
    ringColor: 0x00f5d4,
    score: 50,
    growth: 1,
    weight: 6,
    icon: 'RNB',
    desc: 'Grants a random ability boost and 2x score multiplier.'
  },
  magnetic: {
    id: 'magnetic',
    name: 'Magnetic Core',
    color: 0x3a86ff,
    emissive: 0x0044cc,
    ringColor: 0xff006e,
    score: 30,
    growth: 0,
    weight: 7,
    icon: 'MAG',
    desc: 'Attracts nearby collectibles for 10 seconds.'
  },
  ancient: {
    id: 'ancient',
    name: 'Ancient Core',
    color: 0xf4a261,
    emissive: 0xe76f51,
    ringColor: 0x2ec4b6,
    score: 120,
    growth: 1,
    weight: 5,
    icon: 'ANC',
    desc: 'Unlocks secret sectors, bonus XP, and boss damage.'
  }
};

export const COLLECTIBLE_LIST = Object.values(COLLECTIBLE_TYPES);
