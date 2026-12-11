import React from 'react';
import { Link } from 'react-router-dom';

export default function HeroSection() {
    return (
        <section className="relative bg-brand-light-bg pt-28 pb-16 lg:pt-32 lg:pb-24 overflow-hidden">
            {/* Background pattern & blur */}
            <div className="absolute inset-0 z-0 opacity-[0.4]" style={{ backgroundImage: 'radial-gradient(#800000 0.5px, transparent 0.5px)', backgroundSize: '24px 24px' }}></div>
            <div className="absolute top-0 left-0 -ml-20 -mt-20 w-96 h-96 bg-brand-icon-bg rounded-full blur-3xl opacity-30 animate-pulse"></div>
            <div className="absolute bottom-0 right-0 -mr-20 -mb-20 w-80 h-80 bg-brand-dark rounded-full blur-[100px] opacity-10"></div>
            
            <div className="container mx-auto px-6 relative z-10">
                <div className="flex flex-col lg:flex-row items-center gap-8 lg:gap-12">
                    
                    {/* SISI KIRI: TEKS & TOMBOL */}
                    <div className="w-full lg:w-1/2 text-center lg:text-left">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-brand-icon-bg shadow-sm mb-6 animate-fade-in-up">
                            <span className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-dark opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-dark"></span>
                            </span>
                            <span className="text-xs font-bold text-brand-dark tracking-wide uppercase">Bimbel Terbaik #1</span>
                        </div>
                        <h1 className="text-4xl md:text-5xl lg:text-5xl font-extrabold text-gray-900 leading-tight mb-6">
                            Positive <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-dark to-brand-dark-accent">Belajar</span>,<br />
                            Gemilang Prestasi
                        </h1>
                        <p className="text-base md:text-lg text-gray-600 mb-8 leading-relaxed max-w-lg mx-auto lg:mx-0">
                            Metode belajar yang <strong>adaptif</strong> dan <strong>menyenangkan</strong>. Kami membantu siswa tidak hanya menghafal, tapi memahami konsep hingga ke akarnya.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                            <Link to="/register" className="group relative px-7 py-3.5 bg-brand-dark text-white font-bold rounded-xl shadow-lg shadow-brand-dark/30 hover:shadow-brand-dark/50 transition-all duration-300 hover:-translate-y-1 overflow-hidden">
                                <span className="relative z-10">Daftar Sekarang</span>
                                <div className="absolute inset-0 h-full w-full bg-gradient-to-r from-brand-dark-accent to-brand-dark opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                            </Link>
                            <Link to="/pricing" className="px-7 py-3.5 bg-white text-brand-dark border-2 border-brand-dark/10 font-bold rounded-xl hover:bg-gray-50 hover:border-brand-dark transition-all duration-300">
                                Lihat Paket Belajar
                            </Link>
                        </div>
                    </div>

                    {/* SISI KANAN: GAMBAR MURID & IKON (UKURAN DIPERKECIL & DITENGAHKAN) */}
                    <div className="w-full lg:w-1/2 relative mt-8 lg:mt-0 flex justify-center">
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] h-[90%] bg-gradient-to-tr from-brand-beige-header to-transparent rounded-full opacity-50 blur-3xl -z-10"></div>
                        
                        {/* Wrapper Utama Gambar (Maksimal Lebar Dibatasi) */}
                        <div className="relative w-full max-w-sm sm:max-w-md lg:max-w-md">
                            {/* Gambar Murid (Dikecilkan) */}
                            <img 
                                src="/assets/murid_landing_page.png" 
                                alt="Siswa Bimbel Positif" 
                                className="w-full h-auto object-contain drop-shadow-xl relative z-10 hover:scale-[1.01] transition-transform duration-500 mx-auto"
                            />
                            
                            {/* IKON 1: LAPTOP (Dipindah posisi lebih pas ke tengah) */}
                            <div className="absolute left-0 top-12 sm:-left-4 sm:top-16 animate-float z-20">
                                <div className="relative w-20 h-20 sm:w-24 sm:h-24 bg-brand-dark rounded-full shadow-lg flex items-center justify-center">
                                    <img 
                                        src="/assets/laptop.png" 
                                        alt="Online Learning" 
                                        className="absolute w-[120%] max-w-none -top-3 -left-3 drop-shadow-md" 
                                    />
                                </div>
                            </div>

                            {/* IKON 2: TOPI WISUDA (Dipindah posisi lebih pas ke tengah) */}
                            <div className="absolute right-0 bottom-12 sm:-right-4 sm:bottom-16 animate-float delay-1000 z-20">
                                <div className="relative w-16 h-16 sm:w-20 sm:h-20 bg-brand-dark rounded-full shadow-lg flex items-center justify-center">
                                    <img 
                                        src="/assets/topiwisuda.png" 
                                        alt="Success" 
                                        className="absolute w-[130%] max-w-none -bottom-2 -right-2 drop-shadow-md transform rotate-12" 
                                    />
                                </div>
                            </div>

                        </div>
                    </div>

                </div>
            </div>
        </section>
    );
}