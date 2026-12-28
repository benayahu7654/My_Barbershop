# MyBarbershop App

An Android app for booking and managing barbershop appointments, with a Node.js server and a MongoDB database.

Final project for a Software Engineering Technician diploma (Handesai), Atid College, Be'er Sheva, 2025.

## Features

**Customers**
- Sign up and log in with a one-time code sent to their phone
- Browse services, barbers and photo galleries
- See available times and book an appointment
- View upcoming and past appointments, and cancel
- Join a waiting list

**Barbers**
- Personal dashboard with their appointments
- Manage their photo gallery and profile image
- View their waiting lists
- Send messages to the manager

**Managers**
- Manage barbers, working hours, services and prices
- Book and cancel appointments for customers
- Manage users, roles and blocked users
- Set closures and days off
- View waiting lists and messages

**Automatic tasks**
- Reminder for appointments that start in about two hours
- Monthly cleanup of old appointments

## Tech Stack

| Part | Technologies |
|---|---|
| Mobile app | React Native, Expo, React Navigation, React Native Paper, Axios |
| Server | Node.js, Express, node-cron, Multer |
| Database | MongoDB, Mongoose |
| Authentication | One-time codes, JSON Web Tokens (JWT) |
| SMS | Twilio |

## Project Structure

```
client/            React Native app
  pages/           App screens
  navigation/      Navigation and side menu
  context/         Login state
  config/api.js    Server address
server/
  server.js        REST API, authentication and scheduled tasks
  models/          Mongoose models
```

## Running Locally

You need Node.js, Android Studio with an emulator (or an Android phone), and a MongoDB database.

### Server

```bash
cd server
npm install
```

Create a `server/.env` file:

```
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=a_long_random_string
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_PHONE_NUMBER=your_twilio_number
```

Start the server (default port: 5001):

```bash
npm run dev
```

### App

Set your server address in `client/config/api.js`, then:

```bash
cd client
npm install
npx expo run:android
```

## Login Codes in Development

`isDevelopment` in `server/server.js` is currently set to `true`, so login codes are printed in the server log instead of being sent by SMS. Set it to `false` to send real SMS messages through Twilio.

## Possible Improvements

- Limit the number of login code attempts
- Split `server.js` into separate route files
- Add automated tests

## Author

Benayahu Twito. Built with the help of AI tools (Gemini).
