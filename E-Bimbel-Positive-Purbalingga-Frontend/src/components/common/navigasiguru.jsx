import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Bell, Check } from 'lucide-react';
import api from '../../api';

export default function NavigasiGuru() {
    const navigate = useNavigate();
    const location = useLocation();
    
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);

    // 1. Ambil Data User dari LocalStorage
    const storedUser = JSON.parse(localStorage.getItem('user_info') || '{}');

    // 2. State Notifikasi Interaktif Guru
    const [notifications, setNotifications] = useState([
        { id: 1, title: 'Jawaban Pretest Baru', desc: 'Siswa menyerahkan Pretest Minggu 1', time: '10 min lalu', read: false },
        { id: 2, title: 'Diskusi Baru', desc: 'Ada pertanyaan baru di materi Fungsi Kuadrat', time: '1 jam lalu', read: false },
        { id: 3, title: 'Pengingat Jadwal', desc: 'Kelas UTBK Matematika dimulai pukul 16:00 WIB', time: '3 jam lalu', read: true },
    ]);

    const unreadCount = notifications.filter(n => !n.read).length;

    const handleMarkAsRead = (id) => {
        setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n));
    };

    const handleMarkAllRead = () => {
        setNotifications(notifications.map(n => ({ ...n, read: true })));
    };

    // 3. Helper Avatar Dinamis
    const getAvatarUrl = () => {
        if (storedUser.avatar) {
            return storedUser.avatar.startsWith('http') 
                ? storedUser.avatar 
                : `http://127.0.0.1:8000/storage/${storedUser.avatar}`;
        }
        const nameToUse = storedUser.name || "Nadin Amizah";
        return `https://ui-avatars.com/api/?name=${encodeURIComponent(nameToUse)}&background=74151e&color=fff`;
    };

    const user = {
        name: storedUser.name || "Nadin Amizah",
        avatar: getAvatarUrl() 
    };

    const handleLogout = async () => {
        try {
            await api.post('/logout');
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            localStorage.removeItem('auth_token');
            localStorage.removeItem('user_info');
            navigate('/login');
        }
    };

    const isActive = (path) => location.pathname === path;

    return (
        <nav className="fixed top-0 left-0 right-0 bg-white border-b border-gray-200 z-50 px-8 py-3">
            <div className="max-w-7xl mx-auto flex items-center justify-between">
                
                {/* SISI KIRI: LOGO + MENU NAVIGASI */}
                <div className="flex items-center gap-10">
                    <Link to="/dashboard-guru" className="flex items-center">
                        <div className="w-12 h-12 rounded-full flex items-center justify-center">
                            <img src="/assets/logo.png" alt="Logo Bimbel Positif" className="w-full h-full object-contain" />
                        </div>
                    </Link>

                    {/* Menu Navigasi dengan Active State Underline */}
                    <div className="hidden md:flex items-center gap-8">
                        <Link
                            to="/dashboard-guru"
                            className={`py-2 text-base font-bold transition-colors ${
                                isActive('/dashboard-guru')
                                    ? 'text-brand-dark border-b-2 border-brand-dark'
                                    : 'text-slate-600 hover:text-brand-dark'
                            }`}
                        >
                            Materi
                        </Link>

                        <Link
                            to="/tryout-guru"
                            className={`py-2 text-base font-bold transition-colors ${
                                isActive('/tryout-guru')
                                    ? 'text-brand-dark border-b-2 border-brand-dark'
                                    : 'text-slate-600 hover:text-brand-dark'
                            }`}
                        >
                            Tryout
                        </Link>

                        {/* Menu Absensi Baru di sebelah Tryout */}
                        <Link
                            to="/absensi-guru"
                            className={`py-2 text-base font-bold transition-colors ${
                                isActive('/absensi-guru')
                                    ? 'text-brand-dark border-b-2 border-brand-dark'
                                    : 'text-slate-600 hover:text-brand-dark'
                            }`}
                        >
                            Absensi
                        </Link>

                        <Link
                            to="/rekap-guru"
                            className={`py-2 text-base font-bold transition-colors ${
                                isActive('/rekap-guru')
                                    ? 'text-brand-dark border-b-2 border-brand-dark'
                                    : 'text-slate-600 hover:text-brand-dark'
                            }`}
                        >
                            Rekap
                        </Link>
                    </div>
                </div>

                {/* SISI KANAN: NOTIFIKASI + PROFIL GURU */}
                <div className="flex items-center gap-6">
                    
                    {/* LONCENG NOTIFIKASI INTERAKTIF */}
                    <div className="relative">
                        <button
                            onClick={() => {
                                setShowNotifications(!showNotifications);
                                setIsProfileOpen(false);
                            }}
                            className="relative p-2.5 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors"
                        >
                            <Bell size={20} />
                            {unreadCount > 0 && (
                                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>
                            )}
                        </button>

                        {/* Dropdown Popover Notifikasi */}
                        {showNotifications && (
                            <div className="absolute right-0 mt-3 w-80 md:w-90 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-200">
                                <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                                    <div className="flex items-center gap-2">
                                        <h4 className="font-bold text-sm text-gray-800">Notifikasi Guru</h4>
                                        {unreadCount > 0 && (
                                            <span className="bg-brand-dark text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                                                {unreadCount} baru
                                            </span>
                                        )}
                                    </div>
                                    {unreadCount > 0 && (
                                        <button 
                                            onClick={handleMarkAllRead}
                                            className="text-[11px] font-bold text-brand-dark hover:underline flex items-center gap-1"
                                        >
                                            <Check size={12} /> Tandai dibaca
                                        </button>
                                    )}
                                </div>

                                <div className="max-h-80 overflow-y-auto divide-y divide-gray-50">
                                    {notifications.length > 0 ? (
                                        notifications.map((n) => (
                                            <div
                                                key={n.id}
                                                onClick={() => handleMarkAsRead(n.id)}
                                                className={`p-4 hover:bg-gray-50 transition-colors cursor-pointer flex items-start gap-3 ${
                                                    !n.read ? 'bg-red-50/30' : ''
                                                }`}
                                            >
                                                <div className={`w-2 h-2 rounded-full mt-2 shrink-0 ${!n.read ? 'bg-brand-dark' : 'bg-transparent'}`}></div>
                                                <div className="flex-1">
                                                    <div className="flex justify-between items-start mb-1">
                                                        <h5 className="text-xs font-bold text-gray-800">{n.title}</h5>
                                                        <span className="text-[10px] text-gray-400">{n.time}</span>
                                                    </div>
                                                    <p className="text-xs text-gray-500 leading-relaxed">{n.desc}</p>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="p-8 text-center text-xs text-gray-400">
                                            Tidak ada notifikasi saat ini.
                                        </div>
                                    )}
                                </div>

                                <div className="p-3 border-t border-gray-100 text-center bg-gray-50/30">
                                    <button 
                                        onClick={() => setShowNotifications(false)}
                                        className="text-xs font-bold text-gray-500 hover:text-gray-800"
                                    >
                                        Tutup
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* DROPDOWN PROFIL GURU */}
                    <div className="relative">
                        <button 
                            onClick={() => {
                                setIsProfileOpen(!isProfileOpen);
                                setShowNotifications(false);
                            }}
                            className="flex items-center gap-3 focus:outline-none"
                        >
                            <span className="text-sm font-bold text-gray-800 hidden lg:block">{user.name}</span>
                            <img 
                                src={user.avatar} 
                                alt="Avatar Guru" 
                                className="w-10 h-10 rounded-full border-2 border-brand-dark object-cover bg-white shadow-sm" 
                            />
                        </button>

                        {isProfileOpen && (
                            <div className="absolute right-0 mt-3 w-48 bg-white rounded-xl shadow-xl py-2 text-gray-800 border border-gray-100 z-50">
                                <Link to="/profileguru" className="block px-4 py-2 text-sm hover:bg-gray-50">Informasi Profil</Link>
                                <div className="border-t border-gray-100 my-1"></div>
                                <button onClick={handleLogout} className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 font-bold">Keluar</button>
                            </div>
                        )}
                    </div>

                </div>

            </div>
        </nav>
    );
}