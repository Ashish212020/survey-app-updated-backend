const express = require('express');
const router = express.Router();

// Import the controller functions
const {
    createPrivateSurvey,
    getActivePrivateSurveys,
    getPrivateSurveyById,
    castPrivateVote,
    getAdminSurveys,
    deletePrivateSurvey,
    togglePrivateResultsVisibility,
    closePrivateSurvey
} = require('../controllers/privateSurveyController.js');

// Import the security middleware
const { protect, admin } = require('../middleware/privateAuthMiddleware.js');

// === Route Definitions ===

// --- ADMIN ROUTES ---
// NOTE: More specific routes must come before general routes with parameters like :id

// Get all surveys created by the logged-in admin
router.route('/my-surveys').get(protect, admin, getAdminSurveys);

// Create a new private survey
router.route('/').post(protect, admin, createPrivateSurvey);

// Delete a private survey
router.route('/:id').delete(protect, admin, deletePrivateSurvey);

// Toggle results visibility
router.route('/:id/toggle-visibility').put(protect, admin, togglePrivateResultsVisibility);

// Manually close a survey
router.route('/:id/close').put(protect, admin, closePrivateSurvey);


// --- STUDENT ROUTES ---

// Get the list of surveys a student is eligible for
router.route('/active').get(protect, getActivePrivateSurveys);

// Get the details of one specific survey
router.route('/:id').get(protect, getPrivateSurveyById);

// Cast a vote on a survey
router.route('/:id/vote').post(protect, castPrivateVote);


module.exports = router;

