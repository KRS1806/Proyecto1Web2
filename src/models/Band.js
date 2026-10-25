const mongoose = require('mongoose');

const bandSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'name es obligatorio'],
      unique: true,
      trim: true,
      minlength: [2, 'name debe tener al menos 2 caracteres'],
      maxlength: [50, 'name debe tener como máximo 50 caracteres'],
    },
    genre: {
      type: String,
      enum: { values: ['rock', 'jazz', 'coral', 'otro'], message: 'genre debe ser rock, jazz, coral u otro' },
      default: 'otro',
    },
    active: { type: Boolean, default: true },
    contactName: { type: String, required: [true, 'contactName es obligatorio'], trim: true },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

bandSchema.virtual('musicians', {
  ref: 'Musician',
  localField: '_id',
  foreignField: 'band',
});

module.exports = mongoose.model('Band', bandSchema);
