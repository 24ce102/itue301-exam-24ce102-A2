require('./config');
const mongoose = require('mongoose');
const { Hub } = require('./models');

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    for (const hub of [
      { name: 'Anand Central', city: 'Anand', pincode: '388001' },
      { name: 'Vadodara Junction', city: 'Vadodara', pincode: '390005' },
      { name: 'Surat West', city: 'Surat', pincode: '395009', isOperational: false }
    ]) {
      await Hub.updateOne({ name: hub.name }, { $setOnInsert: hub }, { upsert: true, runValidators: true });
    }
    console.log('Three SwiftParcel hubs are available.');
  } finally {
    await mongoose.disconnect();
  }
}
seed().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
