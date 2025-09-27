const mongoose = require('mongoose');

// This schema defines the structure for each voting option
const OptionSchema = new mongoose.Schema({
  optionText: { 
    type: String, 
    required: true 
  },
  votes: { 
    type: Number, 
    default: 0 
  },
});

const PrivateSurveySchema = new mongoose.Schema({
  title: { 
    type: String, 
    required: true 
  },
  description: { 
    type: String 
  },
  options: [OptionSchema],
  createdBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'PrivateUser', // Refers to a user in the 'privateusers' collection
    required: true 
  },
  deadline: { 
    type: Date, 
    required: true 
  },
  // This is the pre-approved list of { collegeId, email } pairs uploaded by the admin
  preApprovedVoters: [{
    collegeId: { 
      type: String, 
      required: true 
    },
    email: { 
      type: String, 
      required: true 
    }
  }],
  // This list stores the college IDs of users who have successfully registered and are eligible
  eligibleVoters: [{ 
    type: String 
  }],
  // This list stores the unique IDs of the PrivateUser documents who have voted
  voters: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'PrivateUser' 
  }],
}, { timestamps: true });

module.exports = mongoose.model('PrivateSurvey', PrivateSurveySchema);
