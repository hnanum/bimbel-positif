import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Trash2,
  Search,
  BookOpen,
  Clock,
  Edit,
  FileText,
  X, // Icon Close untuk modal
} from "lucide-react";
import NavigasiGuru from "../common/navigasiguru";
import api from "../../api";

const TryoutGuru = () => {
  const navigate = useNavigate();

  // =========================================
  // 1. STATE MANAGEMENT
  // =========================================
  const [loading, setLoading] = useState(true);
  const [tryouts, setTryouts] = useState([]);
  const [courses, setCourses] = useState([]); // State Baru: Menampung Mapel dari DB
  const [searchQuery, setSearchQuery] = useState("");
  const [showModal, setShowModal] = useState(false);

  // State Modal Create
  const [formData, setFormData] = useState({
    title: "",
    course_id: "",
    subject: "",
    duration: 60,
    status: "active",
    exam_type: "tryout",
    class_session_id: "",
  });
  const [classSessions, setClassSessions] = useState([]);
  const [sessionDate, setSessionDate] = useState("");
  const [creatingOnlineSession, setCreatingOnlineSession] = useState(false);

  // =========================================
  // 2. FETCH DATA (TRYOUTS & COURSES)
  // =========================================
  const fetchData = async () => {
    try {
      setLoading(true);

      // A. Ambil Data Tryout
      const resTryouts = await api.get("/teacher/tryouts");
      setTryouts(resTryouts.data);

      // B. Ambil Data Kelas (Sebagai Mata Pelajaran)
      // Ambil hanya kelas yang diampu guru login
      const resCourses = await api.get("/teacher/attendance/classes");
      setCourses(resCourses.data.data || []);
    } catch (error) {
      console.error("Gagal memuat data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // =========================================
  // 3. HANDLER ACTIONS
  // =========================================

  const handleCourseChange = async (courseId) => {
    setFormData((prev) => ({
      ...prev,
      course_id: courseId,
      class_session_id: "",
    }));

    setClassSessions([]);

    if (!courseId) return;

    try {
      const response = await api.get(
        `/teacher/attendance/classes/${courseId}/sessions`,
      );

      const sessions = response.data.sessions || [];

      setClassSessions(
        sessions.filter(
          (session) =>
            session.session_type === "online_mandiri" &&
            session.status === "open", //sesi Pre-Test harus terbuka.
        ),
      );
    } catch (error) {
      console.error("Gagal mengambil sesi kelas:", error);
    }
  };

  //membuat sesi online mandiri
  const handleCreateOnlineSession = async () => {
    if (!formData.course_id) {
      alert("Pilih kelas terlebih dahulu.");
      return;
    }

    if (!sessionDate) {
      alert("Pilih tanggal pertemuan Online Mandiri.");
      return;
    }

    if (creatingOnlineSession) return;

    const confirmed = window.confirm(
      `Buat sesi Online Mandiri tanggal ${sessionDate}?`,
    );

    if (!confirmed) return;

    const courseId = formData.course_id;

    setCreatingOnlineSession(true);

    try {
      const response = await api.post("/teacher/tryouts/online-sessions", {
        course_id: courseId,
        session_date: sessionDate,
      });

      const session = response.data?.data;

      if (!session?.id) {
        throw new Error("ID sesi tidak diterima dari backend.");
      }

      // Membaca ulang daftar sesi dari database
      const sessionsResponse = await api.get(
        `/teacher/attendance/classes/${courseId}/sessions`,
      );

      const sessions = sessionsResponse.data?.sessions || [];

      setClassSessions(
        sessions.filter(
          (item) =>
            item.session_type === "online_mandiri" && item.status === "open",
        ),
      );

      // Otomatis pilih sesi yang berhasil dibuat
      setFormData((prev) =>
        String(prev.course_id) === String(courseId)
          ? { ...prev, class_session_id: String(session.id) }
          : prev,
      );

      alert(response.data?.message || "Sesi berhasil dibuat.");
    } catch (error) {
      console.error("Gagal membuat sesi Online Mandiri:", error);

      const errors = error.response?.data?.errors;
      const firstError = errors ? Object.values(errors).flat()[0] : null;

      alert(
        firstError ||
          error.response?.data?.message ||
          error.message ||
          "Gagal membuat sesi Online Mandiri.",
      );
    } finally {
      setCreatingOnlineSession(false);
    }
  };

  const handleCreate = async () => {
    // 1. Validasi input wajib
    if (
      !formData.title.trim() ||
      !formData.course_id ||
      !formData.subject.trim()
    ) {
      alert("Judul, Kelas, dan Mata Pelajaran wajib diisi!");
      return;
    }

    // 2. Pre-Test wajib memiliki sesi Online Mandiri
    if (formData.exam_type === "pretest" && !formData.class_session_id) {
      alert("Pre-Test wajib memilih sesi Online Mandiri.");
      return;
    }

    try {
      // 3. Simpan Tryout ke backend
      await api.post("/teacher/tryouts", {
        ...formData,
        subject: formData.subject.trim(),
        class_session_id:
          formData.exam_type === "pretest" ? formData.class_session_id : null,
      });

      // 4. Reset form setelah berhasil
      setFormData({
        title: "",
        course_id: "",
        subject: "",
        duration: 60,
        status: "active",
        exam_type: "tryout",
        class_session_id: "",
      });

      setClassSessions([]);

      // 5. Tutup modal
      setShowModal(false);

      // 6. Perbarui daftar Tryout
      await fetchData();

      alert("Tryout berhasil dibuat!");
    } catch (error) {
      console.error("Gagal membuat tryout:", error);

      const validationErrors = error.response?.data?.errors;
      const firstError = validationErrors
        ? Object.values(validationErrors).flat()[0]
        : null;

      alert(
        firstError || error.response?.data?.message || "Gagal membuat tryout.",
      );
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Yakin ingin menghapus Tryout ini?")) return;

    try {
      await api.delete(`/teacher/tryouts/${id}`);
      setTryouts((prev) => prev.filter((t) => t.id !== id));
    } catch (error) {
      console.error(error);
      alert("Gagal menghapus tryout.");
    }
  };

  const handleManageQuestions = (tryoutItem) => {
    // Arahkan ke halaman input soal (Sesuaikan route Anda)
    navigate(`/teacher/tryouts/${tryoutItem.id}/questions`);
  };

  // Filter Pencarian
  const filteredTryouts = tryouts.filter(
    (item) =>
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.subject.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-800">
      <NavigasiGuru />

      <main className="pt-24 pb-20 px-4 md:px-8 max-w-7xl mx-auto">
        {/* HEADER SECTION */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-red-900">
              Manajemen Tryout
            </h1>
            <p className="text-gray-500 mt-1">
              Buat, edit, dan kelola soal ujian untuk siswa.
            </p>
          </div>

          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-red-900 text-white px-5 py-3 rounded-xl font-bold hover:bg-red-800 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-1"
          >
            <Plus size={20} />
            Buat Tryout Baru
          </button>
        </div>

        {/* SEARCH BAR */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-8 flex items-center gap-3">
          <Search className="text-gray-400" />
          <input
            type="text"
            placeholder="Cari tryout berdasarkan judul atau mapel..."
            className="w-full outline-none text-gray-600 font-medium"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* LOADING STATE */}
        {loading ? (
          <div className="text-center py-20">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-red-900 mx-auto mb-4"></div>
            <p className="text-gray-500 animate-pulse">
              Mengambil data dari database...
            </p>
          </div>
        ) : (
          <>
            {/* EMPTY STATE */}
            {filteredTryouts.length === 0 && (
              <div className="text-center py-20 border-2 border-dashed border-gray-200 rounded-2xl bg-white">
                <div className="bg-red-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <BookOpen className="text-red-900" size={32} />
                </div>
                <p className="text-gray-400 font-bold text-lg">
                  Belum ada Tryout ditemukan.
                </p>
                <button
                  onClick={() => setShowModal(true)}
                  className="text-red-900 font-bold hover:underline mt-2"
                >
                  + Tambah Data
                </button>
              </div>
            )}

            {/* TRYOUT GRID */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredTryouts.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden hover:shadow-xl transition-all duration-300 group"
                >
                  {/* Card Header */}
                  <div className="p-6 pb-4 relative">
                    <div
                      className={`absolute top-4 right-4 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider ${
                        item.status === "active"
                          ? "bg-green-100 text-green-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {item.status}
                    </div>
                    <h3 className="text-xl font-bold text-gray-800 mb-2 line-clamp-2 group-hover:text-red-900 transition-colors">
                      {item.title}
                    </h3>
                    <div className="flex items-center gap-2 text-gray-500 text-sm font-medium">
                      <BookOpen size={16} />
                      <span>{item.subject}</span>
                    </div>
                  </div>

                  {/* Card Info */}
                  <div className="px-6 py-3 bg-gray-50 border-y border-gray-100 flex justify-between text-sm text-gray-600">
                    <div className="flex items-center gap-2">
                      <Clock size={16} className="text-red-900" />
                      <span>{item.duration} Menit</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <FileText size={16} className="text-red-900" />
                      <span>{item.total_questions || 0} Soal</span>
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="p-4 flex gap-3">
                    <button
                      onClick={() => handleManageQuestions(item)}
                      className="flex-1 flex items-center justify-center gap-2 bg-white border border-gray-300 text-gray-700 py-2.5 rounded-lg font-bold hover:bg-gray-50 hover:text-red-900 hover:border-red-900 transition-all text-sm"
                    >
                      <Edit size={16} /> Kelola Soal
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="px-4 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors border border-transparent hover:border-red-200"
                      title="Hapus Tryout"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>

      {/* ================= MODAL CREATE TRYOUT ================= */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col transform scale-100 transition-transform">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-red-900 text-white">
              <h3 className="font-bold text-lg">Buat Tryout Baru</h3>
              <button
                onClick={() => setShowModal(false)}
                className="hover:text-gray-200"
              >
                <X size={24} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 overflow-y-auto min-h-0">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Judul Tryout
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  placeholder="Contoh: Tryout Akbar SNBT 2024"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-red-900 focus:outline-none"
                />
              </div>

              {/* 1. PILIH KELAS TUJUAN */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Kelas Tujuan
                </label>

                <select
                  value={formData.course_id}
                  onChange={(e) => handleCourseChange(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-red-900 focus:outline-none bg-white"
                >
                  <option value="">-- Pilih Kelas --</option>

                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.title}
                    </option>
                  ))}
                </select>

                <p className="text-xs text-gray-400 mt-1">
                  *Hanya kelas yang diampu guru.
                </p>
              </div>

              {/* 2. MATA PELAJARAN */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Mata Pelajaran
                </label>

                <input
                  type="text"
                  value={formData.subject}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      subject: e.target.value,
                    }))
                  }
                  placeholder="Contoh: Matematika, IPA, Bahasa Indonesia"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-red-900 focus:outline-none"
                />
              </div>

              {/* 3. JENIS UJIAN */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Jenis Ujian
                </label>

                <select
                  value={formData.exam_type}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      exam_type: e.target.value,
                      class_session_id: "",
                    }))
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-red-900 focus:outline-none bg-white"
                >
                  <option value="tryout">Tryout Biasa</option>
                  <option value="pretest">Pre-Test Online Mandiri</option>
                </select>
              </div>

              {/* 4. SESI KHUSUS PRE-TEST */}
              {formData.exam_type === "pretest" && (
                <div>
                  <div className="mb-4">
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      Tanggal Pertemuan Online Mandiri
                    </label>

                    <input
                      type="date"
                      value={sessionDate}
                      min={new Date(
                        Date.now() - new Date().getTimezoneOffset() * 60000,
                      )
                        .toISOString()
                        .slice(0, 10)}
                      onChange={(e) => setSessionDate(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-red-900 focus:outline-none bg-white"
                    />

                    <button
                      type="button"
                      onClick={handleCreateOnlineSession}
                      disabled={
                        creatingOnlineSession ||
                        !formData.course_id ||
                        !sessionDate
                      }
                      className="mt-3 px-4 py-2.5 border border-red-900 text-red-900 rounded-xl text-sm font-bold hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {creatingOnlineSession
                        ? "Membuat Sesi..."
                        : "+ Buat Sesi Online Mandiri"}
                    </button>
                  </div>

                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    Pertemuan Online Mandiri
                  </label>

                  <select
                    value={formData.class_session_id}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        class_session_id: e.target.value,
                      }))
                    }
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-red-900 focus:outline-none bg-white"
                  >
                    <option value="">-- Pilih Pertemuan --</option>

                    {classSessions.map((session) => (
                      <option key={session.id} value={session.id}>
                        {session.session_date} - Sesi #{session.id}
                      </option>
                    ))}
                  </select>

                  {classSessions.length === 0 && (
                    <p className="text-xs text-gray-400 mt-2">
                      Belum tersedia sesi Online Mandiri untuk kelas ini.
                    </p>
                  )}
                </div>
              )}

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Durasi (Menit)
                </label>
                <div className="relative">
                  <Clock
                    size={20}
                    className="absolute left-3 top-3 text-gray-400"
                  />
                  <input
                    type="number"
                    value={formData.duration}
                    onChange={(e) =>
                      setFormData({ ...formData, duration: e.target.value })
                    }
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-red-900 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Status
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer bg-gray-50 px-3 py-2 rounded-lg border border-gray-200 w-full hover:bg-gray-100">
                    <input
                      type="radio"
                      name="status"
                      value="active"
                      checked={formData.status === "active"}
                      onChange={() =>
                        setFormData({ ...formData, status: "active" })
                      }
                      className="text-red-900 focus:ring-red-900"
                    />
                    <span className="text-sm font-medium">Aktif (Tampil)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer bg-gray-50 px-3 py-2 rounded-lg border border-gray-200 w-full hover:bg-gray-100">
                    <input
                      type="radio"
                      name="status"
                      value="upcoming"
                      checked={formData.status === "upcoming"}
                      onChange={() =>
                        setFormData({ ...formData, status: "upcoming" })
                      }
                      className="text-red-900 focus:ring-red-900"
                    />
                    <span className="text-sm font-medium">
                      Draft (Sembunyi)
                    </span>
                  </label>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-5 border-t border-gray-100 flex justify-end gap-3 bg-gray-50">
              <button
                onClick={() => setShowModal(false)}
                className="px-5 py-2.5 text-gray-600 font-bold hover:bg-gray-200 rounded-lg transition-colors"
              >
                Batal
              </button>
              <button
                onClick={handleCreate}
                className="px-6 py-2.5 bg-red-900 text-white font-bold rounded-lg hover:bg-red-800 shadow-md transition-all"
              >
                Simpan Tryout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TryoutGuru;
