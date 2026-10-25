const { Musician, Band } = require('../models');
const { notFound, badRequest } = require('../utils/errors');
const { pick, isObjectId, parseBool } = require('../utils/validate');
const { parseListQuery, paginate } = require('../utils/list');

const FIELDS = ['name', 'instrument', 'email', 'band', 'active'];

const listConfig = {
  sortFields: ['name', 'instrument', 'createdAt'],
  defaultSort: { name: 1 },
  searchFields: ['name', 'email'],
};

const findMusician = async (id) => {
  const musician = await Musician.findById(id);
  if (!musician) throw notFound('Músico no encontrado');
  return musician;
};

const assertBandExists = async (bandId) => {
  if (!isObjectId(bandId)) throw badRequest('band debe ser un id válido');
  if (!(await Band.exists({ _id: bandId }))) throw notFound('Banda no encontrada');
};

const createMusician = async (req, res) => {
  const data = pick(req.body, FIELDS);
  if (data.band !== undefined) await assertBandExists(data.band);
  const musician = await Musician.create(data);
  res.status(201).json(musician);
};

const listMusicians = async (req, res) => {
  const { page, limit, sort, searchFilter } = parseListQuery(req.query, listConfig);

  const filter = { ...searchFilter };
  if (req.query.band !== undefined) {
    if (!isObjectId(req.query.band)) throw badRequest('band debe ser un id válido');
    filter.band = req.query.band;
  }
  if (req.query.active !== undefined) filter.active = parseBool(req.query.active, 'active');

  res.json(await paginate(Musician, filter, { page, limit, sort }));
};

const getMusician = async (req, res) => {
  const musician = await Musician.findById(req.params.id).populate('band');
  if (!musician) throw notFound('Músico no encontrado');
  res.json(musician);
};

const updateMusician = async (req, res) => {
  const musician = await findMusician(req.params.id);
  const data = pick(req.body, FIELDS);
  if (data.band !== undefined) await assertBandExists(data.band);
  musician.set(data);
  await musician.save();
  res.json(musician);
};

const deleteMusician = async (req, res) => {
  const musician = await findMusician(req.params.id);
  await musician.deleteOne();
  res.json(musician);
};

module.exports = { createMusician, listMusicians, getMusician, updateMusician, deleteMusician };
