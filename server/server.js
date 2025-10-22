// My_Barbershop/server/server.js

// Import Dependencies

const { subMonths } = require('date-fns');
const express = require('express');
const cors = require('cors');
const twilio = require('twilio');
const jwt = require('jsonwebtoken');
const cron = require('node-cron');
const User = require('./models/User');
const Service = require('./models/Service');
const Appointment = require('./models/Appointment');
const Barber = require('./models/Barber');
const Closure = require('./models/Closure');
const Message = require('./models/Message');
const WaitingList = require('./models/WaitingList');
const Setting = require('./models/Setting');
const mongoose = require('mongoose');
const multer = require('multer');
const path = require('path');
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Not an image! Please upload an image file.'), false);
    }
  },
});
require('dotenv').config();

// Initialize Express App
const app = express();

// Define Port
const PORT = process.env.PORT || 5001;

// Database Connection
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected successfully!');
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  }
};

connectDB();

// Twilio client
const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);
const TWILIO_PHONE_NUMBER = process.env.TWILIO_PHONE_NUMBER;

// Temporary in-memory store for OTPs
// Structure: { "0501234567": { code: "1234", expiresAt: 1678886400000 } }
const otpStore = {};

// Apply Middlewares

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Helper function to send SMS
async function sendSms(toPhoneNumber, messageBody) {
  try {
    const message = await twilioClient.messages.create({
      body: messageBody,
      from: TWILIO_PHONE_NUMBER,
      to: toPhoneNumber,
    });
    console.log(`SMS sent successfully! SID: ${message.sid}`);
    return { success: true, sid: message.sid };
  } catch (error) {
    console.error('Failed to send SMS:', error);
    return { success: false, error: error.message };
  }
}

async function uploadImageToServer(file) {
  console.log(`Uploading file: ${file.originalname}`);
  return `https://your-storage-service.com/path/to/${Date.now()}_${
    file.originalname
  }`;
}

// Helper function to generate OTP
function generateOtp(length = 4) {
  const otp = Math.floor(Math.random() * Math.pow(10, length)).toString();

  return otp.padStart(length, '0');
}

function isValidIsraeliPhoneNumber(number) {
  if (typeof number !== 'string' || !/^\d+$/.test(number)) {
    return false;
  }
  if (number.length !== 10) {
    return false;
  }
  if (number[0] !== '0') {
    return false;
  }
  if (number[1] !== '5') {
    return false;
  }
  return true;
}

// Authentication Middleware
const authMiddleware = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token == null) {
    return res
      .status(401)
      .json({ success: false, message: 'No token provided' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, userPayload) => {
    if (err) {
      return res
        .status(403)
        .json({ success: false, message: 'Token is not valid' });
    }

    req.user = userPayload;

    next();
  });
};

// Primary Admin Authentication Middleware
const primaryAdminMiddleware = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (user && user.isPrimaryAdmin) {
      next();
    } else {
      res.status(403).json({
        success: false,
        message: 'Forbidden: primary admin access required.',
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error during primary admin check.',
    });
  }
};

// Admin Authentication Middleware
const adminMiddleware = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res
      .status(403)
      .json({ success: false, message: 'Forbidden: admin access required.' });
  }
};

// Middleware to find the barber profile for the logged-in user
const barberProfileMiddleware = async (req, res, next) => {
  try {
    const barberProfile = await Barber.findOne({ userAccount: req.user.id });
    if (!barberProfile) {
      return res.status(404).json({
        success: false,
        message: 'Barber profile not found for this user.',
      });
    }
    req.barber = barberProfile;
    next();
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error finding barber profile.',
    });
  }
};

// API Routes test
app.get('/api/test', (req, res) => {
  console.log('--- TEST ROUTE WAS ACCESSED - VERSION 2 ---');
  res.json({ message: 'Hello from the server! Your Express API is working. ' });
});

// Service Management API Endpoints for Admin

// GET all services (including inactive ones) for the admin panel
app.get(
  '/api/admin/services',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const services = await Service.find({}).sort({ name: 1 });
      res
        .status(200)
        .json({ success: true, count: services.length, data: services });
    } catch (error) {
      res
        .status(500)
        .json({ success: false, message: 'Server error fetching services.' });
    }
  }
);

// POST a new service
app.post(
  '/api/admin/services',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const { name, description, price, durationInMinutes } = req.body;

      if (!name || !price || !durationInMinutes) {
        return res.status(400).json({
          success: false,
          message: 'Name, price, and duration are required.',
        });
      }

      const newService = new Service({
        name,
        description,
        price: Number(price),
        durationInMinutes: Number(durationInMinutes),
      });

      await newService.save();
      res.status(201).json({
        success: true,
        message: 'Service created successfully!',
        data: newService,
      });
    } catch (error) {
      res
        .status(500)
        .json({ success: false, message: 'Server error creating service.' });
    }
  }
);

// PUT (update) an existing service by ID
app.put(
  '/api/admin/services/:id',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const service = await Service.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
      });

      if (!service) {
        return res
          .status(404)
          .json({ success: false, message: 'Service not found.' });
      }

      res.status(200).json({
        success: true,
        message: 'Service updated successfully!',
        data: service,
      });
    } catch (error) {
      res
        .status(500)
        .json({ success: false, message: 'Server error updating service.' });
    }
  }
);

// PUT to toggle the isActive status of a service
app.put(
  '/api/admin/services/:id/toggle-status',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const service = await Service.findById(req.params.id);
      if (!service) {
        return res
          .status(404)
          .json({ success: false, message: 'Service not found.' });
      }

      service.isActive = !service.isActive;
      await service.save();

      res.status(200).json({
        success: true,
        message: `Service status changed to ${service.isActive}`,
        data: service,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Server error toggling service status.',
      });
    }
  }
);

// Primary Admin: Get a list of all other admins
app.get(
  '/api/admin/admins',
  [authMiddleware, primaryAdminMiddleware],
  async (req, res) => {
    try {
      // Find all users with the 'admin' role, excluding the primary admin themselves
      const admins = await User.find({
        role: 'admin',
        isPrimaryAdmin: false,
      }).select('firstName lastName phoneNumber');

      res.status(200).json({ success: true, data: admins });
    } catch (error) {
      console.error('Error fetching admin list:', error);
      res.status(500).json({ success: false, message: 'Server error.' });
    }
  }
);

// Admin Endpoint to manually create any calendar event (booking or block)
app.post(
  '/api/admin/appointments',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const { barberId, startTime, endTime, userId, serviceId, title } =
        req.body;

      if (!barberId || !startTime || !endTime) {
        return res.status(400).json({
          success: false,
          message: 'Barber, start time, and end time are required.',
        });
      }

      const startTimeDate = new Date(startTime);

      const conflictingEvent = await Appointment.findOne({
        barber: barberId,
        status: 'scheduled',
        startTime: { $lt: new Date(endTime) },
        endTime: { $gt: startTimeDate },
      });

      if (conflictingEvent) {
        return res.status(409).json({
          success: false,
          message: 'This time slot is already occupied.',
        });
      }

      const eventDetails = {
        barber: barberId,
        startTime: startTimeDate,
        endTime: new Date(endTime),
      };

      if (userId && serviceId) {
        eventDetails.user = userId;
        eventDetails.service = serviceId;
        eventDetails.type = 'booking';
      } else {
        eventDetails.type = 'block';
        eventDetails.title = title || 'זמן חסום';
      }

      const newEvent = new Appointment(eventDetails);
      await newEvent.save();

      if (eventDetails.type === 'booking') {
        try {
          const user = await User.findById(userId);
          if (user && user.phoneNumber) {
            const formattedDate = startTimeDate.toLocaleDateString('he-IL', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            });
            const formattedTime = startTimeDate.toLocaleTimeString('he-IL', {
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            });

            const messageBody = `שלום ${user.firstName}, תורך למספרה נקבע בהצלחה ליום ${formattedDate} בשעה ${formattedTime}.`;
            const formattedPhoneNumber = `+972${user.phoneNumber.substring(1)}`;

            await sendSms(formattedPhoneNumber, messageBody);
          }
        } catch (smsError) {
          console.error('SMS sending failed after admin booking:', smsError);
        }
      }

      res.status(201).json({
        success: true,
        message: 'Event created successfully!',
        data: newEvent,
      });
    } catch (error) {
      console.error('Error creating admin event:', error);
      res.status(500).json({
        success: false,
        message: 'Server error while creating event.',
      });
    }
  }
);

// Admin Endpoint to update a barber's settings (Protected)
app.put(
  '/api/admin/barbers/:barberId/settings',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const { barberId } = req.params;
      const { bookingAdvanceDays, slotInterval } = req.body;

      const barber = await Barber.findById(barberId);
      if (!barber) {
        return res
          .status(400)
          .json({ success: false, message: 'Barber not found.' });
      }

      if (bookingAdvanceDays) {
        barber.bookingAdvanceDays = bookingAdvanceDays;
      }
      if (slotInterval) {
        barber.slotInterval = slotInterval;
      }

      await barber.save();
      res.status(200).json({
        success: true,
        message: 'Barber settings updated successfully!',
        data: barber,
      });
    } catch (error) {
      console.error('Error updating barber settings:', error);
      res.status(500).json({
        success: false,
        message: 'Server error while updating settings.',
      });
    }
  }
);

// Admin Endpoint to get all users (Protected)
app.get(
  '/api/admin/users',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const users = await User.find({}).select(
        'phoneNumber firstName lastName role cancellationCount'
      );

      res.status(200).json({ success: true, count: users.length, data: users });
    } catch (error) {
      console.error('Error fetching users:', error);
      res.status(500).json({
        success: false,
        message: 'Server error while fetching users.',
      });
    }
  }
);

// Admin Endpoint to link a user account to a barber profile (and transfer appointments)
app.put(
  '/api/admin/barbers/:barberId/link-user',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const { barberId } = req.params;
      const { userId } = req.body;

      if (!userId) {
        return res
          .status(400)
          .json({ success: false, message: 'User ID is required.' });
      }

      const [tempBarber, userToLink] = await Promise.all([
        Barber.findById(barberId),
        User.findById(userId),
      ]);

      if (!tempBarber) {
        return res.status(404).json({
          success: false,
          message: 'Temporary barber profile not found.',
        });
      }
      if (!userToLink) {
        return res
          .status(404)
          .json({ success: false, message: 'User to link not found.' });
      }

      const newBarberProfile = new Barber({
        name: `${userToLink.firstName} ${userToLink.lastName}`,
        userAccount: userId,
        services: tempBarber.services,
        workingHours: tempBarber.workingHours,
      });
      await newBarberProfile.save();
      await Appointment.updateMany(
        { barber: barberId, startTime: { $gte: new Date() } },
        { $set: { barber: newBarberProfile._id } }
      );
      userToLink.role = 'barber';
      await userToLink.save();
      await Barber.findByIdAndDelete(barberId);
      res.status(200).json({
        success: true,
        message:
          'User account linked and appointments transferred successfully!',
        data: newBarberProfile,
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          success: false,
          message: 'This user account is already linked to another barber.',
        });
      }
      console.error('Error linking user to barber:', error);
      res
        .status(500)
        .json({ success: false, message: 'Server error while linking user.' });
    }
  }
);

// Admin Endpoint to update a barber's working hours (Protected)
app.put(
  '/api/admin/barbers/:barberId/working-hours',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const { barberId } = req.params;
      const { workingHours } = req.body;

      if (
        !workingHours ||
        !Array.isArray(workingHours) ||
        workingHours.length !== 7
      ) {
        return res.status(400).json({
          success: false,
          message: 'A valid working hours array of 7 days is required.',
        });
      }

      const barber = await Barber.findById(barberId);
      if (!barber) {
        return res
          .status(404)
          .json({ success: false, message: 'Barber not found.' });
      }

      barber.workingHours = workingHours;

      await barber.save();

      res.status(200).json({
        success: true,
        message: 'Working hours updated successfully!',
        data: barber,
      });
    } catch (error) {
      console.error('Error updating working hours:', error);
      res.status(500).json({
        success: false,
        message: 'Server error while updating working hours.',
      });
    }
  }
);

// Admin Endpoint to add a new Barber (Protected)

app.post(
  '/api/admin/barbers',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const { name } = req.body;
      if (!name) {
        return res
          .status(400)
          .json({ success: false, message: 'Barber name is required.' });
      }
      const existingBarber = await Barber.findOne({ name });
      if (existingBarber) {
        return res.status(409).json({
          success: false,
          message: 'A barber with this name already exists.',
        });
      }

      const newBarber = new Barber({ name });
      await newBarber.save();

      res.status(201).json({
        success: true,
        message: 'Barber added successfully!',
        data: newBarber,
      });
    } catch (error) {
      console.error('Error adding barber:', error);
      res
        .status(500)
        .json({ success: false, message: 'Server error while adding barber.' });
    }
  }
);

// Admin Endpoint to cancel ANY appointment (Protected)
app.put(
  '/api/admin/appointments/:id/cancel',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const { id: appointmentId } = req.params;
      const appointment = await Appointment.findById(appointmentId);

      if (!appointment) {
        return res
          .status(404)
          .json({ success: false, message: 'Appointment not found.' });
      }
      if (appointment.status !== 'scheduled') {
        return res.status(400).json({
          success: false,
          message: `Appointment is already ${appointment.status} and cannot be cancelled.`,
        });
      }

      appointment.status = 'cancelled_by_barber';
      await appointment.save();

      //sending sms here

      res.status(200).json({
        success: true,
        message: 'Appointment cancelled successfully by admin.',
        data: appointment,
      });
    } catch (error) {
      console.error('Error cancelling appointment by admin:', error);
      res.status(500).json({
        success: false,
        message: 'Server error while cancelling appointment.',
      });
    }
  }
);

// Admin Endpoint to get all appointments for a given month
app.get(
  '/api/admin/appointments',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const { year, month } = req.query;
      if (!year || !month) {
        return res
          .status(400)
          .json({ success: false, message: 'Year and month are required.' });
      }

      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 1);

      const appointments = await Appointment.find({
        startTime: { $gte: startDate, $lt: endDate },
      })
        .populate('user', 'firstName lastName phoneNumber')
        .populate('service', 'name')
        .sort({ startTime: 'asc' });

      res.status(200).json({ success: true, data: appointments });
    } catch (error) {
      console.error('Error fetching all appointments:', error);
      res.status(500).json({
        success: false,
        message: 'Server error while fetching appointments.',
      });
    }
  }
);

// Admin Endpoint to update a user's role (with Primary Admin protection)
app.put(
  '/api/admin/users/:id/role',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const { role } = req.body;
      const userToUpdate = await User.findById(req.params.id);

      if (!userToUpdate) {
        return res
          .status(404)
          .json({ success: false, message: 'User not found.' });
      }
      if (userToUpdate.isPrimaryAdmin && role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'The Primary Admin role cannot be changed.',
        });
      }

      userToUpdate.role = role;

      if (role === 'barber') {
        const existingBarberProfile = await Barber.findOne({
          userAccount: userToUpdate._id,
        });
        if (!existingBarberProfile) {
          const newBarber = new Barber({
            name: `${userToUpdate.firstName} ${userToUpdate.lastName}`,
            userAccount: userToUpdate._id,
          });
          await newBarber.save();
        }
      }
      await userToUpdate.save();
      res.status(200).json({
        success: true,
        message: 'User role updated successfully!',
        data: userToUpdate,
      });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Server error.' });
    }
  }
);

// Admin Endpoint to update a barber's details (including services and profile image)
app.put(
  '/api/admin/barbers/:id/details',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const { name, profileImageUrl, services } = req.body;

      const updateData = {};
      if (name !== undefined) updateData.name = name;
      if (profileImageUrl !== undefined)
        updateData.profileImageUrl = profileImageUrl;
      if (services && Array.isArray(services)) {
        updateData.services = services;
      }

      const barber = await Barber.findByIdAndUpdate(req.params.id, updateData, {
        new: true,
      });

      if (!barber) {
        return res
          .status(404)
          .json({ success: false, message: 'Barber not found.' });
      }

      res.status(200).json({
        success: true,
        message: 'Barber details updated successfully!',
        data: barber,
      });
    } catch (error) {
      console.error('Error updating barber details:', error);
      res.status(500).json({ success: false, message: 'Server error.' });
    }
  }
);

// Admin: Update or create a setting by its key
app.put(
  '/api/admin/settings/:key',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const { key } = req.params;
      const { value } = req.body;

      if (value === undefined) {
        return res
          .status(400)
          .json({ success: false, message: 'A value is required.' });
      }

      const updatedSetting = await Setting.findOneAndUpdate(
        { key: key },
        { value: value },
        { new: true, upsert: true, runValidators: true }
      );

      res.status(200).json({
        success: true,
        message: `Setting '${key}' updated successfully.`,
        data: updatedSetting,
      });
    } catch (error) {
      console.error(`Error updating setting for key: ${req.params.key}`, error);
      res.status(500).json({ success: false, message: 'Server error.' });
    }
  }
);

// Admin: Deactivate/Reactivate a barber
app.put(
  '/api/admin/barbers/:id/toggle-status',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const barber = await Barber.findById(req.params.id);
      if (!barber) {
        return res
          .status(404)
          .json({ success: false, message: 'Barber not found.' });
      }
      barber.isActive = !barber.isActive;
      await barber.save();
      res.status(200).json({
        success: true,
        message: `Barber status updated to ${
          barber.isActive ? 'active' : 'inactive'
        }.`,
        data: barber,
      });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Server error.' });
    }
  }
);

// Admin: Delete a barber
app.delete(
  '/api/admin/barbers/:id',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const barberId = req.params.id;
      const barber = await Barber.findById(barberId);
      if (!barber) {
        return res
          .status(404)
          .json({ success: false, message: 'Barber not found.' });
      }

      // 1. Find all future appointments to be canceled and get user details
      const appointmentsToCancel = await Appointment.find({
        barber: barberId,
        status: 'scheduled',
        startTime: { $gte: new Date() },
      }).populate('user', 'firstName phoneNumber');

      // 2. Loop through appointments and send SMS to each affected user
      for (const appointment of appointmentsToCancel) {
        if (appointment.user && appointment.user.phoneNumber) {
          const user = appointment.user;
          const formattedPhoneNumber = `+972${user.phoneNumber.substring(1)}`;
          const messageBody = `שלום ${user.firstName}, לצערנו אנו נאלצים לבטל את תורך שנקבע אצל ${barber.name}, מכיוון שהספר אינו זמין עוד במערכת. אנו מתנצלים על אי הנוחות.`;

          await sendSms(formattedPhoneNumber, messageBody);
        }
      }

      // 3. Now, update the status of all found appointments
      const appointmentIdsToCancel = appointmentsToCancel.map((app) => app._id);
      if (appointmentIdsToCancel.length > 0) {
        await Appointment.updateMany(
          { _id: { $in: appointmentIdsToCancel } },
          { $set: { status: 'cancelled_by_barber' } }
        );
      }

      // Delete all waiting lists associated with this barber
      await WaitingList.deleteMany({ barber: barberId });

      // If the barber is linked to a user account, revert their role to 'client'
      if (barber.userAccount) {
        await User.findByIdAndUpdate(barber.userAccount, {
          $set: { role: 'client' },
        });
      }

      //delete the barber document itself
      await Barber.findByIdAndDelete(barberId);

      res.status(200).json({
        success: true,
        message:
          'Barber, related data deleted, and clients notified successfully.',
      });
    } catch (error) {
      console.error('Error deleting barber:', error);
      res.status(500).json({ success: false, message: 'Server error.' });
    }
  }
);

///////////////////////////////////////////

// Get all closed days (for calendars)
app.get('/api/closures', authMiddleware, async (req, res) => {
  try {
    const closures = await Closure.find({});
    res.status(200).json({ success: true, data: closures });
  } catch (error) {
    console.error('Error fetching closures:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// Admin: Close the shop on a specific day
app.post(
  '/api/admin/closures',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const { date, reason } = req.body;
      if (!date) {
        return res
          .status(400)
          .json({ success: false, message: 'Date is required.' });
      }

      const newClosure = new Closure({ date, reason });
      await newClosure.save();
      res.status(201).json({
        success: true,
        message: 'Day has been marked as closed.',
        data: newClosure,
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          success: false,
          message: 'This date is already marked as closed.',
        });
      }
      console.error('Error creating closure:', error);
      res.status(500).json({ success: false, message: 'Server error.' });
    }
  }
);

// Admin: Re-open a closed day
app.delete(
  '/api/admin/closures',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const { date } = req.body;
      if (!date) {
        return res
          .status(400)
          .json({ success: false, message: 'Date is required.' });
      }

      const startOfDay = new Date(`${date}T00:00:00.000Z`);
      const endOfDay = new Date(`${date}T23:59:59.999Z`);

      const result = await Closure.deleteOne({
        date: { $gte: startOfDay, $lte: endOfDay },
      });

      if (result.deletedCount === 0) {
        return res
          .status(404)
          .json({ success: false, message: 'No closure found for this date.' });
      }

      res
        .status(200)
        .json({ success: true, message: 'Day has been re-opened.' });
    } catch (error) {
      console.error('Error deleting closure:', error);
      res.status(500).json({ success: false, message: 'Server error.' });
    }
  }
);

// Admin: Create a new user manually
app.post(
  '/api/admin/users',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const { firstName, lastName, phoneNumber, role } = req.body;
      if (!firstName || !lastName || !phoneNumber) {
        return res.status(400).json({
          success: false,
          message: 'First name, last name, and phone number are required.',
        });
      }

      const existingUser = await User.findOne({ phoneNumber });
      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: 'A user with this phone number already exists.',
        });
      }

      const newUser = new User({
        firstName,
        lastName,
        phoneNumber,
        role: role || 'client',
        termsAccepted: true, // Assuming admin-created users accept terms by default
      });

      await newUser.save();
      res.status(201).json({
        success: true,
        message: 'User created successfully by admin!',
        data: newUser,
      });
    } catch (error) {
      console.error('Error creating user by admin:', error);
      res.status(500).json({ success: false, message: 'Server error.' });
    }
  }
);

// Admin: Get full details for a single user (including their appointments)
app.get(
  '/api/admin/users/:id',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const user = await User.findById(req.params.id).lean(); // .lean() for a plain JS object
      if (!user) {
        return res
          .status(404)
          .json({ success: false, message: 'User not found.' });
      }

      const appointments = await Appointment.find({ user: req.params.id })
        .populate('service', 'name')
        .populate('barber', 'name')
        .sort({ startTime: -1 });

      res.status(200).json({ success: true, data: { user, appointments } });
    } catch (error) {
      console.error('Error fetching user details:', error);
      res.status(500).json({ success: false, message: 'Server error.' });
    }
  }
);

// Admin: Update a user's details
app.put(
  '/api/admin/users/:id',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const { firstName, lastName, phoneNumber, cancellationCount } = req.body;
      const user = await User.findByIdAndUpdate(
        req.params.id,
        { firstName, lastName, phoneNumber, cancellationCount },
        { new: true, runValidators: true }
      );

      if (!user) {
        return res
          .status(404)
          .json({ success: false, message: 'User not found.' });
      }
      res.status(200).json({
        success: true,
        message: 'User updated successfully!',
        data: user,
      });
    } catch (error) {
      console.error('Error updating user:', error);
      res.status(500).json({ success: false, message: 'Server error.' });
    }
  }
);

// Admin: Block or unblock a user
app.put(
  '/api/admin/users/:id/block',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const { block, untilDate } = req.body;

      const user = await User.findById(req.params.id);
      if (!user) {
        return res
          .status(404)
          .json({ success: false, message: 'User not found.' });
      }

      if (block) {
        if (!untilDate) {
          return res.status(400).json({
            success: false,
            message: 'An end date for the block is required.',
          });
        }
        user.isBlocked = true;
        user.blockedUntil = new Date(untilDate);
      } else {
        user.isBlocked = false;
        user.blockedUntil = null;
      }

      await user.save();

      res.status(200).json({
        success: true,
        message: user.isBlocked
          ? 'User has been blocked.'
          : 'User has been unblocked.',
        data: user,
      });
    } catch (error) {
      console.error('Error updating user block status:', error);
      res.status(500).json({ success: false, message: 'Server error.' });
    }
  }
);

// Admin: Get all waiting lists (can be filtered by date)
app.get(
  '/api/admin/waiting-lists',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const { date } = req.query;
      let query = { users: { $ne: [] } };
      if (date) {
        const searchDate = new Date(date);
        const startOfDay = new Date(
          Date.UTC(
            searchDate.getUTCFullYear(),
            searchDate.getUTCMonth(),
            searchDate.getUTCDate()
          )
        );
        const endOfDay = new Date(startOfDay);
        endOfDay.setUTCDate(endOfDay.getUTCDate() + 1);
        query.date = { $gte: startOfDay, $lt: endOfDay };
      }

      const lists = await WaitingList.find(query)
        .populate('users', 'firstName lastName phoneNumber isBlocked')
        .populate('barber', 'name')
        .populate('service', 'name')
        .sort({ date: -1 });

      res.status(200).json({ success: true, data: lists });
    } catch (error) {
      console.error('Error fetching waiting lists for admin:', error);
      res.status(500).json({ success: false, message: 'Server error.' });
    }
  }
);

//====================================================================

app.put(
  '/api/barbers/me/profile-image',
  [authMiddleware, barberProfileMiddleware, upload.single('profileImage')],
  async (req, res) => {
    try {
      if (!req.file) {
        return res
          .status(400)
          .json({ success: false, message: 'לא נבחרה תמונה.' });
      }
      const imageUrl = `https://ui-avatars.com/api/?name=${req.barber.name.replace(
        ' ',
        '+'
      )}&size=200`;

      req.barber.profileImageUrl = imageUrl;
      await req.barber.save();

      res.status(200).json({
        success: true,
        message: 'תמונת הפרופיל עודכנה.',
        data: req.barber,
      });
    } catch (error) {
      console.error('Error updating profile image:', error);
      res.status(500).json({ success: false, message: 'Server error.' });
    }
  }
);

// Endpoint for a user to join a waiting list
app.post('/api/waiting-list/join', authMiddleware, async (req, res) => {
  try {
    const { type, date, barberId, serviceId } = req.body;
    const userId = req.user.id;

    if (
      !type ||
      !date ||
      (type === 'day' && !barberId) ||
      (type === 'service' && !serviceId)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Missing required information for waiting list.',
      });
    }

    const searchDate = new Date(date);
    const startOfDay = new Date(
      Date.UTC(
        searchDate.getUTCFullYear(),
        searchDate.getUTCMonth(),
        searchDate.getUTCDate()
      )
    );

    let findQuery = { type, date: startOfDay };
    if (type === 'day') {
      findQuery.barber = barberId;
    } else {
      // type === 'service'
      findQuery.service = serviceId;
    }

    // Find the waiting list or create a new one
    let waitingList = await WaitingList.findOne(findQuery);

    if (waitingList) {
      // Add user to the list if they are not already on it
      if (!waitingList.users.includes(userId)) {
        waitingList.users.push(userId);
        await waitingList.save();
      }
    } else {
      // Create a new waiting list document
      const newListData = {
        type,
        date: startOfDay,
        users: [userId],
      };
      if (type === 'day') newListData.barber = barberId;
      if (type === 'service') newListData.service = serviceId;

      waitingList = new WaitingList(newListData);
      await waitingList.save();
    }

    res.status(200).json({
      success: true,
      message: 'You have been added to the waiting list.',
    });
  } catch (error) {
    console.error('Error joining waiting list:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// Barber: Get waiting lists relevant to the logged-in barber
app.get('/api/barbers/me/waiting-lists', [authMiddleware], async (req, res) => {
  try {
    // Find the barber profile linked to the logged-in user
    const barberProfile = await Barber.findOne({ userAccount: req.user.id });
    if (!barberProfile) {
      return res.status(404).json({
        success: false,
        message: 'Barber profile not found for this user.',
      });
    }

    const barberId = barberProfile._id;

    // Find waiting lists for this barber's specific days, or for services in general on any day
    const lists = await WaitingList.find({
      $or: [
        { type: 'day', barber: barberId },
        { type: 'service' }, // A barber might be interested in any service request
      ],
    })
      .populate('users', 'firstName lastName phoneNumber')
      .populate('service', 'name')
      .sort({ date: -1 });

    res.status(200).json({ success: true, data: lists });
  } catch (error) {
    console.error('Error fetching waiting lists for barber:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// Admin: Get all messages from barbers
app.get(
  '/api/admin/messages',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const messages = await Message.find({})
        .populate('from_barber', 'name')
        .sort({ createdAt: -1 });

      res.status(200).json({ success: true, data: messages });
    } catch (error) {
      console.error('Error fetching messages for admin:', error);
      res.status(500).json({ success: false, message: 'Server error.' });
    }
  }
);

// Admin: Update ANY barber's gallery
app.put(
  '/api/admin/barbers/:id/gallery',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const { gallery, preferredImage } = req.body;
      const barber = await Barber.findById(req.params.id);

      if (!barber) {
        return res
          .status(404)
          .json({ success: false, message: 'Barber not found.' });
      }

      if (gallery) barber.gallery = gallery;
      if (preferredImage) barber.preferredImage = preferredImage;

      await barber.save();
      res.status(200).json({
        success: true,
        message: 'Gallery updated successfully by admin.',
        data: barber,
      });
    } catch (error) {
      console.error('Error updating barber gallery by admin:', error);
      res.status(500).json({ success: false, message: 'Server error.' });
    }
  }
);

// Admin: Get ALL barbers (including inactive ones)
app.get(
  '/api/admin/barbers',
  [authMiddleware, adminMiddleware],
  async (req, res) => {
    try {
      const barbers = await Barber.find({}).populate(
        'userAccount',
        'firstName lastName phoneNumber'
      );
      res.status(200).json({
        success: true,
        count: barbers.length,
        data: barbers,
      });
    } catch (error) {
      console.error('Error fetching all barbers for admin:', error);
      res.status(500).json({
        success: false,
        message: 'Server error while fetching barbers.',
      });
    }
  }
);

//////////////////////////////////////////

//=================================================================

// Barber: Get their own appointments (today and future)
app.get(
  '/api/barbers/me/appointments',
  [authMiddleware, barberProfileMiddleware],
  async (req, res) => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const appointments = await Appointment.find({
        barber: req.barber._id,
        startTime: { $gte: today },
      })
        .populate('user', 'firstName lastName phoneNumber')
        .populate('service', 'name')
        .sort({ startTime: 1 });

      res.status(200).json({ success: true, data: appointments });
    } catch (error) {
      console.error('Error fetching appointments for barber:', error);
      res.status(500).json({ success: false, message: 'Server error.' });
    }
  }
);

// Barber: Get their own profile details
app.get(
  '/api/barbers/me',
  [authMiddleware, barberProfileMiddleware],
  (req, res) => {
    // The barberProfileMiddleware already found the barber profile and attached it as req.barber
    res.status(200).json({ success: true, data: req.barber });
  }
);
//=================================================================

// PUT: Remove a user from a specific waiting list (for Admins and Barbers)
app.put(
  '/api/waiting-list/:listId/users/:userId',
  authMiddleware,
  async (req, res) => {
    try {
      const { listId, userId } = req.params;
      const loggedInUser = await User.findById(req.user.id);

      if (loggedInUser.role !== 'admin' && loggedInUser.role !== 'barber') {
        return res
          .status(403)
          .json({ success: false, message: 'Forbidden: Access denied.' });
      }

      const waitingList = await WaitingList.findById(listId);
      if (!waitingList) {
        return res
          .status(404)
          .json({ success: false, message: 'Waiting list not found.' });
      }

      waitingList.users.pull(userId);
      await waitingList.save();

      res.status(200).json({
        success: true,
        message: 'User removed from waiting list successfully.',
      });
    } catch (error) {
      console.error('Error removing user from waiting list:', error);
      res.status(500).json({ success: false, message: 'Server error.' });
    }
  }
);

// Endpoint to find the next 5 available slots for a given service across all barbers
app.get('/api/appointments/next-available', async (req, res) => {
  try {
    const allBarbers = await Barber.find({ isActive: true }).populate({
      path: 'services',
      match: { isActive: true },
    });

    const now = new Date();
    const allAppointments = await Appointment.find({
      status: 'scheduled',
      startTime: { $gte: now },
    }).lean();

    const allClosures = await Closure.find({ date: { $gte: now } }).lean();
    const closureDates = new Set(
      allClosures.map((c) => new Date(c.date).toISOString().split('T')[0])
    );

    let availableSlots = [];
    const searchLimitDays = 14;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < searchLimitDays; i++) {
      const currentDate = new Date(today);
      currentDate.setDate(currentDate.getDate() + i);
      const dayOfWeek = currentDate.getDay();
      const dateString = currentDate.toISOString().split('T')[0];

      if (closureDates.has(dateString)) continue;

      for (const barber of allBarbers) {
        const dayWorkingHours = barber.workingHours.find(
          (wh) => wh.dayOfWeek === dayOfWeek
        );
        if (!dayWorkingHours || !dayWorkingHours.isWorking) continue;

        for (const service of barber.services) {
          const serviceDuration = service.durationInMinutes;
          const slotInterval = barber.slotInterval;

          const workStart = new Date(
            `${dateString}T${dayWorkingHours.startTime}`
          );
          const workEnd = new Date(`${dateString}T${dayWorkingHours.endTime}`);

          let slotter = new Date(workStart);

          while (slotter < workEnd) {
            const slotStartTime = new Date(slotter);

            if (slotStartTime >= new Date()) {
              const slotEndTime = new Date(
                slotStartTime.getTime() + serviceDuration * 60000
              );

              if (slotEndTime <= workEnd) {
                const isSlotTaken = allAppointments.some(
                  (app) =>
                    app.barber.equals(barber._id) &&
                    slotStartTime < new Date(app.endTime) &&
                    slotEndTime > new Date(app.startTime)
                );

                if (!isSlotTaken) {
                  availableSlots.push({
                    startTime: slotStartTime,
                    barber: { _id: barber._id, name: barber.name },
                    service: { _id: service._id, name: service.name },
                  });

                  if (availableSlots.length >= 20) break;
                }
              }
            }
            slotter.setMinutes(slotter.getMinutes() + slotInterval);
          }
        }
        if (availableSlots.length >= 20) break;
      }
      if (availableSlots.length >= 20) break;
    }

    availableSlots.sort(
      (a, b) => new Date(a.startTime) - new Date(b.startTime)
    );
    return res
      .status(200)
      .json({ success: true, data: availableSlots.slice(0, 5) });
  } catch (error) {
    console.error('Error fetching next available appointments:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// Endpoint to get the logged-in user's PAST appointments (up to a month ago)
app.get(
  '/api/appointments/my-appointments/past',
  authMiddleware,
  async (req, res) => {
    try {
      const userId = req.user.id;
      const oneMonthAgo = subMonths(new Date(), 1);

      const appointments = await Appointment.find({
        user: userId,
        startTime: { $lt: new Date(), $gte: oneMonthAgo },
      })
        .populate('service', 'name')
        .populate('barber', 'name')
        .sort({ startTime: -1 });

      res.status(200).json({
        success: true,
        count: appointments.length,
        data: appointments,
      });
    } catch (error) {
      console.error('Error fetching user past appointments:', error);
      res.status(500).json({
        success: false,
        message: 'Server error while fetching past appointments.',
      });
    }
  }
);

// Barber: Update their own gallery
app.put(
  '/api/barbers/me/gallery',
  [authMiddleware, barberProfileMiddleware],
  async (req, res) => {
    try {
      const { gallery, preferredImage } = req.body;

      if (gallery) req.barber.gallery = gallery;
      if (preferredImage) req.barber.preferredImage = preferredImage;

      await req.barber.save();
      res.status(200).json({
        success: true,
        message: 'Gallery updated successfully.',
        data: req.barber,
      });
    } catch (error) {
      console.error('Error updating barber gallery:', error);
      res.status(500).json({ success: false, message: 'Server error.' });
    }
  }
);

// Barber: Send a message to the admin
app.post(
  '/api/barbers/me/message',
  [authMiddleware, barberProfileMiddleware],
  async (req, res) => {
    try {
      const { message } = req.body;
      if (!message) {
        return res
          .status(400)
          .json({ success: false, message: 'Message content is required.' });
      }

      const newMessage = new Message({
        from_barber: req.barber._id,
        message: message,
      });

      await newMessage.save();
      res
        .status(201)
        .json({ success: true, message: 'Message sent to admin.' });
    } catch (error) {
      console.error('Error sending message from barber:', error);
      res.status(500).json({ success: false, message: 'Server error.' });
    }
  }
);

// Barber: Upload a single image for their gallery
app.post(
  '/api/barbers/me/gallery/upload',
  [authMiddleware, barberProfileMiddleware, upload.single('galleryImage')],
  async (req, res) => {
    try {
      if (!req.file) {
        return res
          .status(400)
          .json({ success: false, message: 'לא נבחרה תמונה.' });
      }

      const placeholderUrl = `https://picsum.photos/400/400?random=${Date.now()}`;

      console.log(
        `Image received: ${req.file.originalname}, returning placeholder URL.`
      );

      res.status(200).json({
        success: true,
        message: 'התמונה הועלתה בהצלחה (דמה).',
        data: { imageUrl: placeholderUrl },
      });
    } catch (error) {
      console.error('Error uploading gallery image:', error);
      res
        .status(500)
        .json({ success: false, message: 'Server error during upload.' });
    }
  }
);

// Public: Get a specific barber's profile (including gallery)
app.get('/api/barbers/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid Barber ID format.' });
    }

    const barber = await Barber.findById(req.params.id);

    if (!barber) {
      return res
        .status(404)
        .json({ success: false, message: 'Barber not found.' });
    }

    res.status(200).json({ success: true, data: barber });
  } catch (error) {
    console.error('Error fetching barber profile by ID:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// Public: Get a specific setting by its key
app.get('/api/settings/:key', async (req, res) => {
  try {
    const setting = await Setting.findOne({ key: req.params.key });
    if (!setting) {
      // If setting doesn't exist, return a default or empty value
      return res
        .status(200)
        .json({ success: true, data: { key: req.params.key, value: '' } });
    }
    res.status(200).json({ success: true, data: setting });
  } catch (error) {
    console.error(`Error fetching setting for key: ${req.params.key}`, error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// Public: Get featured images for home screen
app.get('/api/home/featured-images', async (req, res) => {
  try {
    // Find barbers that have a preferred image set
    const barbers = await Barber.find({ preferredImage: { $ne: '' } }).select(
      'name preferredImage'
    );

    res.status(200).json({ success: true, data: barbers });
  } catch (error) {
    console.error('Error fetching featured images:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// Endpoint to get all services provided by a SPECIFIC barber
app.get('/api/barbers/:id/services', async (req, res) => {
  try {
    const barber = await Barber.findById(req.params.id).populate({
      path: 'services',
      match: { isActive: true },
    });
    if (!barber) {
      return res
        .status(404)
        .json({ success: false, message: 'Barber not found.' });
    }

    res.status(200).json({ success: true, data: barber.services });
  } catch (error) {
    console.error('Error fetching services for barber:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// Endpoint to get the logged-in user's appointments (Protected)
app.get(
  '/api/appointments/my-appointments',
  authMiddleware,
  async (req, res) => {
    try {
      const userId = req.user.id;
      const appointments = await Appointment.find({
        user: userId,
        startTime: { $gte: new Date() },
        status: 'scheduled',
      })
        .populate('service', 'name durationInMinutes')
        .populate({
          path: 'barber',
          select: 'name userAccount',
          populate: {
            path: 'userAccount',
            select: 'phoneNumber',
          },
        })
        .sort({ startTime: 1 });

      res.status(200).json({
        success: true,
        count: appointments.length,
        data: appointments,
      });
    } catch (error) {
      console.error('Error fetching user appointments:', error);
      res.status(500).json({
        success: false,
        message: 'Server error while fetching appointments.',
      });
    }
  }
);

// Endpoint for a user to cancel their own appointment (Protected)
app.put('/api/appointments/:id/cancel', authMiddleware, async (req, res) => {
  try {
    const { id: appointmentId } = req.params;
    const userId = req.user.id;

    const appointment = await Appointment.findById(appointmentId);

    if (!appointment) {
      return res
        .status(404)
        .json({ success: false, message: 'התור המבוקש לא נמצא.' });
    }
    if (appointment.user.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'אין לך הרשאה לבטל את התור הזה.',
      });
    }
    if (appointment.status !== 'scheduled') {
      return res.status(400).json({
        success: false,
        message: 'לא ניתן לבטל תור זה (יתכן שכבר בוטל או הסתיים).',
      });
    }

    const twoHoursInMillis = 7200000;
    if (new Date(appointment.startTime) - new Date() < twoHoursInMillis) {
      return res.status(400).json({
        success: false,
        message:
          'לא ניתן לבטל תור פחות משעתיים לפני מועדו. אנא צור קשר ישירות עם המספרה.',
      });
    }
    const tenMinutesInMillis = 600000;
    const shouldIncrementCounter =
      new Date() - new Date(appointment.createdAt) > tenMinutesInMillis;

    if (shouldIncrementCounter) {
      await User.findByIdAndUpdate(userId, { $inc: { cancellationCount: 1 } });
    }
    appointment.status = 'cancelled_by_user';
    await appointment.save();

    res.status(200).json({ success: true, message: 'התור בוטל בהצלחה.' });
  } catch (error) {
    console.error('Error cancelling appointment:', error);
    res.status(500).json({
      success: false,
      message: 'אירעה שגיאת שרת בעת ביטול התור.',
    });
  }
});

// Endpoint to Create a new Appointment (Protected & checks for blocked users)
app.post('/api/appointments', authMiddleware, async (req, res) => {
  try {
    const { serviceId, startTime, barberId } = req.body;
    const userId = req.user.id;

    const user = await User.findById(userId);
    if (user.isBlocked && new Date() < new Date(user.blockedUntil)) {
      return res.status(403).json({
        success: false,
        message: `Your account is blocked from booking appointments until ${new Date(
          user.blockedUntil
        ).toLocaleDateString('he-IL')}.`,
      });
    }

    if (!serviceId || !startTime || !barberId) {
      return res.status(400).json({
        success: false,
        message: 'Service ID and start time, and barber ID are required.',
      });
    }

    const service = await Service.findById(serviceId);
    if (!service) {
      return res
        .status(404)
        .json({ success: false, message: 'Service not found.' });
    }

    const startTimeDate = new Date(startTime);
    const endTime = new Date(
      startTimeDate.getTime() + service.durationInMinutes * 60000
    );
    const conflictingAppointment = await Appointment.findOne({
      barber: barberId,
      status: 'scheduled',
      startTime: { $lt: endTime },
      endTime: { $gt: startTimeDate },
    });
    if (conflictingAppointment) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is no longer available.',
      });
    }

    const newAppointment = new Appointment({
      user: userId,
      service: serviceId,
      barber: barberId,
      startTime: startTimeDate,
      endTime: endTime,
    });

    await newAppointment.save();

    try {
      const user = await User.findById(userId);
      if (user && user.phoneNumber) {
        const formattedDate = startTimeDate.toLocaleDateString('he-IL', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        });
        const formattedTime = startTimeDate.toLocaleTimeString('he-IL', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        });

        const messageBody = `שלום ${user.firstName}, תורך למספרה נקבע בהצלחה ליום ${formattedDate} בשעה ${formattedTime}.`;
        const formattedPhoneNumber = `+972${user.phoneNumber.substring(1)}`;

        await sendSms(formattedPhoneNumber, messageBody);
      }
    } catch (smsError) {
      console.error('SMS sending failed after booking:', smsError);
    }

    res.status(201).json({
      success: true,
      message: 'Appointment booked successfully!',
      data: newAppointment,
    });
  } catch (error) {
    console.error('Error booking appointment:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while booking appointment.',
    });
  }
});

// Endpoint to get all barbers
app.get('/api/barbers', async (req, res) => {
  try {
    const barbers = await Barber.find({ isActive: true }).populate(
      'userAccount',
      'phoneNumber'
    );
    res.status(200).json({
      success: true,
      count: barbers.length,
      data: barbers,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error while fetching barbers.',
    });
  }
});

// Endpoint to get available days in the month
app.get('/api/availability/monthly', async (req, res) => {
  const { year, month, serviceId, barberId } = req.query;

  if (!year || !month || !serviceId || !barberId) {
    return res.status(400).json({
      success: false,
      message: 'Year, month, and serviceId and barberId are required.',
    });
  }

  try {
    const [barber, service] = await Promise.all([
      Barber.findById(barberId),
      Service.findById(serviceId),
    ]);

    if (!barber) {
      return res
        .status(404)
        .json({ success: false, message: 'Barber not found.' });
    }

    if (!service) {
      return res
        .status(404)
        .json({ success: false, message: 'Service not found.' });
    }
    const serviceDuration = service.durationInMinutes;
    const slotInterval = barber.slotInterval;

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);

    const existingAppointments = await Appointment.find({
      barber: barberId,
      startTime: { $gte: startDate, $lte: endDate },
    });

    const availabilityByDay = {};
    for (
      let d = new Date(startDate);
      d <= endDate;
      d.setDate(d.getDate() + 1)
    ) {
      const currentDate = new Date(d);
      const dayOfWeek = currentDate.getDay();
      const dayWorkingHours = barber.workingHours.find(
        (wh) => wh.dayOfWeek === dayOfWeek
      );

      const dateString = currentDate.toISOString().split('T')[0];
      availabilityByDay[dateString] = { hasSlots: false };

      if (!dayWorkingHours || !dayWorkingHours.isWorking) continue;

      const workStartHour = parseInt(dayWorkingHours.startTime.split(':')[0]);
      const workStartMinute = parseInt(dayWorkingHours.startTime.split(':')[1]);
      const workEndHour = parseInt(dayWorkingHours.endTime.split(':')[0]);
      const workEndMinute = parseInt(dayWorkingHours.endTime.split(':')[1]);

      const slotter = new Date(currentDate);
      slotter.setHours(workStartHour, workStartMinute, 0, 0);

      while (
        slotter.getHours() < workEndHour ||
        (slotter.getHours() === workEndHour &&
          slotter.getMinutes() < workEndMinute)
      ) {
        const slotStartTime = new Date(slotter);
        if (slotStartTime < new Date()) {
          slotter.setMinutes(slotter.getMinutes() + slotInterval);
          continue;
        }

        const slotEndTime = new Date(
          slotStartTime.getTime() + serviceDuration * 60000
        );

        const isOutsideWorkingHours =
          slotEndTime.getHours() > workEndHour ||
          (slotEndTime.getHours() === workEndHour &&
            slotEndTime.getMinutes() > workEndMinute);
        if (isOutsideWorkingHours) break;

        const isSlotTaken = existingAppointments.some(
          (existingApp) =>
            slotStartTime < existingApp.endTime &&
            slotEndTime > existingApp.startTime
        );

        if (!isSlotTaken) {
          availabilityByDay[dateString].hasSlots = true;
          break;
        }
        slotter.setMinutes(slotter.getMinutes() + slotInterval);
      }
    }
    res.status(200).json({
      success: true,
      data: {
        availability: availabilityByDay,
        bookingAdvanceDays: barber.bookingAdvanceDays,
      },
    });
  } catch (error) {
    console.error('Error fetching monthly availability:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching monthly availability.',
    });
  }
});

// Endpoint to get available time slots
app.get('/api/availability', async (req, res) => {
  const { date, serviceId, barberId } = req.query;

  if (!date || !serviceId || !barberId) {
    return res.status(400).json({
      success: false,
      message: 'Date, serviceId, and barberId are required.',
    });
  }

  try {
    // Create UTC boundaries for the query to match how MongoDB stores dates
    const requestedDateUTC = new Date(date + 'T00:00:00.000Z');
    const startOfDay = requestedDateUTC;
    const endOfDay = new Date(startOfDay);
    endOfDay.setUTCDate(endOfDay.getUTCDate() + 1);

    const isClosed = await Closure.findOne({
      date: { $gte: startOfDay, $lt: endOfDay },
    });
    if (isClosed) {
      return res.status(200).json({ success: true, data: [] });
    }

    const [barber, service] = await Promise.all([
      Barber.findById(barberId),
      Service.findById(serviceId),
    ]);

    if (!barber) {
      return res
        .status(404)
        .json({ success: false, message: 'Barber not found.' });
    }
    if (!service) {
      return res
        .status(404)
        .json({ success: false, message: 'Service not found.' });
    }

    const selectedDateObj = new Date(date + 'T00:00:00.000Z');
    const dayOfWeek = selectedDateObj.getUTCDay();
    const dayWorkingHours = barber.workingHours.find(
      (wh) => wh.dayOfWeek === dayOfWeek
    );

    if (!dayWorkingHours || !dayWorkingHours.isWorking) {
      return res.status(200).json({ success: true, data: [] });
    }

    const existingAppointments = await Appointment.find({
      barber: barberId,
      status: 'scheduled',
      startTime: { $gte: startOfDay, $lt: endOfDay },
    });

    const availableSlots = [];
    const workStartHour = parseInt(dayWorkingHours.startTime.split(':')[0]);
    const workStartMinute = parseInt(dayWorkingHours.startTime.split(':')[1]);
    const workEndHour = parseInt(dayWorkingHours.endTime.split(':')[0]);
    const workEndMinute = parseInt(dayWorkingHours.endTime.split(':')[1]);
    const serviceDuration = service.durationInMinutes;
    const slotInterval = barber.slotInterval;

    // Create slotter in UTC
    const slotter = new Date(
      Date.UTC(
        selectedDateObj.getUTCFullYear(),
        selectedDateObj.getUTCMonth(),
        selectedDateObj.getUTCDate(),
        workStartHour,
        workStartMinute
      )
    );

    // Create endBoundary in UTC
    const endBoundary = new Date(
      Date.UTC(
        selectedDateObj.getUTCFullYear(),
        selectedDateObj.getUTCMonth(),
        selectedDateObj.getUTCDate(),
        workEndHour,
        workEndMinute
      )
    );

    const now = new Date();

    while (slotter < endBoundary) {
      const slotStartTime = new Date(slotter);

      if (slotStartTime >= now) {
        const slotEndTime = new Date(
          slotStartTime.getTime() + serviceDuration * 60000
        );

        if (slotEndTime <= endBoundary) {
          const isSlotTaken = existingAppointments.some(
            (existingApp) =>
              slotStartTime < existingApp.endTime &&
              slotEndTime > existingApp.startTime
          );

          if (!isSlotTaken) {
            availableSlots.push(slotStartTime);
          }
        }
      }
      slotter.setUTCMinutes(slotter.getUTCMinutes() + slotInterval);
    }

    // Format the output based on the desired timezone (e.g., 'he-IL' for Israel)
    const formattedSlots = availableSlots.map((slot) =>
      slot.toLocaleTimeString('he-IL', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: 'Asia/Jerusalem', // Specify the barbershop's timezone
      })
    );

    res.status(200).json({ success: true, data: formattedSlots });
  } catch (error) {
    console.error('Error fetching availability:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching availability.',
    });
  }
});

// PUT: Update the logged-in user's own details
app.put('/api/users/me', authMiddleware, async (req, res) => {
  try {
    const { firstName, lastName } = req.body;
    const userId = req.user.id; // Get user ID from the token

    if (!firstName || !lastName) {
      return res.status(400).json({
        success: false,
        message: 'First name and last name are required.',
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { firstName, lastName },
      { new: true, runValidators: true }
    ).select('firstName lastName');

    if (!updatedUser) {
      return res
        .status(404)
        .json({ success: false, message: 'User not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully!',
      data: updatedUser,
    });
  } catch (error) {
    console.error('Error updating user profile:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// Endpoint for all actice services
app.get('/api/services', async (req, res) => {
  try {
    const services = await Service.find({ isActive: true });
    res
      .status(200)
      .json({ success: true, count: services.length, data: services });
  } catch (error) {
    console.error('Error fetching services:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching services.',
    });
  }
});

// Endpoint for Requesting OTP
app.post('/api/auth/request-otp', async (req, res) => {
  const { phoneNumber } = req.body;

  // Set to true for development (log OTP), false for production (send SMS) --
  const isDevelopment = true;

  if (!phoneNumber) {
    return res
      .status(400)
      .json({ success: false, message: 'Phone number is required.' });
  }

  if (!isValidIsraeliPhoneNumber(phoneNumber)) {
    return res.status(400).json({
      success: false,
      message:
        'Invalid phone number format. Please use a 10 digit number starting with 05.',
    });
  }

  const otp = generateOtp();
  const expirationTime = Date.now() + 10 * 60 * 1000;
  otpStore[phoneNumber] = { code: otp, expiresAt: expirationTime };

  if (isDevelopment) {
    console.log(`\n\n======================================`);
    console.log(`=== OTP for ${phoneNumber} is: ${otp} ===`);
    console.log(`======================================\n\n`);

    // Send a success response immediately
    res.json({
      success: true,
      message: `OTP generated for ${phoneNumber}. Check server logs.`,
    });
  } else {
    // PRODUCTION MODE: Send real SMS ---
    const messageBody = `Your verification code for My_Barbershop is: ${otp}`;
    const formattedPhoneNumber = `+972${phoneNumber.substring(1)}`;
    const smsResult = await sendSms(formattedPhoneNumber, messageBody);

    if (smsResult.success) {
      res.json({
        success: true,
        message: `OTP sent to ${formattedPhoneNumber}. Please verify.`,
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send OTP.',
        error: smsResult.error,
      });
    }
  }
});

// Endpoint for Verifying OTP (POST /api/auth/verify-otp)
app.post('/api/auth/verify-otp', async (req, res) => {
  const { phoneNumber, otpCode, firstName, lastName, termsAccepted, context } =
    req.body;

  if (!phoneNumber || !otpCode) {
    return res.status(400).json({
      success: false,
      message: 'Phone number and OTP code are required.',
    });
  }
  if (!isValidIsraeliPhoneNumber(phoneNumber)) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid phone number format.' });
  }
  if (!/^\d{4}$/.test(otpCode)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid OTP format. Most be 4 digits.',
    });
  }

  console.log(
    `Received OTP verification request for ${phoneNumber} with OTP: ${otpCode}`
  );

  const storedOtpData = otpStore[phoneNumber];
  if (
    !storedOtpData ||
    Date.now() > storedOtpData.expiresAt ||
    otpCode !== storedOtpData.code
  ) {
    if (storedOtpData) delete otpStore[phoneNumber];
    return res.status(400).json({
      success: false,
      message: 'Invalid or expired OTP.',
    });
  }

  delete otpStore[phoneNumber];
  console.log(`OTP ${otpCode} for ${phoneNumber} verified successfully.`);

  try {
    let user = await User.findOne({ phoneNumber });
    let isNewUser = false;

    if (context === 'signUpVerification') {
      if (user) {
        return res.status(409).json({
          success: false,
          message: 'User with this phone number already exists.',
        });
      }
      if (!firstName || !lastName || !termsAccepted) {
        return res
          .status(400)
          .json({ success: false, message: 'Missing details for sign up.' });
      }

      user = new User({
        firstName,
        lastName,
        phoneNumber,
        termsAccepted,
      });
      await user.save();
      isNewUser = true;
      console.log(`New user created: ${user._id}`);
    } else {
      if (!user) {
        return res
          .status(404)
          .json({ success: false, message: 'User not found. please sign up.' });
      }
      console.log(`User found (login): ${user._id}`);
    }

    // create token jwt
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      success: true,
      message: 'Authentication successful!',
      token: token,
      isNewUser: isNewUser,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        phoneNumber: user.phoneNumber,
        role: user.role,
        isPrimaryAdmin: user.isPrimaryAdmin,
      },
    });
  } catch (error) {
    console.error('Error during user lookup/creation:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during authentication process.',
    });
  }
});

// Endpoint for Login (finds user and returns token)
// app.post('/api/auth/login', async (req, res) => {
//   const { phoneNumber } = req.body;

//   if (!phoneNumber) {
//     return res
//       .status(400)
//       .json({ success: false, message: 'Phone number is required.' });
//   }

//   try {
//     const user = await User.findOne({ phoneNumber });

//     if (!user) {
//       return res
//         .status(404)
//         .json({ success: false, message: 'User not found. Please sign up.' });
//     }

//     // User exists create a JWT for them
//     const token = jwt.sign(
//       { id: user._id, role: user.role, phoneNumber: user.phoneNumber },
//       process.env.JWT_SECRET,
//       { expiresIn: '1d' }
//     );

//     res.status(200).json({
//       success: true,
//       message: 'Login successful!',
//       token: token,
//       user: {
//         id: user._id,
//         firstName: user.firstName,
//         lastName: user.lastName,
//         phoneNumber: user.phoneNumber,
//         role: user.role,
//       },
//     });
//   } catch (error) {
//     console.error('Error during login:', error);
//     res
//       .status(500)
//       .json({ success: false, message: 'Server error during login.' });
//   }
// });

// Default Route for Root Path (Optional)

app.get('/', (req, res) => {
  res.send('Welcome to My_Barbershop API');
});

// Setting a scheduled task to run every 15 minutes
cron.schedule('*/15 * * * *', async () => {
  console.log('Running a check for upcoming appointment reminders...');

  const now = new Date();
  const reminderWindowStart = new Date(now.getTime() + 105 * 60 * 1000);
  const reminderWindowEnd = new Date(now.getTime() + 120 * 60 * 1000);

  try {
    const appointmentsToSendReminder = await Appointment.find({
      startTime: { $gte: reminderWindowStart, $lt: reminderWindowEnd },
      status: 'scheduled',
      reminderSent: false,
    }).populate('user', 'firstName phoneNumber');

    if (appointmentsToSendReminder.length > 0) {
      console.log(
        `Found ${appointmentsToSendReminder.length} appointments to remind.`
      );
    }

    for (const appointment of appointmentsToSendReminder) {
      if (appointment.user && appointment.user.phoneNumber) {
        const user = appointment.user;
        const appointmentTime = new Date(
          appointment.startTime
        ).toLocaleTimeString('he-IL', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        });

        const messageBody = `היי ${user.firstName}, רק רצינו להזכיר שתורך למספרה היום בשעה ${appointmentTime}. נתראה!`;
        const formattedPhoneNumber = `+972${user.phoneNumber.substring(1)}`;

        await sendSms(formattedPhoneNumber, messageBody);

        appointment.reminderSent = true;
        await appointment.save();

        console.log(
          `Reminder sent to ${user.firstName} for appointment at ${appointmentTime}`
        );
      }
    }
  } catch (error) {
    console.error('Error in cron job for sending reminders:', error);
  }
});

// Scheduled task to clean up old appointments
// This runs at 2:00 AM on the first day of every month.
cron.schedule('0 2 1 * *', async () => {
  console.log('Running monthly cleanup for old appointments...');

  try {
    const twoMonthsAgo = new Date();
    twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - 2);

    const result = await Appointment.deleteMany({
      startTime: { $lt: twoMonthsAgo },
      status: {
        $in: ['completed', 'cancelled_by_user', 'cancelled_by_barber'],
      },
    });

    if (result.deletedCount > 0) {
      console.log(
        `Successfully deleted ${result.deletedCount} old appointments.`
      );
    } else {
      console.log('No old appointments found to delete.');
    }
  } catch (error) {
    console.error('Error during scheduled appointment cleanup:', error);
  }
});

// Start the Server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
