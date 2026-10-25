const { Band, Musician, Booking } = require('../models');
const { notFound, conflict } = require('../utils/errors');
const { pick } = require('../utils/validate');
const { parseListQuery, paginate } = require('../utils/list');

const FIELDS = ['name', 'genre', 'active', 'contactName'];
const ACTIVE_STATUSES = ['apartada', 'confirmada'];

const listConfig = {
  sortFields: ['name', 'createdAt'],
  defaultSort: { name: 1 },
  searchFields: ['name'],
};

const findBand = async (id) => {
  const band = await Band.findById(id);
  if (!band) throw notFound('Banda no encontrada');
  return band;
};

const createBand = async (req, res) => {
  const band = await Band.create(pick(req.body, FIELDS));
  res.status(201).json(band);
};

const listBands = async (req, res) => {
  const { page, limit, sort, searchFilter } = parseListQuery(req.query, listConfig);
  res.json(await paginate(Band, searchFilter, { page, limit, sort }));
};

const getBand = async (req, res) => {
  const band = await Band.findById(req.params.id).populate('musicians');
  if (!band) throw notFound('Banda no encontrada');
  res.json(band);
};

const updateBand = async (req, res) => {
  const band = await findBand(req.params.id);
  band.set(pick(req.body, FIELDS));
  await band.save();
  res.json(band);
};

const deleteBand = async (req, res) => {
  const band = await findBand(req.params.id);

  const hasActiveBooking = await Booking.exists({ band: band._id, status: { $in: ACTIVE_STATUSES } });
  if (hasActiveBooking) throw conflict('La banda tiene reservas activas y no se puede eliminar');

  const hasMusicians = await Musician.exists({ band: band._id });
  if (hasMusicians) throw conflict('La banda tiene músicos y no se puede eliminar');

  await band.deleteOne();
  res.json(band);
};

const getBandMusicians = async (req, res) => {
  const band = await findBand(req.params.id);
  res.json(await Musician.find({ band: band._id }).sort({ name: 1 }));
};

const getBandBookings = async (req, res) => {
  const band = await findBand(req.params.id);
  const bookings = await Booking.find({ band: band._id }).sort({ date: 1, startHour: 1 }).populate('room');
  res.json(bookings);
};

module.exports = {
  createBand,
  listBands,
  getBand,
  updateBand,
  deleteBand,
  getBandMusicians,
  getBandBookings,
};
