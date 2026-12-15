/* eslint-disable no-console */
require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('./db');

const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const Category = require('../models/Category');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const Review = require('../models/Review');

const {
  ROLES,
  APPROVAL_STATUS,
  BOOKING_STATUS,
} = require('../utils/constants');

const DEMO_PROVIDER_PASSWORD = 'Demo@12345';
const DEMO_CUSTOMER_PASSWORD = 'Demo@12345';

const CATEGORIES = [
  { name: 'Electrician', icon: 'zap', description: 'Wiring, fans, lights & repairs' },
  { name: 'Plumber', icon: 'droplet', description: 'Leaks, taps, pipes & tanks' },
  { name: 'Carpenter', icon: 'hammer', description: 'Furniture, doors & woodwork' },
  { name: 'Home Cleaning', icon: 'sparkles', description: 'Deep cleaning & sanitisation' },
  { name: 'AC Repair', icon: 'snowflake', description: 'Service, gas refill & installation' },
  { name: 'Appliance Repair', icon: 'plug', description: 'Fridge, washing machine & more' },
  { name: 'Painter', icon: 'paintbrush', description: 'Interior & exterior painting' },
  { name: 'Mechanic', icon: 'wrench', description: 'Car & bike servicing' },
  { name: 'Computer and Laptop Repair', icon: 'laptop', description: 'Diagnostics, repairs & upgrades' },
  { name: 'Tutor', icon: 'book', description: 'School, tuition & exam prep' },
];

const PROVIDERS = [
  {
    owner: { name: 'Rajesh Sharma', email: 'rajesh.sharma@demo.servicehub.local', phone: '9822011001' },
    businessName: 'Sharma Electricals',
    locality: 'Dharampeth',
    experienceYears: 12,
    categories: ['Electrician'],
    bio: 'Licensed electrician serving Dharampeth and central Nagpur for over a decade. Specialising in wiring, fan installation and emergency repairs.',
    services: [
      { title: 'Ceiling fan installation', price: 349, priceUnit: 'per visit', durationMinutes: 45, description: 'Installation or replacement of a ceiling fan including basic wiring.' },
      { title: 'House wiring inspection', price: 899, priceUnit: 'per visit', durationMinutes: 90, description: 'Full electrical safety inspection with a written summary of issues.' },
      { title: 'Switch & socket repair', price: 249, priceUnit: 'per visit', durationMinutes: 30, description: 'Repair or replacement of faulty switches and sockets.' },
    ],
  },
  {
    owner: { name: 'Imran Qureshi', email: 'imran.qureshi@demo.servicehub.local', phone: '9822011002' },
    businessName: 'Qureshi Plumbing Works',
    locality: 'Sadar',
    experienceYears: 10,
    categories: ['Plumber'],
    bio: 'Reliable plumbing services for homes and small offices. Quick response for leaks and fittings across north Nagpur.',
    services: [
      { title: 'Leaking tap repair', price: 299, priceUnit: 'per visit', durationMinutes: 30, description: 'Fix dripping taps, replace washers and cartridge fittings.' },
      { title: 'Bathroom fitting installation', price: 1499, priceUnit: 'per service', durationMinutes: 120, description: 'Installation of taps, showers and bathroom accessories.' },
      { title: 'Water tank cleaning', price: 999, priceUnit: 'per service', durationMinutes: 90, description: 'Drain, scrub and sanitise overhead or underground water tanks.' },
    ],
  },
  {
    owner: { name: 'Sunita Patil', email: 'sunita.patil@demo.servicehub.local', phone: '9822011003' },
    businessName: 'Patil Home Cleaning Services',
    locality: 'Civil Lines',
    experienceYears: 7,
    categories: ['Home Cleaning'],
    bio: 'Detail-oriented home cleaning team. Eco-friendly products and trained staff for deep cleaning and move-in cleaning.',
    services: [
      { title: 'Full home deep cleaning (2BHK)', price: 2499, priceUnit: 'per service', durationMinutes: 240, description: 'Full deep cleaning of a 2BHK home including kitchen, bathrooms and floors.' },
      { title: 'Kitchen deep cleaning', price: 1299, priceUnit: 'per service', durationMinutes: 120, description: 'Degreasing of chimney, cabinets, tiles and appliances.' },
      { title: 'Sofa & carpet shampooing', price: 899, priceUnit: 'per unit', durationMinutes: 90, description: 'Shampoo and vacuum cleaning for one sofa set or carpet.' },
    ],
  },
  {
    owner: { name: 'Vikram Deshmukh', email: 'vikram.deshmukh@demo.servicehub.local', phone: '9822011004' },
    businessName: 'CoolBreeze AC Solutions',
    locality: 'Sitabuldi',
    experienceYears: 9,
    categories: ['AC Repair'],
    bio: 'Authorised-service trained AC technicians. Installation, servicing and gas refills for all major brands.',
    services: [
      { title: 'Split AC service & cleaning', price: 599, priceUnit: 'per unit', durationMinutes: 60, description: 'Filter cleaning, coil washing and performance check for one split AC.' },
      { title: 'AC gas refill', price: 2499, priceUnit: 'per unit', durationMinutes: 90, description: 'Gas top-up with leak check for split or window AC units.' },
      { title: 'AC installation', price: 1499, priceUnit: 'per service', durationMinutes: 120, description: 'Installation of one split AC with basic bracket and piping.' },
    ],
  },
  {
    owner: { name: 'Anil Yadav', email: 'anil.yadav@demo.servicehub.local', phone: '9822011005' },
    businessName: 'Yadav Carpenter Studio',
    locality: 'Manish Nagar',
    experienceYears: 15,
    categories: ['Carpenter'],
    bio: 'Custom furniture and repair specialist with 15 years of experience in modular and traditional woodwork.',
    services: [
      { title: 'Modular kitchen repair', price: 1799, priceUnit: 'per visit', durationMinutes: 150, description: 'Fix hinges, drawers, channels and door alignment in modular kitchens.' },
      { title: 'Door & lock fitting', price: 699, priceUnit: 'per visit', durationMinutes: 90, description: 'Fitting or replacing wooden doors, handles and locks.' },
      { title: 'Furniture assembly', price: 599, priceUnit: 'per service', durationMinutes: 60, description: 'Assembly of flat-pack furniture such as tables, cots and wardrobes.' },
    ],
  },
  {
    owner: { name: 'Meera Joshi', email: 'meera.joshi@demo.servicehub.local', phone: '9822011006' },
    businessName: 'Wonder Wash Appliance Care',
    locality: 'Ramdaspeth',
    experienceYears: 6,
    categories: ['Appliance Repair'],
    bio: 'Home appliance repair for washing machines, refrigerators and microwaves. Genuine spares used wherever possible.',
    services: [
      { title: 'Washing machine repair', price: 699, priceUnit: 'per visit', durationMinutes: 90, description: 'Diagnosis and repair of front-load or top-load washing machines.' },
      { title: 'Refrigerator repair', price: 799, priceUnit: 'per visit', durationMinutes: 90, description: 'Fix cooling issues, leaks and electrical faults in refrigerators.' },
      { title: 'Microwave repair', price: 549, priceUnit: 'per visit', durationMinutes: 60, description: 'Repair heating, turntable and control panel issues.' },
    ],
  },
  {
    owner: { name: 'Sagar Wankhede', email: 'sagar.wankhede@demo.servicehub.local', phone: '9822011007' },
    businessName: 'FreshCoat Painters',
    locality: 'Wardha Road',
    experienceYears: 11,
    categories: ['Painter'],
    bio: 'Interior and exterior painting with neat finishing. Free colour consultation and clean, on-time work.',
    services: [
      { title: '1BHK interior painting', price: 8999, priceUnit: 'per service', durationMinutes: 480, description: 'Putty, primer and two coats of emulsion for a 1BHK interior.' },
      { title: 'Single wall touch-up', price: 1499, priceUnit: 'per service', durationMinutes: 120, description: 'Quick touch-up painting for one wall including minor crack filling.' },
      { title: 'Exterior wall painting', price: 12999, priceUnit: 'per service', durationMinutes: 600, description: 'Weather-resistant exterior painting for a small independent house.' },
    ],
  },
  {
    owner: { name: 'Pooja Kulkarni', email: 'pooja.kulkarni@demo.servicehub.local', phone: '9822011008' },
    businessName: 'TechFix Laptop & Computer',
    locality: 'Gokulpeth',
    experienceYears: 8,
    categories: ['Computer and Laptop Repair'],
    bio: 'Laptop and desktop repair, upgrades and data recovery. Friendly diagnostics with transparent pricing.',
    services: [
      { title: 'Laptop screen replacement', price: 3499, priceUnit: 'per service', durationMinutes: 120, description: 'Screen replacement for common laptop models (parts extra if needed).' },
      { title: 'Virus removal & tune-up', price: 499, priceUnit: 'per service', durationMinutes: 45, description: 'Malware cleanup, software updates and performance tune-up.' },
      { title: 'Desktop assembling', price: 1499, priceUnit: 'per service', durationMinutes: 120, description: 'Assembly of a desktop PC and basic OS installation.' },
    ],
  },
  {
    owner: { name: 'Rakesh Verma', email: 'rakesh.verma@demo.servicehub.local', phone: '9822011009' },
    businessName: 'Verma Auto Garage',
    locality: 'Hudkeshwar',
    experienceYears: 14,
    categories: ['Mechanic'],
    bio: 'Trusted two-wheeler and car servicing garage. Periodic maintenance, battery help and roadside assistance.',
    services: [
      { title: 'Car periodic servicing', price: 1899, priceUnit: 'per service', durationMinutes: 180, description: 'Engine oil change, filter check and general multi-point inspection.' },
      { title: 'Bike servicing', price: 499, priceUnit: 'per service', durationMinutes: 60, description: 'Basic two-wheeler service including oil top-up and brake check.' },
      { title: 'Battery jump start', price: 299, priceUnit: 'per visit', durationMinutes: 30, description: 'On-location jump start for cars and bikes.' },
    ],
  },
  {
    owner: { name: 'Nisha Agrawal', email: 'nisha.agrawal@demo.servicehub.local', phone: '9822011010' },
    businessName: 'Bright Minds Tuition',
    locality: 'Pratap Nagar',
    experienceYears: 9,
    categories: ['Tutor'],
    bio: 'Patient, structured tutoring for school students. Focus on Maths and Science with regular practice tests.',
    services: [
      { title: 'Maths & Science tuition (session)', price: 399, priceUnit: 'per hour', durationMinutes: 60, description: 'One-hour tutoring session for Maths and Science, classes 6-10.' },
      { title: 'Class 10 board exam prep', price: 599, priceUnit: 'per hour', durationMinutes: 60, description: 'Focused board preparation with mock tests and doubt clearing.' },
    ],
  },
];

const DEMO_CUSTOMERS = [
  { name: 'Aarav Mehta', email: 'aarav.mehta@demo.servicehub.local', phone: '9876500001', locality: 'Dharampeth' },
  { name: 'Sneha Rao', email: 'sneha.rao@demo.servicehub.local', phone: '9876500002', locality: 'Sadar' },
  { name: 'Kabir Ali', email: 'kabir.ali@demo.servicehub.local', phone: '9876500003', locality: 'Manish Nagar' },
];

// fromDays: offset from today. Each booking references provider business name + service title.
const DEMO_BOOKINGS = [
  { customer: 0, provider: 'Sharma Electricals', service: 'Ceiling fan installation', fromDays: 5, start: '10:00', end: '10:45', status: BOOKING_STATUS.COMPLETED, address: 'Flat 302, Laxmi Apartments, Dharampeth', locality: 'Dharampeth', notes: 'Bedroom fan making noise.' },
  { customer: 0, provider: 'Qureshi Plumbing Works', service: 'Leaking tap repair', fromDays: 2, start: '11:00', end: '11:30', status: BOOKING_STATUS.PENDING, address: 'Flat 302, Laxmi Apartments, Dharampeth', locality: 'Dharampeth', notes: 'Kitchen tap dripping continuously.' },
  { customer: 1, provider: 'Patil Home Cleaning Services', service: 'Kitchen deep cleaning', fromDays: 7, start: '09:00', end: '11:00', status: BOOKING_STATUS.ACCEPTED, address: '12, Sadar Bazaar Road', locality: 'Sadar', notes: 'Please bring degreasing supplies.' },
  { customer: 1, provider: 'CoolBreeze AC Solutions', service: 'Split AC service & cleaning', fromDays: 3, start: '14:00', end: '15:00', status: BOOKING_STATUS.COMPLETED, address: '12, Sadar Bazaar Road', locality: 'Sadar', notes: 'Two split ACs, service one.' },
  { customer: 2, provider: 'Yadav Carpenter Studio', service: 'Door & lock fitting', fromDays: 4, start: '16:00', end: '17:30', status: BOOKING_STATUS.IN_PROGRESS, address: 'Plot 8, Manish Nagar', locality: 'Manish Nagar', notes: 'Main door lock replacement.' },
  { customer: 2, provider: 'Wonder Wash Appliance Care', service: 'Washing machine repair', fromDays: 6, start: '10:30', end: '12:00', status: BOOKING_STATUS.PENDING, address: 'Plot 8, Manish Nagar', locality: 'Manish Nagar', notes: 'Front load drum not spinning.' },
  { customer: 0, provider: 'FreshCoat Painters', service: 'Single wall touch-up', fromDays: -3, start: '10:00', end: '12:00', status: BOOKING_STATUS.COMPLETED, address: 'Flat 302, Laxmi Apartments, Dharampeth', locality: 'Dharampeth', notes: 'Living room accent wall.' },
  { customer: 1, provider: 'TechFix Laptop & Computer', service: 'Virus removal & tune-up', fromDays: 1, start: '13:00', end: '13:45', status: BOOKING_STATUS.REJECTED, address: '12, Sadar Bazaar Road', locality: 'Sadar', notes: 'Laptop very slow.' },
  { customer: 2, provider: 'Verma Auto Garage', service: 'Bike servicing', fromDays: 8, start: '09:30', end: '10:30', status: BOOKING_STATUS.ACCEPTED, address: 'Plot 8, Manish Nagar', locality: 'Manish Nagar', notes: 'Honda Activa, regular service.' },
  { customer: 0, provider: 'Bright Minds Tuition', service: 'Class 10 board exam prep', fromDays: 9, start: '17:00', end: '18:00', status: BOOKING_STATUS.CANCELLED, address: 'Flat 302, Laxmi Apartments, Dharampeth', locality: 'Dharampeth', notes: 'Scheduling changed.' },
  { customer: 1, provider: 'Sharma Electricals', service: 'House wiring inspection', fromDays: 10, start: '11:00', end: '12:30', status: BOOKING_STATUS.PENDING, address: '12, Sadar Bazaar Road', locality: 'Sadar', notes: 'Old wiring, want safety check.' },
  { customer: 0, provider: 'CoolBreeze AC Solutions', service: 'AC gas refill', fromDays: -10, start: '15:00', end: '16:30', status: BOOKING_STATUS.COMPLETED, address: 'Flat 302, Laxmi Apartments, Dharampeth', locality: 'Dharampeth', notes: 'AC not cooling enough.' },
  { customer: 2, provider: 'Patil Home Cleaning Services', service: 'Sofa & carpet shampooing', fromDays: -5, start: '10:00', end: '11:30', status: BOOKING_STATUS.COMPLETED, address: 'Plot 8, Manish Nagar', locality: 'Manish Nagar', notes: 'Three-seater sofa and one carpet.' },
  { customer: 1, provider: 'Qureshi Plumbing Works', service: 'Bathroom fitting installation', fromDays: 12, start: '09:00', end: '11:00', status: BOOKING_STATUS.ACCEPTED, address: '12, Sadar Bazaar Road', locality: 'Sadar', notes: 'New shower and tap installation.' },
];

// Reviews keyed by booking index (must reference a completed booking).
const DEMO_REVIEWS = [
  { booking: 0, rating: 5, comment: 'Rajesh fixed the fan quickly and cleaned up afterwards. Highly recommended.' },
  { booking: 3, rating: 4, comment: 'AC cooling improved a lot. Punctual and polite technician.' },
  { booking: 6, rating: 5, comment: 'Neat finishing on the accent wall. Very professional team.' },
  { booking: 11, rating: 4, comment: 'Gas refill done properly. Explained the maintenance tips too.' },
  { booking: 12, rating: 5, comment: 'Sofa looks brand new. On-time and thorough cleaning.' },
];

function slugify(str) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function dateFromOffset(days) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d;
}

function buildHistory(finalStatus, customerId, providerUserId) {
  const chains = {
    [BOOKING_STATUS.PENDING]: [BOOKING_STATUS.PENDING],
    [BOOKING_STATUS.ACCEPTED]: [BOOKING_STATUS.PENDING, BOOKING_STATUS.ACCEPTED],
    [BOOKING_STATUS.REJECTED]: [BOOKING_STATUS.PENDING, BOOKING_STATUS.REJECTED],
    [BOOKING_STATUS.IN_PROGRESS]: [BOOKING_STATUS.PENDING, BOOKING_STATUS.ACCEPTED, BOOKING_STATUS.IN_PROGRESS],
    [BOOKING_STATUS.COMPLETED]: [BOOKING_STATUS.PENDING, BOOKING_STATUS.ACCEPTED, BOOKING_STATUS.IN_PROGRESS, BOOKING_STATUS.COMPLETED],
    [BOOKING_STATUS.CANCELLED]: [BOOKING_STATUS.PENDING, BOOKING_STATUS.CANCELLED],
  };
  const chain = chains[finalStatus] || [finalStatus];
  const base = Date.now() - chain.length * 3600 * 1000;
  return chain.map((status, index) => {
    const isCustomer = status === BOOKING_STATUS.PENDING || status === BOOKING_STATUS.CANCELLED;
    return {
      status,
      changedBy: isCustomer ? customerId : providerUserId,
      changedByRole: isCustomer ? ROLES.CUSTOMER : ROLES.PROVIDER,
      note: '',
      at: new Date(base + index * 3600 * 1000),
    };
  });
}

async function upsertCategory(cat) {
  const slug = slugify(cat.name);
  return Category.findOneAndUpdate(
    { slug },
    { name: cat.name, slug, description: cat.description, icon: cat.icon, isActive: true },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );
}

async function ensureUser({ name, email, password, role, phone, locality }) {
  const normalized = email.toLowerCase();
  let user = await User.findOne({ email: normalized });
  if (!user) {
    user = await User.create({ name, email: normalized, password, role, phone, locality });
  } else {
    user.name = name;
    user.role = role;
    if (phone) user.phone = phone;
    if (locality) user.locality = locality;
    user.isActive = true;
    await user.save();
  }
  return user;
}

async function run() {
  console.log('Connecting to MongoDB...');
  await connectDB();
  console.log('Seeding demo data for ServiceHub...\n');

  // 1. Categories
  const catBySlug = {};
  for (const cat of CATEGORIES) {
    const doc = await upsertCategory(cat);
    catBySlug[slugify(cat.name)] = doc;
  }
  console.log(`Categories: ${CATEGORIES.length} ready`);

  // 2. Admin
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@servicehub.local').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@12345';
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: process.env.ADMIN_NAME || 'ServiceHub Admin',
      email: adminEmail,
      password: adminPassword,
      role: ROLES.ADMIN,
      locality: 'Nagpur',
    });
  } else {
    admin.role = ROLES.ADMIN;
    admin.isActive = true;
    admin.password = adminPassword; // re-hash to match documented dev credentials
    await admin.save();
  }
  console.log(`Admin: ${admin.email} (password: ${adminPassword})`);

  // 3. Demo customers
  const customers = [];
  for (const c of DEMO_CUSTOMERS) {
    const user = await ensureUser({
      ...c,
      password: DEMO_CUSTOMER_PASSWORD,
      role: ROLES.CUSTOMER,
    });
    customers.push(user);
  }
  console.log(`Customers: ${customers.length} ready`);

  // 4. Providers + services
  const providerByBusiness = {};
  const serviceByKey = {};
  for (const p of PROVIDERS) {
    const owner = await ensureUser({
      name: p.owner.name,
      email: p.owner.email,
      phone: p.owner.phone,
      locality: p.locality,
      password: DEMO_PROVIDER_PASSWORD,
      role: ROLES.PROVIDER,
    });

    const categoryIds = p.categories
      .map((name) => catBySlug[slugify(name)])
      .filter(Boolean)
      .map((doc) => doc._id);

    let profile = await ProviderProfile.findOne({ user: owner._id });
    if (!profile) {
      profile = await ProviderProfile.create({
        user: owner._id,
        businessName: p.businessName,
        bio: p.bio,
        locality: p.locality,
        categories: categoryIds,
        experienceYears: p.experienceYears,
        approvalStatus: APPROVAL_STATUS.APPROVED,
        isDemo: true,
      });
    } else {
      Object.assign(profile, {
        businessName: p.businessName,
        bio: p.bio,
        locality: p.locality,
        categories: categoryIds,
        experienceYears: p.experienceYears,
        approvalStatus: APPROVAL_STATUS.APPROVED,
        isDemo: true,
      });
      await profile.save();
    }

    providerByBusiness[p.businessName] = { profile, owner };

    const primaryCategory = categoryIds[0];
    for (const svc of p.services) {
      let service = await Service.findOne({ provider: profile._id, title: svc.title });
      const payload = {
        provider: profile._id,
        category: primaryCategory,
        title: svc.title,
        description: svc.description,
        price: svc.price,
        priceUnit: svc.priceUnit,
        durationMinutes: svc.durationMinutes,
        isActive: true,
        isDemo: true,
      };
      if (!service) {
        service = await Service.create(payload);
      } else {
        Object.assign(service, payload);
        await service.save();
      }
      serviceByKey[`${p.businessName}::${svc.title}`] = service;
    }
  }
  console.log(`Providers: ${PROVIDERS.length} ready with services`);

  // 5. Reset demo bookings + reviews (keeps seed idempotent)
  const deletedBookings = await Booking.deleteMany({ isDemo: true });
  const deletedReviews = await Review.deleteMany({ isDemo: true });
  console.log(`Cleared old demo bookings (${deletedBookings.deletedCount}) and reviews (${deletedReviews.deletedCount})`);

  // 6. Bookings
  const createdBookings = [];
  for (const b of DEMO_BOOKINGS) {
    const { profile, owner } = providerByBusiness[b.provider] || {};
    const service = serviceByKey[`${b.provider}::${b.service}`];
    const customer = customers[b.customer];
    if (!profile || !service || !customer) {
      console.warn(`Skipping booking (missing reference): ${b.provider} :: ${b.service}`);
      continue;
    }

    const booking = await Booking.create({
      customer: customer._id,
      provider: profile._id,
      service: service._id,
      category: service.category,
      scheduledDate: dateFromOffset(b.fromDays),
      timeSlot: { start: b.start, end: b.end },
      address: b.address,
      locality: b.locality,
      notes: b.notes || '',
      status: b.status,
      priceAtBooking: service.price,
      statusHistory: buildHistory(b.status, customer._id, owner._id),
      isDemo: true,
    });
    createdBookings.push(booking);
  }
  console.log(`Bookings: ${createdBookings.length} created across statuses`);

  // 7. Reviews for completed bookings
  let reviewCount = 0;
  for (const r of DEMO_REVIEWS) {
    const booking = createdBookings[r.booking];
    if (!booking || booking.status !== BOOKING_STATUS.COMPLETED) continue;

    const exists = await Review.findOne({ booking: booking._id });
    if (exists) continue;

    await Review.create({
      customer: booking.customer,
      provider: booking.provider,
      booking: booking._id,
      rating: r.rating,
      comment: r.comment,
      isDemo: true,
    });
    reviewCount += 1;
  }
  console.log(`Reviews: ${reviewCount} created`);

  // 8. Recompute provider ratings
  const ratings = await Review.aggregate([
    { $match: { isDemo: true } },
    { $group: { _id: '$provider', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  for (const row of ratings) {
    await ProviderProfile.findByIdAndUpdate(row._id, {
      ratingAvg: Math.round(row.avg * 10) / 10,
      reviewCount: row.count,
    });
  }

  console.log('\nSeed complete.');
  console.log('----------------------------------------------');
  console.log('Demo accounts (all demo data is clearly flagged):');
  console.log(`  Admin    : ${admin.email} / ${adminPassword}`);
  console.log(`  Customer : ${DEMO_CUSTOMERS[0].email} / ${DEMO_CUSTOMER_PASSWORD}`);
  console.log(`  Provider : ${PROVIDERS[0].owner.email} / ${DEMO_PROVIDER_PASSWORD}`);
  console.log('----------------------------------------------');

  await mongoose.disconnect();
  process.exit(0);
}

run().catch(async (err) => {
  console.error('\nSeed failed:', err.message);
  console.error(err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
