const mongoose = require('mongoose');
const { HttpError } = require('../utils/errors');

const errorHandler = (err, req, res, next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const first = Object.values(err.errors)[0];
    return res.status(400).json({ error: first ? first.message : err.message });
  }

  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ error: `Valor inválido para ${err.path}` });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'value';
    return res.status(409).json({ error: `${field} ya existe` });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo JSON está mal formado' });
  }

  console.error(err);
  return res.status(500).json({ error: 'Error interno del servidor' });
};

module.exports = errorHandler;
