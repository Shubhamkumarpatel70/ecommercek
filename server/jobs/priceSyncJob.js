import { runBatchPriceSync } from '../controllers/affiliateLinkController.js';

let intervalHandle = null;
let isRunning = false;

export const startPriceSyncJob = () => {
  const minutes = Number(process.env.PRICE_SYNC_INTERVAL_MINUTES || 0);
  if (!Number.isFinite(minutes) || minutes <= 0) {
    return null;
  }

  const intervalMs = Math.max(15, minutes) * 60 * 1000;
  console.log(`[PRICE SYNC] Scheduled every ${Math.max(15, minutes)} minute(s).`);

  intervalHandle = setInterval(async () => {
    if (isRunning) return;
    isRunning = true;
    try {
      const summary = await runBatchPriceSync({ limit: 50 });
      console.log('[PRICE SYNC] Batch complete:', JSON.stringify(summary));
    } catch (err) {
      console.error('[PRICE SYNC] Batch error:', err.message);
    } finally {
      isRunning = false;
    }
  }, intervalMs);

  intervalHandle.unref?.();
  return intervalHandle;
};

export const stopPriceSyncJob = () => {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
};
