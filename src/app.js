const express = require('express');
const routes = require('./routes');
const errorHandler = require('./middleware/errorHandler');
const { notFound } = require('./utils/errors');

const app = express();

app.use(express.json());
app.use('/api', routes);

app.use((req, res, next) => next(notFound('Ruta no encontrada')));
app.use(errorHandler);

module.exports = app;
