const { Loan } = require('../models');
const { notFound, badRequest } = require('../utils/errors');
const { isObjectId } = require('../utils/validate');
const { parseListQuery, paginate } = require('../utils/list');

const STATUSES = ['prestado', 'devuelto'];

const listConfig = {
  sortFields: ['units', 'createdAt'],
  defaultSort: { createdAt: 1 },
  searchFields: ['status'],
};

const listLoans = async (req, res) => {
  const { page, limit, sort, searchFilter } = parseListQuery(req.query, listConfig);
  const { status, booking, equipment } = req.query;

  const filter = { ...searchFilter };
  if (status !== undefined) {
    if (!STATUSES.includes(status)) throw badRequest(`status debe ser uno de: ${STATUSES.join(', ')}`);
    filter.status = status;
  }
  for (const [name, value] of [['booking', booking], ['equipment', equipment]]) {
    if (value === undefined) continue;
    if (!isObjectId(value)) throw badRequest(`${name} debe ser un id válido`);
    filter[name] = value;
  }

  res.json(await paginate(Loan, filter, { page, limit, sort }));
};

const getLoan = async (req, res) => {
  const loan = await Loan.findById(req.params.id).populate('booking equipment');
  if (!loan) throw notFound('Préstamo no encontrado');
  res.json(loan);
};

module.exports = { listLoans, getLoan };
