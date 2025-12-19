import React, { useState, useContext } from 'react';
import { AuthContext } from './AuthContext';

function AddProduct() {
    const { user } = useContext(AuthContext);
    const [formData, setFormData] = useState({
        title: '',
        price: '',
        image: ''
    });
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [errors, setErrors] = useState({});

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
        if (errors[name]) {
            setErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const validateForm = () => {
        const newErrors = {};
        if (!formData.title.trim()) {
            newErrors.title = 'Title is required';
        }
        if (!formData.price.trim()) {
            newErrors.price = 'Price is required';
        }
        if (!formData.image.trim()) {
            newErrors.image = 'Image URL is required';
        }
        const price = parseFloat(formData.price);
        if (formData.price && (isNaN(price) || price <= 0)) {
            newErrors.price = 'Price must be a positive number';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validateForm()) {
            return;
        }
        setLoading(true);
        setMessage('');
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('http://localhost:3000/products', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    title: formData.title,
                    price: parseFloat(formData.price),
                    image: formData.image
                })
            });
            const data = await response.json();
            if (response.ok) {
                setMessage('Product added successfully!');
                setFormData({
                    title: '',
                    price: '',
                    image: ''
                });
            } else {
                setMessage(`Error: ${data.error || 'Failed to add product'}`);
            }
        } catch (error) {
            setMessage(`Error: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };

    if (!user) {
        return <div>Please log in to add products.</div>;
    }

    return (
        <div style={{ maxWidth: '500px', margin: '0 auto', padding: '20px' }}>
            <h2>Add New Product</h2>
            <form onSubmit={handleSubmit}>
                <div style={{ marginBottom: '15px' }}>
                    <label htmlFor="title">Title:</label>
                    <input
                        type="text"
                        id="title"
                        name="title"
                        value={formData.title}
                        onChange={handleChange}
                        style={{ 
                            width: '100%', 
                            padding: '8px', 
                            marginTop: '5px',
                            border: errors.title ? '1px solid red' : '1px solid #ccc'
                        }}
                        placeholder="Enter product title"
                    />
                    {errors.title && <div style={{ color: 'red', fontSize: '14px' }}>{errors.title}</div>}
                </div>
                <div style={{ marginBottom: '15px' }}>
                    <label htmlFor="price">Price:</label>
                    <input
                        type="number"
                        id="price"
                        name="price"
                        value={formData.price}
                        onChange={handleChange}
                        step="0.01"
                        min="0"
                        style={{ 
                            width: '100%', 
                            padding: '8px', 
                            marginTop: '5px',
                            border: errors.price ? '1px solid red' : '1px solid #ccc'
                        }}
                        placeholder="Enter product price"
                    />
                    {errors.price && <div style={{ color: 'red', fontSize: '14px' }}>{errors.price}</div>}
                </div>
                <div style={{ marginBottom: '15px' }}>
                    <label htmlFor="image">Image URL:</label>
                    <input
                        type="url"
                        id="image"
                        name="image"
                        value={formData.image}
                        onChange={handleChange}
                        style={{ 
                            width: '100%', 
                            padding: '8px', 
                            marginTop: '5px',
                            border: errors.image ? '1px solid red' : '1px solid #ccc'
                        }}
                        placeholder="Enter image URL"
                    />
                    {errors.image && <div style={{ color: 'red', fontSize: '14px' }}>{errors.image}</div>}
                </div>
                <button 
                    type="submit" 
                    disabled={loading}
                    style={{ 
                        width: '100%', 
                        padding: '10px', 
                        backgroundColor: loading ? '#ccc' : '#007bff',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: loading ? 'not-allowed' : 'pointer'
                    }}
                >
                    {loading ? 'Adding Product...' : 'Add Product'}
                </button>
            </form>
            {message && (
                <div style={{ 
                    marginTop: '15px', 
                    padding: '10px', 
                    backgroundColor: message.includes('Error') ? '#f8d7da' : '#d4edda',
                    color: message.includes('Error') ? '#721c24' : '#155724',
                    border: `1px solid ${message.includes('Error') ? '#f5c6cb' : '#c3e6cb'}`,
                    borderRadius: '4px'
                }}>
                    {message}
                </div>
            )}
        </div>
    );
}

export default AddProduct;