const { badRequest } = require('./errors');

const isObjectId = (value) => typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);

const parseDay = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const isRealDate =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return isRealDate ? date : null;
};

const todayUtc = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};

const parseBool = (value, name) => {
  if (value === 'true') return true;
  if (value === 'false') return false;
  throw badRequest(`${name} debe ser true o false`);
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const pick = (source, keys) => {
  const body = source || {};
  const result = {};
  for (const key of keys) {
    if (body[key] !== undefined) result[key] = body[key];
  }
  return result;
};

const checkIdParam = (req, res, next, id) => {
  if (!isObjectId(id)) return next(badRequest('Id inválido'));
  return next();
};

module.exports = { isObjectId, parseDay, todayUtc, parseBool, escapeRegex, pick, checkIdParam };
