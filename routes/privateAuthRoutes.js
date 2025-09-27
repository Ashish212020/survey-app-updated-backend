// FILE: server/routes/privateAuthRoutes.js

const express = require('express');
const router = express.Router();
const { registerUser, loginUser } = require('../controllers/privateAuthController.js');

router.post('/register', registerUser);
router.post('/login', loginUser);

module.exports = router;
