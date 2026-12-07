import type { AppMode } from '@/lib/app-mode';

/**
 * The demo dataset shape is derived from the deterministic fixture module.
 * This is a type-only reference: live modules never import fixture values.
 */
export type DemoDataset = typeof import('@/lib/mock');

export type PortalDataProvider = {
  mode: AppMode;
  data: DemoDataset;
  connected: boolean;
};

export class LiveDataNotConnectedError extends Error {
  constructor() {
    super('Live data is not connected in this build.');
    this.name = 'LiveDataNotConnectedError';
  }
}
