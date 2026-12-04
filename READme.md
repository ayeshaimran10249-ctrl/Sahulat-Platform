# Sahulat – Home & Health Services Platform

Sahulat is a full-stack services platform designed to connect customers with trusted service providers. Customers can book home and health services, providers can manage bookings, and administrators can manage the platform.

## Features

- User Authentication & Authorization
- Customer, Provider & Admin Roles
- Service Booking Management
- Provider Dashboard
- Admin Dashboard
- Booking Status Tracking
- Provider Document Upload
- Role-Based Access Control
- Real-Time Updates using Socket.IO

## Tech Stack

**Frontend**
- React
- TypeScript
- Vite
- CSS

**Backend**
- Node.js
- Express.js
- MongoDB Atlas
- Mongoose
- JWT Authentication
- Socket.IO
/////

## Project Structure

```text
Sahulat-platform/
├── client/
│   ├── public/
│   ├── src/
│   └── package.json
│
└── server/
    ├── config/
    ├── controllers/
    ├── models/
    ├── routes/
    └── package.json
```

## Installation

### 1. Clone Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd Sahulat-platform
```

### 2. Frontend Setup

```bash
cd client
npm install
npm run dev
```

### 3. Backend Setup

```bash
cd server
npm install
npm run dev
```

## Environment Variables

Configure a `.env` file inside the server directory:

```env
PORT=5001
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
CLIENT_URL=http://localhost:5173
```

Never upload your actual `.env` file or credentials to GitHub.

## Security

- JWT-based authentication
- Role-based authorization
- Backend validation for sensitive operations
- Protected API routes

## Project Status

Development in progress.

## Author

**Ayesha Imran**

GitHub: https://github.com/ayeshaimran10249-ctrl

