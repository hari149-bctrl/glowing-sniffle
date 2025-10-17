require('dotenv').config();
const { adminDB } = require('../config/database');
const Admin = require('../models/Admin');

const createSuperAdmin = async () => {
    try {
        console.log('Creating super admin user...');

        // Check if super admin already exists
        const existingSuperAdmin = await Admin.findOne({ role: 'super_admin' });
        if (existingSuperAdmin) {
            console.log('Super admin already exists:', existingSuperAdmin.email);
            process.exit(0);
        }

        // Create super admin user
        const superAdmin = new Admin({
            firstName: 'Hari',
            lastName: 'Prasad',
            email: 'superadmin.hari@instabot.com',
            password: 'Alpha@centurai@9550', // CHANGE THIS IN PRODUCTION!
            role: 'super_admin',
            permissions: ['user_management', 'content_management', 'system_settings', 'reports'],
            isActive: true
        });

        await superAdmin.save();
        console.log('✅ Super admin created successfully!');
        console.log('📧 Email: superadmin@instabot.com');
        console.log('🔑 Password: SuperAdmin123!');
        console.log('⚠️  IMPORTANT: Change the password immediately after first login!');
        console.log('👤 Role: super_admin');
        console.log('🎯 Permissions: Full access');

        process.exit(0);
    } catch (error) {
        console.error('❌ Error creating super admin:', error);
        process.exit(1);
    }
};

createSuperAdmin();