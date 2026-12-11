import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, FileText, BookOpen, CheckCircle2 } from 'lucide-react';
import api from '../../api';

export default function NavigasiSiswa() {
    const navigate = useNavigate();
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isNotifOpen, setIsNotifOpen] = useState(false);

    const profileRef = useRef(null);
    const notifRef = useRef(null);

    // State user
    const [user, setUser] = useState({
        name: "Memuat...",
        avatar: null
    });

    // State Notifikasi Dummy/Sistem
    const [notifications] = useState([
        { id: 1, title: 'Tryout Baru Diterbitkan', desc: 'Tryout UTBK Matematika Dasar Bab 2 sudah tersedia.', time: '10 menit lalu', icon: FileText, unread: true },
        { id: 2, title: 'Materi Kelas Diunggah', desc: 'Modul Bahasa Indonesia telah ditambahkan oleh mentor.', time: '2 jam lalu', icon: BookOpen, unread: true },
        { id: 3, title: 'Absensi Terverifikasi', desc: 'Guru telah mencatat kehadiran kamu di sesi kemarin.', time: '1 hari lalu', icon: CheckCircle2, unread: false },
    ]);

    const unreadCount = notifications.filter(n => n.unread).length;

    // Fetch user info saat dimuat
    useEffect(() => {
        const fetchUser = async () => {
            try {
                const response = await api.get('/user');
                setUser(response.data);
            } catch (error) {
                console.error("Gagal mengambil data user:", error);
                // Fallback ke localStorage jika API belum siap
                const storedUser = localStorage.getItem('user_info');
                if (storedUser) {
                    try { setUser(JSON.parse(storedUser)); } catch (e) {}
                }
            }
        };

        fetchUser();
    }, []);

    // Close Dropdown saat klik di luar
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (profileRef.current && !profileRef.current.contains(event.target)) {
                setIsProfileOpen(false);
            }
            if (notifRef.current && !notifRef.current.contains(event.target)) {
                setIsNotifOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // HANDLER LOGOUT: LANGSUNG KE HOME ('/')
    const handleLogout = async () => {
        try {
            await api.post('/logout');
        } catch (error) {
            console.log("Logout error");
        }
        
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user_info');
        navigate('/'); // Pindah ke Halaman Utama (Home)
    };

    const getAvatarUrl = () => {
        if (user.avatar) {
            if (user.avatar.startsWith('http')) return user.avatar;
            return `http://localhost:8000/storage/${user.avatar}`; 
        }
        return "https://ui-avatars.com/api/?name=" + encodeURIComponent(user.name || 'User') + "&background=800000&color=fff";
    };

    const navLinkStyle = ({ isActive }) =>
        `hover:text-brand-dark transition-colors border-b-2 pb-1 ${
            isActive ? 'text-brand-dark border-brand-dark font-bold' : 'text-gray-600 border-transparent font-semibold'
        }`;

    return (
        <header className="fixed top-0 left-0 w-full z-50 bg-white shadow-sm border-b border-gray-100">
            <div className="container mx-auto px-6 py-3 flex justify-between items-center">
                
                {/* KIRI: LOGO & MENU */}
                <div className="flex items-center gap-8">
                    <Link to="/dashboard" className="flex-shrink-0">
                        <div className="w-10 h-10 bg-brand-beige-header rounded-full flex items-center justify-center p-1 shadow-sm"> 
                            <img src="/assets/logo.png" alt="Logo" className="w-full h-full object-contain" />
                        </div>
                    </Link>

                    <nav className="hidden md:flex space-x-6 text-sm">
                        <NavLink to="/dashboard" className={navLinkStyle} end>
                            Dashboard
                        </NavLink>
                        <NavLink to="/tryout" className={navLinkStyle}>
                            Tryout
                        </NavLink>
                        <NavLink to="/rekap" className={navLinkStyle}>
                            Rekap
                        </NavLink>
                        <NavLink to="/historypembayaran" className={navLinkStyle}>
                            Pembayaran
                        </NavLink>
                    </nav>
                </div>

                {/* KANAN: NOTIFIKASI & PROFIL */}
                <div className="flex items-center gap-5">
                    
                    {/* NOTIFIKASI */}
                    <div className="relative" ref={notifRef}>
                        <button 
                            onClick={() => { setIsNotifOpen(!isNotifOpen); setIsProfileOpen(false); }}
                            className="relative text-gray-500 hover:text-brand-dark p-1.5 rounded-full hover:bg-gray-100 transition-colors"
                        >
                            <Bell size={20} />
                            {unreadCount > 0 && (
                                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>
                            )}
                        </button>

                        {/* Dropdown Notifikasi */}
                        {isNotifOpen && (
                            <div className="absolute right-0 mt-3 w-80 bg-white rounded-2xl shadow-xl py-3 border border-gray-100 z-50">
                                <div className="px-4 pb-2 border-b border-gray-100 flex justify-between items-center">
                                    <h4 className="font-bold text-sm text-gray-800">Notifikasi</h4>
                                    {unreadCount > 0 && (
                                        <span className="text-[10px] bg-red-100 text-red-800 px-2 py-0.5 rounded-full font-bold">
                                            {unreadCount} Baru
                                        </span>
                                    )}
                                </div>
                                <div className="max-h-64 overflow-y-auto">
                                    {notifications.map((notif) => {
                                        const IconComp = notif.icon;
                                        return (
                                            <div key={notif.id} className="p-3 border-b border-gray-50 flex items-start gap-3 hover:bg-gray-50 cursor-pointer">
                                                <div className="p-2 bg-red-50 text-brand-dark rounded-xl mt-0.5">
                                                    <IconComp size={16} />
                                                </div>
                                                <div>
                                                    <p className="text-xs font-bold text-gray-800 mb-0.5">{notif.title}</p>
                                                    <p className="text-[11px] text-gray-500 leading-tight mb-1">{notif.desc}</p>
                                                    <span className="text-[10px] text-gray-400">{notif.time}</span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* PROFIL POPUP */}
                    <div className="relative" ref={profileRef}>
                        <button 
                            onClick={() => { setIsProfileOpen(!isProfileOpen); setIsNotifOpen(false); }}
                            className="flex items-center gap-3 focus:outline-none"
                        >
                            <span className="text-xs font-bold text-gray-700 hidden lg:block max-w-[150px] truncate">
                                {user.name}
                            </span>
                            <img 
                                src={getAvatarUrl()} 
                                alt="Avatar" 
                                className="w-9 h-9 rounded-full border-2 border-brand-dark object-cover bg-white shadow-sm" 
                            />
                        </button>

                        {/* Dropdown Menu */}
                        {isProfileOpen && (
                            <div className="absolute right-0 mt-3 w-48 bg-white rounded-2xl shadow-xl py-2 text-gray-800 border border-gray-100 z-50">
                                <Link 
                                    to="/profilesiswa" 
                                    onClick={() => setIsProfileOpen(false)}
                                    className="block px-4 py-2.5 text-xs font-medium hover:bg-gray-50 hover:text-brand-dark transition-colors"
                                >
                                    Informasi Profil
                                </Link>
                                <div className="border-t border-gray-100 my-1"></div>
                                <button 
                                    onClick={handleLogout} 
                                    className="block w-full text-left px-4 py-2.5 text-xs text-red-600 hover:bg-red-50 font-bold transition-colors"
                                >
                                    Keluar
                                </button>
                            </div>
                        )}
                    </div>

                </div>

            </div>
        </header>
    );
}