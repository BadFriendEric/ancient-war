import type { HutType } from '../sim';

interface HutInfo {
  name: string;
}

export const HUT_INFO: Record<HutType, HutInfo> = {
  watchfire: { name: 'Watchfire' },
};
