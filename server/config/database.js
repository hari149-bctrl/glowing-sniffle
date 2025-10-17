const mongoose = require('mongoose');

const userDB = mongoose.createConnection(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
});

const adminDB = mongoose.createConnection(process.env.ADMIN_MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
});

// Handle connection events
userDB.on('connected', () => {
    console.log('✅ User database connected successfully');
});

userDB.on('error', (err) => {
    console.error('❌ User database connection error:', err);
});

adminDB.on('connected', () => {
    console.log('✅ Admin database connected successfully');
});

adminDB.on('error', (err) => {
    console.error('❌ Admin database connection error:', err);
});

module.exports = {
    userDB,
    adminDB
};