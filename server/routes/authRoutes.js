
const express = require("express");
const { signup, login } = require("../controllers/authController");
const rateLimit = require("express-rate-limit");
const router = express.Router();
const { protect, authorizeRoles } = require("../middleware/authMiddleware");
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: {
        message: "Too many authentication attempts. Try again later."
    }
});

router.post("/signup", authLimiter, signup);
router.post("/login", authLimiter, login);
router.get("/me", protect, (req, res) => {
    res.status(200).json({
        message: "Authentication successful",
        user: {
            id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            role: req.user.role
        }
    });
});
router.get(
    "/admin-test",
    protect,
    authorizeRoles("admin"),
    (req, res) => {
        res.json({
            message: "Welcome, admin!"
        });
    }
);

module.exports = router;
