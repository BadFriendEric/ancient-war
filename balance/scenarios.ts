import { type BuildOrder, commandsAt } from '../src/demo/buildOrders';
import {
  createSim,
  DEFAULT_RULES,
  type DeepReadonly,
  type Rules,
  type SimState,
  step,
} from '../src/sim';

export type Orders = readonly [BuildOrder, BuildOrder];

export function playMatch(
  seed: number,
  orders: Orders,
  rules: DeepReadonly<Rules> = DEFAULT_RULES,
): SimState {
  const state = createSim(seed, rules);
  while (state.result === null) step(state, commandsAt(state.tick, orders), rules);
  return state;
}

export function delay(order: BuildOrder, ticks: number): BuildOrder {
  return order.map((build) => ({ ...build, tick: build.tick + ticks }));
}
