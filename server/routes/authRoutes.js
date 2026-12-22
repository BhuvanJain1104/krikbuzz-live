
const express = require("express");
const { signup, login } = require("../controllers/authController");
const rateLimit = require("express-rate-limit");

const router = express.Router();

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: {
        message: "Too many authentication attempts. Try again later."
    }
});

router.post("/signup", authLimiter, signup);
router.post("/login", authLimiter, login);

module.exports = router;
