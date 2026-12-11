import React, { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { ChevronDown, ChevronUp } from 'lucide-react';
import NavigasiSiswa from '../../components/common/navigasisiswa';
import api from '../../api';

export default function Rekap() {
    const [loading, setLoading] = useState(false);
    const [expandedSubject, setExpandedSubject] = useState(1); // Default open mapel pertama

    // Data Dummy Grafik Sesuai Gambar
    const [pieData] = useState([
        { name: 'Matematika', value: 35, color: '#4A1113' },
        { name: 'Bahasa Indonesia', value: 25, color: '#8C6D58' },
        { name: 'Biologi', value: 15, color: '#B85235' },
        { name: 'Fisika', value: 15, color: '#D9C8B4' },
        { name: 'Bahasa Inggris', value: 10, color: '#E5E0DB' },
    ]);

    const [lineData] = useState([
        { name: 'Matematika', hadir: 9, tidakHadir: 1 },
        { name: 'Bahasa Indonesia', hadir: 10, tidakHadir: 0 },
        { name: 'Bahasa Inggris', hadir: 9, tidakHadir: 1 },
        { name: 'Biologi', hadir: 8, tidakHadir: 2 },
        { name: 'Fisika', hadir: 6, tidakHadir: 4 },
    ]);

    // Data Dummy Tabel Rekap Per Mapel
    const [subjectDetails] = useState([
        {
            id: 1,
            subject_name: 'Matematika Dasar',
            total_attendance: '9/10',
            average_score: '95.00',
            weeks: [
                { week: 'Minggu Ke 1', topic: 'Persamaan Linier', attendance: 'Hadir', presensi_time: '16 : 23 : 50', score: '90.00 / 100', work_date: '10 / 05 / 2025' },
                { week: 'Minggu Ke 2', topic: 'Rasional Integral', attendance: 'Hadir', presensi_time: '16 : 23 : 50', score: '65.75 / 100', work_date: '10 / 05 / 2025' },
                { week: 'Minggu Ke 3', topic: 'Bangun Datar dan Bangun Ruang', attendance: 'Tidak Hadir', presensi_time: '-', score: '80.50 / 100', work_date: '10 / 05 / 2025' },
                { week: 'Minggu Ke 4', topic: 'Konversi Matrix 1, 2, dan 3 Dimensi', attendance: 'Hadir', presensi_time: '16 : 23 : 50', score: '100 / 100', work_date: '10 / 05 / 2025' },
                { week: 'Minggu Ke 5', topic: 'Logaritma & Eksponen', attendance: 'Hadir', presensi_time: '16 : 00 : 00', score: '', work_date: '' }, // Contoh jika minggu ini belum ada tryout
            ]
        },
        {
            id: 2,
            subject_name: 'Bahasa Indonesia',
            total_attendance: '10/10',
            average_score: '85.00',
            weeks: []
        },
        {
            id: 3,
            subject_name: 'Bahasa inggris',
            total_attendance: '10/10',
            average_score: '85.00',
            weeks: []
        }
    ]);

    const toggleAccordion = (id) => {
        setExpandedSubject(expandedSubject === id ? null : id);
    };

    return (
        <div className="min-h-screen bg-[#F8F9FD] font-sans text-gray-800 pb-20">
            <NavigasiSiswa />

            <main className="pt-28 px-4 md:px-8 max-w-6xl mx-auto">
                
                {loading ? (
                    <div className="text-center py-20"><p className="animate-pulse text-gray-500 text-sm">Memuat data rekap...</p></div>
                ) : (
                    <>
                        {/* 1. SEKSI GRAFIK */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-10">
                            
                            {/* DONUT CHART (RATA-RATA MAPEL) */}
                            <div className="lg:col-span-5 bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col justify-between">
                                <h3 className="font-extrabold text-sm text-brand-dark mb-4">Rata-rata Keseluruhan Mapel</h3>
                                
                                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 h-52">
                                    <div className="w-full sm:w-1/2 h-full">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={65} paddingAngle={2} dataKey="value">
                                                    {pieData.map((entry, index) => (
                                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                                    ))}
                                                </Pie>
                                                <Tooltip />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>

                                    {/* Custom Legend Samping */}
                                    <div className="w-full sm:w-1/2 space-y-2 text-xs">
                                        {pieData.map((item, idx) => (
                                            <div key={idx} className="flex items-center gap-2">
                                                <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }}></span>
                                                <span className="text-gray-700 font-medium truncate">{item.name}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* LINE CHART (REKAP ABSENSI) */}
                            <div className="lg:col-span-7 bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col justify-between">
                                <h3 className="font-extrabold text-sm text-brand-dark mb-4">Grafik Rekap Keseluruhan Absensi</h3>
                                
                                <div className="h-52 w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={lineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                                            <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#6b7280' }} />
                                            <YAxis tick={{ fontSize: 10, fill: '#6b7280' }} domain={[0, 10]} />
                                            <Tooltip />
                                            <Line type="monotone" dataKey="hadir" stroke="#800000" strokeWidth={2} dot={{ r: 4, fill: '#800000' }} name="Hadir" />
                                            <Line type="monotone" dataKey="tidakHadir" stroke="#CBBBA0" strokeWidth={2} dot={{ r: 4, fill: '#CBBBA0' }} name="Tidak Hadir" />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>

                                {/* Custom Legend Line */}
                                <div className="flex justify-end gap-6 text-[11px] font-semibold text-gray-600 mt-2">
                                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#800000]"></span> Hadir</span>
                                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#CBBBA0]"></span> Tidak Hadir</span>
                                </div>
                            </div>

                        </div>

                        {/* 2. SEKSI ACCORDION REKAP MAPEL */}
                        <div className="space-y-4">
                            {subjectDetails.map((subject) => (
                                <div key={subject.id} className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden transition-all">
                                    
                                    {/* Header Accordion */}
                                    <button 
                                        onClick={() => toggleAccordion(subject.id)} 
                                        className="w-full p-6 flex items-center justify-between text-left hover:bg-gray-50/50 transition-colors"
                                    >
                                        <div>
                                            <h3 className="font-extrabold text-lg text-brand-dark mb-2">{subject.subject_name}</h3>
                                            <div className="text-xs text-gray-500 space-y-1 font-medium">
                                                <p>Total Kehadiran : <span className="font-bold text-gray-800">{subject.total_attendance}</span></p>
                                                <p>Rata-rata Nilai : <span className="font-bold text-gray-800">{subject.average_score}</span></p>
                                            </div>
                                        </div>
                                        
                                        <div className="p-2 rounded-full bg-gray-50 text-gray-400">
                                            {expandedSubject === subject.id ? <ChevronUp size={20}/> : <ChevronDown size={20}/>}
                                        </div>
                                    </button>

                                    {/* Body Accordion (Tabel Rinci) */}
                                    {expandedSubject === subject.id && (
                                        <div className="px-6 pb-6 pt-2 overflow-x-auto">
                                            {subject.weeks && subject.weeks.length > 0 ? (
                                                <table className="w-full text-left border-collapse">
                                                    <thead>
                                                        <tr className="bg-gray-50 text-gray-700 text-xs font-bold rounded-xl">
                                                            <th className="py-3 px-4 rounded-l-xl">Minggu Ke -</th>
                                                            <th className="py-3 px-4">Judul Topik</th>
                                                            <th className="py-3 px-4">Absensi</th>
                                                            <th className="py-3 px-4">Waktu Presensi</th>
                                                            <th className="py-3 px-4">Nilai Tryout</th>
                                                            <th className="py-3 px-4 rounded-r-xl">Waktu Pengerjaan</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-gray-50 text-xs text-gray-700">
                                                        {subject.weeks.map((row, idx) => (
                                                            <tr key={idx} className="hover:bg-gray-50/30 transition-colors">
                                                                <td className="py-4 px-4 font-semibold text-gray-800">{row.week}</td>
                                                                <td className="py-4 px-4 font-medium">{row.topic}</td>
                                                                <td className="py-4 px-4">
                                                                    {row.attendance === 'Hadir' ? (
                                                                        <span className="px-3 py-1 bg-green-50 text-green-600 border border-green-100 rounded-full font-bold text-[10px]">
                                                                            Hadir
                                                                        </span>
                                                                    ) : row.attendance === 'Tidak Hadir' ? (
                                                                        <span className="px-3 py-1 bg-red-50 text-red-600 border border-red-100 rounded-full font-bold text-[10px]">
                                                                            Tidak Hadir
                                                                        </span>
                                                                    ) : (
                                                                        <span className="text-gray-400 italic">-</span>
                                                                    )}
                                                                </td>
                                                                <td className="py-4 px-4 font-mono text-gray-600">{row.presensi_time}</td>
                                                                <td className="py-4 px-4 font-bold text-gray-800">{row.score}</td>
                                                                <td className="py-4 px-4 text-gray-500">{row.work_date}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            ) : (
                                                <div className="text-center py-8 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                                                    <p className="text-gray-500 font-bold text-xs">Belum Ada Riwayat Pengerjaan</p>
                                                    <p className="text-gray-400 text-[11px] mt-0.5">Riwayat nilai dan kehadiran materi akan tampil di sini.</p>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                </div>
                            ))}
                        </div>
                    </>
                )}

            </main>
        </div>
    );
}