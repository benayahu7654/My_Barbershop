// server/models/Service.js

const mongoose = require('mongoose');

// schema setting
const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Service name is required'],
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      required: false,
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
    },
    durationInMinutes: {
      type: Number,
      required: [true, 'Duration in minutes is required'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// create model in DB in name Service
const Service = mongoose.model('Service', serviceSchema);

module.exports = Service;
