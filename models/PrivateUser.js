const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const PrivateUserSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true 
  },
  email: { 
    type: String, 
    required: true, 
    unique: true 
  }, // The official college email
  password: { 
    type: String, 
    required: true 
  },
  collegeId: { 
    type: String, 
    required: true, 
    unique: true 
  }, // College ID is now mandatory
  role: { 
    type: String, 
    enum: ['student', 'college-admin'], 
    required: true 
  },
  // We can add a field to track email verification status later
  // isVerified: { type: Boolean, default: false }, 
}, { timestamps: true });

// Hash password before saving
PrivateUserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Method to check password on login
PrivateUserSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('PrivateUser', PrivateUserSchema);
