const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());
app.use(helmet());

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ecommerce');

const userSchema = new mongoose.Schema({
    username: String,
    email: String,
    password: String,
    otp: String
});
const User = mongoose.model('User', userSchema);

const productSchema = new mongoose.Schema({
    title: String,
    price: Number,
    image: String
});
const Product = mongoose.model('Product', productSchema);

let categorySchema = new mongoose.Schema({
    name: { type: String, required: true, unique: true },
    description: String,
    createdAt: { type: Date, default: Date.now }
});
let categoryModel = mongoose.model('categories', categorySchema);

app.post('/categories', async (req, res) => {
    try {
        const { name, description } = req.body;
        const category = new categoryModel({ name, description });
        await category.save();
        res.status(201).json({ message: 'Category created successfully', category });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.get('/categories', async (req, res) => {
    try {
        const categories = await categoryModel.find();
        res.json(categories);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/categories/:id', async (req, res) => {
    try {
        const category = await categoryModel.findById(req.params.id);
        if (!category) {
            return res.status(404).json({ error: 'Category not found' });
        }
        res.json(category);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/categories/:id', async (req, res) => {
    try {
        const { name, description } = req.body;
        const category = await categoryModel.findByIdAndUpdate(
            req.params.id,
            { name, description },
            { new: true }
        );
        if (!category) {
            return res.status(404).json({ error: 'Category not found' });
        }
        res.json({ message: 'Category updated successfully', category });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.delete('/categories/:id', async (req, res) => {
    try {
        const category = await categoryModel.findByIdAndDelete(req.params.id);
        if (!category) {
            return res.status(404).json({ error: 'Category not found' });
        }
        res.json({ message: 'Category deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

const transporter = nodemailer.createTransporter({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

app.post('/forgot-password', async (req, res) => {
    try {
        const { email } = req.body;
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        user.otp = otp;
        await user.save();
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: email,
            subject: 'Password Reset OTP',
            text: `Your OTP for password reset is: ${otp}`
        };
        await transporter.sendMail(mailOptions);
        res.json({ message: 'OTP sent to your email' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/reset-password', async (req, res) => {
    try {
        const { email, otp, newPassword } = req.body;
        const user = await User.findOne({ email });
        if (!user || user.otp !== otp) {
            return res.status(400).json({ error: 'Invalid OTP or email' });
        }
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedPassword;
        user.otp = undefined;
        await user.save();
        res.json({ message: 'Password reset successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }
    jwt.verify(token, process.env.JWT_SECRET || 'secret', (err, user) => {
        if (err) {
            return res.status(401).json({ error: 'Invalid token' });
        }
        req.user = user;
        next();
    });
};

app.delete('/deleteproduct/:id', authenticateToken, async (req, res) => {
    try {
        const product = await Product.findByIdAndDelete(req.params.id);
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }
        res.json({ message: 'Product deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/products', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;
        const products = await Product.find().skip(skip).limit(limit);
        const totalProducts = await Product.countDocuments();
        const totalPages = Math.ceil(totalProducts / limit);
        res.json({
            products,
            currentPage: page,
            totalPages,
            totalProducts
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/products/search', async (req, res) => {
    try {
        const { query, minPrice, maxPrice } = req.query;
        let searchCriteria = {};
        if (query) {
            searchCriteria.title = { $regex: query, $options: 'i' };
        }
        if (minPrice || maxPrice) {
            searchCriteria.price = {};
            if (minPrice) searchCriteria.price.$gte = parseFloat(minPrice);
            if (maxPrice) searchCriteria.price.$lte = parseFloat(maxPrice);
        }
        const products = await Product.find(searchCriteria);
        res.json(products);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

const validateSignup = (req, res, next) => {
    const { username, email, password } = req.body;
    const errors = [];
    if (!username || username.length < 3) {
        errors.push('Username must be at least 3 characters');
    }
    if (username && !/^[a-zA-Z0-9]+$/.test(username)) {
        errors.push('Username must be alphanumeric only');
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
        errors.push('Valid email is required');
    }
    if (!password || password.length < 8) {
        errors.push('Password must be at least 8 characters');
    }
    if (password && !/\d/.test(password)) {
        errors.push('Password must contain at least one number');
    }
    if (errors.length > 0) {
        return res.status(400).json({ errors });
    }
    next();
};

app.post('/signup', validateSignup, async (req, res) => {
    try {
        const { username, email, password } = req.body;
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = new User({ username, email, password: hashedPassword });
        await user.save();
        res.status(201).json({ message: 'User created successfully' });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

const errorHandler = (err, req, res, next) => {
    console.error(`[${new Date().toISOString()}] Error:`, err.message);
    console.error(err.stack);
    let statusCode = err.statusCode || 500;
    let message = 'Internal Server Error';
    if (err.name === 'ValidationError') {
        statusCode = 400;
        message = 'Validation Error';
    } else if (err.name === 'CastError') {
        statusCode = 400;
        message = 'Invalid ID format';
    } else if (err.code === 11000) {
        statusCode = 409;
        message = 'Duplicate entry';
    }
    if (process.env.NODE_ENV === 'production') {
        res.status(statusCode).json({ error: message });
    } else {
        res.status(statusCode).json({ 
            error: message,
            details: err.message,
            stack: err.stack
        });
    }
};

app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});