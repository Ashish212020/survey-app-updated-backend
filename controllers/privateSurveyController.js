const PrivateSurvey = require('../models/PrivateSurvey.js');

// @desc    Create a new private survey
// @route   POST /api/portal/surveys
// @access  Private/College-Admin
const createPrivateSurvey = async (req, res) => {
    const { title, description, options, deadline, preApprovedVotersText } = req.body;

    if (!preApprovedVotersText || preApprovedVotersText.trim() === '') {
        return res.status(400).json({ message: 'Eligible voters list is required.' });
    }

    try {
        const preApprovedVoters = preApprovedVotersText
            .trim()
            .split('\n')
            .filter(line => line.trim() !== '')
            .map(line => {
                const [collegeId, email] = line.split(',').map(item => item.trim());
                if (!collegeId || !email) {
                    throw new Error('Invalid format in voters list. Each line must contain collegeId,email.');
                }
                return { collegeId, email };
            });

        if (preApprovedVoters.length === 0) {
            return res.status(400).json({ message: 'Eligible voters list cannot be empty after processing.' });
        }

        const survey = new PrivateSurvey({
            title,
            description,
            options: options.map(opt => ({ optionText: opt, votes: 0 })),
            deadline,
            preApprovedVoters,
            createdBy: req.user._id,
        });

        const createdSurvey = await survey.save();
        res.status(201).json(createdSurvey);

    } catch (error) {
        console.error('Error creating private survey:', error);
        res.status(500).json({ message: 'Server error while creating survey.' });
    }
};

// @desc    Get all active private surveys a student is eligible for
// @route   GET /api/portal/surveys/active
// @access  Private/Student
const getActivePrivateSurveys = async (req, res) => {
    try {
        const surveys = await PrivateSurvey.find({
            deadline: { $gt: new Date() },
            eligibleVoters: req.user.collegeId
        }).sort({ createdAt: -1 });
        
        res.json(surveys);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get a single private survey by ID
// @route   GET /api/portal/surveys/:id
// @access  Private/Student
const getPrivateSurveyById = async (req, res) => {
    try {
        const survey = await PrivateSurvey.findOne({
            _id: req.params.id,
            eligibleVoters: req.user.collegeId
        });

        if (survey) {
            res.json(survey);
        } else {
            res.status(404).json({ message: 'Survey not found or you are not eligible to view it.' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Cast a vote on a private survey
// @route   POST /api/portal/surveys/:id/vote
// @access  Private/Student
const castPrivateVote = async (req, res) => {
    const { optionId } = req.body;
    try {
        const survey = await PrivateSurvey.findById(req.params.id);

        if (!survey) {
            return res.status(404).json({ message: 'Survey not found.' });
        }

        if (!survey.eligibleVoters.includes(req.user.collegeId)) {
            return res.status(403).json({ message: 'You are not eligible to vote in this survey.' });
        }

        if (survey.voters.includes(req.user._id)) {
            return res.status(400).json({ message: 'You have already voted in this survey.' });
        }

        if (survey.deadline < new Date()) {
            return res.status(400).json({ message: 'This survey has expired.' });
        }

        const option = survey.options.id(optionId);
        if (!option) {
            return res.status(404).json({ message: 'Option not found.' });
        }

        option.votes++;
        survey.voters.push(req.user._id);
        await survey.save();

        res.json(survey);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// --- NEW ADMIN MANAGEMENT FUNCTIONS ---

// @desc    Get all surveys created by the logged-in admin
// @route   GET /api/portal/surveys/my-surveys
// @access  Private/College-Admin
const getAdminSurveys = async (req, res) => {
    try {
        const surveys = await PrivateSurvey.find({ createdBy: req.user._id }).sort({ createdAt: -1 });
        res.json(surveys);
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Delete a private survey
// @route   DELETE /api/portal/surveys/:id
// @access  Private/College-Admin
const deletePrivateSurvey = async (req, res) => {
    try {
        const survey = await PrivateSurvey.findById(req.params.id);
        if (survey && survey.createdBy.toString() === req.user._id.toString()) {
            await survey.deleteOne();
            res.json({ message: 'Survey removed' });
        } else {
            res.status(404).json({ message: 'Survey not found or not authorized' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Toggle results visibility for a private survey
// @route   PUT /api/portal/surveys/:id/toggle-visibility
// @access  Private/College-Admin
const togglePrivateResultsVisibility = async (req, res) => {
    try {
        const survey = await PrivateSurvey.findById(req.params.id);
        if (survey && survey.createdBy.toString() === req.user._id.toString()) {
            survey.resultsVisible = !survey.resultsVisible;
            await survey.save();
            res.json(survey);
        } else {
            res.status(404).json({ message: 'Survey not found or not authorized' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Manually close a private survey
// @route   PUT /api/portal/surveys/:id/close
// @access  Private/College-Admin
const closePrivateSurvey = async (req, res) => {
    try {
        const survey = await PrivateSurvey.findById(req.params.id);
        if (survey && survey.createdBy.toString() === req.user._id.toString()) {
            survey.deadline = new Date(); // Set deadline to now
            await survey.save();
            res.json(survey);
        } else {
            res.status(404).json({ message: 'Survey not found or not authorized' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};


module.exports = {
    createPrivateSurvey,
    getActivePrivateSurveys,
    getPrivateSurveyById,
    castPrivateVote,
    getAdminSurveys,
    deletePrivateSurvey,
    togglePrivateResultsVisibility,
    closePrivateSurvey,
};

