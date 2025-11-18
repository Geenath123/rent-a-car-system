require('dotenv').config();
const mongoose = require('mongoose');
const Car = require('../models/Car');

mongoose.connect(process.env.MONGO_URI).then(async () => {
  await Car.deleteMany({});
  await Car.insertMany([
    { name: 'Toyota Premio', brand: 'Toyota', type: 'Sedan', pricePerDay: 70, images: [], available: true },
    { name: 'BMW 520D', brand: 'BMW', type: 'Sedan', pricePerDay: 150, images: [], available: true }
  ]);
  console.log('Seed done');
  process.exit();
}).catch(err => { console.error(err); process.exit(1); });
