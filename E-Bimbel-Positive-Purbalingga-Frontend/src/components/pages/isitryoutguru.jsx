import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Plus,
  Trash2,
  Save,
  CheckCircle,
  ArrowLeft,
  Clock,
  Calendar,
  AlertCircle,
  Loader2,
  Upload,
} from "lucide-react";

import NavigasiGuru from "../common/navigasiguru";
import api from "../../api";

// ======================================================
// HELPER: FORMAT TANGGAL
// ======================================================

const formatForInput = (dateString) => {
  if (!dateString) return "";

  // Waktu yang diterima dari Laravel diasumsikan UTC.
  const text = String(dateString).trim();

  const normalized = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(text)
    ? text.replace(" ", "T")
    : `${text.replace(" ", "T")}Z`;

  const date = new Date(normalized);

  if (Number.isNaN(date.getTime())) return "";

  // Tampilkan waktu UTC sebagai WIB.
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const getPart = (type) =>
    parts.find((part) => part.type === type)?.value || "";

  return `${getPart("year")}-${getPart("month")}-${getPart("day")}T${getPart("hour")}:${getPart("minute")}`;
};

// ======================================================
// HELPER: MEMBUAT SOAL BARU
// ======================================================

const createDefaultQuestion = () => ({
  id: `new-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  text: "",
  explanation: "",
  isDirty: true,
  options: [
    { label: "A", text: "", isCorrect: false },
    { label: "B", text: "", isCorrect: false },
    { label: "C", text: "", isCorrect: false },
    { label: "D", text: "", isCorrect: false },
    { label: "E", text: "", isCorrect: false },
  ],
});

const isNewQuestion = (question) =>
  typeof question.id === "string" && question.id.startsWith("new-");

const isQuestionEmpty = (question) =>
  !question.text.trim() &&
  !question.explanation.trim() &&
  question.options.every((option) => !option.text.trim() && !option.isCorrect);

// ======================================================
// COMPONENT UTAMA
// ======================================================

const IsiTryoutGuru = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  // ====================================================
  // 1. STATE MANAGEMENT
  // ====================================================

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [displayTitle, setDisplayTitle] = useState("");
  const [displaySubject, setDisplaySubject] = useState("");
  const [duration, setDuration] = useState(60);

  const [openTime, setOpenTime] = useState("");
  const [closeTime, setCloseTime] = useState("");

  const [questions, setQuestions] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [headerDirty, setHeaderDirty] = useState(false);

  // ====================================================
  // 2. HELPER: MAPPING DATA DATABASE KE STATE
  // ====================================================

  const loadFromData = useCallback((data) => {
    setDisplayTitle(data.title || "");
    setDisplaySubject(data.subject || "");
    setDuration(data.duration || 60);

    setOpenTime(formatForInput(data.start_time));
    setCloseTime(formatForInput(data.end_time));

    setHeaderDirty(false);

    if (Array.isArray(data.questions) && data.questions.length > 0) {
      const mappedQuestions = data.questions.map((q) => ({
        id: q.id,
        text: q.question_text || "",
        explanation: q.explanation || "",
        isDirty: false,

        options: (q.options || []).map((opt, index) => ({
          label: String.fromCharCode(65 + index),
          text: opt.option_text || "",
          isCorrect: Boolean(
            opt.is_correct === true ||
            opt.is_correct === 1 ||
            opt.is_correct === "1",
          ),
        })),
      }));

      setQuestions(mappedQuestions);
    } else {
      // Placeholder kosong, belum disimpan ke database.
      setQuestions([
        {
          ...createDefaultQuestion(),
          isDirty: false,
        },
      ]);
    }
  }, []);

  // ====================================================
  // 3. MENGAMBIL DATA TRYOUT DARI LARAVEL
  // ====================================================

  useEffect(() => {
    let active = true;

    const initData = async () => {
      if (!id) {
        setLoadError("ID Tryout tidak ditemukan.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setLoadError("");

      try {
        const response = await api.get(`/teacher/tryouts/${id}`);

        if (active) {
          loadFromData(response.data);
        }
      } catch (error) {
        console.error("Gagal mengambil data tryout:", error);

        if (active) {
          setLoadError(
            error.response?.data?.message ||
              "Gagal memuat data tryout dari Laravel.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    initData();

    return () => {
      active = false;
    };
  }, [id, loadFromData]);

  // ====================================================
  // 4. TAMBAH SOAL
  // ====================================================

  const handleAddQuestion = () => {
    if (isSubmitting) return;

    setQuestions((prev) => [...prev, createDefaultQuestion()]);

    setTimeout(() => {
      window.scrollTo({
        top: document.body.scrollHeight,
        behavior: "smooth",
      });
    }, 100);
  };

  // ====================================================
  // 5. HAPUS SOAL
  // ====================================================

  const handleDeleteQuestion = async (index) => {
    if (isSubmitting) return;

    const question = questions[index];

    if (!question) return;

    if (!window.confirm("Yakin ingin menghapus soal ini?")) {
      return;
    }

    // Soal belum tersimpan: cukup hapus dari state.
    if (isNewQuestion(question)) {
      setQuestions((prev) => {
        const remaining = prev.filter((q) => q.id !== question.id);

        return remaining.length > 0
          ? remaining
          : [
              {
                ...createDefaultQuestion(),
                isDirty: false,
              },
            ];
      });

      return;
    }

    // Soal tersimpan: hapus juga dari MySQL.
    setIsSubmitting(true);

    try {
      await api.delete(`/teacher/tryouts/${id}/questions/${question.id}`);

      setQuestions((prev) => {
        const remaining = prev.filter((q) => q.id !== question.id);

        return remaining.length > 0
          ? remaining
          : [
              {
                ...createDefaultQuestion(),
                isDirty: false,
              },
            ];
      });

      alert("Soal berhasil dihapus dari database.");
    } catch (error) {
      console.error("Gagal menghapus soal:", error);

      alert(
        error.response?.data?.message || "Gagal menghapus soal dari database.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // ====================================================
  // 6. UBAH TEKS SOAL / PEMBAHASAN
  // ====================================================

  const handleQuestionChange = (index, field, value) => {
    setQuestions((prev) =>
      prev.map((question, qIndex) =>
        qIndex === index
          ? {
              ...question,
              [field]: value,
              isDirty: true,
            }
          : question,
      ),
    );
  };

  // ====================================================
  // 7. UBAH PILIHAN JAWABAN
  // ====================================================

  const handleOptionChange = (qIndex, optIndex, value) => {
    setQuestions((prev) =>
      prev.map((question, index) => {
        if (index !== qIndex) return question;

        return {
          ...question,
          isDirty: true,
          options: question.options.map((option, i) =>
            i === optIndex ? { ...option, text: value } : option,
          ),
        };
      }),
    );
  };

  // ====================================================
  // 8. PILIH SATU KUNCI JAWABAN
  // ====================================================

  const handleSetKey = (qIndex, optIndex) => {
    setQuestions((prev) =>
      prev.map((question, index) => {
        if (index !== qIndex) return question;

        return {
          ...question,
          isDirty: true,
          options: question.options.map((option, i) => ({
            ...option,
            isCorrect: i === optIndex,
          })),
        };
      }),
    );
  };

  // ====================================================
  // 9. VALIDASI SOAL
  // ====================================================

  const validateQuestions = (questionList) => {
    for (let i = 0; i < questionList.length; i++) {
      const question = questionList[i];

      if (!question.text.trim()) {
        return `Soal No. ${i + 1} masih kosong.`;
      }

      if (!Array.isArray(question.options) || question.options.length < 2) {
        return `Soal No. ${i + 1} minimal memiliki 2 pilihan.`;
      }

      if (question.options.some((option) => !option.text.trim())) {
        return `Soal No. ${i + 1} memiliki pilihan jawaban kosong.`;
      }

      const correctCount = question.options.filter(
        (option) => option.isCorrect,
      ).length;

      if (correctCount !== 1) {
        return (
          `Soal No. ${i + 1} harus memiliki ` + "tepat satu kunci jawaban."
        );
      }
    }

    return null;
  };

  // ====================================================
  // 10. SIMPAN HEADER DAN SEMUA PERUBAHAN SOAL
  // ====================================================

  const handleSubmit = async () => {
    if (isSubmitting) return;

    if (!id) {
      alert("ID Tryout tidak ditemukan.");
      return;
    }

    if (!displayTitle.trim()) {
      alert("Judul tryout wajib diisi.");
      return;
    }

    if (!displaySubject.trim()) {
      alert("Mata pelajaran wajib diisi.");
      return;
    }

    if (!Number.isInteger(Number(duration)) || Number(duration) < 1) {
      alert("Durasi harus berupa bilangan bulat minimal 1 menit.");
      return;
    }

    if ((openTime && !closeTime) || (!openTime && closeTime)) {
      alert("Waktu Buka dan Waktu Tutup harus diisi bersamaan.");
      return;
    }

    if (openTime && closeTime && new Date(closeTime) <= new Date(openTime)) {
      alert("Waktu tutup harus setelah waktu buka.");
      return;
    }

    // Abaikan satu placeholder kosong jika belum ada soal.
    const questionsToSave = questions.filter(
      (question) => !(isNewQuestion(question) && isQuestionEmpty(question)),
    );

    const validationError = validateQuestions(questionsToSave);

    if (validationError) {
      alert(validationError);
      return;
    }

    setIsSubmitting(true);

    try {
      // A. Update informasi tryout
      await api.put(`/teacher/tryouts/${id}`, {
        title: displayTitle.trim(),
        subject: displaySubject.trim(),
        duration: Number(duration),
        start_time: openTime || null,
        end_time: closeTime || null,
      });

      setHeaderDirty(false);

      // B. Hanya kirim soal baru atau yang berubah.
      for (const question of questionsToSave) {
        if (!isNewQuestion(question) && !question.isDirty) {
          continue;
        }

        const payload = {
          question_text: question.text.trim(),
          explanation: question.explanation.trim() || null,

          options: question.options.map((option) => ({
            option_text: option.text.trim(),
            is_correct: option.isCorrect ? 1 : 0,
          })),
        };

        if (isNewQuestion(question)) {
          const response = await api.post(
            `/teacher/tryouts/${id}/questions`,
            payload,
          );

          const databaseId = response.data?.data?.id;

          if (!databaseId) {
            throw new Error(
              "Soal dibuat, tetapi ID database tidak diterima. " +
                "Periksa detail tryout sebelum menyimpan ulang.",
            );
          }

          // Tandai sebagai tersimpan setelah POST berhasil.
          setQuestions((prev) =>
            prev.map((q) =>
              q.id === question.id
                ? {
                    ...q,
                    id: databaseId,
                    isDirty: false,
                  }
                : q,
            ),
          );
        } else {
          await api.put(
            `/teacher/tryouts/${id}/questions/${question.id}`,
            payload,
          );

          setQuestions((prev) =>
            prev.map((q) =>
              q.id === question.id ? { ...q, isDirty: false } : q,
            ),
          );
        }
      }

      // C. Ambil ulang dari database agar hasil konsisten.
      const response = await api.get(`/teacher/tryouts/${id}`);

      loadFromData(response.data);

      alert("Semua perubahan berhasil disimpan!");
    } catch (error) {
      console.error("Gagal menyimpan tryout:", error);

      const errors = error.response?.data?.errors;

      const firstError = errors ? Object.values(errors)[0]?.[0] : null;

      alert(
        firstError ||
          error.response?.data?.message ||
          error.message ||
          "Gagal menyimpan perubahan tryout.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // ====================================================
  // 11. IMPORT SOAL DARI CSV EXCEL
  // ====================================================

  const handleImportQuestions = async (event) => {
    const input = event.target;
    const file = input.files?.[0];

    if (!file || isSubmitting) return;

    if (!id) {
      alert("ID Tryout tidak ditemukan.");
      input.value = "";
      return;
    }

    if (!file.name.toLowerCase().endsWith(".csv")) {
      alert(
        "Format belum didukung. " +
          "Simpan file Excel sebagai CSV UTF-8 (.csv).",
      );
      input.value = "";
      return;
    }

    // Hindari kehilangan perubahan lokal.
    const hasUnsavedQuestions = questions.some(
      (question) =>
        question.isDirty &&
        !(isNewQuestion(question) && isQuestionEmpty(question)),
    );

    if (headerDirty || hasUnsavedQuestions) {
      alert(
        "Ada perubahan yang belum disimpan. " +
          "Klik Simpan Semua dahulu sebelum mengimpor CSV.",
      );

      input.value = "";
      return;
    }

    if (!window.confirm(`Import soal dari file "${file.name}"?`)) {
      input.value = "";
      return;
    }

    const uploadData = new FormData();
    uploadData.append("file", file);

    setIsSubmitting(true);

    try {
      const response = await api.post(
        `/teacher/tryouts/${id}/import-questions`,
        uploadData,
      );

      const result = await api.get(`/teacher/tryouts/${id}`);

      loadFromData(result.data);

      alert(response.data?.message || "Soal berhasil diimpor.");
    } catch (error) {
      console.error("Gagal import CSV:", error);

      const errors = error.response?.data?.errors;

      const firstError = errors ? Object.values(errors)[0]?.[0] : null;

      alert(
        firstError ||
          error.response?.data?.message ||
          "Import soal gagal. Periksa format CSV.",
      );
    } finally {
      setIsSubmitting(false);
      input.value = "";
    }
  };

  // ====================================================
  // 12. LOADING / ERROR
  // ====================================================

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F5F5]">
        <Loader2 className="animate-spin text-[#74151e]" size={40} />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F5F5F5] gap-4 p-6">
        <AlertCircle className="text-red-700" size={40} />

        <p className="text-red-700 font-semibold text-center">{loadError}</p>

        <button
          type="button"
          onClick={() => navigate("/tryout-guru")}
          className="px-5 py-2 bg-[#74151e] text-white rounded-lg"
        >
          Kembali ke Daftar Tryout
        </button>
      </div>
    );
  }

  // ====================================================
  // 13. TAMPILAN HALAMAN
  // ====================================================

  return (
    <div className="min-h-screen bg-[#F5F5F5] font-sans text-gray-800 pb-20">
      <NavigasiGuru />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-24">
        {/* ============================================
            HEADER
        ============================================ */}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate("/tryout-guru")}
              disabled={isSubmitting}
              className="p-2 bg-white rounded-full shadow hover:bg-gray-100 transition-colors"
            >
              <ArrowLeft size={20} className="text-gray-600" />
            </button>

            <div>
              <h1 className="text-2xl font-bold text-[#74151e] line-clamp-1">
                Kelola Soal
              </h1>

              <div className="flex items-center gap-2 mt-1">
                <span className="px-2 py-0.5 bg-red-100 text-[#74151e] text-xs font-bold rounded">
                  {displaySubject || "..."}
                </span>

                <span className="text-gray-400 text-xs">•</span>

                <span className="text-gray-500 text-sm font-medium">
                  {displayTitle || "Memuat Judul..."}
                </span>
              </div>
            </div>
          </div>

          {/* TOMBOL IMPORT DAN SIMPAN */}
          <div className="flex flex-wrap items-center gap-3">
            <label
              className={`flex items-center justify-center gap-2 px-5 py-2.5 bg-white border border-[#74151e] text-[#74151e] rounded-lg font-bold transition-all ${
                isSubmitting
                  ? "opacity-50 cursor-not-allowed"
                  : "cursor-pointer hover:bg-red-50"
              }`}
            >
              <Upload size={18} />
              Import Soal CSV
              <input
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                disabled={isSubmitting}
                onChange={handleImportQuestions}
              />
            </label>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className={`flex items-center justify-center gap-2 px-6 py-2.5 bg-[#74151e] text-white rounded-lg font-bold shadow hover:bg-[#5a1017] transition-all active:scale-95 ${
                isSubmitting ? "opacity-70 cursor-not-allowed" : ""
              }`}
            >
              {isSubmitting ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Save size={18} />
              )}

              {isSubmitting ? "Menyimpan..." : "Simpan Semua"}
            </button>
          </div>
        </div>

        {/* ============================================
            SETTINGS CARD
        ============================================ */}

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* DURASI */}
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-2">
              <Clock size={16} className="text-[#74151e]" />
              Durasi (Menit)
            </label>

            <input
              type="number"
              min="1"
              step="1"
              value={duration}
              disabled={isSubmitting}
              onChange={(e) => {
                setDuration(e.target.value);
                setHeaderDirty(true);
              }}
              className="w-full border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-[#74151e] transition-shadow"
            />
          </div>

          {/* WAKTU BUKA */}
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-2">
              <Calendar size={16} className="text-[#74151e]" />
              Waktu Buka
            </label>

            <input
              type="datetime-local"
              lang="id-ID"
              value={openTime}
              disabled={isSubmitting}
              onChange={(e) => {
                setOpenTime(e.target.value);
                setHeaderDirty(true);
              }}
              className="w-full border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-[#74151e] transition-shadow"
            />
          </div>

          {/* WAKTU TUTUP */}
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-2">
              <Calendar size={16} className="text-[#74151e]" />
              Waktu Tutup
            </label>

            <input
              type="datetime-local"
              lang="id-ID"
              value={closeTime}
              disabled={isSubmitting}
              onChange={(e) => {
                setCloseTime(e.target.value);
                setHeaderDirty(true);
              }}
              className="w-full border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-[#74151e] transition-shadow"
            />
          </div>
        </div>

        {/* KETERANGAN IMPORT */}
        <p className="text-xs text-gray-500 mb-6">
          Import soal menggunakan file CSV UTF-8 dari Excel. Soal yang diimpor
          akan ditambahkan ke tryout ini. Simpan perubahan manual sebelum
          mengimpor.
        </p>

        {/* ============================================
            LIST SOAL
        ============================================ */}

        <div className="space-y-8">
          {questions.map((q, qIndex) => (
            <div
              key={q.id}
              className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500"
            >
              {/* HEADER SOAL */}
              <div className="bg-gray-50 px-6 py-3 border-b border-gray-100 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-gray-700">
                    Soal No. {qIndex + 1}
                  </span>

                  {isNewQuestion(q) ? (
                    <span className="text-[10px] bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded border border-yellow-200 font-bold uppercase tracking-wider">
                      Baru
                    </span>
                  ) : q.isDirty ? (
                    <span className="text-[10px] bg-orange-100 text-orange-700 px-2 py-0.5 rounded border border-orange-200 font-bold uppercase tracking-wider">
                      Belum Disimpan
                    </span>
                  ) : (
                    <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded border border-green-200 font-bold uppercase tracking-wider">
                      Tersimpan
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteQuestion(qIndex)}
                  disabled={isSubmitting}
                  className="text-gray-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-full transition-colors disabled:opacity-50"
                  title="Hapus Soal"
                >
                  <Trash2 size={18} />
                </button>
              </div>

              {/* BODY SOAL */}
              <div className="p-6 space-y-6">
                {/* PERTANYAAN */}
                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-2">
                    Pertanyaan
                  </label>

                  <textarea
                    rows={3}
                    value={q.text}
                    disabled={isSubmitting}
                    onChange={(e) =>
                      handleQuestionChange(qIndex, "text", e.target.value)
                    }
                    placeholder="Tulis pertanyaan soal di sini..."
                    className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-[#74151e]/20 focus:border-[#74151e] focus:outline-none transition-all resize-y"
                  />
                </div>

                {/* PILIHAN JAWABAN */}
                <div>
                  <p className="text-xs font-bold text-gray-500 uppercase mb-3 tracking-wide">
                    Pilihan Jawaban (Klik Huruf untuk Set Kunci)
                  </p>

                  <div className="space-y-3">
                    {q.options.map((opt, optIndex) => (
                      <div key={optIndex} className="flex items-center gap-3">
                        {/* PILIHAN A/B/C/D/E */}
                        <button
                          type="button"
                          onClick={() => handleSetKey(qIndex, optIndex)}
                          disabled={isSubmitting}
                          className={`w-10 h-10 flex-shrink-0 rounded-full flex items-center justify-center border font-bold text-sm transition-all shadow-sm ${
                            opt.isCorrect
                              ? "bg-green-600 border-green-600 text-white scale-105 shadow-md"
                              : "bg-white border-gray-300 text-gray-500 hover:bg-gray-50"
                          }`}
                          title={
                            opt.isCorrect
                              ? "Kunci Jawaban"
                              : "Klik untuk jadikan kunci jawaban"
                          }
                        >
                          {opt.isCorrect ? (
                            <CheckCircle size={18} />
                          ) : (
                            opt.label
                          )}
                        </button>

                        {/* TEKS JAWABAN */}
                        <input
                          type="text"
                          value={opt.text}
                          disabled={isSubmitting}
                          onChange={(e) =>
                            handleOptionChange(qIndex, optIndex, e.target.value)
                          }
                          placeholder={`Jawaban ${opt.label}`}
                          className={`flex-1 border rounded-lg p-2.5 text-sm focus:outline-none transition-all ${
                            opt.isCorrect
                              ? "bg-green-50 border-green-500 ring-1 ring-green-500 text-green-900 font-medium"
                              : "border-gray-300 focus:border-[#74151e] focus:ring-2 focus:ring-[#74151e]/20"
                          }`}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* PEMBAHASAN */}
                <div className="pt-4 border-t border-dashed border-gray-200">
                  <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-2">
                    <AlertCircle size={16} className="text-[#74151e]" />
                    Pembahasan / Kunci Penjelasan
                  </label>

                  <textarea
                    rows={2}
                    value={q.explanation || ""}
                    disabled={isSubmitting}
                    onChange={(e) =>
                      handleQuestionChange(
                        qIndex,
                        "explanation",
                        e.target.value,
                      )
                    }
                    placeholder="Jelaskan mengapa jawabannya benar..."
                    className="w-full border border-yellow-300 rounded-lg p-3 bg-yellow-50/30 focus:bg-white focus:ring-2 focus:ring-yellow-400 focus:border-transparent focus:outline-none text-sm transition-all"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ============================================
            TAMBAH SOAL BARU
        ============================================ */}

        <div className="mt-8 mb-20">
          <button
            type="button"
            onClick={handleAddQuestion}
            disabled={isSubmitting}
            className="w-full py-4 bg-white border-2 border-dashed border-gray-300 text-gray-500 rounded-xl font-bold hover:border-[#74151e] hover:text-[#74151e] hover:bg-red-50 flex justify-center items-center gap-2 transition-all shadow-sm group disabled:opacity-50"
          >
            <div className="bg-gray-100 p-1 rounded-full group-hover:bg-[#74151e] group-hover:text-white transition-colors">
              <Plus size={20} />
            </div>
            Tambah Soal Baru
          </button>
        </div>
      </div>
    </div>
  );
};

export default IsiTryoutGuru;
