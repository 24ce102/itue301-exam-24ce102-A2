const { Schema, model } = require('mongoose');
const options = { timestamps: true };
const requiredText = { type: String, required: true, trim: true };
const reference = ref => ({ type: Schema.Types.ObjectId, ref, required: true });
const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const Customer = model('Customer', new Schema({
  name: requiredText,
  email: { ...requiredText, unique: true, lowercase: true, match: /@.+\./ },
  password: { type: String, required: true, select: false },
  phone: String,
  role: { type: String, enum: ['customer', 'agent', 'admin'], default: 'customer' }
}, options), 'customers');

const Hub = model('Hub', new Schema({
  name: requiredText,
  city: requiredText,
  pincode: { ...requiredText, match: /^\d{6}$/ },
  isOperational: { type: Boolean, default: true }
}, options), 'hubs');

const parcelSchema = new Schema({
  trackingId: { ...requiredText, unique: true },
  customerId: reference('Customer'),
  originHubId: reference('Hub'),
  destinationCity: requiredText,
  weightKg: { type: Number, required: true, min: 0.1, max: 30 },
  serviceType: { type: String, enum: ['standard', 'express'], default: 'standard' },
  charge: { type: Number, required: true, min: 0 },
  status: { type: String, enum: [...FLOW, 'cancelled'], default: 'booked' }
}, options);
parcelSchema.index({ customerId: 1, createdAt: -1 });
const Parcel = model('Parcel', parcelSchema, 'parcels');
module.exports = { Customer, Hub, Parcel, FLOW };
