import React from 'react';
import { Link, NavLink } from 'react-router-dom';

export default function Navigasi() {
    // Helper function untuk menentukan style tautan aktif
    const navLinkStyle = ({ isActive }) =>
        `text-sm font-bold transition-colors border-b-2 pb-1 ${
            isActive
                ? 'text-brand-dark border-brand-dark' // Style saat AKTIF (ada underline)
                : 'text-gray-600 border-transparent hover:text-brand-dark hover:border-brand-dark/40' // Style normal
        }`;

    return (
        <header className="fixed top-0 left-0 w-full z-50 bg-white shadow-sm border-b border-gray-100">
            <div className="container mx-auto px-6 py-3 flex justify-between items-center">
                <div className="flex items-center gap-8"> 
                    <Link to="/" className="flex-shrink-0">
                        <div className="w-10 h-10 bg-brand-beige-header rounded-full flex items-center justify-center p-1 shadow-sm"> 
                            <img 
                                src="/assets/logo.png" 
                                alt="Logo Bimbel Positif" 
                                className="w-full h-full object-contain" 
                            />
                        </div>
                    </Link>
                    
                    {/* Menggunakan NavLink agar underline aktif otomatis */}
                    <nav className="hidden md:flex space-x-6">
                        <NavLink to="/" className={navLinkStyle} end>
                            Home
                        </NavLink>
                        <NavLink to="/pricing" className={navLinkStyle}>
                            Daftar Paket
                        </NavLink>
                        <NavLink to="/aboutus" className={navLinkStyle}>
                            About Us
                        </NavLink>
                    </nav>
                </div>
                
                <div className="space-x-4 flex items-center">
                    <Link 
                        to="/login" 
                        className="text-sm font-bold text-brand-dark hover:text-brand-dark-accent transition-colors"
                    >
                        Masuk
                    </Link>
                    <Link 
                        to="/register" 
                        className="px-5 py-2 text-white bg-brand-dark hover:bg-brand-dark-accent rounded-full transition duration-300 font-bold text-sm shadow-md"
                    >
                        Daftar
                    </Link>
                </div>
            </div>
        </header>
    );
}