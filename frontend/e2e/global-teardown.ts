import { cleanupE2eData } from './cleanup';

export default async function globalTeardown() {
  try {
    const removed = await cleanupE2eData();
    if (removed > 0) {
      console.log(`Removed ${removed} e2e account(s) from the database.`);
    }
  } catch (error) {
    console.error('E2E cleanup failed:', error);
    throw error;
  }
}
