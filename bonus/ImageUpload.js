const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadsDir = 'uploads';
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/')
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const fileFilter = (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
        cb(null, true);
    } else {
        cb(new Error('Only image files are allowed!'), false);
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});

const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    title: { type: String, required: true },
    price: { type: Number, required: true },
    imagePath: { type: String },
    createdAt: { type: Date, default: Date.now }
});

const Product = mongoose.model('Product', productSchema);

const createProductWithImage = (app) => {
    app.post('/products/upload', upload.single('image'), async (req, res) => {
        try {
            const { title, price } = req.body;
            if (!title || !price) {
                return res.status(400).json({ 
                    error: 'Title and price are required' 
                });
            }
            if (!req.file) {
                return res.status(400).json({ 
                    error: 'Image file is required' 
                });
            }
            const product = new Product({
                title,
                price: parseFloat(price),
                imagePath: req.file.path
            });
            await product.save();
            const productResponse = {
                ...product.toObject(),
                imageUrl: `${req.protocol}://${req.get('host')}/${req.file.path}`
            };
            res.status(201).json({
                message: 'Product created successfully',
                product: productResponse
            });
        } catch (error) {
            if (req.file) {
                fs.unlink(req.file.path, (err) => {
                    if (err) console.error('Error deleting file:', err);
                });
            }
            res.status(500).json({ error: error.message });
        }
    });

    app.use('/uploads', express.static('uploads'));

    app.get('/products/:id', async (req, res) => {
        try {
            const product = await Product.findById(req.params.id);
            if (!product) {
                return res.status(404).json({ error: 'Product not found' });
            }
            const productResponse = {
                ...product.toObject(),
                imageUrl: product.imagePath ? 
                    `${req.protocol}://${req.get('host')}/${product.imagePath}` : null
            };
            res.json(productResponse);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    app.put('/products/:id/image', upload.single('image'), async (req, res) => {
        try {
            const product = await Product.findById(req.params.id);
            if (!product) {
                return res.status(404).json({ error: 'Product not found' });
            }
            if (product.imagePath && fs.existsSync(product.imagePath)) {
                fs.unlinkSync(product.imagePath);
            }
            product.imagePath = req.file.path;
            await product.save();
            const productResponse = {
                ...product.toObject(),
                imageUrl: `${req.protocol}://${req.get('host')}/${req.file.path}`
            };
            res.json({
                message: 'Product image updated successfully',
                product: productResponse
            });
        } catch (error) {
            if (req.file) {
                fs.unlink(req.file.path, (err) => {
                    if (err) console.error('Error deleting file:', err);
                });
            }
            res.status(500).json({ error: error.message });
        }
    });
};

const handleMulterError = (error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'File too large. Maximum size is 5MB.' });
        }
        if (error.code === 'LIMIT_UNEXPECTED_FILE') {
            return res.status(400).json({ error: 'Unexpected field name for file upload.' });
        }
    }
    if (error.message === 'Only image files are allowed!') {
        return res.status(400).json({ error: 'Only image files are allowed!' });
    }
    next(error);
};

module.exports = { 
    upload, 
    createProductWithImage, 
    handleMulterError,
    Product 
};