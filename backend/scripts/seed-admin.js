const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const path = require('path');
const User = require('../src/models/User');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected...');

    const adminEmail = 'admin@refleeto.com';
    const adminPassword = 'admin123';

    // Check if admin or user with this email/phone exists
    let admin = await User.findOne({ 
      $or: [{ email: adminEmail }, { phone: '0000000000' }, { role: 'admin' }] 
    });

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(adminPassword, salt);

    if (admin) {
      console.log(`Updating existing admin account (${admin.email})...`);
      admin.name = 'System Admin';
      admin.email = adminEmail;
      admin.phone = '0000000000';
      admin.role = 'admin';
      admin.passwordHash = passwordHash;
      admin.isApproved = true;
      await admin.save();
      console.log('✅ Admin account updated successfully!');
    } else {
      await User.create({
        name: 'System Admin',
        email: adminEmail,
        phone: '0000000000',
        role: 'admin',
        passwordHash,
        collegeId: 'ADMIN-001',
        isApproved: true
      });
      console.log('✅ Admin user created successfully!');
    }

    console.log(`\n--- Login Credentials ---`);
    console.log(`Email:    ${adminEmail}`);
    console.log(`Password: ${adminPassword}`);
    console.log(`-------------------------\n`);
    
    process.exit(0);
  } catch (error) {
    console.error('Error seeding admin:', error);
    process.exit(1);
  }
};

seedAdmin();
