const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  lookingFor: String,
  firstName: String,
  middleName: String,
  lastName: String,
  fullName: String,
  email: String,
  phone: String,
  password: String,
  gender: String,
   dob: { type: Date },
  city: String,
  state: String,
  profileImage: {
    type: String, // URL of the image
    default: ''   // optional
  },
  userId: { type: String, unique: true },
  role: {
    type: String,
    enum: ["user", "admin"],
    default: "user"
  },
 
  jobDetails:{
  occupation: String,
  company: String,
  income: Number,
  jobLocation: String,
  experience: Number,
  },

  familyBackground: {
    fatherName: { type: String },
    fatherOccupation: { type: String },
    motherName: { type: String },
    motherOccupation: { type: String },
    noOfBrothers: { type: Number, default: 0 },
    noOfSisters: { type: Number, default: 0 },
    familyStatus: {
      type: String,
      enum: ["Middle Class", "Upper Middle Class", "Rich"],
    },
    familyType: {
      type: String,
      enum: ["Joint", "Nuclear", "Others"],
    },
    familyValues: {
      type: String,
      enum: ["Traditional", "Moderate", "Liberal"],
    },
  },

  religionCulture: {
    religion: { type: String },
    caste: { type: String },
    subCaste: { type: String },
    gothra: { type: String },
    motherTongue: { type: String },
    star: { type: String },
    rashi: { type: String },
  },


 partnerPreference:{
    minAge: { type: Number, min: 18 },
    maxAge: { type: Number, min: 18 },
    minHeight: { type: Number },
    maxHeight: { type: Number },
    maritalStatus: { type: String, enum: ["Never Married", "Divorced", "Widowed", ""] },
    religion: { type: String },
    caste: { type: String },
    education: { type: String },
    occupation: { type: String },
    state: { type: String },
    city: { type: String },
    smoking: { type: String, enum: ["Yes", "No", "Occasionally", ""] },
    drinking: { type: String, enum: ["Yes", "No", "Occasionally", ""] },
  },

education: {
    highestEducation: { type: String },
    educationField: { type: String },
    collegeOrSchoolName: { type: String },
    additionalQualifications: { type: String },
  },
otherInformation: {
  hobbies: { type: String },
  interests: { type: String },
  languagesSpoken: { type: String },
  anyDisability: { type: String },
  aboutYourself: { type: String },
},

});

module.exports = mongoose.model('User', userSchema);


