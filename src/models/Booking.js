const mongoose = require('mongoose');

const isInteger = { validator: Number.isInteger, message: '{PATH} debe ser un entero' };

const bookingSchema = new mongoose.Schema(
  {
    room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: [true, 'room es obligatorio'] },
    band: { type: mongoose.Schema.Types.ObjectId, ref: 'Band', required: [true, 'band es obligatorio'] },
    date: { type: Date, required: [true, 'date es obligatorio'] },
    startHour: {
      type: Number,
      required: [true, 'startHour es obligatorio'],
      min: [8, 'startHour debe estar entre 8 y 21'],
      max: [21, 'startHour debe estar entre 8 y 21'],
      validate: isInteger,
    },
    endHour: {
      type: Number,
      required: [true, 'endHour es obligatorio'],
      min: [9, 'endHour debe estar entre 9 y 22'],
      max: [22, 'endHour debe estar entre 9 y 22'],
      validate: isInteger,
    },
    status: {
      type: String,
      enum: { values: ['apartada', 'confirmada', 'cancelada'], message: 'status debe ser apartada, confirmada o cancelada' },
      default: 'apartada',
    },
    notes: { type: String, trim: true, maxlength: [200, 'notes debe tener como máximo 200 caracteres'] },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

bookingSchema.virtual('durationHours').get(function () {
  return this.endHour - this.startHour;
});

bookingSchema.virtual('loans', {
  ref: 'Loan',
  localField: '_id',
  foreignField: 'booking',
});

bookingSchema.index({ room: 1, date: 1, startHour: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
