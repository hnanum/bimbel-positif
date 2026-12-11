import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Calendar, Clock, User as UserIcon, ChevronLeft, ChevronRight, ListTodo, CheckCircle2, BookOpen } from 'lucide-react';
import NavigasiSiswa from '../../components/common/navigasisiswa';

// Sub Component Kalender & Jadwal
const ScheduleAndAttendance = ({ selectedDate, setSelectedDate, currentDate, setCurrentDate, schedules = {}, userType }) => {
    const handlePrevMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    };

    const handleNextMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    };

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthName = currentDate.toLocaleString('id-ID', { month: 'long', year: 'numeric' });

    const formattedSelectedDate = selectedDate.toISOString().split('T')[0];
    const todaySchedules = schedules[formattedSelectedDate] || [];

    const selectedDateLabel = selectedDate.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });

    return (
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-100 mb-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                {/* KALENDER */}
                <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-gray-100 pb-6 lg:pb-0 lg:pr-8">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="font-bold text-gray-800 text-lg">Jadwal Pembelajaran</h3>
                    </div>
                    
                    <div className="flex justify-between items-center mb-4 bg-gray-50 p-2.5 rounded-2xl">
                        <span className="font-bold text-brand-dark text-sm capitalize">{monthName}</span>
                        <div className="flex gap-1">
                            <button onClick={handlePrevMonth} className="p-1.5 hover:bg-white rounded-xl text-gray-600 transition-colors">
                                <ChevronLeft size={18} />
                            </button>
                            <button onClick={handleNextMonth} className="p-1.5 hover:bg-white rounded-xl text-gray-600 transition-colors">
                                <ChevronRight size={18} />
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center text-xs">
                        {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((d, i) => (
                            <div key={i} className="text-gray-400 font-bold mb-2">{d}</div>
                        ))}

                        {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
                            <div key={`empty-${idx}`} className="h-9"></div>
                        ))}

                        {Array.from({ length: daysInMonth }).map((_, idx) => {
                            const dayNumber = idx + 1;
                            const dateObj = new Date(year, month, dayNumber);
                            const dateStr = dateObj.toISOString().split('T')[0];

                            const isSelected = selectedDate.toDateString() === dateObj.toDateString();
                            const isToday = new Date().toDateString() === dateObj.toDateString();
                            const hasSchedule = schedules[dateStr]?.length > 0;

                            return (
                                <button
                                    key={dayNumber}
                                    onClick={() => setSelectedDate(dateObj)}
                                    className={`relative flex flex-col items-center justify-center h-9 w-full rounded-xl transition-all ${
                                        isSelected 
                                            ? 'bg-brand-dark text-white font-bold shadow-md scale-105' 
                                            : isToday 
                                            ? 'border-2 border-brand-dark text-brand-dark font-bold' 
                                            : 'text-gray-700 hover:bg-gray-100'
                                    }`}
                                >
                                    <span>{dayNumber}</span>
                                    {hasSchedule && !isSelected && (
                                        <span className="w-1.5 h-1.5 bg-brand-dark rounded-full absolute bottom-1"></span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* DETAIL JADWAL */}
                <div className="lg:col-span-7 w-full">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 border-b border-gray-100 pb-4">
                        <div>
                            <h3 className="font-bold text-gray-800 text-lg">Jadwal Hari Ini</h3>
                            <p className="text-xs text-gray-500 capitalize">{selectedDateLabel}</p>
                        </div>
                        <span className="self-start sm:self-auto text-xs bg-brand-light-bg text-brand-dark border border-brand-icon-bg px-3 py-1 rounded-full font-bold">
                            {userType === 'online' ? 'Siswa Online' : 'Siswa Offline'}
                        </span>
                    </div>

                    <div className="space-y-4">
                        {todaySchedules.length > 0 ? (
                            todaySchedules.map((item) => (
                                <div key={item.id} className="flex items-center justify-between p-4 rounded-2xl border border-gray-100 bg-gray-50/50 hover:bg-white hover:shadow-sm transition-all">
                                    <div className="flex items-start gap-3">
                                        <div className="w-2 h-10 bg-brand-dark rounded-full mt-1"></div>
                                        <div>
                                            <h4 className="font-bold text-gray-800 text-sm mb-1">{item.subject}</h4>
                                            <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                                                <span className="flex items-center gap-1">
                                                    <UserIcon size={13} className="text-gray-400" />
                                                    {item.mentor}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <Clock size={13} className="text-gray-400" />
                                                    {item.time}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <span className={`text-xs font-semibold px-3 py-1.5 rounded-xl border flex items-center gap-1 ${
                                            item.status === 'Terabsen Guru' || item.status === 'Hadir'
                                                ? 'bg-green-50 text-green-700 border-green-200' 
                                                : 'text-gray-500 italic bg-white border-gray-200'
                                        }`}>
                                            {(item.status === 'Terabsen Guru' || item.status === 'Hadir') && <CheckCircle2 size={13} />}
                                            {item.status}
                                        </span>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="text-center py-12 px-4 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                                <Calendar className="mx-auto text-gray-300 mb-2" size={32} />
                                <p className="text-gray-600 font-bold text-sm">Tidak Ada Jadwal Kelas</p>
                                <p className="text-gray-400 text-xs mt-1">Belum ada kelas yang dijadwalkan oleh admin/sistem untuk tanggal ini.</p>
                            </div>
                        )}
                    </div>
                </div>

            </div>
        </div>
    );
};

// Sub Component Card Kelas
const CourseCard = ({ id, title, mentor, days, time, progress = 0 }) => {
    const navigate = useNavigate();

    return (
        <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col h-full justify-between">
            <div>
                <div className="h-36 bg-gradient-to-r from-brand-dark via-brand-dark-accent to-black relative"></div>

                <div className="p-6">
                    <div className="w-full bg-gray-100 h-2 rounded-full mb-1 overflow-hidden flex items-center">
                        <div className="bg-brand-dark h-full rounded-full" style={{ width: `${progress}%` }}></div>
                    </div>
                    <span className="text-[10px] text-gray-400 text-right font-medium block mb-4">{progress}%</span>

                    <h3 className="font-bold text-gray-900 text-lg mb-3">{title}</h3>

                    <div className="flex items-center justify-between text-xs text-gray-500 mb-4 bg-gray-50 p-3 rounded-2xl">
                        <span className="flex items-center gap-1.5">
                            <Calendar size={14} className="text-brand-dark" />
                            {days}
                        </span>
                        <span className="flex items-center gap-1.5">
                            <Clock size={14} className="text-brand-dark" />
                            {time}
                        </span>
                    </div>

                    <p className="text-xs text-gray-600 mb-2">
                        Mentor : <span className="font-bold text-brand-dark">{mentor}</span>
                    </p>
                </div>
            </div>

            <div className="px-6 pb-6 pt-0 flex justify-end">
                <button 
                    onClick={() => navigate(`/courses/${id}`)}
                    className="w-full sm:w-auto px-6 py-2.5 border-2 border-brand-dark text-brand-dark text-xs font-bold rounded-xl hover:bg-brand-dark hover:text-white transition-colors"
                >
                    Buka Kelas
                </button>
            </div>
        </div>
    );
};

export default function DashboardSiswa() {
    const [user, setUser] = useState({ name: 'Levina', learning_type: 'offline' });
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [currentDate, setCurrentDate] = useState(new Date());

    // 1. DATA DUMMY KELAS (Terhubung dengan ID ke halaman Kelas.jsx)
    const [courses] = useState([
        {
            id: 1,
            title: "UTBK Matematika Dasar",
            mentor: "Kak Farhan, M.Si",
            days: "Senin & Rabu",
            time: "16:00 - 17:30 WIB",
            progress: 50
        },
        {
            id: 2,
            title: "Bahasa Inggris SNBT & TPS",
            mentor: "Ms. Sarah",
            days: "Selasa & Kamis",
            time: "18:30 - 20:00 WIB",
            progress: 25
        }
    ]);

    // 2. DATA DUMMY JADWAL HARI INI
    const todayStr = new Date().toISOString().split('T')[0];
    const [schedules] = useState({
        [todayStr]: [
            {
                id: 1,
                subject: "UTBK Matematika Dasar - Pertemuan 1",
                mentor: "Kak Farhan, M.Si",
                time: "16:00 - 17:30 WIB",
                status: "Belum Absen"
            }
        ]
    });

    useEffect(() => {
        const storedUser = localStorage.getItem('user_info');
        if (storedUser) {
            try {
                setUser(JSON.parse(storedUser));
            } catch (e) {
                console.error("Error parsing user");
            }
        }
    }, []);

    return (
        <div className="bg-[#F8F9FD] min-h-screen font-sans pb-20">
            <NavigasiSiswa />

            <main className="container mx-auto px-6 pt-28 max-w-6xl">
                {/* HEADER SALAM */}
                <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
                    <div>
                        <h1 className="text-2xl md:text-3xl font-extrabold text-brand-dark">
                            Selamat Datang, {user.name}!
                        </h1>
                        <p className="text-gray-500 text-sm mt-0.5">
                            Lanjutkan Belajarmu!
                        </p>
                    </div>

                    <div className="relative w-full md:w-80">
                        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                        <input 
                            type="text" 
                            placeholder="Cari kelas atau materi..." 
                            className="w-full bg-white border border-gray-200 rounded-full pl-11 pr-4 py-2.5 text-sm outline-none focus:border-brand-dark shadow-sm"
                        />
                    </div>
                </div>

                {/* 1. KALENDER & JADWAL */}
                <ScheduleAndAttendance 
                    selectedDate={selectedDate}
                    setSelectedDate={setSelectedDate}
                    currentDate={currentDate}
                    setCurrentDate={setCurrentDate}
                    schedules={schedules}
                    userType={user.learning_type}
                />

                {/* 2. KELAS YANG TERSEDIA */}
                <div className="mb-10">
                    <h2 className="text-xl font-bold text-gray-900 mb-6 border-l-4 border-brand-dark pl-3">
                        Kelas yang Tersedia
                    </h2>

                    {courses.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {courses.map((course) => (
                                <CourseCard 
                                    key={course.id}
                                    id={course.id}
                                    title={course.title}
                                    mentor={course.mentor}
                                    days={course.days}
                                    time={course.time}
                                    progress={course.progress}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center shadow-sm">
                            <div className="w-12 h-12 bg-gray-50 border border-gray-200 rounded-2xl flex items-center justify-center mx-auto mb-3 text-gray-400">
                                <BookOpen size={24} />
                            </div>
                            <h3 className="text-gray-700 font-bold text-base mb-1">Belum Ada Kelas yang Aktif</h3>
                            <p className="text-gray-400 text-xs max-w-sm mx-auto">
                                Kelas kamu akan tampil di sini setelah kamu membeli paket bimbingan atau setelah disetting oleh admin.
                            </p>
                        </div>
                    )}
                </div>

                {/* 3. TIMELINE TUGAS */}
                <div className="mt-12">
                    <h3 className="font-bold text-gray-900 text-xl mb-6 border-l-4 border-brand-dark pl-3">Timeline Tugas</h3>

                    <div className="flex flex-wrap items-center gap-3 mb-6">
                        <select className="bg-white border border-gray-200 text-gray-600 text-xs font-medium rounded-xl px-4 py-2.5 outline-none shadow-sm cursor-pointer">
                            <option>7 Hari Ke Depan</option>
                            <option>30 Hari Ke Depan</option>
                        </select>

                        <select className="bg-white border border-gray-200 text-gray-600 text-xs font-medium rounded-xl px-4 py-2.5 outline-none shadow-sm cursor-pointer">
                            <option>Urutkan Berdasarkan Tanggal</option>
                            <option>Urutkan Berdasarkan Kelas</option>
                        </select>

                        <div className="relative flex-grow max-w-xs">
                            <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                            <input 
                                type="text" 
                                placeholder="Cari jenis aktivitas atau nama tugas"
                                className="w-full bg-white border border-gray-200 text-xs text-gray-700 pl-10 pr-4 py-2.5 rounded-xl outline-none focus:border-brand-dark shadow-sm"
                            />
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center shadow-sm">
                        <div className="w-12 h-12 bg-gray-50 border border-gray-200 rounded-xl flex items-center justify-center mx-auto mb-3 text-gray-500">
                            <ListTodo size={24} />
                        </div>
                        <p className="text-gray-600 text-sm font-bold">Tidak ada aktivitas tugas mendatang</p>
                        <p className="text-gray-400 text-xs mt-1">Semua tugas kamu sudah selesai atau belum ada tugas baru dari guru.</p>
                    </div>
                </div>

            </main>
        </div>
    );
}