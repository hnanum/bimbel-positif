import React, { useState, useEffect } from "react";
import NavigasiAdmin from "../common/navigasiadmin";
import api from "../../api";
import {
  Users,
  BookOpen,
  Calendar,
  TrendingUp,
  Loader2,
  User,
  ArrowRight,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const DashboardAdmin = () => {
  const navigate = useNavigate();

  // ==========================================
  // 1. STATE MANAGEMENT
  // ==========================================
  const [isLoading, setIsLoading] = useState(true);
  const [userName, setUserName] = useState("Admin");

  // State Statistik (Card Atas)
  const [stats, setStats] = useState({
    totalPengajar: 0,
    totalSiswa: 0,
    totalPaket: 0,
    absenHariIni: 0,
  });

  // State Data Tabel (Bawah)
  const [newestTeachers, setNewestTeachers] = useState([]);
  const [newestStudents, setNewestStudents] = useState([]);

  // ==========================================
  // 2. FETCH DATA DARI API
  // ==========================================
  useEffect(() => {
    fetchDashboardData();

    // Ambil nama admin dari localStorage (jika ada)
    const userInfo = JSON.parse(localStorage.getItem("user_info"));
    if (userInfo && userInfo.name) {
      setUserName(userInfo.name);
    }
  }, []);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      // Panggil Endpoint: /admin/stats
      const response = await api.get("/admin/stats");
      const { stats, newest_teachers, newest_students } = response.data;

      // Masukkan data backend ke state frontend
      setStats({
        totalPengajar: stats.total_teachers,
        totalSiswa: stats.total_students,
        totalPaket: stats.total_packages,
        absenHariIni: stats.attendance_today,
      });

      setNewestTeachers(newest_teachers);
      setNewestStudents(newest_students);
    } catch (error) {
      console.error("Gagal memuat dashboard:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-[#F8F9FD] font-sans overflow-hidden">
      {/* Sidebar Navigasi */}
      <NavigasiAdmin />

      {/* Konten Utama */}
      <div className="flex-1 flex flex-col h-screen relative ml-64 overflow-y-auto">
        {/* Header */}
        <header className="bg-white/80 backdrop-blur-md sticky top-0 z-30 px-8 py-4 border-b border-gray-100 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-extrabold text-[#67051a]">
              Dashboard Overview
            </h1>
            <p className="text-sm text-gray-500">
              Selamat datang kembali, {userName}!
            </p>
          </div>
          <div className="w-10 h-10 bg-[#67051a] rounded-full flex items-center justify-center text-white font-bold shadow-md">
            {userName.charAt(0)}
          </div>
        </header>

        {/* Isi Dashboard */}
        <div className="p-8">
          {isLoading ? (
            <div className="h-[60vh] flex flex-col items-center justify-center">
              <Loader2 className="animate-spin text-[#67051a] mb-4" size={40} />
              <p className="text-gray-500">Sedang memuat statistik...</p>
            </div>
          ) : (
            <>
              {/* 1. KARTU STATISTIK (4 Kotak Atas) */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <StatCard
                  title="Total Pengajar"
                  value={stats.totalPengajar}
                  icon={<Users size={24} />}
                  color="bg-blue-500"
                />
                <StatCard
                  title="Total Siswa"
                  value={stats.totalSiswa}
                  icon={<User size={24} />}
                  color="bg-emerald-500"
                />
                <StatCard
                  title="Paket Aktif"
                  value={stats.totalPaket}
                  icon={<BookOpen size={24} />}
                  color="bg-purple-500"
                />
                <StatCard
                  title="Absensi Hari Ini"
                  value={stats.absenHariIni}
                  icon={<Calendar size={24} />}
                  color="bg-orange-500"
                />
              </div>

              {/* 2. TABEL AKTIVITAS TERBARU (2 Kolom Bawah) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Tabel Guru Terbaru */}
                <ActivityTable
                  title="Pengajar Terbaru"
                  data={newestTeachers}
                  type="guru"
                  linkTo="/admin/pengguna"
                />

                {/* Tabel Siswa Terbaru */}
                <ActivityTable
                  title="Siswa Terbaru"
                  data={newestStudents}
                  type="siswa"
                  linkTo="/admin/pengguna"
                />
              </div>
              {/* 3. ANALISIS KEHADIRAN */}
              <DashboardAttendanceAnalytics />
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// ==========================================
// SUB-COMPONENTS (Agar kode rapi)
// ==========================================

const StatCard = ({ title, value, icon, color }) => (
  <div className="bg-white p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow border border-gray-100 flex flex-col justify-between h-32">
    <div className="flex justify-between items-start">
      <div>
        <h3 className="text-gray-500 text-xs font-bold uppercase tracking-wide mb-1">
          {title}
        </h3>
        <p className="text-3xl font-extrabold text-gray-800">{value}</p>
      </div>
      <div className={`p-3 rounded-xl text-white shadow-lg ${color}`}>
        {icon}
      </div>
    </div>
  </div>
);

const ActivityTable = ({ title, data, type, linkTo }) => (
  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col h-full overflow-hidden">
    <div className="p-6 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
      <h3 className="font-bold text-gray-800 text-lg flex items-center gap-2">
        {type === "guru" ? (
          <Users size={18} className="text-blue-500" />
        ) : (
          <User size={18} className="text-emerald-500" />
        )}
        {title}
      </h3>
      <a
        href={linkTo}
        className="text-xs font-bold text-[#67051a] flex items-center gap-1 hover:underline"
      >
        Lihat Semua <ArrowRight size={12} />
      </a>
    </div>
    <div className="p-0">
      <table className="w-full">
        <tbody className="text-sm">
          {data.length > 0 ? (
            data.map((item, idx) => (
              <tr
                key={idx}
                className="border-b border-gray-50 hover:bg-gray-50 transition-colors last:border-0"
              >
                <td className="py-4 px-6 font-medium text-gray-700">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white ${type === "guru" ? "bg-blue-400" : "bg-emerald-400"}`}
                    >
                      {item.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-bold text-gray-800">{item.name}</p>
                      <p className="text-xs text-gray-400">{item.email}</p>
                    </div>
                  </div>
                </td>
                <td className="py-4 px-6 text-right text-gray-400 text-xs">
                  {new Date(item.created_at).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "short",
                  })}
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td
                colSpan="2"
                className="py-8 text-center text-gray-400 text-sm"
              >
                Belum ada data terbaru.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  </div>
);

/* ==========================================
   ANALISIS KEHADIRAN - DASHBOARD ADMIN
   ========================================== */

const AttendanceDonutCard = ({ title, summary, type }) => {
  const total = Number(summary?.total_records || 0);
  const counts = summary?.counts || {};

  const statuses = [
    { name: "Hadir", color: "#10B981" },
    { name: "Izin", color: "#3B82F6" },
    { name: "Sakit", color: "#F59E0B" },
    { name: "Alpha", color: "#EF4444" },
  ];

  const hadirPercent =
    total > 0 ? (Number(counts.Hadir || 0) / total) * 100 : 0;

  let currentPosition = 0;

  const gradientStops = statuses.map((status) => {
    const percentage =
      total > 0 ? (Number(counts[status.name] || 0) / total) * 100 : 0;

    const start = currentPosition;
    currentPosition += percentage;

    return `${status.color} ${start}% ${currentPosition}%`;
  });

  const gradient =
    total > 0
      ? `conic-gradient(${gradientStops.join(", ")})`
      : "conic-gradient(#F1F3F7 0% 100%)";

  return (
    <div className="bg-white rounded-2xl shadow-sm hover:shadow-md transition-shadow duration-300 border border-gray-100 p-6 h-full">
      <div className="flex items-center justify-between border-b border-gray-50 pb-4">
        <div>
          <h3 className="font-bold text-gray-800 text-lg">{title}</h3>

          <p className="text-xs text-gray-400 mt-1">
            Distribusi status presensi
          </p>
        </div>

        <div
          className={`p-3 rounded-xl ${
            type === "student"
              ? "bg-emerald-50 text-emerald-500"
              : "bg-blue-50 text-blue-500"
          }`}
        >
          {type === "student" ? <User size={20} /> : <Users size={20} />}
        </div>
      </div>

      {total === 0 ? (
        <div className="flex flex-col justify-center items-center py-16">
          <div className="w-28 h-28 rounded-full border-[14px] border-gray-100 flex items-center justify-center">
            <span className="text-xs text-gray-400">No Data</span>
          </div>

          <p className="text-sm text-gray-400 mt-5">Belum ada data presensi.</p>
        </div>
      ) : (
        <>
          <div className="flex justify-center py-7">
            <div
              className="relative w-44 h-44 rounded-full transition-all duration-500"
              style={{
                background: gradient,
                transform: "rotate(-90deg)",
              }}
            >
              <div
                className="absolute inset-[18px] bg-white rounded-full flex flex-col items-center justify-center"
                style={{ transform: "rotate(90deg)" }}
              >
                <span className="text-3xl font-extrabold text-gray-800 tracking-tight">
                  {hadirPercent.toFixed(1)}%
                </span>

                <span className="text-xs font-medium text-gray-400 mt-1">
                  Hadir
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-5 gap-y-4 border-t border-gray-50 pt-5">
            {statuses.map((status) => {
              const count = Number(counts[status.name] || 0);

              return (
                <div
                  key={status.name}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: status.color }}
                    />

                    <span className="text-xs text-gray-500">{status.name}</span>
                  </div>

                  <span className="text-xs font-bold text-gray-700">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>

          <p className="text-center text-xs text-gray-400 mt-5">
            Total {total} catatan presensi per sesi
          </p>
        </>
      )}
    </div>
  );
};

const DashboardAttendanceAnalytics = () => {
  const localDate = (daysAgo = 0) => {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const [startDate, setStartDate] = useState(() => localDate(29));
  const [endDate, setEndDate] = useState(() => localDate());
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    if (!startDate || !endDate || startDate > endDate) {
      setAnalytics(null);
      setError("Rentang tanggal tidak valid.");
      setLoading(false);
      return () => {
        active = false;
      };
    }

    const loadAnalytics = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await api.get("/admin/absensi/analytics", {
          params: {
            start_date: startDate,
            end_date: endDate,
          },
        });

        if (!active) return;

        if (!response.data?.students || !response.data?.teachers) {
          throw new Error("Format data analisis tidak sesuai.");
        }

        setAnalytics(response.data);
      } catch (err) {
        if (!active) return;

        setAnalytics(null);
        setError(
          err.response?.data?.message ||
            err.message ||
            "Gagal memuat analisis kehadiran.",
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadAnalytics();

    return () => {
      active = false;
    };
  }, [startDate, endDate]);

  return (
    <section className="mt-8 space-y-6">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <h2 className="text-lg font-bold text-gray-800">
              Analisis Kehadiran
            </h2>

            <p className="text-xs text-gray-400 mt-1">
              Ringkasan presensi guru dan siswa berdasarkan periode.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              aria-label="Tanggal mulai analisis"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-gray-50 border border-gray-100 rounded-xl px-3 py-2 text-xs text-gray-600 focus:outline-none focus:border-[#67051a]"
            />

            <span className="text-xs text-gray-400">sampai</span>

            <input
              aria-label="Tanggal akhir analisis"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-gray-50 border border-gray-100 rounded-xl px-3 py-2 text-xs text-gray-600 focus:outline-none focus:border-[#67051a]"
            />
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="bg-red-50 border border-red-100 rounded-xl p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 flex justify-center items-center gap-3 text-gray-500 text-sm">
          <Loader2 size={20} className="animate-spin text-[#67051a]" />
          Memuat analisis kehadiran...
        </div>
      ) : analytics ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <AttendanceDonutCard
            title="Kehadiran Siswa"
            summary={analytics.students}
            type="student"
          />

          <AttendanceDonutCard
            title="Kehadiran Guru"
            summary={analytics.teachers}
            type="guru"
          />
        </div>
      ) : null}

      <p className="text-xs text-gray-400">
        Persentase berdasarkan catatan presensi per sesi yang telah tersimpan,
        bukan seluruh sesi wajib.
      </p>
    </section>
  );
};

export default DashboardAdmin;
