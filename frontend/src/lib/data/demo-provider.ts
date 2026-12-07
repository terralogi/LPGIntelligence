import * as fixtures from '@/lib/mock';
import type { DemoDataset, PortalDataProvider } from './provider-types';

const data: DemoDataset = fixtures;

export function getDemoProvider(): PortalDataProvider {
  return { mode: 'demo', data, connected: true };
}
