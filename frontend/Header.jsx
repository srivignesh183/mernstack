import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from './AuthContext';

function Header() {
    const { user, logout } = useContext(AuthContext);

    const handleLogout = () => {
        logout();
    };

    return (
        <header style={{ 
            padding: '1rem', 
            backgroundColor: '#f8f9fa', 
            borderBottom: '1px solid #dee2e6',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
        }}>
            <div>
                <Link to="/" style={{ textDecoration: 'none', fontSize: '1.5rem', fontWeight: 'bold' }}>
                    E-Commerce
                </Link>
            </div>
            <nav>
                {!user ? (
                    <div style={{ display: 'flex', gap: '1rem' }}>
                        <Link 
                            to="/signin" 
                            style={{ 
                                textDecoration: 'none', 
                                padding: '0.5rem 1rem',
                                backgroundColor: '#007bff',
                                color: 'white',
                                borderRadius: '4px'
                            }}
                        >
                            Sign In
                        </Link>
                        <Link 
                            to="/signup" 
                            style={{ 
                                textDecoration: 'none', 
                                padding: '0.5rem 1rem',
                                backgroundColor: '#28a745',
                                color: 'white',
                                borderRadius: '4px'
                            }}
                        >
                            Sign Up
                        </Link>
                    </div>
                ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <span style={{ fontWeight: 'bold' }}>
                            Welcome, {user.username || user.email}
                        </span>
                        <Link 
                            to="/products" 
                            style={{ 
                                textDecoration: 'none', 
                                padding: '0.5rem 1rem',
                                backgroundColor: '#17a2b8',
                                color: 'white',
                                borderRadius: '4px'
                            }}
                        >
                            Products
                        </Link>
                        <Link 
                            to="/add-product" 
                            style={{ 
                                textDecoration: 'none', 
                                padding: '0.5rem 1rem',
                                backgroundColor: '#ffc107',
                                color: 'black',
                                borderRadius: '4px'
                            }}
                        >
                            Add Product
                        </Link>
                        <button 
                            onClick={handleLogout}
                            style={{ 
                                padding: '0.5rem 1rem',
                                backgroundColor: '#dc3545',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer'
                            }}
                        >
                            Logout
                        </button>
                    </div>
                )}
            </nav>
        </header>
    );
}

export default Header;