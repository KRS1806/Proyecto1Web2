const { Room, Booking } = require('../models');
const { notFound, badRequest, conflict } = require('../utils/errors');
const { parseDay, pick } = require('../utils/validate');
const { parseListQuery, paginate } = require('../utils/list');

const FIELDS = ['name', 'capacity', 'floor', 'hasDrumKit', 'status'];
const ACTIVE_STATUSES = ['apartada', 'confirmada'];

const listConfig = {
  sortFields: ['name', 'capacity', 'floor', 'createdAt'],
  defaultSort: { name: 1 },
  searchFields: ['name'],
};

const findRoom = async (id) => {
  const room = await Room.findById(id);
  if (!room) throw notFound('Sala no encontrada');
  return room;
};

const createRoom = async (req, res) => {
  const room = await Room.create(pick(req.body, FIELDS));
  res.status(201).json(room);
};

const listRooms = async (req, res) => {
  const { page, limit, sort, searchFilter } = parseListQuery(req.query, listConfig);
  res.json(await paginate(Room, searchFilter, { page, limit, sort }));
};

const getRoom = async (req, res) => {
  res.json(await findRoom(req.params.id));
};

const updateRoom = async (req, res) => {
  const room = await findRoom(req.params.id);
  room.set(pick(req.body, FIELDS));
  await room.save();
  res.json(room);
};

const deleteRoom = async (req, res) => {
  const room = await findRoom(req.params.id);
  const hasActiveBooking = await Booking.exists({ room: room._id, status: { $in: ACTIVE_STATUSES } });
  if (hasActiveBooking) throw conflict('La sala tiene reservas activas y no se puede eliminar');
  await room.deleteOne();
  res.json(room);
};

const getRoomSchedule = async (req, res) => {
  if (req.query.date === undefined) throw badRequest('date es obligatorio (YYYY-MM-DD)');
  const date = parseDay(req.query.date);
  if (!date) throw badRequest('date debe tener el formato YYYY-MM-DD');

  const room = await findRoom(req.params.id);
  const bookings = await Booking.find({ room: room._id, date }).sort({ startHour: 1 }).populate('band');
  res.json(bookings);
};

const getRoomStats = async (req, res) => {
  const stats = await Room.aggregate([
    { $lookup: { from: 'bookings', localField: '_id', foreignField: 'room', as: 'bookings' } },
    {
      $project: {
        name: 1,
        activeBookings: {
          $size: {
            $filter: {
              input: '$bookings',
              as: 'booking',
              cond: { $in: ['$$booking.status', ACTIVE_STATUSES] },
            },
          },
        },
      },
    },
    { $sort: { name: 1 } },
  ]);
  res.json(stats);
};

module.exports = { createRoom, listRooms, getRoom, updateRoom, deleteRoom, getRoomSchedule, getRoomStats };
