const { Equipment } = require('../models');
const { notFound, badRequest, conflict } = require('../utils/errors');
const { pick, parseBool } = require('../utils/validate');
const { parseListQuery, paginate } = require('../utils/list');

const CREATE_FIELDS = ['name', 'category', 'totalUnits'];
const CATEGORIES = ['audio', 'cuerdas', 'percusion'];

const listConfig = {
  sortFields: ['name', 'availableUnits', 'createdAt'],
  defaultSort: { name: 1 },
  searchFields: ['name'],
};

const findEquipment = async (id) => {
  const item = await Equipment.findById(id);
  if (!item) throw notFound('Equipo no encontrado');
  return item;
};

const createEquipment = async (req, res) => {
  const item = await Equipment.create(pick(req.body, CREATE_FIELDS));
  res.status(201).json(item);
};

const listEquipment = async (req, res) => {
  const { page, limit, sort, searchFilter } = parseListQuery(req.query, listConfig);

  const filter = { ...searchFilter };
  if (req.query.category !== undefined) {
    if (!CATEGORIES.includes(req.query.category)) {
      throw badRequest(`category debe ser uno de: ${CATEGORIES.join(', ')}`);
    }
    filter.category = req.query.category;
  }
  if (req.query.available !== undefined && parseBool(req.query.available, 'available')) {
    filter.availableUnits = { $gt: 0 };
  }

  res.json(await paginate(Equipment, filter, { page, limit, sort }));
};

const getEquipment = async (req, res) => {
  res.json(await findEquipment(req.params.id));
};

const updateEquipment = async (req, res) => {
  const item = await findEquipment(req.params.id);
  const data = pick(req.body, CREATE_FIELDS);

  if (data.totalUnits !== undefined) {
    if (!Number.isInteger(data.totalUnits)) throw badRequest('totalUnits debe ser un entero');
    const lent = item.totalUnits - item.availableUnits;
    if (data.totalUnits < lent) throw conflict(`totalUnits no puede ser menor que las ${lent} unidades actualmente prestadas`);
    item.availableUnits = data.totalUnits - lent;
  }

  item.set(data);
  await item.save();
  res.json(item);
};

const deleteEquipment = async (req, res) => {
  const item = await findEquipment(req.params.id);
  if (item.availableUnits < item.totalUnits) throw conflict('El equipo tiene unidades prestadas y no se puede eliminar');
  await item.deleteOne();
  res.json(item);
};

const getEquipmentStats = async (req, res) => {
  const stats = await Equipment.aggregate([
    {
      $group: {
        _id: '$category',
        totalUnits: { $sum: '$totalUnits' },
        availableUnits: { $sum: '$availableUnits' },
      },
    },
    { $project: { _id: 0, category: '$_id', totalUnits: 1, availableUnits: 1 } },
    { $sort: { category: 1 } },
  ]);
  res.json(stats);
};

module.exports = {
  createEquipment,
  listEquipment,
  getEquipment,
  updateEquipment,
  deleteEquipment,
  getEquipmentStats,
};
