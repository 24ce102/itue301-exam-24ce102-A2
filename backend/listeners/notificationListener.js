const { setTimeout: delay } = require('node:timers/promises');
const events = require('../events/parcelEvents');
events.on('parcel-booked', async ({ trackingId, destinationCity, email }) => {
  try {
    console.log(`[NOTIFY] start ${new Date().toISOString()} ${trackingId}`);
    await delay(2000);
    if (!email) throw new Error('Missing customer email');
    console.log(`[NOTIFY] done ${new Date().toISOString()} ${trackingId} to ${destinationCity}`);
  } catch (error) {
    console.error('[NOTIFY] error', trackingId, error.message);
  }
});
