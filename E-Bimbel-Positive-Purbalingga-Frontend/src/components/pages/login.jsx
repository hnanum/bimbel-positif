import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api';

export default function Login() {
    const navigate = useNavigate();

    // 1. STATE INPUT
    const [loginData, setLoginData] = useState({
        email: '',
        password: ''
    });

    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    // 2. HANDLER KETIK INPUT
    const handleChange = (e) => {
        const { name, value } = e.target;

        setLoginData(prev => ({
            ...prev,
            [name]: value
        }));

        setErrorMsg('');
    };

    // 3. HANDLER LOGIN ASLI KE LARAVEL
    const handleLoginSubmit = async (e) => {
        e.preventDefault();

        if (!loginData.email.trim() || !loginData.password) {
            setErrorMsg('Email dan password wajib diisi.');
            return;
        }

        setLoading(true);
        setErrorMsg('');

        try {
            // Mengirim email dan password ke Laravel
            const response = await api.post('/login', {
                email: loginData.email.trim(),
                password: loginData.password
            });

            // Respons dari AuthController.php
            const { access_token, user } = response.data;

            if (!access_token || !user || !user.role) {
                throw new Error('Respons login Laravel tidak valid.');
            }

            // Tentukan dashboard sesuai role database
            let destination;

            if (user.role === 'admin') {
                destination = '/admin/dashboard';
            } else if (user.role === 'guru') {
                destination = '/dashboard-guru';
            } else if (user.role === 'student') {
                destination = '/dashboard';
            } else {
                setErrorMsg('Role akun tidak dikenali.');
                return;
            }

            // Pertahankan nama key yang dipakai proyek
            localStorage.setItem('auth_token', access_token);

            // Kompatibilitas dengan komponen lama
            localStorage.setItem('user_info', JSON.stringify({
                ...user,
                learning_type: user.jenis_pembelajaran
            }));

            // Hapus kemungkinan key simulasi lain
            localStorage.removeItem('role');

            // Login berhasil: pindah halaman
            navigate(destination, { replace: true });

        } catch (error) {
            console.error('Login Error:', error);

            if (error.response?.status === 401) {
                setErrorMsg('Email atau password salah.');
            } else if (error.response?.status === 422) {
                setErrorMsg(
                    error.response?.data?.message ||
                    'Email atau password tidak valid.'
                );
            } else if (error.response?.status === 429) {
                setErrorMsg(
                    'Terlalu banyak percobaan login. Coba lagi nanti.'
                );
            } else if (error.response?.status === 500) {
                setErrorMsg(
                    'Terjadi kesalahan pada server Laravel.'
                );
            } else if (
                error.code === 'ERR_NETWORK' ||
                error.code === 'ECONNABORTED'
            ) {
                setErrorMsg(
                    'Tidak dapat terhubung ke backend Laravel.'
                );
            } else {
                setErrorMsg(
                    error.response?.data?.message ||
                    error.message ||
                    'Login gagal. Silakan coba lagi.'
                );
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="font-sans bg-white h-screen w-full overflow-hidden flex items-center justify-center">
            <div className="flex h-full w-full relative">

                {/* Tombol Pilihan Masuk / Daftar */}
                <div className="absolute top-6 left-1/2 transform -translate-x-1/2 z-50 bg-white p-1.5 rounded-full shadow-xl flex space-x-1 border border-gray-100">
                    <span className="px-6 py-2 rounded-full text-sm font-bold bg-brand-dark text-white shadow-md cursor-default">
                        Masuk
                    </span>

                    <Link
                        to="/register"
                        className="px-6 py-2 rounded-full text-sm font-bold text-brand-dark hover:bg-gray-50 transition-colors"
                    >
                        Daftar
                    </Link>
                </div>

                {/* SISI KIRI: GAMBAR */}
                <div className="hidden lg:block lg:w-1/2 relative overflow-hidden bg-brand-dark">
                    <img
                        src="/assets/loginregister.jpeg"
                        alt="Suasana Belajar Bimbel Positif"
                        className="absolute inset-0 w-full h-full object-cover opacity-90"
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-brand-dark/90 via-brand-dark/40 to-transparent"></div>

                    <div className="absolute bottom-16 left-12 right-12 text-white">
                        <div className="bg-white/10 backdrop-blur-md p-8 rounded-2xl border border-white/20 shadow-2xl">
                            <p className="text-xl font-medium italic mb-6 leading-relaxed">
                                "Investasi terbaik adalah investasi leher ke atas. Belajar hari ini untuk memimpin masa depan."
                            </p>

                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-brand-dark font-bold">
                                    BP
                                </div>

                                <div>
                                    <p className="font-bold uppercase tracking-widest text-sm">
                                        Bimbel Positif Team
                                    </p>
                                    <p className="text-xs opacity-75">
                                        Motivasi
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* SISI KANAN: FORM LOGIN */}
                <div className="w-full lg:w-1/2 flex flex-col justify-center items-center p-8 lg:p-12 z-10 bg-white h-full overflow-y-auto">
                    <div className="w-full max-w-md mt-16 lg:mt-0">

                        {/* Logo Bimbel */}
                        <Link to="/" className="flex justify-center mb-8">
                            <div className="w-16 h-16 bg-brand-light-bg rounded-full p-2 flex items-center justify-center shadow-lg hover:scale-105 transition-transform">
                                <img
                                    src="/assets/logo.png"
                                    alt="Logo Bimbel Positif"
                                    className="w-full h-full object-contain"
                                />
                            </div>
                        </Link>

                        <div className="text-center mb-8">
                            <h2 className="text-3xl font-extrabold text-brand-dark mb-2">
                                Selamat Datang Kembali!
                            </h2>

                            <p className="text-sm text-gray-500">
                                Silakan masuk untuk melanjutkan pembelajaran.
                            </p>
                        </div>

                        {/* PESAN ERROR */}
                        {errorMsg && (
                            <div
                                role="alert"
                                className="bg-red-50 text-red-600 px-4 py-3 rounded-xl text-sm mb-6 border border-red-200 text-center"
                            >
                                {errorMsg}
                            </div>
                        )}

                        <form
                            onSubmit={handleLoginSubmit}
                            className="space-y-6"
                        >
                            {/* Input Email */}
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">
                                    Email
                                </label>

                                <input
                                    type="email"
                                    name="email"
                                    className="block w-full px-4 py-3.5 text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-brand-dark/50 focus:border-brand-dark outline-none transition-all placeholder-gray-400"
                                    value={loginData.email}
                                    onChange={handleChange}
                                    placeholder="contoh: online@gmail.com"
                                    required
                                    disabled={loading}
                                />
                            </div>

                            {/* Input Password */}
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <label className="block text-sm font-bold text-gray-700">
                                        Password
                                    </label>

                                    <Link
                                        to="/forgot-password"
                                        className="text-xs font-semibold text-brand-dark hover:underline"
                                    >
                                        Lupa Password?
                                    </Link>
                                </div>

                                <input
                                    type="password"
                                    name="password"
                                    className="block w-full px-4 py-3.5 text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-brand-dark/50 focus:border-brand-dark outline-none transition-all placeholder-gray-400"
                                    value={loginData.password}
                                    onChange={handleChange}
                                    placeholder="••••••••"
                                    required
                                    disabled={loading}
                                />
                            </div>

                            {/* Tombol Masuk */}
                            <button
                                type="submit"
                                disabled={loading}
                                className={`w-full bg-brand-dark text-white py-3.5 rounded-xl font-bold text-base hover:bg-brand-dark-accent transition-all shadow-lg active:scale-95 ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
                            >
                                {loading ? 'Memproses...' : 'Masuk Sekarang'}
                            </button>
                        </form>

                        <div className="mt-8 text-center text-sm text-gray-600">
                            Belum punya akun?

                            <Link
                                to="/register"
                                className="font-bold text-brand-dark hover:underline ml-1"
                            >
                                Daftar Gratis
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
