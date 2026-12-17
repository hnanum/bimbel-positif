import React, { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  UserCheck,
  Send,
  ChevronRight,
  Loader2,
  Monitor,
  School,
  Plus,
  RefreshCw,
  AlertCircle,
  ClipboardList,
} from "lucide-react";

import NavigasiGuru from "../common/navigasiguru";
import api from "../../api";

// ======================================================
// HELPER
// ======================================================

const getLocalDate = () => {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getDayName = (dateString) => {
  if (!dateString) return "";

  const date = new Date(`${dateString}T12:00:00`);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
  }).format(date);
};

const getErrorMessage = (error, fallback) => {
  const errors = error.response?.data?.errors;

  const firstError = errors ? Object.values(errors)[0]?.[0] : null;

  return (
    firstError || error.response?.data?.message || error.message || fallback
  );
};

const STATUS_OPTIONS = ["Hadir", "Izin", "Sakit", "Alpha"];

// ======================================================
// COMPONENT ABSENSI GURU
// ======================================================

export default function AbsensiGuru() {
  // ----------------------------------------------------
  // STATE FILTER
  // ----------------------------------------------------

  const [learningMode, setLearningMode] = useState("offline");

  const [selectedClass, setSelectedClass] = useState("");

  const [date, setDate] = useState(getLocalDate());

  const [selectedSessionId, setSelectedSessionId] = useState("");

  // ----------------------------------------------------
  // STATE DATA
  // ----------------------------------------------------

  const [classList, setClassList] = useState([]);
  const [sessionList, setSessionList] = useState([]);
  const [students, setStudents] = useState([]);
  const [recap, setRecap] = useState(null);
  const [showStudentList, setShowStudentList] = useState(false);

  // ----------------------------------------------------
  // STATE LOADING DAN ERROR
  // ----------------------------------------------------

  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const [isClosingSession, setIsClosingSession] = useState(false);
  const [startTimeInput, setStartTimeInput] = useState("");
  const [endTimeInput, setEndTimeInput] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [hasChanges, setHasChanges] = useState(false);
  const day = useMemo(() => getDayName(date), [date]);
  const sessionType =
    learningMode === "offline"
      ? "offline"
      : learningMode === "online_mandiri"
        ? "online_mandiri"
        : "online_virtual";
  const studentQueryMode = learningMode === "offline" ? "offline" : "online";
  const isManualMode = learningMode !== "online_mandiri";
  const isBusy =
    loadingClasses ||
    loadingSessions ||
    loadingStudents ||
    isSubmitting ||
    isCreatingSession ||
    isClosingSession;

  // ----------------------------------------------------
  // HELPER: RESET DATA SISWA YANG DITAMPILKAN
  // ----------------------------------------------------

  const resetStudentView = () => {
    setStudents([]);
    setRecap(null);
    setShowStudentList(false);
    setHasChanges(false);
    setErrorMessage("");
    setSuccessMessage("");
  };

  // ----------------------------------------------------
  // 1. AMBIL KELAS DARI DATABASE
  // ----------------------------------------------------

  useEffect(() => {
    let active = true;

    const fetchClasses = async () => {
      setLoadingClasses(true);

      try {
        const response = await api.get("/teacher/attendance/classes");

        if (!active) return;

        const data = response.data?.data;

        setClassList(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Gagal mengambil kelas guru:", error);

        if (active) {
          setErrorMessage(
            getErrorMessage(
              error,
              "Gagal mengambil daftar kelas dari database.",
            ),
          );
        }
      } finally {
        if (active) {
          setLoadingClasses(false);
        }
      }
    };

    fetchClasses();

    return () => {
      active = false;
    };
  }, []);

  // ----------------------------------------------------
  // 2. AMBIL SESI KETIKA KELAS DIPILIH
  // ----------------------------------------------------

  useEffect(() => {
    let active = true;

    if (!selectedClass) {
      setSessionList([]);
      setLoadingSessions(false);
      return;
    }

    const fetchSessions = async () => {
      setLoadingSessions(true);

      try {
        const response = await api.get(
          `/teacher/attendance/classes/${selectedClass}/sessions`,
        );

        if (!active) return;

        const data = response.data?.sessions;

        setSessionList(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Gagal mengambil sesi:", error);

        if (active) {
          setSessionList([]);
          setErrorMessage(
            getErrorMessage(error, "Gagal mengambil daftar sesi pertemuan."),
          );
        }
      } finally {
        if (active) {
          setLoadingSessions(false);
        }
      }
    };

    fetchSessions();

    return () => {
      active = false;
    };
  }, [selectedClass]);

  // ----------------------------------------------------
  // 3. FILTER SESI BERDASARKAN MODE DAN TANGGAL
  // ----------------------------------------------------

  const availableSessions = useMemo(() => {
    return sessionList.filter((session) => {
      const sessionDate = String(session.session_date || "").slice(0, 10);

      return sessionDate === date && session.session_type === sessionType;
    });
  }, [sessionList, date, sessionType]);

  const selectedSession = availableSessions.find(
    (session) => String(session.id) === selectedSessionId,
  );

  const selectedCourse = classList.find(
    (course) => String(course.id) === selectedClass,
  );

  const studentsCount = selectedCourse
    ? learningMode === "offline"
      ? Number(selectedCourse.offline_students_count || 0)
      : Number(selectedCourse.online_students_count || 0)
    : 0;

  // ----------------------------------------------------
  // 4. GANTI JENIS PEMBELAJARAN
  // ----------------------------------------------------

  const handleModeChange = (mode) => {
    if (isBusy) return;

    if (
      hasChanges &&
      !window.confirm(
        "Ada perubahan absensi yang belum dikirim. Ganti jenis kelas?",
      )
    ) {
      return;
    }

    setLearningMode(mode);
    setSelectedSessionId("");
    resetStudentView();
  };

  // ----------------------------------------------------
  // 5. GANTI KELAS
  // ----------------------------------------------------

  const handleClassChange = (value) => {
    if (isBusy) return;

    if (
      hasChanges &&
      !window.confirm("Ada perubahan absensi yang belum dikirim. Ganti kelas?")
    ) {
      return;
    }

    setSelectedClass(value);
    setSelectedSessionId("");
    resetStudentView();
  };

  // ----------------------------------------------------
  // 6. GANTI TANGGAL
  // ----------------------------------------------------

  const handleDateChange = (value) => {
    if (isBusy) return;

    if (
      hasChanges &&
      !window.confirm(
        "Ada perubahan absensi yang belum dikirim. Ganti tanggal?",
      )
    ) {
      return;
    }

    setDate(value);
    setSelectedSessionId("");
    resetStudentView();
  };

  // ----------------------------------------------------
  // 7. GANTI SESI
  // ----------------------------------------------------

  const handleSessionChange = (value) => {
    if (isBusy) return;

    if (
      hasChanges &&
      !window.confirm("Ada perubahan absensi yang belum dikirim. Ganti sesi?")
    ) {
      return;
    }

    setSelectedSessionId(value);
    resetStudentView();
  };

  // ----------------------------------------------------
  // 8. BUAT SESI BARU
  // ----------------------------------------------------

  const handleCreateSession = async () => {
    if (isBusy) return;

    if (!selectedClass) {
      alert("Pilih kelas terlebih dahulu.");
      return;
    }

    if (!date) {
      alert("Pilih tanggal pertemuan.");
      return;
    }

    // UI ini membuat satu sesi tanpa jam spesifik
    // untuk setiap jenis kelas dan tanggal.
    if (availableSessions.length > 0) {
      alert(
        "Sesi pada tanggal ini sudah tersedia. " +
          "Silakan pilih sesi yang ada.",
      );
      return;
    }

    if ((startTimeInput && !endTimeInput) || (!startTimeInput && endTimeInput)) {
      alert("Jam mulai dan jam selesai harus diisi bersamaan, atau kosongkan keduanya.");
      return;
    }

    const modeLabel =
      learningMode === "offline"
        ? "Offline"
        : learningMode === "online_mandiri"
          ? "Online Mandiri (Pre-Test)"
          : "Online Tatap Muka Virtual";

    const confirmed = window.confirm(
      `Buat sesi ${modeLabel} pada ${day}, ${date}?`,
    );

    if (!confirmed) return;

    setIsCreatingSession(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const response =
        learningMode === "online_mandiri"
          ? await api.post("/teacher/tryouts/online-sessions", {
              course_id: selectedClass,
              session_date: date,
            })
          : await api.post(
              `/teacher/attendance/classes/${selectedClass}/sessions`,
              {
                session_date: date,
                session_type: sessionType,
                starts_at: startTimeInput ? `${date} ${startTimeInput}:00` : null,
                ends_at: endTimeInput ? `${date} ${endTimeInput}:00` : null,
              },
            );

      const newSession = response.data?.data;

      if (!newSession?.id) {
        throw new Error(
          "Sesi berhasil dikirim, tetapi ID sesi tidak diterima.",
        );
      }

      // Muat ulang sesi agar sesuai dengan database.
      const sessionsResponse = await api.get(
        `/teacher/attendance/classes/${selectedClass}/sessions`,
      );

      const data = sessionsResponse.data?.sessions;

      setSessionList(Array.isArray(data) ? data : []);
      setSelectedSessionId(String(newSession.id));

      resetStudentView();

      setSuccessMessage(
        "Sesi pertemuan berhasil dibuat. " +
          "Sekarang klik Tampilkan Daftar Siswa.",
      );
    } catch (error) {
      console.error("Gagal membuat sesi:", error);

      setErrorMessage(getErrorMessage(error, "Gagal membuat sesi pertemuan."));
    } finally {
      setIsCreatingSession(false);
    }
  };

  // ----------------------------------------------------
  // 9. AMBIL DAFTAR SISWA DAN REKAP SESI
  // ----------------------------------------------------

  const handleFetchStudents = async () => {
    if (isBusy) return;

    if (!selectedClass) {
      alert("Pilih kelas terlebih dahulu.");
      return;
    }

    if (!selectedSessionId) {
      alert("Pilih atau buat sesi pertemuan dahulu.");
      return;
    }

    if (
      hasChanges &&
      !window.confirm(
        "Perubahan absensi belum dikirim. Muat ulang dari database?",
      )
    ) {
      return;
    }

    setLoadingStudents(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const [studentsResponse, recapResponse] = await Promise.all([
        api.get(`/teacher/attendance/classes/${selectedClass}/students`, {
          params: {
            mode: studentQueryMode,
            session_id: selectedSessionId,
          },
        }),

        api.get(`/teacher/attendance/sessions/${selectedSessionId}/recap`),
      ]);

      const studentData = studentsResponse.data?.students;

      setStudents(
        Array.isArray(studentData)
          ? studentData.map((student) => ({
              id: student.id,
              name: student.name,
              email: student.email,
              status: student.status || "",
              source: student.source || null,
            }))
          : [],
      );

      setRecap(recapResponse.data);
      setShowStudentList(true);
      setHasChanges(false);
    } catch (error) {
      console.error("Gagal mengambil daftar siswa:", error);

      setShowStudentList(false);

      setErrorMessage(getErrorMessage(error, "Gagal mengambil daftar siswa."));
    } finally {
      setLoadingStudents(false);
    }
  };

  // ----------------------------------------------------
  // 10. UBAH STATUS KEHADIRAN
  // ----------------------------------------------------

  const handleRadioChange = (studentId, statusValue) => {
    if (isBusy) return;

    setStudents((prev) =>
      prev.map((student) =>
        student.id === studentId
          ? {
              ...student,
              status: statusValue,
            }
          : student,
      ),
    );

    setHasChanges(true);
    setSuccessMessage("");
  };

  // ----------------------------------------------------
  // 11. SIMPAN ABSENSI KE MYSQL
  // ----------------------------------------------------

  const handleSubmitAbsensi = async () => {
    if (isBusy) return;

    if (!selectedSessionId) {
      alert("Pilih sesi pertemuan terlebih dahulu.");
      return;
    }

    if (selectedSession?.status !== "open") {
      alert("Sesi tidak terbuka untuk pengisian absensi.");
      return;
    }

    if (students.length === 0) {
      alert("Tidak ada siswa yang bisa diabsen.");
      return;
    }

    const unselected = students.filter(
      (student) => !STATUS_OPTIONS.includes(student.status),
    );

    if (unselected.length > 0) {
      alert(
        `Masih ada ${unselected.length} siswa ` +
          "yang belum dipilih status kehadirannya.",
      );
      return;
    }

    if (
      !window.confirm(
        `Kirim absensi ${students.length} siswa ` + `untuk ${day}, ${date}?`,
      )
    ) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const payload = {
        attendances: students.map((student) => ({
          student_id: student.id,
          status: student.status,
        })),
      };

      const response = await api.post(
        `/teacher/attendance/sessions/${selectedSessionId}/submit`,
        payload,
      );

      // Setelah berhasil, baca ulang data asli dari MySQL.
      const [studentsResponse, recapResponse] = await Promise.all([
        api.get(`/teacher/attendance/classes/${selectedClass}/students`, {
          params: {
            mode: studentQueryMode,
            session_id: selectedSessionId,
          },
        }),

        api.get(`/teacher/attendance/sessions/${selectedSessionId}/recap`),
      ]);

      const latestStudents = studentsResponse.data?.students;

      if (Array.isArray(latestStudents)) {
        setStudents(
          latestStudents.map((student) => ({
            id: student.id,
            name: student.name,
            email: student.email,
            status: student.status || "",
            source: student.source || null,
          })),
        );
      }

      setRecap(recapResponse.data);
      setHasChanges(false);

      setSuccessMessage(
        response.data?.message || "Absensi berhasil disimpan ke database.",
      );
    } catch (error) {
      console.error("Gagal menyimpan absensi:", error);

      setErrorMessage(getErrorMessage(error, "Absensi gagal disimpan."));
    } finally {
      setIsSubmitting(false);
    }
  };

  // ----------------------------------------------------
  // 12. TAMPILAN UTAMA
  // ----------------------------------------------------

  return (
    <div className="min-h-screen bg-[#F8F9FD] font-sans pb-24">
      <NavigasiGuru />

      <main className="max-w-4xl mx-auto pt-28 px-6">
        {/* HEADER */}
        <div className="mb-8">
          <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900">
            Absensi Siswa
          </h1>

          <p className="text-sm text-gray-500 mt-1">
            Kelola kehadiran siswa kelas offline dan pertemuan online tatap muka
            virtual.
          </p>
        </div>

        {/* PILIH MODE */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <button
            type="button"
            onClick={() => handleModeChange("offline")}
            disabled={isBusy}
            className={`p-5 rounded-2xl border-2 text-left transition-all ${
              learningMode === "offline"
                ? "border-[#74151e] bg-red-50 shadow-sm"
                : "border-gray-200 bg-white hover:border-gray-300"
            } disabled:opacity-60`}
          >
            <div className="flex items-center gap-3 mb-2">
              <School
                size={24}
                className={
                  learningMode === "offline"
                    ? "text-[#74151e]"
                    : "text-gray-400"
                }
              />

              <span className="font-bold text-gray-800">Kelas Offline</span>
            </div>

            <p className="text-xs text-gray-500">
              Presensi manual untuk pertemuan tatap muka langsung.
            </p>
          </button>

          <button
            type="button"
            onClick={() => handleModeChange("online")}
            disabled={isBusy}
            className={`p-5 rounded-2xl border-2 text-left transition-all ${
              learningMode === "online"
                ? "border-[#74151e] bg-red-50 shadow-sm"
                : "border-gray-200 bg-white hover:border-gray-300"
            } disabled:opacity-60`}
          >
            <div className="flex items-center gap-3 mb-2">
              <Monitor
                size={24}
                className={
                  learningMode === "online" ? "text-[#74151e]" : "text-gray-400"
                }
              />

              <span className="font-bold text-gray-800">Online Virtual</span>
            </div>

            <p className="text-xs text-gray-500">
              Presensi manual untuk tatap muka virtual.
            </p>
          </button>

          <button
            type="button"
            onClick={() => handleModeChange("online_mandiri")}
            disabled={isBusy}
            className={`p-5 rounded-2xl border-2 text-left transition-all ${
              learningMode === "online_mandiri"
                ? "border-[#74151e] bg-red-50 shadow-sm"
                : "border-gray-200 bg-white hover:border-gray-300"
            } disabled:opacity-60`}
          >
            <div className="flex items-center gap-3 mb-2">
              <ClipboardList
                size={24}
                className={
                  learningMode === "online_mandiri"
                    ? "text-[#74151e]"
                    : "text-gray-400"
                }
              />

              <span className="font-bold text-gray-800">Online Mandiri</span>
            </div>

            <p className="text-xs text-gray-500">
              Pantau absensi otomatis Pre-Test, check-in guru, dan tutup sesi.
            </p>
          </button>
        </div>

        {/* PESAN ERROR */}
        {errorMessage && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 text-red-800 p-4 flex items-start gap-3">
            <AlertCircle size={19} className="shrink-0 mt-0.5" />

            <p className="text-sm">{errorMessage}</p>
          </div>
        )}

        {/* PESAN BERHASIL */}
        {successMessage && (
          <div className="mb-6 rounded-xl border border-green-200 bg-green-50 text-green-800 p-4 flex items-start gap-3">
            <CheckCircle2 size={19} className="shrink-0 mt-0.5" />

            <p className="text-sm">{successMessage}</p>
          </div>
        )}

        {/* FILTER KELAS DAN TANGGAL */}
        <div className="bg-white rounded-3xl p-6 md:p-8 border border-gray-100 shadow-sm mb-8 space-y-6">
          <h3 className="text-base font-bold text-gray-800 border-l-4 border-[#74151e] pl-3">
            Pilih Kelas & Jadwal
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* PILIH KELAS */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2">
                Kelas yang Diampu *
              </label>

              <select
                value={selectedClass}
                disabled={isBusy}
                onChange={(e) => handleClassChange(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium text-gray-800 outline-none focus:border-[#74151e] focus:bg-white cursor-pointer disabled:opacity-60"
              >
                <option value="">
                  {loadingClasses ? "Memuat kelas..." : "-- Pilih Kelas --"}
                </option>

                {classList.map((course) => (
                  <option key={course.id} value={String(course.id)}>
                    {course.title}
                  </option>
                ))}
              </select>
            </div>

            {/* HARI */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2">
                Hari
              </label>

              <input
                type="text"
                value={day}
                readOnly
                className="w-full bg-gray-100 border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium text-gray-700"
              />
            </div>

            {/* TANGGAL */}
            <div>
              <label className="flex items-center gap-1 text-xs font-bold text-gray-700 mb-2">
                <Calendar size={14} />
                Tanggal *
              </label>

              <input
                type="date"
                value={date}
                disabled={isBusy}
                onChange={(e) => handleDateChange(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium text-gray-800 outline-none focus:border-[#74151e] disabled:opacity-60"
              />
            </div>
          </div>

          {/* INFORMASI KELAS */}
          {selectedCourse && (
            <div className="rounded-xl bg-gray-50 border border-gray-100 p-4">
              <p className="text-xs text-gray-500 mb-1">Kelas terpilih</p>

              <p className="font-bold text-sm text-gray-800">
                {selectedCourse.title}
              </p>

              <p className="text-xs text-gray-500 mt-1">
                Peserta {learningMode === "offline" ? "offline" : "online"}:{" "}
                {studentsCount} siswa
              </p>
            </div>
          )}

          {!loadingClasses && classList.length === 0 && (
            <p className="text-xs text-amber-700">
              Belum ada kelas yang terhubung dengan akun guru ini. Periksa
              teacher_id pada tabel courses.
            </p>
          )}

          {/* PILIH SESI */}
          {selectedClass && (
            <div className="space-y-3 pt-3 border-t border-gray-100">
              <label className="block text-xs font-bold text-gray-700">
                Sesi Pertemuan *
              </label>

              <select
                value={selectedSessionId}
                disabled={isBusy}
                onChange={(e) => handleSessionChange(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium text-gray-800 outline-none focus:border-[#74151e] disabled:opacity-60"
              >
                <option value="">-- Pilih Sesi Pertemuan --</option>

                {availableSessions.map((session) => (
                  <option key={session.id} value={String(session.id)}>
                    {session.session_type === "offline"
                      ? "Offline"
                      : session.session_type === "online_mandiri"
                        ? "Online Mandiri"
                        : "Online Virtual"}{" "}
                    | {date} | {session.status} | Sesi #{session.id}
                  </option>
                ))}
              </select>

              {availableSessions.length === 0 && (
                <div className="space-y-3">
                  {isManualMode && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                          Jam Mulai (Opsional)
                        </label>
                        <input
                          type="time"
                          value={startTimeInput}
                          onChange={(e) => setStartTimeInput(e.target.value)}
                          disabled={isBusy}
                          className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-[#74151e]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                          Jam Selesai (Opsional)
                        </label>
                        <input
                          type="time"
                          value={endTimeInput}
                          onChange={(e) => setEndTimeInput(e.target.value)}
                          disabled={isBusy}
                          className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-[#74151e]"
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleCreateSession}
                    disabled={isBusy}
                    className="flex items-center justify-center gap-2 px-5 py-3 bg-white border border-[#74151e] text-[#74151e] rounded-xl font-bold text-sm hover:bg-red-50 disabled:opacity-50"
                  >
                    {isCreatingSession ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : (
                      <Plus size={17} />
                    )}
                    Buat Sesi Pertemuan
                  </button>
                </div>
              )}

              <p className="text-xs text-gray-400">
                Pilih sesi yang sudah ada atau buat sesi baru untuk tanggal
                tersebut.
              </p>
            </div>
          )}

          {/* TAMPILKAN SISWA */}
          <button
            type="button"
            onClick={handleFetchStudents}
            disabled={isBusy || !selectedClass || !selectedSessionId}
            className="w-full sm:w-auto px-6 py-3 bg-[#74151e] text-white font-bold text-xs rounded-xl hover:bg-[#5a1017] transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
          >
            {loadingStudents ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <ChevronRight size={16} />
            )}
            Tampilkan Daftar Siswa
          </button>
        </div>

        {/* ==================================================
            REKAP DAN DAFTAR SISWA
        ================================================== */}

        {showStudentList && (
          <>
            {" "}
            <TeacherCheckInCard
              key={selectedSessionId}
              sessionId={selectedSessionId}
              sessionDate={selectedSession?.session_date}
              sessionStatus={selectedSession?.status}
            />
            <div className="bg-white rounded-3xl p-6 md:p-8 border border-gray-100 shadow-sm space-y-6 animate-in fade-in">
              {/* HEADER DAFTAR */}
              <div className="flex flex-wrap justify-between items-center gap-3 border-b pb-4">
                <div>
                  <h3 className="text-base font-bold text-gray-800">
                    Daftar Presensi Siswa
                  </h3>

                  <p className="text-xs text-gray-400 mt-0.5">
                    {learningMode === "offline"
                      ? "Tatap muka langsung"
                      : learningMode === "online_mandiri"
                        ? "Online Mandiri (otomatis dari Pre-Test)"
                        : "Tatap muka virtual"}{" "}
                    | {day}, {date} | Status:{" "}
                    <span className="font-bold uppercase">
                      {selectedSession?.status || "-"}
                    </span>
                  </p>
                </div>

                <span className="text-xs bg-red-50 text-[#74151e] px-3 py-1 rounded-full font-bold border border-red-100">
                  {students.length} Siswa
                </span>
              </div>

              {/* REKAP JUMLAH */}
              {recap && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {[
                    {
                      label: "Hadir",
                      value: recap.total_hadir,
                      style: "bg-green-50 text-green-700",
                    },
                    {
                      label: "Izin",
                      value: recap.total_izin,
                      style: "bg-blue-50 text-blue-700",
                    },
                    {
                      label: "Sakit",
                      value: recap.total_sakit,
                      style: "bg-yellow-50 text-yellow-700",
                    },
                    {
                      label: "Alpha",
                      value: recap.total_alpha,
                      style: "bg-red-50 text-red-700",
                    },
                    {
                      label: "Belum Absen",
                      value: recap.total_belum_absen,
                      style: "bg-gray-100 text-gray-700",
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`rounded-xl p-3 text-center ${item.style}`}
                    >
                      <p className="text-xl font-extrabold">
                        {item.value ?? 0}
                      </p>

                      <p className="text-[10px] font-bold">{item.label}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* TABEL ABSENSI */}
              {students.length > 0 ? (
                <div className="overflow-x-auto">
                  <div className="min-w-[620px]">
                    {/* HEADER */}
                    <div className="grid grid-cols-12 py-3 px-4 bg-gray-50 rounded-xl font-bold text-xs text-gray-600 mb-3">
                      <div className="col-span-5">NAMA SISWA</div>

                      <div className="col-span-7 grid grid-cols-4 text-center">
                        <div>Hadir</div>
                        <div>Izin</div>
                        <div>Sakit</div>
                        <div>Alfa</div>
                      </div>
                    </div>

                    {/* BARIS SISWA */}
                    <div className="space-y-2">
                      {students.map((student) => (
                        <div
                          key={student.id}
                          className="grid grid-cols-12 items-center py-3.5 px-4 rounded-xl border border-gray-100 hover:bg-gray-50/80 transition-colors"
                        >
                          {/* NAMA */}
                          <div className="col-span-5 pr-3">
                            <p className="font-bold text-sm text-gray-800">
                              {student.name}
                            </p>

                            {student.source && (
                              <p className="text-[10px] text-gray-400 mt-1">
                                Sumber:{" "}
                                {student.source === "manual"
                                  ? "Manual Guru"
                                  : "Pre-Test"}
                              </p>
                            )}
                          </div>

                          {/* RADIO STATUS */}
                          <div className="col-span-7 grid grid-cols-4 text-center items-center">
                            {STATUS_OPTIONS.map((statusOption) => (
                              <div
                                key={statusOption}
                                className="flex justify-center items-center"
                              >
                                <input
                                  type="radio"
                                  name={`student-${student.id}`}
                                  checked={student.status === statusOption}
                                  disabled={
                                    isBusy ||
                                    !isManualMode ||
                                    selectedSession?.status !== "open" ||
                                    student.source === "pretest"
                                  }
                                  onChange={() =>
                                    handleRadioChange(student.id, statusOption)
                                  }
                                  aria-label={`${student.name}: ${statusOption}`}
                                  className="w-5 h-5 accent-[#74151e] bg-gray-100 border-gray-300 cursor-pointer disabled:opacity-50"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-10 text-center text-gray-500">
                  <ClipboardList
                    size={36}
                    className="mx-auto mb-3 text-gray-300"
                  />

                  <p className="font-semibold">
                    Belum ada siswa untuk mode ini
                  </p>

                  <p className="text-xs mt-2">
                    Periksa pendaftaran siswa pada tabel course_user dan
                    jenis_pembelajaran.
                  </p>
                </div>
              )}

              {/* TOMBOL RELOAD DAN SIMPAN */}
              <div className="pt-6 border-t border-gray-100 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-3 bg-green-50 border border-green-200 px-4 py-3 rounded-2xl w-full md:w-auto">
                  <UserCheck size={20} className="text-green-700" />

                  <div>
                    <h4 className="font-bold text-xs text-green-900">
                      {isManualMode
                        ? "Presensi Manual Guru"
                        : "Monitoring Online Mandiri"}
                    </h4>

                    <p className="text-[11px] text-green-700">
                      {isManualMode
                        ? "Data disimpan per sesi pertemuan."
                        : "Siswa hadir otomatis setelah submit Pre-Test."}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row flex-wrap gap-3 w-full md:w-auto">
                  <button
                    type="button"
                    onClick={handleFetchStudents}
                    disabled={isBusy}
                    className="px-5 py-3 border border-gray-300 text-gray-700 font-bold text-sm rounded-xl hover:bg-gray-50 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <RefreshCw size={16} />
                    Muat Ulang
                  </button>

                  {selectedSession?.status === "open" && (
                    <button
                      type="button"
                      onClick={handleCloseSession}
                      disabled={isBusy}
                      className="px-5 py-3 border border-amber-600 text-amber-700 bg-amber-50 hover:bg-amber-100 font-bold text-sm rounded-xl flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {isClosingSession ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : null}
                      {isClosingSession ? "Menutup..." : "Tutup Sesi"}
                    </button>
                  )}

                  {isManualMode && (
                    <button
                      type="button"
                      onClick={handleSubmitAbsensi}
                      disabled={
                        isBusy ||
                        students.length === 0 ||
                        selectedSession?.status !== "open"
                      }
                      className="px-8 py-3 bg-[#74151e] hover:bg-[#5a1017] text-white font-bold text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Send size={16} />
                      )}

                      {isSubmitting ? "Mengirim..." : "Kirim Absensi"}
                    </button>
                  )}
                </div>
              </div>

              {hasChanges && (
                <p className="text-xs text-amber-700 text-right">
                  Ada perubahan yang belum dikirim ke database.
                </p>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
// penambahan card absensi Guru

function TeacherCheckInCard({ sessionId, sessionDate, sessionStatus }) {
  const [teacherName, setTeacherName] = useState("");
  const [attendance, setAttendance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Memuat identitas guru dan catatan check-in
  useEffect(() => {
    let active = true;

    setAttendance(null);
    setError("");
    setMessage("");
    setLoading(true);

    const loadCheckIn = async () => {
      try {
        const [userResponse, attendanceResponse] = await Promise.all([
          api.get("/user"),
          api.get(`/teacher/attendance/sessions/${sessionId}/teacher-check-in`),
        ]);

        if (!active) return;

        setTeacherName(userResponse.data?.name || "Guru Pengampu");
        setAttendance(attendanceResponse.data?.attendance || null);
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, "Gagal memuat presensi guru."));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    if (sessionId) {
      loadCheckIn();
    } else {
      setLoading(false);
    }

    return () => {
      active = false;
    };
  }, [sessionId]);

  // Check-in ke backend Laravel
  const handleCheckIn = async () => {
    if (loading || saving || attendance || !sessionId) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await api.post(
        `/teacher/attendance/sessions/${sessionId}/teacher-check-in`,
      );

      setAttendance(response.data?.attendance || null);
      setMessage(response.data?.message || "Check-in guru berhasil disimpan.");
    } catch (err) {
      setError(getErrorMessage(err, "Check-in guru gagal."));
    } finally {
      setSaving(false);
    }
  };

  const sessionDateOnly = String(sessionDate || "").slice(0, 10);
  const isToday = sessionDateOnly === getLocalDate();
  const canCheckIn =
    !loading &&
    !saving &&
    !attendance &&
    !error &&
    isToday &&
    sessionStatus === "open";

  const checkInTime = attendance?.waktu_absen
    ? new Date(attendance.waktu_absen).toLocaleTimeString("id-ID", {
        timeZone: "Asia/Jakarta",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "-";

  return (
    <section className="bg-white rounded-3xl p-6 md:p-8 border border-gray-100 shadow-sm mb-8 space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3 border-b pb-4">
        <div>
          <h3 className="text-base font-bold text-gray-800">
            Daftar Presensi Guru
          </h3>
          <p className="text-xs text-gray-400 mt-1">
            Check-in guru pengampu pada sesi {sessionDateOnly}
          </p>
        </div>

        <span className="text-xs bg-red-50 text-[#74151e] px-3 py-1 rounded-full font-bold border border-red-100">
          1 Guru
        </span>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[480px]">
          <div className="grid grid-cols-12 bg-gray-50 rounded-xl py-3 px-4 text-xs font-bold text-gray-600">
            <div className="col-span-5">NAMA GURU</div>
            <div className="col-span-4 text-center">STATUS</div>
            <div className="col-span-3 text-center">WAKTU</div>
          </div>

          <div className="grid grid-cols-12 items-center border border-gray-100 rounded-xl py-4 px-4 mt-3">
            <div className="col-span-5 text-sm font-bold text-gray-800">
              {teacherName || "Memuat guru..."}
            </div>

            <div className="col-span-4 text-center">
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  attendance?.status === "Hadir"
                    ? "bg-green-50 text-green-700"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {attendance?.status || "Belum Check-In"}
              </span>
            </div>

            <div className="col-span-3 text-center text-xs text-gray-600">
              {checkInTime}
            </div>
          </div>
        </div>
      </div>

      {!isToday && !attendance && (
        <p className="text-xs text-amber-700">
          Check-in hanya tersedia pada tanggal sesi pertemuan.
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      {message && (
        <p role="status" className="text-sm text-green-700">
          {message}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleCheckIn}
          disabled={!canCheckIn}
          className="px-6 py-3 bg-[#74151e] hover:bg-[#5a1017] text-white font-bold text-sm rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving
            ? "Menyimpan..."
            : attendance
              ? "Sudah Check-In"
              : "Check-In Guru"}
        </button>
      </div>
    </section>
  );
}
