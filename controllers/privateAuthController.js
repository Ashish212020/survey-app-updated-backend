const jwt = require('jsonwebtoken');
const PrivateUser = require('../models/PrivateUser.js');
const PrivateSurvey = require('../models/PrivateSurvey.js');

// Helper function to generate a token
const generateToken = (id, name, role, collegeId) => {
    return jwt.sign({ id, name, role, collegeId }, process.env.JWT_SECRET, {
        expiresIn: '30d',
    });
};

// @desc    Register a new private user (student or admin)
// @route   POST /api/portal/auth/register
// @access  Public
const registerUser = async (req, res) => {
    const { name, email, password, collegeId, role } = req.body;

    try {
        // Check 1: Does a user with this email or collegeId already exist?
        const userExists = await PrivateUser.findOne({ $or: [{ email }, { collegeId }] });
        if (userExists) {
            return res.status(400).json({ message: 'User with this email or College ID already exists.' });
        }

        if (role === 'student') {
            // Check 2: Is this student on the pre-approved list of any survey?
            const isPreApproved = await PrivateSurvey.exists({
                'preApprovedVoters.collegeId': collegeId,
                'preApprovedVoters.email': email,
            });

            if (!isPreApproved) {
                return res.status(403).json({ message: 'Your College ID and Email do not match an eligible voter on our list.' });
            }
        }

        // Create the new user in the database
        const user = await PrivateUser.create({
            name,
            email,
            password,
            collegeId,
            role,
        });

        if (user) {
            // --- THIS IS THE CRUCIAL FIX ---
            // If the new user is a student, we now officially add them to the eligible list of all relevant surveys.
            if (user.role === 'student') {
                await PrivateSurvey.updateMany(
                    { 'preApprovedVoters.collegeId': user.collegeId }, // Find all surveys they were pre-approved for
                    { $addToSet: { eligibleVoters: user.collegeId } } // Add their ID to the official voter list
                );
            }

            res.status(201).json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                collegeId: user.collegeId,
                token: generateToken(user._id, user.name, user.role, user.collegeId),
            });
        } else {
            res.status(400).json({ message: 'Invalid user data' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error during registration.' });
    }
};

// @desc    Auth user & get token for the private portal
// @route   POST /api/portal/auth/login
// @access  Public
const loginUser = async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await PrivateUser.findOne({ email });

        if (user && (await user.matchPassword(password))) {
            res.json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                collegeId: user.collegeId,
                token: generateToken(user._id, user.name, user.role, user.collegeId),
            });
        } else {
            res.status(401).json({ message: 'Invalid email or password' });
        }
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: 'Server error during login.' });
    }
};

module.exports = { registerUser, loginUser };

