// My_Barbershop/server/models/Closure.js

const mongoose = require('mongoose');

const closureSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: true,
      unique: true,
    },
    reason: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

closureSchema.pre('save', function (next) {
  const date = new Date(this.date);
  // This resets the time part of the date to midnight UTC
  this.date = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
  next();
});

const Closure = mongoose.model('Closure', closureSchema);

module.exports = Closure;
