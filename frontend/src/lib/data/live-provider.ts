import type { DemoDataset, PortalDataProvider } from './provider-types';
import { LiveDataNotConnectedError } from './provider-types';

function unsupported(): never {
  throw new LiveDataNotConnectedError();
}

/**
 * Live mode does not import any fixture module. Until each canonical backend
 * contract is wired, accessing a repository fails loudly instead of returning
 * sample records as if they were live.
 */
const liveData = new Proxy({} as DemoDataset, {
  get() {
    unsupported();
  },
});

export function getLiveProvider(): PortalDataProvider {
  return { mode: 'live', data: liveData, connected: false };
}
