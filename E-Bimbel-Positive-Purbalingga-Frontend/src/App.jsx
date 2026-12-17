import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// =========================================
// 1. IMPORT SEMUA HALAMAN
// =========================================

// --- AUTH & PUBLIC ---
// Pastikan path-nya sesuai dengan folder Anda (misal: ./components/pages/...)
import Home from './components/pages/home';
import LoginPage from './components/pages/login';
import RegisterPage from './components/pages/register';
import ForgotPassword from './components/pages/forgotpassword';
import AllPricingPage from './components/pages/allpricingpage';
import AboutUsPage from './components/pages/aboutuspage';
import AllTutorsPage from './components/pages/alltutorspage';

// --- SISWA ---
import DashboardSiswa from './components/pages/dashboardsiswa';
import TryoutSiswa from './components/pages/tryout';
import IsiTryout from './components/pages/isitryout';
import HasilTryout from './components/pages/hasiltryout';
import PembayaranSiswa from './components/pages/pembayaransiswa';
import HistoryPembayaran from './components/pages/historypembayaran';
import DetailPembayaran from './components/pages/detailpembayaran';
import HasilPembayaran from './components/pages/hasilpembayaran';
import PembahasanTryout from './components/pages/pembahasantryout';
import Rekap from './components/pages/rekap';
import Kelas from './components/pages/kelas';
import ProfileSiswa from './components/pages/profilesiswa';

// --- GURU ---
import DashboardGuru from './components/pages/dashboardguru';
import TryoutGuru from './components/pages/tryoutguru';
import IsiTryoutGuru from './components/pages/isitryoutguru'; // <--- (PENTING) Halaman Input Soal Guru
import RekapGuru from './components/pages/rekapguru';
import KelasGuru from './components/pages/kelasguru';
import AbsensiGuru from './components/pages/absensiguru';
import ProfileGuru from './components/pages/profileguru';

// --- ADMIN ---
import DashboardAdmin from './components/pages/dashboardadmin';
import AdminPaket from './components/pages/adminpaket';
import AdminPembayaran from './components/pages/adminpembayaran';
import AdminPengguna from './components/pages/adminpengguna';
import AdminAbsensi from './components/pages/adminabsensi';

// =========================================
// 2. PRIVATE ROUTE
// =========================================

const getDashboardByRole = (role) => {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'guru') return '/dashboard-guru';
  if (role === 'student') return '/dashboard';
  return '/login';
};

const PrivateRoute = ({ children, allowedRoles }) => {
  const token = localStorage.getItem('auth_token');

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  let user = null;
  try {
    user = JSON.parse(localStorage.getItem('user_info') || 'null');
  } catch (e) {
    user = null;
  }

  if (!user || !user.role) {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_info');
    return <Navigate to="/login" replace />;
  }

  if (Array.isArray(allowedRoles) && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardByRole(user.role)} replace />;
  }

  return children;
};


function App() {
  return (
    <Router>
      <Routes>

        {/* =========================================
            A. PUBLIC ROUTES
           ========================================= */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/pricing" element={<AllPricingPage />} />
        <Route path="/aboutus" element={<AboutUsPage />} />
        <Route path="/tutor" element={<AllTutorsPage />} />

        {/* =========================================
            B. ROUTE SISWA
           ========================================= */}
        <Route path="/dashboard" element={<PrivateRoute allowedRoles={['student']}><DashboardSiswa /></PrivateRoute>} />

        <Route path="/tryout" element={<PrivateRoute allowedRoles={['student']}><TryoutSiswa /></PrivateRoute>} />
        <Route path="/isi-tryout/:id" element={<PrivateRoute allowedRoles={['student']}><IsiTryout /></PrivateRoute>} />
        <Route path="/hasil-tryout" element={<PrivateRoute allowedRoles={['student']}><HasilTryout /></PrivateRoute>} />
        <Route path="/courses/:id" element={<PrivateRoute allowedRoles={['student']}><Kelas /></PrivateRoute>} />
        <Route path="/pembayaran" element={<PrivateRoute allowedRoles={['student']}><PembayaranSiswa /></PrivateRoute>}/>
        <Route path="/pembayaran/history" element={<PrivateRoute allowedRoles={['student']}><HistoryPembayaran /></PrivateRoute>} />
        <Route path="/pembayaran/detail" element={<PrivateRoute allowedRoles={['student']}><DetailPembayaran /></PrivateRoute>} />
        {/* Halaman Pembahasan */}
        <Route path="/pembahasan-tryout/:id" element={<PrivateRoute allowedRoles={['student']}><PembahasanTryout /></PrivateRoute>} />
        <Route path="/rekap" element={<PrivateRoute allowedRoles={['student']}><Rekap /></PrivateRoute>} />
        <Route path="/historypembayaran" element={<PrivateRoute allowedRoles={['student']}><HistoryPembayaran /></PrivateRoute>} />
        <Route path="/profilesiswa" element={<PrivateRoute allowedRoles={['student']}><ProfileSiswa /></PrivateRoute>}/>


        {/* =========================================
            C. ROUTE GURU
           ========================================= */}
        <Route path="/dashboard-guru" element={<PrivateRoute allowedRoles={['guru']}><DashboardGuru /></PrivateRoute>} />

        {/* Halaman List Tryout */}
        <Route path="/tryout-guru" element={<PrivateRoute allowedRoles={['guru']}><TryoutGuru /></PrivateRoute>} />
        <Route path="/rekap-guru" element={<PrivateRoute allowedRoles={['guru']}><RekapGuru /></PrivateRoute>} />
        <Route path="/kelas-guru/:id" element={<PrivateRoute allowedRoles={['guru']}><KelasGuru /></PrivateRoute>} />

        {/* ✅ (FIX 404) ROUTE INPUT SOAL GURU */}
        {/* URL ini dipanggil saat Anda klik tombol "Kelola Soal" */}
        <Route
          path="/teacher/tryouts/:id/questions"
          element={<PrivateRoute allowedRoles={['guru']}><IsiTryoutGuru /></PrivateRoute>}
        />
        <Route path="/absensi-guru" element={<PrivateRoute allowedRoles={['guru']}><AbsensiGuru /></PrivateRoute>} />
        <Route path="/profileguru" element={<PrivateRoute allowedRoles={['guru']}><ProfileGuru /></PrivateRoute>} /> {/* Bisa pakai ProfileGuru untuk sementara */}


        {/* =========================================
            D. ROUTE ADMIN
           ========================================= */}
        <Route path="/admin/dashboard" element={<PrivateRoute allowedRoles={['admin']}><DashboardAdmin /></PrivateRoute>} />
        <Route path="/admin/paket" element={<PrivateRoute allowedRoles={['admin']}><AdminPaket /></PrivateRoute>} />
        <Route path="/admin/pembayaran" element={<PrivateRoute allowedRoles={['admin']}><AdminPembayaran /></PrivateRoute>} />
        <Route path="/admin/pengguna" element={<PrivateRoute allowedRoles={['admin']}><AdminPengguna /></PrivateRoute>} />
        <Route path="/admin/absensi" element={<PrivateRoute allowedRoles={['admin']}><AdminAbsensi /></PrivateRoute>} />


        {/* =========================================
            E. FALLBACK (Jika halaman tidak ditemukan)
           ========================================= */}
        <Route path="*" element={
          <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
            <h1 className="text-4xl font-bold text-red-800 mb-2">404</h1>
            <p className="text-gray-600">Halaman yang Anda cari tidak ditemukan.</p>
            <a href="/" className="mt-4 text-blue-600 hover:underline">Kembali ke Beranda</a>
          </div>
        } />

      </Routes>
    </Router>
  );
}

export default App;