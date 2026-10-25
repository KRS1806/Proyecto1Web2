const { badRequest } = require('./errors');
const { escapeRegex } = require('./validate');

const toPositiveInt = (value, name) => {
  if (!/^\d+$/.test(String(value))) throw badRequest(`${name} debe ser un entero positivo`);
  return Number(value);
};

const parseListQuery = (query, config) => {
  let page = 1;
  if (query.page !== undefined) {
    page = toPositiveInt(query.page, 'page');
    if (page < 1) throw badRequest('page debe ser un entero positivo');
  }

  let limit = 10;
  if (query.limit !== undefined) {
    limit = toPositiveInt(query.limit, 'limit');
    if (limit < 1 || limit > 50) throw badRequest('limit debe ser un entero entre 1 y 50');
  }

  let sort = { ...config.defaultSort };
  if (query.sort !== undefined) {
    const raw = String(query.sort);
    const direction = raw.startsWith('-') ? -1 : 1;
    const field = raw.replace(/^-/, '');
    if (!config.sortFields.includes(field)) {
      throw badRequest(`sort debe ser uno de: ${config.sortFields.join(', ')}`);
    }
    sort = { [field]: direction };
  }
  sort._id = 1;

  let searchFilter = {};
  if (query.search !== undefined && String(query.search) !== '') {
    const regex = escapeRegex(String(query.search));
    searchFilter = {
      $or: config.searchFields.map((field) => ({ [field]: { $regex: regex, $options: 'i' } })),
    };
  }

  return { page, limit, sort, searchFilter };
};

const paginate = async (Model, filter, { page, limit, sort, populate }) => {
  let pageQuery = Model.find(filter)
    .sort(sort)
    .skip((page - 1) * limit)
    .limit(limit);
  if (populate) pageQuery = pageQuery.populate(populate);

  const [data, total] = await Promise.all([pageQuery, Model.countDocuments(filter)]);
  return { data, page, limit, total, pages: Math.ceil(total / limit) };
};

module.exports = { parseListQuery, paginate };
