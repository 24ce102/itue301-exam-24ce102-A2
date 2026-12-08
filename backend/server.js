require('./config');
require('./listeners/notificationListener');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const NodeCache = require('node-cache');
const { randomUUID } = require('node:crypto');
const { Customer, Hub, Parcel, FLOW } = require('./models');
const requestLogger = require('./middleware/requestLogger');
const authGuard = require('./middleware/authGuard');
const authorize = require('./middleware/authorize');
const validateParcel = require('./middleware/validateParcel');
const events = require('./events/parcelEvents');

const app = express();
const api = express.Router();
const cache = new NodeCache({ stdTTL: 60 });
const hubsKey = 'hubs:all';
let hubRevision = 0;
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const account = ({ id, name, email, role }) => ({ id, name, email, role });

app.use(requestLogger);
app.use(cors());
app.use(express.json());
app.use('/api/v1', api);

api.post('/auth/register', async (req, res) => {
  const { name, email, password, phone } = req.body ?? {};
  if (typeof name !== 'string' || typeof email !== 'string' ||
      typeof password !== 'string' || password.length < 8 ||
      Buffer.byteLength(password) > 72 || (phone !== undefined && typeof phone !== 'string')) {
    return fail(res, 400, 'Provide a name, email and a password of at least 8 characters and up to 72 bytes.');
  }
  const customer = await Customer.create({ name, email, phone, password: await bcrypt.hash(password, 10), role: 'customer' });
  res.status(201).json(account(customer));
});

api.post('/auth/login', async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string' || Buffer.byteLength(password) > 72) {
    return fail(res, 400, 'Provide a valid email and password.');
  }
  const customer = await Customer.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!customer || !(await bcrypt.compare(password, customer.password))) {
    return fail(res, 401, 'Incorrect email or password.');
  }
  const token = jwt.sign({ id: customer.id, role: customer.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
  res.json({ customer: account(customer), token, role: customer.role });
});

api.get('/hubs', async (_req, res) => {
  const cached = cache.get(hubsKey);
  if (cached !== undefined) return res.set('X-Cache', 'HIT').json(cached);
  const revision = hubRevision;
  const hubs = await Hub.find().sort({ name: 1 }).lean();
  if (revision === hubRevision) cache.set(hubsKey, hubs);
  res.set('X-Cache', 'MISS').json(hubs);
});

api.patch('/hubs/:id', authGuard, authorize('agent'), async (req, res) => {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) return fail(res, 400, 'Invalid hub ID.');
  const hub = await Hub.findOneAndUpdate(
    { _id: new mongoose.Types.ObjectId(req.params.id) },
    [{ $set: { isOperational: { $not: ['$isOperational'] } } }],
    { new: true }
  );
  if (!hub) return fail(res, 404, 'Hub not found.');
  hubRevision++;
  cache.del(hubsKey);
  res.json(hub);
});

api.post('/parcels', authGuard, authorize('customer'), validateParcel, async (req, res) => {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body;
  const [hub, customer] = await Promise.all([Hub.findById(originHubId), Customer.findById(req.user.id)]);
  if (!customer) return fail(res, 401, 'Sign in to continue.');
  if (!hub?.isOperational) return fail(res, 400, 'Select an operational origin hub.');
  const charge = Math.round((50 + 20 * weightKg) * (serviceType === 'express' ? 1.5 : 1));
  const parcel = await Parcel.create({
    originHubId, destinationCity, weightKg, serviceType, charge,
    customerId: customer.id, trackingId: 'SP-' + randomUUID().toUpperCase()
  });
  events.emit('parcel-booked', { trackingId: parcel.trackingId, destinationCity: parcel.destinationCity, email: customer.email });
  res.status(201).json(parcel);
});

api.get('/parcels/my', authGuard, authorize('customer'), async (req, res) => {
  res.json(await Parcel.find({ customerId: req.user.id }).sort({ createdAt: -1 }).populate('originHubId', 'name city'));
});

async function findParcel(req, res, next) {
  const { id } = req.params;
  const query = id.startsWith('SP-') ? { trackingId: id } : { _id: id };
  req.parcel = await Parcel.findOne(query);
  if (!req.parcel) return fail(res, 404, 'Parcel not found.');
  next();
}

async function changeStatus(req, res, status) {
  const parcel = await Parcel.findOneAndUpdate(
    { _id: req.parcel.id, status: req.parcel.status }, { status },
    { new: true, runValidators: true }
  ).populate('originHubId', 'name city');
  if (!parcel) return fail(res, 409, 'Parcel status changed. Refresh and retry.');
  res.json(parcel);
}

api.patch('/parcels/:id/cancel', authGuard, findParcel, async (req, res) => {
  if (req.parcel.customerId.toString() !== req.user.id) return fail(res, 403, 'Only the owner can cancel this parcel.');
  if (req.parcel.status !== 'booked') return fail(res, 400, 'Only booked parcels can be cancelled.');
  await changeStatus(req, res, 'cancelled');
});

api.patch('/parcels/:id/status', authGuard, authorize('agent'), findParcel, async (req, res) => {
  const current = FLOW.indexOf(req.parcel.status);
  const { status } = req.body ?? {};
  if (current < 0 || current >= FLOW.length - 1 || FLOW[current + 1] !== status) {
    return fail(res, 400, 'Choose the next delivery status.');
  }
  await changeStatus(req, res, status);
});

app.use((_req, res) => fail(res, 404, 'Route not found.'));
app.use((error, _req, res, _next) => {
  if (error.name === 'ValidationError') {
    const messages = Object.values(error.errors).map(issue => issue.message);
    return res.status(400).json({ success: false, message: 'Validation failed.', errors: messages });
  }
  if (error.code === 11000) {
    return fail(res, 409, error.keyPattern?.email ? 'Email already registered.' : 'A record already exists.');
  }
  if (error.name === 'CastError') return fail(res, 400, 'Invalid record ID.');
  if (error.type === 'entity.parse.failed') return fail(res, 400, 'Invalid JSON.');
  console.error(error);
  fail(res, 500, 'Unexpected server error.');
});

async function start() {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET) throw new Error('Set MONGO_URI and JWT_SECRET in backend/.env.');
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([Customer.init(), Hub.init(), Parcel.init()]);
  const port = Number(process.env.PORT || 31429);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Set PORT to a number between 1 and 65535.');
  app.listen(port, error => {
    if (error) {
      console.error(`Unable to start the API on port ${port}: ${error.message}`);
      process.exit(1);
    }
    console.log(`SwiftParcel API listening on port ${port}`);
  });
}
start().catch(error => {
  console.error(error.message);
  process.exit(1);
});
