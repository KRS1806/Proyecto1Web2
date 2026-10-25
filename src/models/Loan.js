const mongoose = require('mongoose');

const loanSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: [true, 'booking es obligatorio'] },
    equipment: { type: mongoose.Schema.Types.ObjectId, ref: 'Equipment', required: [true, 'equipment es obligatorio'] },
    units: {
      type: Number,
      required: [true, 'units es obligatorio'],
      min: [1, 'units debe ser mayor que 0'],
      validate: { validator: Number.isInteger, message: 'units debe ser un entero' },
    },
    status: {
      type: String,
      enum: { values: ['prestado', 'devuelto'], message: 'status debe ser prestado o devuelto' },
      default: 'prestado',
    },
  },
  { timestamps: true }
);

loanSchema.index({ booking: 1 });
loanSchema.index({ equipment: 1, status: 1 });

module.exports = mongoose.model('Loan', loanSchema);
