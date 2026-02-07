const express = require('express');
const router = express.Router();

const { verifyToken, isAdmin } = require("../middleware/authMiddleware");
const {getAllUsers,logout, deleteUser,getAdminInterestNotifications} = require("../controllers/adminController");


router.get("/check" ,verifyToken, isAdmin , (req, res) => {
  res.json({ success: true });
});

router.get("/users",verifyToken, isAdmin , getAllUsers);
router.post("/logout", verifyToken, isAdmin, logout);
router.delete("/delete-user/:id", verifyToken, isAdmin, deleteUser);
router.get("/notifications",verifyToken,isAdmin,getAdminInterestNotifications);



module.exports = router;