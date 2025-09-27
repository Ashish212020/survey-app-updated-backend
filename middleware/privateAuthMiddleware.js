const jwt = require('jsonwebtoken');
const PrivateUser = require('../models/PrivateUser.js');

// Middleware to protect routes that require a logged-in private user
const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await PrivateUser.findById(decoded.id).select('-password');
      next();
    } catch (error) {
      console.error(error);
      res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    res.status(401).json({ message: 'Not authorized, no token' });
  }
};

// Middleware to grant access only to college-admin role
const admin = (req, res, next) => {
  if (req.user && req.user.role === 'college-admin') {
    next();
  } else {
    res.status(401).json({ message: 'Not authorized as a college admin' });
  }
};

// Ensure all functions are exported
module.exports = { protect, admin };
