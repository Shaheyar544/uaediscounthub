'use strict';

async function syncAmazonPrices() {
  const key = process.env.IMPORT_API_KEY;
  if (!key) {
    throw new Error('IMPORT_API_KEY is missing from the cron environment.');
  }

  const response = await fetch('https://uaediscounthub.com/api/admin/cron/update-prices', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}` },
    redirect: 'error',
    signal: AbortSignal.timeout(15 * 60 * 1000),
  });
  const result = await response.json().catch(() => null);
  if (result?.status) {
    console.log(JSON.stringify({
      status: result.status,
      recordsUpdated: result.recordsUpdated,
      errorCount: result.errorCount,
      logSaved: result.logSaved,
    }));
  }

  if (!response.ok || result?.success !== true || result?.status !== 'success' || result?.logSaved !== true) {
    throw new Error(`Amazon price sync did not report a successful, logged run (HTTP ${response.status}). Check the deployment and sync logs.`);
  }
  if (!Number.isInteger(result.recordsUpdated) || result.recordsUpdated < 1) {
    throw new Error('Amazon price sync completed without any price updates. Check the catalog and Amazon offers.');
  }
}

syncAmazonPrices().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
