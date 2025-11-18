const mongoose = require('mongoose');

const CarSchema = new mongoose.Schema({
  name: { type: String, required: true },
  brand: String,
  type: String,
  pricePerDay: { type: Number, required: true },
  images: [String],
  available: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Car', CarSchema);
