const { isObjectIdOrHexString } = require('mongoose');
module.exports = (req, res, next) => {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body ?? {};
  if (!isObjectIdOrHexString(originHubId) || typeof destinationCity !== 'string' ||
      !destinationCity.trim() || !Number.isFinite(weightKg) || weightKg < 0.1 ||
      weightKg > 30 || !['standard', 'express'].includes(serviceType)) {
    return res.status(400).json({ success: false, message: 'Provide a valid hub, destination, weight (0.1–30 kg) and service type.' });
  }
  next();
};
