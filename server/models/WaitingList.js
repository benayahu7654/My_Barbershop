// server/models/WaitingList.js
const mongoose = require('mongoose');

const waitingListSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      enum: ['day', 'service'],
    },
    date: {
      type: Date,
      required: true,
    },
    barber: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Barber',
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
    },
    users: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  { timestamps: true }
);

const WaitingList = mongoose.model('WaitingList', waitingListSchema);

module.exports = WaitingList;
