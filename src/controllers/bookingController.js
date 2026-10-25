const { Booking } = require('../models');
const { notFound, badRequest, conflict } = require('../utils/errors');
const { pick, isObjectId, parseDay } = require('../utils/validate');
const { parseListQuery, paginate } = require('../utils/list');
const { validateBookingRules, assertTransition, validateEquipmentLines } = require('../services/bookingRules');
const { createBookingTx, cancelBookingTx } = require('../services/bookingTransactions');

const CREATE_FIELDS = ['room', 'band', 'date', 'startHour', 'endHour', 'notes'];
const UPDATE_FIELDS = ['room', 'band', 'date', 'startHour', 'endHour', 'status', 'notes'];
const STATUSES = ['apartada', 'confirmada', 'cancelada'];

const listConfig = {
  sortFields: ['date', 'startHour', 'createdAt'],
  defaultSort: { date: 1, startHour: 1 },
  searchFields: ['notes'],
};

const assertRefIds = (data) => {
  for (const name of ['room', 'band']) {
    if (data[name] !== undefined && !isObjectId(data[name])) throw badRequest(`${name} debe ser un id válido`);
  }
};

const convertDate = (data) => {
  if (data.date === undefined) return;
  const date = parseDay(data.date);
  if (!date) throw badRequest('date debe tener el formato YYYY-MM-DD');
  data.date = date;
};

const createBooking = async (req, res) => {
  const data = pick(req.body, CREATE_FIELDS);
  assertRefIds(data);
  convertDate(data);

  const draft = new Booking(data);
  await draft.validate();
  const candidate = {
    room: draft.room,
    band: draft.band,
    date: draft.date,
    startHour: draft.startHour,
    endHour: draft.endHour,
    notes: draft.notes,
  };

  const lines = validateEquipmentLines(req.body && req.body.equipment);
  const booking = await createBookingTx(candidate, lines);
  await booking.populate('loans');
  res.status(201).json(booking);
};

const listBookings = async (req, res) => {
  const { page, limit, sort, searchFilter } = parseListQuery(req.query, listConfig);
  const { status, room, band, date, from, to } = req.query;

  const filter = { ...searchFilter };
  if (status !== undefined) {
    if (!STATUSES.includes(status)) throw badRequest(`status debe ser uno de: ${STATUSES.join(', ')}`);
    filter.status = status;
  }
  for (const [name, value] of [['room', room], ['band', band]]) {
    if (value === undefined) continue;
    if (!isObjectId(value)) throw badRequest(`${name} debe ser un id válido`);
    filter[name] = value;
  }

  const dateFilter = {};
  for (const [name, value, operator] of [['date', date, '$eq'], ['from', from, '$gte'], ['to', to, '$lte']]) {
    if (value === undefined) continue;
    const day = parseDay(value);
    if (!day) throw badRequest(`${name} debe tener el formato YYYY-MM-DD`);
    dateFilter[operator] = day;
  }
  if (Object.keys(dateFilter).length > 0) filter.date = dateFilter;

  res.json(await paginate(Booking, filter, { page, limit, sort }));
};

const getBooking = async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate('room', 'name capacity status')
    .populate({
      path: 'band',
      select: 'name genre',
      populate: { path: 'musicians', match: { active: true } },
    })
    .populate({ path: 'loans', populate: { path: 'equipment' } });
  if (!booking) throw notFound('Reserva no encontrada');
  res.json(booking);
};

const updateBooking = async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw notFound('Reserva no encontrada');
  if (booking.status === 'cancelada') throw conflict('Una reserva cancelada no se puede editar');

  const data = pick(req.body, UPDATE_FIELDS);
  if (data.status === 'cancelada') throw conflict('Utilice PATCH /api/bookings/:id/cancel para cancelar una reserva');
  assertRefIds(data);
  convertDate(data);

  const previousStatus = booking.status;
  const previousDate = booking.date.getTime();
  booking.set(data);
  await booking.validate();

  if (booking.status !== previousStatus) assertTransition(previousStatus, booking.status);

  const dateChanged = booking.date.getTime() !== previousDate;
  await validateBookingRules(
    {
      room: booking.room,
      band: booking.band,
      date: booking.date,
      startHour: booking.startHour,
      endHour: booking.endHour,
    },
    { excludeId: booking._id, checkDate: dateChanged }
  );

  await booking.save();
  res.json(booking);
};

const cancelBooking = async (req, res) => {
  res.json(await cancelBookingTx(req.params.id));
};

const getBookingStats = async (req, res) => {
  const stats = await Booking.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
    { $project: { _id: 0, status: '$_id', count: 1 } },
    { $sort: { status: 1 } },
  ]);
  res.json(stats);
};

module.exports = {
  createBooking,
  listBookings,
  getBooking,
  updateBooking,
  cancelBooking,
  getBookingStats,
};
