const express = require('express');
const router = express.Router();
const { me,profile ,uploadPhoto,profileId , updateJob,updateEducation,updateReligion,updatePartnerPreference,updateFamily,updateOtherInfo } = require('../controllers/profileController');
const { verifyToken }  = require('../middleware/authMiddleware');
const multer = require('multer');
const storage = multer.memoryStorage();
const upload = multer({ storage });

router.get('/me', verifyToken, me);
router.get('/profile', verifyToken, profile );
router.post('/upload-profile-picture',verifyToken, upload.single('profile'),uploadPhoto);
router.get('/:id', verifyToken, profileId );
router.put('/update/job', verifyToken, updateJob);
router.put('/update/family', verifyToken, updateFamily);
router.put('/update/education', verifyToken, updateEducation);
router.put('/update/religion', verifyToken, updateReligion);
router.put('/update/partner-preference', verifyToken, updatePartnerPreference);
router.put('/update/other-info', verifyToken, updateOtherInfo);



module.exports = router;
