const mongoose = require('mongoose');

const isInteger = { validator: Number.isInteger, message: '{PATH} debe ser un entero' };

const equipmentSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'name es obligatorio'], unique: true, trim: true },
    category: {
      type: String,
      required: [true, 'category es obligatorio'],
      enum: { values: ['audio', 'cuerdas', 'percusion'], message: 'category debe ser audio, cuerdas o percusion' },
    },
    totalUnits: {
      type: Number,
      required: [true, 'totalUnits es obligatorio'],
      min: [1, 'totalUnits debe ser mayor que 0'],
      validate: isInteger,
    },
    availableUnits: {
      type: Number,
      min: [0, 'availableUnits no puede ser negativo'],
      validate: [
        isInteger,
        {
          validator: function (value) {
            return value <= this.totalUnits;
          },
          message: 'availableUnits no puede superar totalUnits',
        },
      ],
    },
  },
  { timestamps: true }
);

equipmentSchema.pre('validate', function () {
  if (this.isNew) this.availableUnits = this.totalUnits;
});

module.exports = mongoose.model('Equipment', equipmentSchema);
