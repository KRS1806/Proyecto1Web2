const mongoose = require('mongoose');
const { Booking, Loan, Equipment } = require('../models');
const { notFound, conflict } = require('../utils/errors');
const { validateBookingRules, assertTransition } = require('./bookingRules');

const createBookingTx = async (candidate, lines) => {
  const session = await mongoose.startSession();
  let booking;
  try {
    await session.withTransaction(async () => {
      booking = undefined;

      await validateBookingRules(candidate, { checkDate: true, session });

      for (const line of lines) {
        const item = await Equipment.findById(line.equipmentId).session(session);
        if (!item) throw notFound('Equipo no encontrado');
        if (line.units > item.availableUnits) throw conflict(`No hay unidades suficientes disponibles de ${item.name}`);
      }

      const [created] = await Booking.create([candidate], { session });

      if (lines.length > 0) {
        const loanDocs = lines.map((line) => ({
          booking: created._id,
          equipment: line.equipmentId,
          units: line.units,
          status: 'prestado',
        }));
        await Loan.create(loanDocs, { session, ordered: true });
      }

      for (const line of lines) {
        const updated = await Equipment.findOneAndUpdate(
          { _id: line.equipmentId, availableUnits: { $gte: line.units } },
          { $inc: { availableUnits: -line.units } },
          { session, new: true }
        );
        if (!updated) throw conflict('No hay unidades suficientes disponibles');
      }

      booking = created;
    });
  } finally {
    await session.endSession();
  }
  return booking;
};

const cancelBookingTx = async (bookingId) => {
  const session = await mongoose.startSession();
  let booking;
  try {
    await session.withTransaction(async () => {
      booking = undefined;

      const found = await Booking.findById(bookingId).session(session);
      if (!found) throw notFound('Reserva no encontrada');
      assertTransition(found.status, 'cancelada');

      const loans = await Loan.find({ booking: found._id, status: 'prestado' }).session(session);
      for (const loan of loans) {
        await Equipment.updateOne({ _id: loan.equipment }, { $inc: { availableUnits: loan.units } }, { session });
        loan.status = 'devuelto';
        await loan.save({ session });
      }

      found.status = 'cancelada';
      await found.save({ session });
      booking = found;
    });
  } finally {
    await session.endSession();
  }
  return booking;
};

module.exports = { createBookingTx, cancelBookingTx };
