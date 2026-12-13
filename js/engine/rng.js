// Seeded random numbers, so a question set can be rebuilt exactly from its seed
// (this is how progress survives a page reload without storing every number).

export function newSeed() {
  return Math.floor(Math.random() * 2 ** 32) >>> 0;
}

// mulberry32: small, fast, good enough for generating quiz numbers.
export function createRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    next,
    // Whole number from min to max inclusive.
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    // A value from min to max in fixed steps, e.g. step(2.5, 9.9, 0.1) gives 2.5, 2.6 ... 9.9.
    step(min, max, size) {
      const count = Math.round((max - min) / size);
      const k = Math.floor(next() * (count + 1));
      return Number((min + k * size).toFixed(10));
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    shuffle(list) {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
}
