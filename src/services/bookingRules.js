const { Room, Band, Musician, Booking } = require('../models');
const { notFound, badRequest, conflict } = require('../utils/errors');
const { isObjectId, todayUtc } = require('../utils/validate');

const ACTIVE_STATUSES = ['apartada', 'confirmada'];
const MAX_HOURS = 3;

const TRANSITIONS = {
  apartada: ['confirmada', 'cancelada'],
  confirmada: ['cancelada'],
  cancelada: [],
};

const validateBookingRules = async (candidate, { excludeId, checkDate, session = null } = {}) => {
  const { room: roomId, band: bandId, date, startHour, endHour } = candidate;

  if (endHour <= startHour) throw conflict('endHour debe ser mayor que startHour');
  if (endHour - startHour > MAX_HOURS) throw conflict(`Una reserva no puede durar más de ${MAX_HOURS} horas`);

  if (checkDate && date < todayUtc()) throw conflict('date no puede estar en el pasado');

  const room = await Room.findById(roomId).session(session);
  if (!room) throw notFound('Sala no encontrada');
  if (room.status !== 'disponible') throw conflict('La sala no está disponible');

  const band = await Band.findById(bandId).session(session);
  if (!band) throw notFound('Banda no encontrada');
  if (!band.active) throw conflict('La banda no está activa');

  const musicians = await Musician.countDocuments({ band: band._id, active: true }).session(session);
  if (musicians < 1) throw conflict('La banda no tiene músicos activos');
  if (musicians > room.capacity) throw conflict('La banda tiene más músicos activos que la capacidad de la sala');

  const overlapFilter = {
    room: room._id,
    date,
    status: { $in: ACTIVE_STATUSES },
    startHour: { $lt: endHour },
    endHour: { $gt: startHour },
  };
  if (excludeId) overlapFilter._id = { $ne: excludeId };
  const overlaps = await Booking.exists(overlapFilter).session(session);
  if (overlaps) throw conflict('La sala ya está reservada en ese horario');
};

const assertTransition = (from, to) => {
  if (!TRANSITIONS[from] || !TRANSITIONS[from].includes(to)) {
    throw conflict(`No se puede cambiar el status de la reserva de ${from} a ${to}`);
  }
};


const validateEquipmentLines = (lines) => {
  if (lines === undefined || lines === null) return [];
  if (!Array.isArray(lines)) throw badRequest('equipment debe ser un arreglo');

  const seen = new Set();
  for (const line of lines) {
    if (!line || typeof line !== 'object') throw badRequest('Cada línea de equipment debe ser un objeto');
    if (!isObjectId(line.equipmentId)) throw badRequest('equipmentId debe ser un id válido');
    if (!Number.isInteger(line.units) || line.units <= 0) throw badRequest('units debe ser un entero mayor que 0');
    if (seen.has(line.equipmentId)) throw badRequest('El mismo equipo no puede aparecer dos veces');
    seen.add(line.equipmentId);
  }
  return lines;
};

module.exports = { validateBookingRules, assertTransition, validateEquipmentLines };
