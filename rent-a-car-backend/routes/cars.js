// routes/cars.js
const express = require('express');
const router = express.Router();
const Car = require('../models/Car');
const Booking = require('../models/Booking');
const auth = require('../middleware/auth');


// ---------------------------------
// GET ALL CARS  (with optional filters)
// ---------------------------------
router.get('/', async (req, res) => {
  try {
    const filters = {};
    if (req.query.type) filters.type = req.query.type;
    if (req.query.brand) filters.brand = req.query.brand;

    const cars = await Car.find(filters);
    res.json(cars);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});


// ---------------------------------
// GET AVAILABLE CARS (DATE FILTER)
// ---------------------------------
router.get('/available', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ msg: 'startDate and endDate are required' });
    }

    const s = new Date(startDate);
    const e = new Date(endDate);

    if (isNaN(s) || isNaN(e) || e <= s) {
      return res.status(400).json({ msg: 'Invalid date range' });
    }

    // Find bookings that overlap
    const overlapping = await Booking.find({
      status: { $in: ['pending', 'approved'] },
      $or: [
        { startDate: { $lte: e }, endDate: { $gte: s } }
      ]
    }).select('car');

    const bookedCarIds = overlapping.map(b => String(b.car));

    // return cars NOT in bookedCarIds
    const availableCars = await Car.find({
      _id: { $nin: bookedCarIds }
    });

    res.json(availableCars);

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
});


// ---------------------------------
// GET SINGLE CAR
// ---------------------------------
router.get('/:id', async (req, res) => {
  try {
    const car = await Car.findById(req.params.id);
    if (!car) return res.status(404).json({ msg: 'Car not found' });

    res.json(car);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});


// ---------------------------------
// ADMIN: ADD CAR
// ---------------------------------
router.post('/', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin')
      return res.status(403).json({ msg: 'Admin only' });

    const newCar = new Car(req.body);
    const saved = await newCar.save();
    res.json(saved);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});


// ---------------------------------
// ADMIN: UPDATE CAR
// ---------------------------------
router.put('/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin')
      return res.status(403).json({ msg: 'Admin only' });

    const car = await Car.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    res.json(car);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});


// ---------------------------------
// ADMIN: DELETE CAR
// ---------------------------------
router.delete('/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin')
      return res.status(403).json({ msg: 'Admin only' });

    await Car.findByIdAndDelete(req.params.id);
    res.json({ msg: 'Deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});


module.exports = router;
