// server/models/Barber.js
const mongoose = require('mongoose');

const dailyHoursSchema = new mongoose.Schema(
  {
    dayOfWeek: { type: Number, required: true, min: 0, max: 6 },
    isWorking: { type: Boolean, default: false },
    startTime: { type: String, default: '09:00' },
    endTime: { type: String, default: '18:00' },
  },
  { _id: false }
);

const barberSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Barber name is required'],
      trim: true,
    },
    userAccount: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      unique: true,
      sparse: true,
    },
    services: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Service',
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
    workingHours: {
      type: [dailyHoursSchema],
      default: () =>
        Array.from({ length: 7 }, (_, i) => ({
          dayOfWeek: i,
          isWorking: i >= 1 && i <= 5,
        })),
    },
    bookingAdvanceDays: {
      type: Number,
      default: 14,
    },
    slotInterval: {
      type: Number,
      default: 15,
    },
    profileImageUrl: {
      type: String,
      default: '',
    },
    gallery: {
      type: [String],
      default: [],
    },
    preferredImage: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

const Barber = mongoose.model('Barber', barberSchema);
module.exports = Barber;
