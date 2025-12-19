const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');

const createUserBasedRateLimit = () => {
    const unauthenticatedLimiter = rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 20,
        message: {
            error: 'Too many requests from this IP, please try again later.',
            limit: 20,
            windowMs: 15 * 60 * 1000
        },
        standardHeaders: true,
        legacyHeaders: false,
    });

    const authenticatedLimiter = rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 100,
        message: {
            error: 'Too many requests, please try again later.',
            limit: 100,
            windowMs: 15 * 60 * 1000
        },
        standardHeaders: true,
        legacyHeaders: false,
        keyGenerator: (req) => {
            return req.user ? req.user.id : req.ip;
        }
    });

    return (req, res, next) => {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];
        if (token) {
            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
                req.user = decoded;
                authenticatedLimiter(req, res, next);
            } catch (error) {
                unauthenticatedLimiter(req, res, next);
            }
        } else {
            unauthenticatedLimiter(req, res, next);
        }
    };
};

module.exports = { createUserBasedRateLimit };