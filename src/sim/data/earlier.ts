/**
 * Every number that the experiment with lines changed, as it was before. Testing mode can switch to
 * them. Together they bring back the old game exactly, because without `lines.follow` nobody waits
 * for anyone.
 */
export const EARLIER_NUMBERS: Readonly<Record<string, number>> = {
  'lines.follow': 0,
  firstUnitPercent: 100,
  'units.melee.health': 60,
  'units.melee.attack': 10,
  'units.melee.speed': 260,
  'units.melee.spawnInterval': 220,
  'units.armored.health': 240,
  'units.armored.attack': 12,
  'units.armored.speed': 100,
  'units.armored.spawnInterval': 480,
  'units.antiArmor.health': 100,
  'units.antiArmor.attack': 38,
  'units.antiArmor.range': 5_000,
  'units.antiArmor.speed': 150,
  'units.antiArmor.spawnInterval': 480,
  'units.ranged.health': 55,
  'units.ranged.attack': 11,
  'units.ranged.range': 16_000,
  'units.ranged.speed': 170,
  'units.ranged.spawnInterval': 640,
  'units.stormcaller.health': 200,
  'units.stormcaller.attack': 80,
  'units.stormcaller.range': 10_000,
  'units.stormcaller.spawnInterval': 640,
  'champion.stats.health': 600,
  'champion.stats.attack': 20,
  'tricks.nearby': 5_000,
  'tree.frenzyPercent': 4,
  'tree.spoilsAmount': 4,
  'huts.warDrums.interval': 600,
  'huts.mirrorPool.interval': 600,
  'huts.sleepingGiant.wakesFor': 4,
};
