require('dotenv').config();

const app = require('./app');
const connectDb = require('./config/db');
const models = require('./models');

const start = async () => {
  await connectDb();
  await Promise.all(Object.values(models).map((model) => model.init()));

  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`API de Cabina escuchando en el puerto ${port}`));
};

start().catch((err) => {
  console.error('Error al iniciar el servidor:', err.message);
  process.exit(1);
});
