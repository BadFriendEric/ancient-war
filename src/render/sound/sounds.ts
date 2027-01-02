import { Clip, level } from './clip';

/** How important a sound is, in the same three steps as the numbers in a battle. */
export const SIZES = {
  /** Ordinary hits and small answers to a tap. */
  small: -33,
  medium: -25,
  /** What you chose or waited for. */
  large: -17,
  /** The valley and the drums, which are below everything else. */
  valley: -42,
  drum: -28,
} as const;
export type SoundSize = keyof typeof SIZES;

export const GROUPS = {
  moments: 'Big moments',
  choices: 'Your decisions',
  fights: 'Fights',
  valley: 'The valley',
  drums: 'Drums',
} as const;
export type SoundGroup = keyof typeof GROUPS;

interface Recipe {
  group: SoundGroup;
  size: SoundSize;
  /** In seconds. */
  length: number;
  /** When it plays, for the page with all sounds. */
  about: string;
  make: (clip: Clip) => unknown;
  loops?: boolean;
  /** At least this many seconds between two of them, for what would be tiring if it came often. */
  apart?: number;
}

// ---------- What several sounds are made of ----------

/** Something very heavy hits the ground. */
const thud = (clip: Clip, at: number, volume: number) =>
  clip
    .drum(at, 64, volume * 0.8, 0.24)
    .knock(at, 'stone', 170, volume * 0.5, 0.07)
    .noise(at, 0.5, { from: 420, to: 90, pass: 'low', volume: volume * 1.2, fade: 2.5 });

/** Stones that roll and come to rest. */
const rubble = (clip: Clip, at: number, seconds: number, count: number, volume: number) =>
  clip.scatter(at, seconds, count, true, (t) => {
    const size = clip.random();
    clip.knock(
      t,
      'stone',
      260 + 900 * size,
      volume * (1.1 - size * 0.7),
      0.025 + 0.03 * (1 - size),
    );
  });

const thunder = (clip: Clip, at: number, seconds: number, volume: number) => {
  clip
    .noise(at, 0.16, { from: 5_200, to: 700, q: 0.6, volume, fade: 2 })
    .noise(at + 0.03, seconds, {
      from: 520,
      to: 60,
      pass: 'low',
      volume: volume * 2.2,
      attack: 0.02,
      fade: 2,
    });
  // It rolls: the rumble comes back a few times.
  for (let t = 0.25; t < seconds * 0.6; t += clip.between(0.16, 0.34)) {
    clip.noise(at + t, 0.5, {
      from: clip.between(150, 340),
      pass: 'low',
      volume: volume * 1.3 * (1 - t / seconds),
      attack: 0.09,
    });
  }
};

/** Several people shout together. */
const shout = (clip: Clip, at: number, seconds: number, volume: number, rise: number) => {
  for (const [hertz, later] of [
    [118, 0],
    [147, 0.018],
    [176, 0.03],
    [98, 0.012],
  ] as const) {
    clip.growl(at + later, seconds, {
      from: hertz,
      to: hertz * rise,
      volume,
      rough: 0.07,
      mouth: [
        [420, 900],
        [640, 1_120],
        [480, 900],
      ],
    });
  }
};

const roar = (clip: Clip, at: number, seconds: number, hertz: number, volume: number) =>
  clip
    .growl(at, seconds, {
      from: hertz * 1.15,
      to: hertz * 0.62,
      volume,
      rough: 0.34,
      mouth: [
        [280, 700],
        [620, 1_250],
        [540, 1_050],
        [300, 720],
      ],
    })
    .growl(at + 0.02, seconds * 0.9, {
      from: hertz * 2.3,
      to: hertz * 1.3,
      volume: volume * 0.45,
      rough: 0.45,
      mouth: [
        [500, 1_600],
        [900, 2_200],
        [480, 1_300],
      ],
    })
    .noise(at, seconds, { from: 700, to: 420, q: 0.7, volume: volume * 0.22, attack: 0.15 });

/** Small wooden bars, as on a thumb piano. */
const plink = (clip: Clip, at: number, hertz: number, volume: number) =>
  clip.tone(at, hertz, volume, 0.19).knock(at, 'wood', hertz * 2, volume * 0.3, 0.03);

// ---------- Each element has a voice ----------

const fire = (clip: Clip, at: number, strength: number, volume: number) =>
  clip
    .noise(at, 0.07 + 0.16 * strength, {
      from: 500,
      to: 2_400,
      q: 0.6,
      volume: volume * 0.8,
      attack: 0.008,
      fade: 2,
    })
    .knock(at, 'wood', 880, volume * 0.5, 0.012)
    .crackle(at, 0.08 + 0.3 * strength, 6 + 22 * strength, volume * 1.6);

const water = (clip: Clip, at: number, strength: number, volume: number) => {
  clip.noise(at, 0.09 + 0.25 * strength, {
    from: 2_600,
    to: 480,
    q: 0.7,
    volume: volume * 0.7,
    attack: 0.006,
    fade: 2,
  });
  clip.scatter(at, 0.03 + 0.24 * strength, 2 + Math.round(7 * strength), false, (t) => {
    clip.drip(
      t,
      clip.between(330, 900),
      volume * clip.between(0.4, 0.9),
      clip.between(0.025, 0.055),
    );
  });
};

const earth = (clip: Clip, at: number, strength: number, volume: number) => {
  clip.knock(at, 'stone', 330 - 90 * strength, volume, 0.035 + 0.03 * strength);
  clip.drum(at, 78 - 14 * strength, volume * (0.35 + 0.75 * strength), 0.07 + 0.09 * strength);
  if (strength > 0.3)
    rubble(clip, at + 0.05, 0.28 * strength, Math.round(7 * strength), volume * 0.35);
};

const air = (clip: Clip, at: number, strength: number, volume: number) =>
  clip
    .noise(at, 0.1 + 0.26 * strength, {
      from: 1_100,
      to: 2_900,
      q: 7,
      volume: volume * 1.5,
      attack: 0.03,
      fade: 1.6,
    })
    .noise(at, 0.13 + 0.3 * strength, {
      from: 3_400,
      to: 900,
      q: 0.6,
      volume: volume * 0.55,
      attack: 0.02,
      fade: 2,
    });

const VOICES = { fire, water, earth, air } as const;
type Voice = keyof typeof VOICES;

/** An ordinary hit: a soft tick in the voice of the element. */
const tick = (voice: Voice): Recipe => ({
  group: 'fights',
  size: 'small',
  length: 0.24,
  about: `An ordinary hit of ${voice}`,
  make: (clip) => VOICES[voice](clip, 0, 0.1, 0.5),
});

/** One element beats another. */
const counter = (voice: Voice): Recipe => ({
  group: 'fights',
  size: 'medium',
  length: 0.7,
  about: `A hit of ${voice} that does double damage`,
  make: (clip) => {
    VOICES[voice](clip, 0, 0.8, 0.8);
    clip.drum(0, 105, 0.5, 0.09);
  },
});

/** A building takes in a second element: a seal is set, and the element answers from inside. */
const infused = (voice: Voice): Recipe => ({
  group: 'choices',
  size: 'large',
  length: 1.9,
  about: `You infuse a building with ${voice}`,
  make: (clip) => {
    clip.drum(0, 74, 0.8, 0.22);
    VOICES[voice](clip, 0.1, 0.5, 0.45);
    VOICES[voice](clip, 0.34, 1, 1);
    // Low for Earth, high for Air.
    const root = { earth: 196, water: 247, fire: 294, air: 370 }[voice];
    [1, 1.5].forEach((ratio, i) => plink(clip, 0.36 + 0.09 * i, root * ratio, 0.35));
    clip.echo(0.45);
  },
});

// ---------- Everything you can hear ----------

const RECIPES = {
  matchStart: {
    group: 'moments',
    size: 'large',
    length: 3,
    about: 'The match begins',
    make: (clip) =>
      clip
        .horn(0, 0.7, 147, 0.5, 0.75)
        .horn(0.62, 1.7, 220, 0.62, 0.95)
        .horn(0.64, 1.6, 110, 0.35, 0.7)
        .drum(0.62, 72, 0.5, 0.35)
        .echo(0.55),
  },
  clash: {
    group: 'moments',
    size: 'large',
    length: 3.6,
    about: 'Both champions clash before an Ascension',
    // Follows the scene: they look at each other, leap, strike and crash to the ground.
    make: (clip) => {
      const gaze = { from: 62, to: 76, volume: 0.28, rough: 0.3 };
      clip.growl(0.05, 1.2, {
        ...gaze,
        mouth: [
          [260, 620],
          [330, 760],
          [280, 640],
        ],
      });
      clip.noise(1.2, 0.72, { from: 300, to: 2_300, q: 0.9, volume: 0.5, attack: 0.6 });
      clip.knock(1.9, 'bone', 620, 0.9, 0.14).knock(1.9, 'wood', 210, 0.9, 0.08);
      clip.noise(1.9, 0.5, { from: 4_200, to: 600, q: 0.6, volume: 0.7, fade: 2.5 });
      thud(clip, 1.9, 0.9);
      thud(clip, 2.36, 0.8);
      rubble(clip, 2.38, 0.7, 14, 0.25);
      clip.echo(0.45);
    },
  },
  powerChosen: {
    group: 'moments',
    size: 'medium',
    length: 1.6,
    about: 'You choose a power',
    make: (clip) => {
      clip.drum(0, 92, 0.7, 0.2).rattle(0.02, 0.35, 34, 0.25);
      [330, 440, 660].forEach((hertz, i) => plink(clip, 0.07 * i, hertz, 0.42));
      clip.echo(0.5);
    },
  },
  powersShown: {
    group: 'moments',
    size: 'large',
    length: 2,
    about: 'Both choices are shown, and the battle goes on',
    make: (clip) => {
      clip.drum(0, 82, 0.8, 0.24).drum(0.2, 82, 0.55, 0.18).drum(0.4, 70, 0.9, 0.32);
      shout(clip, 0.4, 0.45, 0.3, 0.85);
      clip.echo(0.4);
    },
  },
  beastHatches: {
    group: 'moments',
    size: 'large',
    length: 2.7,
    about: 'A beast breaks out of its egg and roars',
    make: (clip) => {
      [0, 0.1, 0.17].forEach((t, i) => clip.knock(t, 'bone', 900 - i * 130, 0.5, 0.03));
      rubble(clip, 0.17, 0.35, 10, 0.2);
      roar(clip, 0.26, 1.8, 74, 1.1);
      clip.drum(0.26, 66, 0.5, 0.3).echo(0.5);
    },
  },
  beastBreath: {
    group: 'moments',
    size: 'large',
    length: 1.7,
    about: 'A beast breathes fire',
    make: (clip) => {
      clip.growl(0, 0.9, {
        from: 88,
        to: 66,
        volume: 0.45,
        rough: 0.4,
        mouth: [
          [420, 900],
          [700, 1_300],
          [380, 800],
        ],
      });
      clip.noise(0.08, 1.25, {
        from: 1_500,
        to: 420,
        q: 0.5,
        volume: 0.75,
        attack: 0.12,
        fade: 1.3,
      });
      clip.noise(0.08, 1.1, { from: 240, to: 120, pass: 'low', volume: 1, attack: 0.1 });
      clip.crackle(0.15, 1.2, 70, 0.9);
    },
  },
  danceBegins: {
    group: 'moments',
    size: 'medium',
    length: 1.9,
    about: 'A gatherer begins to dance at your ritual circle',
    make: (clip) => {
      for (const [at, hertz] of [
        [0, 92],
        [0.3, 92],
        [0.45, 120],
        [0.75, 92],
      ] as const)
        clip.drum(at, hertz, 0.7, 0.16);
      shout(clip, 0.9, 0.5, 0.5, 1.15);
      clip.rattle(0, 1.3, 26, 0.25).echo(0.35);
    },
  },
  circleGlows: {
    group: 'moments',
    size: 'large',
    length: 2.6,
    about: 'A ritual circle glows: in ten seconds, someone answers',
    make: (clip) => {
      clip.horn(0, 1.7, 98, 0.7).horn(0.12, 1.7, 147, 0.5);
      [392, 494, 587, 784].forEach((hertz, i) => plink(clip, 0.1 + 0.16 * i, hertz, 0.3));
      clip.drum(0, 58, 0.8, 0.3).echo(0.5);
    },
  },
  frostSpiritComes: {
    group: 'moments',
    size: 'large',
    length: 2.5,
    about: 'A Frost Spirit arrives, and ice runs along the road',
    make: (clip) => {
      clip.noise(0, 1.7, { from: 5_200, to: 900, q: 1.6, volume: 0.5, attack: 0.04, fade: 1.6 });
      for (let i = 0; i < 18; i++) {
        clip.knock(0.05 * i, 'bone', 2_600 - 70 * i + clip.between(0, 400), 0.4, 0.03);
      }
      thud(clip, 0.02, 0.5);
      [1_568, 1_245, 988, 740].forEach((hertz, i) => clip.tone(0.1 + 0.14 * i, hertz, 0.3, 0.2));
      clip.echo(0.5);
    },
  },
  sandWormComes: {
    group: 'moments',
    size: 'large',
    length: 2.7,
    about: 'A Sand Worm bursts out of the ground',
    make: (clip) => {
      thud(clip, 0, 1.2);
      rubble(clip, 0.04, 1.3, 34, 0.35);
      roar(clip, 0.12, 1.5, 52, 1);
      clip.noise(0, 1.4, { from: 1_800, to: 300, q: 0.5, volume: 0.5, attack: 0.02, fade: 2 });
      clip.drive(1.2).echo(0.3);
    },
  },
  groveGiantComes: {
    group: 'moments',
    size: 'large',
    length: 3,
    about: 'A Grove Giant rises from the road',
    make: (clip) => {
      for (let i = 0; i < 14; i++) {
        clip.knock(0.08 * i, 'wood', 130 + 14 * i + clip.between(0, 60), 0.5, 0.06);
      }
      clip.noise(0, 1.3, { from: 900, to: 2_400, q: 0.7, volume: 0.25, attack: 0.3 });
      thud(clip, 0.55, 1);
      clip.horn(0.6, 1.5, 73, 0.7).horn(0.7, 1.4, 110, 0.5).echo(0.45);
    },
  },
  lodgeRoars: {
    group: 'moments',
    size: 'medium',
    length: 2,
    about: 'Your champion’s lodge calls you: you can buy something there',
    make: (clip) => {
      clip.drum(0, 74, 0.6, 0.2).drum(0.16, 74, 0.7, 0.22);
      roar(clip, 0.3, 1.1, 86, 0.9);
      clip.echo(0.4);
    },
  },
  relicTaken: {
    group: 'moments',
    size: 'large',
    length: 2,
    about: 'A champion takes up its relic',
    make: (clip) => {
      clip.knock(0, 'bone', 620, 0.6, 0.3).drum(0, 82, 0.8, 0.24);
      [294, 440, 587, 880].forEach((hertz, i) => clip.tone(0.08 + 0.09 * i, hertz, 0.3, 0.4));
      roar(clip, 0.3, 0.8, 92, 0.6);
      clip.echo(0.45);
    },
  },
  championTransforms: {
    group: 'moments',
    size: 'large',
    length: 1.5,
    about: 'A champion gathers its power, right before it takes its form',
    make: (clip) => {
      // Everything rises towards the moment when it stands there.
      clip.noise(0, 1.25, { from: 160, to: 3_200, q: 0.8, volume: 0.7, attack: 1.1, fade: 0.4 });
      clip.growl(0, 1.25, {
        from: 46,
        to: 130,
        volume: 0.8,
        rough: 0.3,
        mouth: [
          [260, 640],
          [420, 980],
          [700, 1_400],
        ],
      });
      // Drums that come closer and closer together.
      for (const [i, at] of [0, 0.3, 0.55, 0.75, 0.9, 1.01, 1.09, 1.15].entries()) {
        clip.drum(at, 62 + 6 * i, 0.35 + 0.07 * i, 0.16);
      }
    },
  },
  tideShamanComes: {
    group: 'moments',
    size: 'large',
    length: 3,
    about: 'A champion has become a Tide Shaman',
    make: (clip) => {
      thud(clip, 0, 1.1);
      clip.noise(0, 2.1, { from: 2_600, to: 300, q: 0.5, volume: 1, attack: 0.03, fade: 1.7 });
      clip.horn(0.08, 1.9, 110, 0.7).horn(0.16, 1.8, 165, 0.5);
      [1_175, 880, 1_320, 988, 1_568].forEach((hertz, i) =>
        plink(clip, 0.25 + 0.13 * i, hertz, 0.3),
      );
      roar(clip, 0.12, 1.2, 96, 0.5);
      clip.echo(0.55);
    },
  },
  magmaGolemComes: {
    group: 'moments',
    size: 'large',
    length: 3,
    about: 'A champion has become a Magma Golem',
    make: (clip) => {
      thud(clip, 0, 1.4);
      rubble(clip, 0.05, 1.3, 34, 0.4);
      roar(clip, 0.14, 1.9, 44, 1.2);
      clip.noise(0, 1.8, { from: 1_300, to: 160, q: 0.4, volume: 0.7, attack: 0.02, fade: 1.8 });
      clip.crackle(0.2, 1.8, 70, 0.7).drive(1.15).echo(0.35);
    },
  },
  mammothRiderComes: {
    group: 'moments',
    size: 'large',
    length: 3,
    about: 'A champion has become a Mammoth Rider',
    make: (clip) => {
      thud(clip, 0, 1.3);
      rubble(clip, 0.05, 0.8, 18, 0.3);
      // It trumpets.
      clip.horn(0.2, 0.5, 196, 0.8).horn(0.55, 1.5, 294, 0.9).horn(0.6, 1.4, 233, 0.5);
      roar(clip, 0.3, 1.5, 62, 0.8);
      thud(clip, 1.5, 0.7);
      thud(clip, 1.85, 0.8);
      clip.echo(0.4);
    },
  },
  thunderbirdComes: {
    group: 'moments',
    size: 'large',
    length: 3,
    about: 'A champion has become a Thunderbird',
    make: (clip) => {
      thud(clip, 0, 0.9);
      clip.noise(0, 0.5, { from: 6_500, to: 700, q: 0.4, volume: 1, attack: 0.005, fade: 0.45 });
      clip.noise(0.1, 2.2, { from: 420, to: 90, q: 0.4, volume: 0.9, attack: 0.05, fade: 2 });
      roar(clip, 0.25, 1.1, 210, 0.8);
      [0.5, 0.95, 1.4].forEach((at) =>
        clip.noise(at, 0.35, { from: 300, to: 800, q: 0.6, volume: 0.5, attack: 0.12, fade: 0.2 }),
      );
      clip.echo(0.5);
    },
  },
  mammothCharges: {
    group: 'moments',
    size: 'large',
    length: 1.5,
    about: 'A Mammoth Rider charges through the enemy’s front line',
    make: (clip) => {
      clip.horn(0, 0.5, 247, 0.5);
      [0, 0.12, 0.23, 0.33, 0.42].forEach((at, i) => clip.drum(at, 64, 0.5 + 0.1 * i, 0.14));
      thud(clip, 0.5, 1.1);
      rubble(clip, 0.5, 0.6, 16, 0.35);
      clip.echo(0.2);
    },
  },
  thunderbirdDives: {
    group: 'moments',
    size: 'large',
    length: 1.4,
    about: 'A Thunderbird strikes from above',
    make: (clip) => {
      clip.noise(0, 0.25, { from: 7_000, to: 900, q: 0.4, volume: 0.9, attack: 0.004, fade: 0.22 });
      clip.noise(0.04, 1, { from: 380, to: 90, q: 0.4, volume: 0.7, attack: 0.02, fade: 0.9 });
      thud(clip, 0.03, 0.7);
      roar(clip, 0.1, 0.5, 240, 0.35);
      clip.echo(0.25);
    },
  },
  greatWave: {
    group: 'moments',
    size: 'large',
    length: 2.3,
    about: 'The great wave of a Tide Shaman runs along the road',
    make: (clip) => {
      clip.horn(0, 0.8, 147, 0.35);
      clip.noise(0, 1.9, { from: 420, to: 1_700, q: 0.4, volume: 0.9, attack: 0.5, fade: 1.3 });
      clip.noise(0.1, 1.6, { from: 180, to: 90, pass: 'low', volume: 1.2, attack: 0.4, fade: 1.4 });
      clip.noise(0.75, 1.2, {
        from: 4_800,
        to: 1_600,
        q: 0.7,
        volume: 0.35,
        attack: 0.1,
        fade: 1.6,
      });
      clip.echo(0.25);
    },
  },
  golemBreaks: {
    group: 'moments',
    size: 'large',
    length: 2,
    about: 'A Magma Golem breaks into small ones',
    make: (clip) => {
      thud(clip, 0, 1);
      rubble(clip, 0, 0.9, 30, 0.5);
      [0.35, 0.5, 0.63].forEach((at, i) => clip.knock(at, 'stone', 260 + 60 * i, 0.7, 0.08));
      shout(clip, 0.55, 0.45, 0.45, 1.3);
      clip.crackle(0.1, 1.2, 40, 0.6).echo(0.25);
    },
  },
  giantWakes: {
    group: 'moments',
    size: 'large',
    length: 2.8,
    about: 'A Sleeping Giant stands up',
    make: (clip) => {
      clip.noise(0, 1.9, { from: 130, to: 260, pass: 'low', volume: 1.2, attack: 0.7, fade: 1 });
      // Stone that grinds on stone.
      clip.growl(0.1, 1.9, {
        from: 31,
        to: 44,
        volume: 0.9,
        rough: 0.5,
        mouth: [
          [190, 520],
          [300, 760],
          [220, 560],
        ],
      });
      rubble(clip, 0.3, 1.6, 26, 0.3);
      thud(clip, 1.75, 0.8);
      clip.echo(0.35);
    },
  },
  giantBlow: {
    group: 'moments',
    size: 'large',
    length: 1.9,
    about: 'A giant strikes the road',
    make: (clip) => {
      thud(clip, 0, 1.2);
      clip.knock(0, 'stone', 120, 1, 0.14);
      rubble(clip, 0.08, 1, 24, 0.35);
      clip.drive(1.3).echo(0.35);
    },
  },
  storm: {
    group: 'moments',
    size: 'large',
    length: 3.4,
    about: 'A thunderstorm breaks loose',
    make: (clip) => {
      clip.noise(0, 2.9, { from: 420, to: 900, q: 1.3, volume: 0.5, attack: 0.9, fade: 1 });
      thunder(clip, 0.12, 2.6, 0.8);
    },
  },
  lightning: {
    group: 'moments',
    size: 'medium',
    length: 1.2,
    about: 'Lightning of a storm strikes a unit',
    make: (clip) => {
      thunder(clip, 0, 0.9, 0.8);
      clip.crackle(0, 0.12, 16, 1.2);
    },
  },
  eruption: {
    group: 'moments',
    size: 'large',
    length: 1.6,
    about: 'Eruption: fire breaks out of the ground',
    make: (clip) => {
      thud(clip, 0, 0.6);
      clip.noise(0, 1, { from: 260, to: 2_200, q: 0.6, volume: 0.8, attack: 0.05, fade: 2 });
      clip.crackle(0.05, 1.2, 90, 1.1);
    },
  },
  sacredSprings: {
    group: 'moments',
    size: 'large',
    length: 1.9,
    about: 'Sacred Springs: water rises and heals',
    make: (clip) => {
      clip.noise(0, 1.2, { from: 500, to: 2_000, q: 0.8, volume: 0.35, attack: 0.25 });
      for (let i = 0; i < 16; i++) {
        clip.drip(0.05 * i + clip.between(0, 0.04), 300 * 1.075 ** i, 0.55, 0.06);
      }
      [392, 523, 659].forEach((hertz, i) => plink(clip, 0.12 + 0.13 * i, hertz, 0.3));
      clip.echo(0.5);
    },
  },
  stampede: {
    group: 'moments',
    size: 'large',
    length: 1.9,
    about: 'Stampede: a herd runs over the road',
    make: (clip) => {
      for (let i = 0; i < 34; i++) {
        const t = i * 0.042 + clip.between(0, 0.03);
        const near = Math.sin((Math.PI * (i + 2)) / 38);
        clip.drum(t, clip.between(68, 104), 0.6 * near, 0.07);
        clip.knock(t, 'stone', clip.between(240, 420), 0.18 * near, 0.02);
      }
      clip.noise(0, 1.5, { from: 300, to: 220, pass: 'low', volume: 0.8, attack: 0.5, fade: 1 });
    },
  },
  skysWrath: {
    group: 'moments',
    size: 'large',
    length: 2.4,
    about: 'Sky’s Wrath: lightning from above',
    make: (clip) => {
      clip.noise(0, 0.12, { from: 3_200, to: 7_000, q: 3, volume: 0.6, attack: 0.1 });
      thunder(clip, 0.1, 2.1, 1);
      clip.crackle(0.1, 0.14, 24, 1.4);
    },
  },
  burningDrums: {
    group: 'moments',
    size: 'large',
    length: 2.2,
    about: 'Burning Drums: every lodge beats',
    make: (clip) => {
      clip.noise(0, 0.9, { from: 300, to: 1_800, q: 0.6, volume: 0.5, attack: 0.05, fade: 2 });
      [0, 0.17, 0.34, 0.6, 0.77, 0.94, 1.2].forEach((t, i) => {
        clip.drum(t, i % 3 === 2 ? 66 : 92, i % 3 === 2 ? 1 : 0.7, 0.16);
        clip.knock(t, 'wood', 420, 0.2, 0.03);
      });
      clip.crackle(0.05, 1.4, 70, 0.8).echo(0.3);
    },
  },
  highTide: {
    group: 'moments',
    size: 'large',
    length: 2.6,
    about: 'High Tide: a wave runs over the road',
    make: (clip) => {
      clip.noise(0, 2.1, { from: 260, to: 1_500, q: 0.6, volume: 0.9, attack: 0.55, fade: 1.6 });
      clip.noise(0.35, 1.6, { from: 380, to: 90, pass: 'low', volume: 1, attack: 0.3, fade: 2 });
      clip.scatter(0.5, 1.2, 22, true, (t) => clip.drip(t, clip.between(320, 900), 0.4, 0.05));
      clip.echo(0.4);
    },
  },
  wallRises: {
    group: 'moments',
    size: 'large',
    length: 2.3,
    about: 'Wall of Ancestors: stones break out of the road',
    make: (clip) => {
      clip.noise(0, 0.5, { from: 90, to: 260, pass: 'low', volume: 1, attack: 0.2 });
      [0.1, 0.26, 0.42].forEach((t) => thud(clip, t, 0.8));
      rubble(clip, 0.15, 1.3, 30, 0.35);
      clip.growl(0.45, 0.9, {
        from: 74,
        to: 66,
        volume: 0.5,
        rough: 0.1,
        mouth: [
          [300, 700],
          [420, 820],
        ],
      });
      clip.echo(0.4);
    },
  },
  stormSeed: {
    group: 'moments',
    size: 'large',
    length: 2.9,
    about: 'A storm seed unlocks the Stormcaller',
    make: (clip) => {
      thunder(clip, 0.35, 2, 0.8);
      clip.crackle(0.3, 0.5, 40, 1).horn(0.5, 1.5, 147, 0.3, 0.7).echo(0.45);
    },
  },
  stormcaller: {
    group: 'fights',
    size: 'medium',
    length: 1.1,
    about: 'A Stormcaller strikes three enemies',
    apart: 0.5,
    make: (clip) => {
      clip.noise(0, 0.1, { from: 2_400, to: 6_400, q: 2, volume: 0.5, attack: 0.06 });
      thunder(clip, 0.06, 0.75, 0.7);
      clip.crackle(0.06, 0.3, 30, 1.1);
    },
  },
  bloodlust: {
    group: 'moments',
    size: 'medium',
    length: 0.8,
    about: 'Bloodlust: a fallen enemy hurries your lodges',
    apart: 1,
    make: (clip) => clip.drum(0, 58, 0.9, 0.12).drum(0.17, 52, 0.7, 0.14).crackle(0, 0.2, 10, 0.4),
  },
  tideReturns: {
    group: 'moments',
    size: 'medium',
    length: 1.1,
    about: 'The tide brings back a fallen unit',
    apart: 0.5,
    make: (clip) => {
      clip.noise(0, 0.6, { from: 300, to: 1_700, q: 0.8, volume: 0.5, attack: 0.15 });
      for (let i = 0; i < 9; i++) clip.drip(0.05 + 0.045 * i, 330 * 1.1 ** i, 0.5, 0.05);
      clip.echo(0.3);
    },
  },
  echoes: {
    group: 'moments',
    size: 'medium',
    length: 1.3,
    about: 'Echo: a Command sounds on in the wind',
    apart: 0.2,
    make: (clip) => {
      [0, 0.24, 0.48].forEach((t, i) =>
        clip.noise(t, 0.45, {
          from: 900 + 300 * i,
          to: 500,
          q: 2.5,
          volume: 0.7 * 0.6 ** i,
          attack: 0.08,
        }),
      );
      clip.echo(0.5);
    },
  },
  championFalls: {
    group: 'moments',
    size: 'large',
    length: 2.3,
    about: 'A champion falls',
    make: (clip) => {
      roar(clip, 0, 0.75, 92, 1);
      thud(clip, 0.52, 0.6);
      clip.rattle(0.54, 0.4, 26, 0.3, 3_200);
      [0.56, 0.64, 0.76].forEach((t) => clip.knock(t, 'bone', clip.between(480, 800), 0.3, 0.05));
      clip.horn(0.7, 1.2, 98, 0.28, 0.5).echo(0.45);
    },
  },
  castleBreaks: {
    group: 'moments',
    size: 'large',
    length: 2,
    about: 'A castle loses a part of its wall',
    make: (clip) => {
      clip.noise(0, 0.1, { from: 2_600, to: 900, q: 1, volume: 0.9, fade: 2 });
      [0, 0.05, 0.13].forEach((t) => clip.knock(t, 'wood', clip.between(170, 260), 0.9, 0.05));
      thud(clip, 0.1, 0.9);
      rubble(clip, 0.15, 1.1, 30, 0.4);
      clip.echo(0.3);
    },
  },
  castleFalls: {
    group: 'moments',
    size: 'large',
    length: 3.6,
    about: 'A castle falls, and the match is over',
    make: (clip) => {
      clip.noise(0, 0.9, { from: 120, to: 300, pass: 'low', volume: 1, attack: 0.5, fade: 1 });
      [0.5, 0.78, 1.02, 1.4].forEach((t, i) => thud(clip, t, 1 - i * 0.16));
      for (let i = 0; i < 9; i++)
        clip.knock(0.45 + i * 0.13, 'wood', clip.between(130, 290), 0.6, 0.06);
      rubble(clip, 0.5, 2.1, 60, 0.45);
      clip.drive(1.2).echo(0.45);
    },
  },
  victory: {
    group: 'moments',
    size: 'large',
    length: 4.2,
    about: 'You win',
    make: (clip) => {
      const notes = [
        [0, 0.34, 147],
        [0.3, 0.34, 196],
        [0.6, 1.9, 294],
        [0.62, 1.9, 220],
        [0.64, 1.9, 147],
      ] as const;
      for (const [at, seconds, hertz] of notes) clip.horn(at, seconds, hertz, 0.42, 0.95);
      [0, 0.3, 0.6, 0.9, 1.05, 1.2, 1.5, 1.8, 1.95, 2.1].forEach((t, i) => {
        clip.drum(t, i % 3 === 2 ? 74 : 104, 0.5, 0.16);
      });
      shout(clip, 2.1, 0.7, 0.26, 1.1);
      clip.rattle(0.6, 1.5, 70, 0.14).echo(0.45);
    },
  },
  defeat: {
    group: 'moments',
    size: 'large',
    length: 3.8,
    about: 'You lose, or nobody wins',
    make: (clip) =>
      clip
        .horn(0, 0.85, 147, 0.45, 0.6)
        .horn(0.75, 2.1, 110, 0.5, 0.5)
        .drum(0, 72, 0.35, 0.3)
        .drum(0.75, 72, 0.4, 0.35)
        .drum(1.75, 64, 0.35, 0.4)
        .noise(0.9, 2.3, { from: 620, to: 300, q: 1.2, volume: 0.14, attack: 0.7 })
        .echo(0.6),
  },

  gathererChosen: {
    group: 'choices',
    size: 'small',
    length: 0.3,
    about: 'You choose a gatherer',
    make: (clip) => clip.knock(0, 'wood', 620, 0.5, 0.04).knock(0.07, 'wood', 830, 0.5, 0.04),
  },
  placeChosen: {
    group: 'choices',
    size: 'small',
    length: 0.22,
    about: 'You tap a place or a button',
    make: (clip) => clip.knock(0, 'wood', 470, 0.5, 0.035),
  },
  gathererSent: {
    group: 'choices',
    size: 'small',
    length: 0.5,
    about: 'A gatherer sets out',
    make: (clip) => {
      clip.knock(0, 'wood', 700, 0.4, 0.04);
      [0.06, 0.17, 0.28].forEach((t) =>
        clip.noise(t, 0.05, { from: 900, to: 500, q: 0.8, volume: 0.4 }),
      );
    },
  },
  gathererCalled: {
    group: 'choices',
    size: 'medium',
    length: 1.1,
    about: 'A new gatherer comes out of the tree',
    make: (clip) => {
      clip.rattle(0, 0.24, 30, 0.35);
      [294, 392, 494].forEach((hertz, i) => plink(clip, 0.08 + 0.1 * i, hertz, 0.5));
      clip.echo(0.35);
    },
  },
  built: {
    group: 'choices',
    size: 'medium',
    length: 0.9,
    about: 'You build or replace something',
    make: (clip) => {
      [0, 0.12, 0.24].forEach((t, i) => clip.knock(t, 'wood', 240 + i * 45, 0.8, 0.05));
      clip.drum(0.36, 88, 0.8, 0.14).noise(0.36, 0.25, { from: 700, to: 300, q: 0.6, volume: 0.3 });
    },
  },
  sold: {
    group: 'choices',
    size: 'small',
    length: 0.6,
    about: 'You sell a building',
    make: (clip) => {
      clip.knock(0, 'wood', 300, 0.6, 0.05).knock(0.1, 'wood', 220, 0.6, 0.05);
      clip.rattle(0.12, 0.25, 20, 0.3, 3_400);
    },
  },
  levelled: {
    group: 'choices',
    size: 'large',
    length: 1.7,
    about: 'A lodge reaches level 3',
    make: (clip) => {
      [0, 0.1, 0.2].forEach((t, i) => clip.drum(t, 84 + i * 16, 0.6, 0.12));
      clip.drum(0.34, 62, 1, 0.3);
      [294, 440, 587].forEach((hertz, i) => plink(clip, 0.34 + 0.05 * i, hertz, 0.45));
      clip.rattle(0.34, 0.5, 46, 0.25).echo(0.4);
    },
  },
  infusedFire: infused('fire'),
  infusedWater: infused('water'),
  infusedEarth: infused('earth'),
  infusedAir: infused('air'),
  planted: {
    group: 'choices',
    size: 'medium',
    length: 0.9,
    about: 'A gatherer carries a seed to the tree',
    make: (clip) => {
      clip.noise(0, 0.2, { from: 700, to: 320, q: 0.7, volume: 0.5, attack: 0.03 });
      clip.drum(0.14, 96, 0.5, 0.1).rattle(0.05, 0.3, 24, 0.3, 4_200);
      plink(clip, 0.26, 330, 0.45);
    },
  },
  budOpens: {
    group: 'choices',
    size: 'large',
    length: 2.3,
    about: 'A bud of your tree opens',
    make: (clip) => {
      clip.noise(0, 1, { from: 600, to: 2_600, q: 1.2, volume: 0.25, attack: 0.5 });
      [294, 370, 440, 587, 740].forEach((hertz, i) => plink(clip, 0.1 + 0.11 * i, hertz, 0.5));
      clip.drum(0.1, 74, 0.5, 0.25).rattle(0.4, 0.7, 40, 0.15).echo(0.6);
    },
  },
  greatBudOpens: {
    group: 'choices',
    size: 'large',
    length: 2.8,
    about: 'A great bud of your tree opens',
    make: (clip) => {
      [0, 0.16].forEach((t) => clip.drum(t, 64, 0.8, 0.24));
      clip.horn(0.3, 1.5, 147, 0.25, 0.6);
      [294, 370, 440, 587, 740, 880].forEach((hertz, i) => {
        plink(clip, 0.3 + 0.1 * i, hertz, 0.5);
      });
      clip.rattle(0.5, 0.9, 50, 0.15).echo(0.6);
    },
  },
  fruitRipe: {
    group: 'choices',
    size: 'medium',
    length: 1.3,
    about: 'A fruit of your tree is ripe',
    make: (clip) => {
      clip.knock(0, 'wood', 300, 0.4, 0.05);
      [523, 440, 659].forEach((hertz, i) => plink(clip, 0.08 + 0.13 * i, hertz, 0.5));
      clip.echo(0.5);
    },
  },
  seedReady: {
    group: 'choices',
    size: 'medium',
    length: 1.2,
    about: 'A gatherer has a seed',
    make: (clip) => {
      plink(clip, 0, 440, 0.5);
      plink(clip, 0.12, 659, 0.5);
      clip.echo(0.5);
    },
  },
  basketFull: {
    group: 'choices',
    size: 'small',
    length: 0.5,
    about: 'A basket is full',
    make: (clip) => {
      clip.rattle(0, 0.16, 26, 0.4, 2_600).knock(0.15, 'wood', 390, 0.55, 0.05);
    },
  },
  basketsFull: {
    group: 'choices',
    size: 'medium',
    length: 0.9,
    about: 'All four baskets are full',
    make: (clip) => {
      clip.rattle(0, 0.2, 30, 0.35, 2_600);
      [330, 392, 494].forEach((hertz, i) => clip.knock(0.14 + 0.08 * i, 'wood', hertz, 0.6, 0.07));
      clip.echo(0.25);
    },
  },
  notPossible: {
    group: 'choices',
    size: 'small',
    length: 0.35,
    about: 'Something isn’t possible',
    make: (clip) => clip.knock(0, 'wood', 190, 0.7, 0.03).knock(0.1, 'wood', 165, 0.7, 0.03),
  },

  fireTick: tick('fire'),
  waterTick: tick('water'),
  earthTick: tick('earth'),
  airTick: tick('air'),
  fireCounter: counter('fire'),
  waterCounter: counter('water'),
  earthCounter: counter('earth'),
  airCounter: counter('air'),
  championHit: {
    group: 'fights',
    size: 'medium',
    length: 0.7,
    about: 'A champion strikes',
    apart: 0.15,
    make: (clip) => {
      clip.drum(0, 74, 0.9, 0.13).knock(0, 'bone', 430, 0.6, 0.06);
      clip.noise(0, 0.2, { from: 1_800, to: 420, q: 0.6, volume: 0.45, fade: 2 });
    },
  },
  hugeHit: {
    group: 'fights',
    size: 'large',
    length: 1.1,
    about: 'A huge hit, such as the bite of a beast',
    make: (clip) => {
      thud(clip, 0, 1);
      clip
        .knock(0, 'bone', 340, 0.7, 0.09)
        .noise(0, 0.3, { from: 2_800, to: 500, q: 0.6, volume: 0.6, fade: 2.5 });
      clip.drive(1.4);
    },
  },
  blaze: {
    group: 'fights',
    size: 'medium',
    length: 0.9,
    about: 'The last ember lands, and someone is ablaze',
    apart: 0.8,
    make: (clip) => {
      clip
        .noise(0, 0.55, { from: 260, to: 1_500, q: 0.6, volume: 0.8, attack: 0.05, fade: 2 })
        .crackle(0.04, 0.7, 34, 1.2)
        .drum(0, 92, 0.3, 0.08);
    },
  },
  gustStarts: {
    group: 'fights',
    size: 'small',
    length: 0.6,
    about: 'A Gust begins',
    apart: 0.5,
    make: (clip) => {
      // Three quick breaths, because the attacks come quicker.
      [0, 0.09, 0.18].forEach((t, i) =>
        clip.noise(t, 0.16 + 0.05 * i, {
          from: 1_200 + 350 * i,
          to: 2_600 + 350 * i,
          q: 4,
          volume: 0.7,
          attack: 0.03,
          fade: 1.8,
        }),
      );
    },
  },
  stoneCloses: {
    group: 'fights',
    size: 'small',
    length: 0.5,
    about: 'Someone rooted is fully covered in stone',
    apart: 0.8,
    make: (clip) => {
      [0, 0.07, 0.16].forEach((t, i) => clip.knock(t, 'stone', 420 - 90 * i, 0.5 + 0.2 * i, 0.04));
      clip.noise(0, 0.2, { from: 900, to: 260, q: 0.8, volume: 0.35, attack: 0.04 });
    },
  },
  stoneBreaks: {
    group: 'fights',
    size: 'small',
    length: 0.7,
    about: 'Their stone breaks off',
    apart: 0.8,
    make: (clip) => {
      clip.knock(0, 'stone', 300, 0.9, 0.05);
      clip.noise(0, 0.09, { from: 2_400, to: 700, q: 0.7, volume: 0.5, fade: 2 });
      rubble(clip, 0.05, 0.35, 11, 0.45);
    },
  },
  castleHit: {
    group: 'fights',
    size: 'medium',
    length: 0.6,
    about: 'A castle is hit',
    apart: 0.4,
    make: (clip) => {
      clip.knock(0, 'wood', 150, 0.9, 0.06).knock(0.01, 'stone', 230, 0.5, 0.04);
      clip.drum(0, 70, 0.6, 0.12);
      rubble(clip, 0.06, 0.3, 5, 0.18);
    },
  },
  unitFalls: {
    group: 'fights',
    size: 'small',
    length: 0.6,
    about: 'A unit falls',
    make: (clip) => {
      clip.noise(0, 0.2, { from: 760, to: 260, q: 0.9, volume: 0.45, attack: 0.02 });
      clip.drum(0.1, 92, 0.6, 0.08).rattle(0.11, 0.18, 12, 0.3, 3_000);
      clip.knock(0.13, 'bone', 720, 0.3, 0.03);
    },
  },
  beastFalls: {
    group: 'fights',
    size: 'large',
    length: 2.2,
    about: 'A beast falls',
    make: (clip) => {
      roar(clip, 0, 1.2, 62, 1.3);
      thud(clip, 0.95, 0.8);
      clip.echo(0.35);
    },
  },
  landing: {
    group: 'fights',
    size: 'medium',
    length: 0.8,
    about: 'Units of a Sky Sling or Hawk Riders land',
    make: (clip) => {
      clip.noise(0, 0.2, { from: 2_600, to: 700, q: 2.2, volume: 0.6, attack: 0.15 });
      clip.drum(0.19, 76, 0.9, 0.14).noise(0.19, 0.3, { from: 900, to: 300, q: 0.6, volume: 0.4 });
    },
  },
  heal: {
    group: 'fights',
    size: 'small',
    length: 0.5,
    about: 'A healer helps a friend',
    apart: 0.3,
    make: (clip) => {
      [440, 554, 740].forEach((hertz, i) => clip.drip(0.06 * i, hertz, 0.5, 0.05));
      clip.noise(0, 0.3, { from: 1_800, to: 3_000, q: 1.5, volume: 0.12, attack: 0.1 });
    },
  },
  cheer: {
    group: 'fights',
    size: 'medium',
    length: 1,
    about: 'A group has won its fight and cheers',
    make: (clip) => {
      shout(clip, 0, 0.3, 0.3, 1.18);
      shout(clip, 0.34, 0.42, 0.34, 1.12);
      clip.drum(0, 96, 0.35, 0.1).drum(0.34, 96, 0.4, 0.1);
    },
  },

  river: {
    group: 'valley',
    size: 'valley',
    length: 7,
    about: 'The river, always',
    loops: true,
    make: (clip) => {
      clip.noise(0, 7, { from: 620, q: 0.6, volume: 0.35, attack: 0.001, fade: 0 });
      clip.scatter(0, 6.9, 90, false, (t) => {
        clip.drip(t, clip.between(260, 760), clip.between(0.05, 0.3), clip.between(0.02, 0.05));
      });
    },
  },
  wind: {
    group: 'valley',
    size: 'valley',
    length: 9,
    about: 'Wind, always',
    loops: true,
    make: (clip) => {
      clip.noise(0, 9, { from: 380, q: 1, volume: 0.3, attack: 0.001, fade: 0 });
      // Gusts come and go.
      [0.4, 2.9, 5.2].forEach((t) => {
        clip.noise(t, 2.9, { from: 420, to: 700, q: 2.4, volume: 0.55, attack: 1.3, fade: 1 });
      });
    },
  },
  bird: {
    group: 'valley',
    size: 'valley',
    length: 0.8,
    about: 'A bird, now and then',
    make: (clip) => {
      [0, 0.13, 0.26, 0.47].forEach((t, i) =>
        clip.tone(t, 2_300 + 240 * (i % 3), 0.5, 0.035, 0.22, 0.03),
      );
    },
  },

  heartLow: {
    group: 'drums',
    size: 'drum',
    length: 0.8,
    about: 'The heartbeat: a large drum',
    make: (clip) => clip.drum(0, 76, 1, 0.2),
  },
  heartHigh: {
    group: 'drums',
    size: 'drum',
    length: 0.5,
    about: 'A smaller drum answers',
    make: (clip) => clip.drum(0, 104, 0.9, 0.12),
  },
  drumWood: {
    group: 'drums',
    size: 'drum',
    length: 0.2,
    about: 'Wood, when a fight grows',
    make: (clip) => clip.knock(0, 'wood', 520, 0.6, 0.03),
  },
  drumBones: {
    group: 'drums',
    size: 'drum',
    length: 0.25,
    about: 'Small bones, near a castle',
    make: (clip) => clip.rattle(0, 0.09, 16, 0.5, 4_600),
  },
} satisfies Record<string, Recipe>;

export type SoundName = keyof typeof RECIPES;
export const SOUNDS: Readonly<Record<SoundName, Recipe>> = RECIPES;
export const SOUND_NAMES = Object.keys(RECIPES) as SoundName[];

/** Computes a sound, as loud as its size says. Takes a few milliseconds. */
export function makeSound(name: SoundName): Float32Array {
  const { size, length, make, loops } = SOUNDS[name];
  const clip = new Clip(length, SOUND_NAMES.indexOf(name) + 1);
  make(clip);
  if (loops === true) clip.loop();
  else clip.end();
  return level(clip.data, SIZES[size]);
}
