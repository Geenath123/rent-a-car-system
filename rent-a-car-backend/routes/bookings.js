const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const Car = require('../models/Car');
const auth = require('../middleware/auth');

// Helper function to check date overlap
function isOverlap(aStart, aEnd, bStart, bEnd) {
  return (aStart <= bEnd) && (bStart <= aEnd);
}

// ================= CREATE BOOKING =================
router.post('/', auth, async (req, res) => {
  try {
    const { carId, startDate, endDate } = req.body;
    const s = new Date(startDate);
    const e = new Date(endDate);
    if (e <= s) return res.status(400).json({ msg: 'End date must be after start date' });

    const car = await Car.findById(carId);
    if (!car) return res.status(404).json({ msg: 'Car not found' });

    // Check overlapping bookings
    const existing = await Booking.find({ car: carId, status: { $in: ['pending','approved'] } });
    for (const b of existing) {
      if (isOverlap(s, e, new Date(b.startDate), new Date(b.endDate))) {
        return res.status(400).json({ msg: 'Car not available for selected dates' });
      }
    }

    const days = Math.ceil((e - s) / (1000*60*60*24));
    const totalPrice = days * car.pricePerDay;

    const booking = new Booking({
      user: req.user.id,
      car: carId,
      startDate: s,
      endDate: e,
      totalPrice
    });
    await booking.save();

    // Populate car and user for frontend
    await booking.populate('car').populate('user');

    res.json(booking);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// ================= GET BOOKINGS FOR CURRENT USER =================
router.get('/my', auth, async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user.id }).populate('car');
    res.json(bookings);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// ================= ADMIN: GET ALL BOOKINGS =================
router.get('/', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ msg: 'Admin only' });

    const bookings = await Booking.find().populate('car').populate('user');
    res.json(bookings);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// ================= ADMIN: APPROVE / REJECT =================
router.put('/:id/status', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ msg: 'Admin only' });
    const { status } = req.body; // 'approved' or 'rejected'
    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate('car').populate('user');

    res.json(booking);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// ================= CANCEL BOOKING (USER or ADMIN) =================
router.put('/:id/cancel', auth, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ msg: 'Booking not found' });

    if (booking.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ msg: 'Not allowed' });
    }

    booking.status = 'cancelled';
    await booking.save();

    await booking.populate('car').populate('user');

    res.json(booking);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

module.exports = router;
