const mongoose = require('mongoose');

const musicianSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'name es obligatorio'], trim: true },
    instrument: { type: String, required: [true, 'instrument es obligatorio'], trim: true },
    email: { type: String, required: [true, 'email es obligatorio'], unique: true, trim: true },
    band: { type: mongoose.Schema.Types.ObjectId, ref: 'Band', required: [true, 'band es obligatorio'] },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

musicianSchema.index({ band: 1 });

module.exports = mongoose.model('Musician', musicianSchema);
