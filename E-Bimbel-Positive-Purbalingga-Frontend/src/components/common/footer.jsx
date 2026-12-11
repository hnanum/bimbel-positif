import React from 'react';

const InstagramIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M17.5 6.5h.01" />
    </svg>
);
const PhoneIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
    </svg>
);
const FacebookIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3V2z" />
    </svg>
);

export default function Footer() {
    return (
        <footer className="bg-brand-dark text-white">
            {/* Reduced vertical padding from py-10 to py-6 */}
            <div className="container mx-auto px-6 py-6">
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 items-center">
                    <div className="md:col-span-2">
                        <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-4">
                            {/* Logo size reduced from w-24 h-24 to w-14 h-14 */}
                            <div className="w-14 h-14 bg-white rounded-full flex items-center justify-center p-2.5 flex-shrink-0 shadow-sm">
                                <img src="/assets/logo.png" alt="Logo Bimbel Positif" className="h-full w-full object-contain" />
                            </div>
                            <div>
                                {/* Title size reduced to text-lg */}
                                <h3 className="font-bold text-lg">Positive Belajar, Gemilang Prestasi</h3>
                                <hr className="my-2 border-gray-400/40 max-w-xs mx-auto sm:mx-0" />
                                {/* Description text reduced to text-xs */}
                                <p className="text-gray-300 text-xs max-w-sm leading-relaxed">
                                    Desa Sokawera RT 01, RW 03 Kecamatan Padamara, Kabupaten Purbalingga
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="text-center sm:text-left">
                        {/* Heading size reduced to text-base */}
                        <h3 className="font-bold text-base mb-2">Hubungi Kami</h3>
                        {/* Links spacing & text size reduced */}
                        <div className="space-y-2 text-xs">
                            <a href="#" className="flex items-center justify-center sm:justify-start space-x-2.5 text-gray-200 hover:text-white transition-colors">
                                <InstagramIcon />
                                <span>@bimbelpositive</span>
                            </a>
                            <a href="#" className="flex items-center justify-center sm:justify-start space-x-2.5 text-gray-200 hover:text-white transition-colors">
                                <PhoneIcon />
                                <span>+62 858-7848-4800</span>
                            </a>
                            <a href="#" className="flex items-center justify-center sm:justify-start space-x-2.5 text-gray-200 hover:text-white transition-colors">
                                <FacebookIcon />
                                <span>Bimbingan Belajar Positive</span>
                            </a>
                        </div>
                    </div>
                </div>

            </div>
        </footer>
    );
}