const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'name es obligatorio'],
      unique: true,
      trim: true,
      minlength: [3, 'name debe tener al menos 3 caracteres'],
      maxlength: [40, 'name debe tener como máximo 40 caracteres'],
    },
    capacity: {
      type: Number,
      required: [true, 'capacity es obligatorio'],
      min: [1, 'capacity debe ser al menos 1'],
      max: [30, 'capacity debe ser como máximo 30'],
      validate: { validator: Number.isInteger, message: 'capacity debe ser un entero' },
    },
    floor: { type: Number, required: [true, 'floor es obligatorio'] },
    hasDrumKit: { type: Boolean, default: false },
    status: {
      type: String,
      enum: { values: ['disponible', 'mantenimiento'], message: 'status debe ser disponible o mantenimiento' },
      default: 'disponible',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Room', roomSchema);
