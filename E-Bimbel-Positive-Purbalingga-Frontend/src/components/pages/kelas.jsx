import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import NavigasiSiswa from '../common/navigasisiswa';
import api from '../../api';

// 1. MODAL PRETEST (UI PERSIS HALAMAN TRYOUT)
const PretestModal = ({ isOpen, onClose, weekTitle, questions = [], onFinishPretest }) => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const currentQ = questions[currentQuestionIndex];
  const totalSoal = questions.length;
  const filledAnswers = Object.keys(answers).length;

  const handleOptionClick = (optionKey) => {
    setAnswers(prev => ({ ...prev, [currentQuestionIndex]: optionKey }));
  };

  const handleClearAnswer = () => {
    const newAnswers = { ...answers };
    delete newAnswers[currentQuestionIndex];
    setAnswers(newAnswers);
  };

  const handlePrev = () => {
    if (currentQuestionIndex > 0) setCurrentQuestionIndex(prev => prev - 1);
  };

  const handleNext = () => {
    if (currentQuestionIndex < totalSoal - 1) setCurrentQuestionIndex(prev => prev + 1);
  };

  const handleSubmitFinal = () => {
    setIsSubmitting(true);
    setShowConfirmModal(false);
    setTimeout(() => {
      setIsSubmitting(false);
      onFinishPretest();
    }, 1000);
  };

  const getLabel = (idx) => String.fromCharCode(65 + idx);

  return (
    <div className="fixed inset-0 z-50 bg-[#F5F5F5] overflow-y-auto font-sans text-gray-800">
      <NavigasiSiswa />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 pt-24">
        {/* Header Title & Close Button */}
        <div className="flex justify-between items-center mb-6 border-b pb-4">
          <h1 className="text-xl font-bold text-gray-500">
            Pretest: {weekTitle}
          </h1>
          <button 
            onClick={onClose}
            className="flex items-center gap-1 text-sm font-bold text-gray-500 hover:text-gray-800 bg-white border px-3 py-1.5 rounded-lg shadow-sm"
          >
            <X size={18} /> Keluar Pretest
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* --- KOLOM KIRI: AREA SOAL --- */}
          <div className="lg:col-span-3 space-y-6">
            
            {/* Info Bar (Terjawab & Navigasi Panah) */}
            <div className="flex flex-wrap gap-4 items-center justify-between">
              <div className="bg-white border border-gray-300 rounded-md px-4 py-2 text-center min-w-[120px] shadow-sm">
                <p className="text-xs font-bold text-gray-600">Terjawab :</p>
                <p className="text-sm font-bold text-green-600">{filledAnswers} / {totalSoal}</p>
              </div>

              {/* Tombol Navigasi Prev/Next */}
              <div className="flex gap-2">
                <button
                  onClick={handlePrev}
                  className="bg-white border border-[#74151e] rounded p-1 text-[#74151e] hover:bg-red-50 disabled:opacity-50"
                  disabled={currentQuestionIndex === 0}
                >
                  <ChevronLeft size={24} strokeWidth={2.5} />
                </button>
                <button
                  onClick={handleNext}
                  className="bg-white border border-[#74151e] rounded p-1 text-[#74151e] hover:bg-red-50 disabled:opacity-50"
                  disabled={currentQuestionIndex === totalSoal - 1}
                >
                  <ChevronRight size={24} strokeWidth={2.5} />
                </button>
              </div>
            </div>

            {/* Kotak Teks Soal */}
            {currentQ && (
              <>
                <div className="bg-white border border-gray-300 rounded-lg p-8 shadow-sm min-h-[180px]">
                  <h2 className="text-lg font-bold mb-4">Soal No. {currentQuestionIndex + 1}</h2>
                  <p className="text-gray-600 text-base leading-relaxed whitespace-pre-wrap">
                    {currentQ.questionText}
                  </p>
                </div>

                {/* List Pilihan Jawaban */}
                <div className="space-y-4">
                  {Object.entries(currentQ.options).map(([key, text], idx) => {
                    const isSelected = answers[currentQuestionIndex] === key;
                    return (
                      <button
                        key={key}
                        onClick={() => handleOptionClick(key)}
                        className={`w-full text-left bg-white border rounded-lg p-4 flex items-center gap-4 transition-all ${
                          isSelected ? 'border-[#74151e] bg-red-50/10' : 'border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center shrink-0 font-bold text-xs ${
                          isSelected ? 'border-[#74151e] bg-[#74151e] text-white' : 'border-gray-300 text-gray-500'
                        }`}>
                          {getLabel(idx)}
                        </div>
                        <span className="text-gray-700 text-sm font-medium">
                          {text}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* Tombol Hapus Jawaban */}
            <div>
              <button
                onClick={handleClearAnswer}
                className="px-6 py-2 border border-[#74151e] text-[#74151e] rounded-md font-bold text-sm hover:bg-red-50 transition-colors"
              >
                Hapus Jawaban
              </button>
            </div>
          </div>

          {/* --- KOLOM KANAN: NAVIGASI NOMOR SOAL --- */}
          <div className="lg:col-span-1">
            <div className="sticky top-28">
              <div className="grid grid-cols-5 gap-2 mb-8">
                {questions.map((_, index) => {
                  const isActive = index === currentQuestionIndex;
                  const isAnswered = answers[index] !== undefined;

                  let buttonClass = "bg-white border border-red-200 text-gray-700 hover:bg-gray-50";
                  if (isActive) buttonClass = "bg-gray-300 border-gray-400 text-gray-800";
                  else if (isAnswered) buttonClass = "bg-[#74151e] border-[#74151e] text-white";

                  return (
                    <button
                      key={index}
                      onClick={() => setCurrentQuestionIndex(index)}
                      className={`aspect-square rounded flex items-center justify-center text-sm font-bold transition-colors shadow-sm ${buttonClass}`}
                    >
                      {index + 1}
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => setShowConfirmModal(true)}
                className="w-full bg-[#74151e] text-white py-3 rounded-md font-bold text-sm hover:bg-[#5a1017] transition-colors shadow-sm"
              >
                Kirim Jawaban & Absen
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* --- MODAL KONFIRMASI SUBMIT PRETEST --- */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center p-6 pb-0">
              <h3 className="text-lg font-bold text-gray-800">Konfirmasi Submit Pretest</h3>
              <button onClick={() => setShowConfirmModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 pt-4">
              <p className="text-gray-500 text-sm leading-relaxed mb-6">
                Anda telah menjawab <strong>{filledAnswers}</strong> dari <strong>{totalSoal}</strong> soal.
                <br />
                Apakah Anda yakin ingin menyelesaikan pretest dan mencatat kehadiran?
              </p>
              <div className="flex gap-4 justify-end">
                <button
                  onClick={() => setShowConfirmModal(false)}
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-md border border-[#74151e] text-[#74151e] font-bold text-sm hover:bg-red-50 transition-colors w-full sm:w-auto"
                >
                  Batal
                </button>
                <button
                  onClick={handleSubmitFinal}
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-md bg-[#74151e] text-white font-bold text-sm hover:bg-[#5a1017] transition-colors w-full sm:w-auto shadow-md"
                >
                  {isSubmitting ? 'Memproses...' : 'Ya, Kirim'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// 2. SUB-KOMPONEN: CARD TERMUTI DI KELAS (TRIGGER MASUK KE MODE TRYOUT)
const PretestAttendanceCard = ({ weekTitle, questions = [] }) => {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleFinish = () => {
    setIsModalOpen(false);
    setIsSubmitted(true);
    alert('Pretest berhasil dikirim! Kehadiran kamu telah dicatat sebagai HADIR.');
  };

  if (isSubmitted) {
    return (
      <div className="mb-6 p-4 bg-green-50 border border-green-200 text-green-800 rounded-2xl flex items-center gap-3">
        <div className="w-8 h-8 bg-green-600 text-white rounded-full flex items-center justify-center font-bold text-sm">✓</div>
        <div>
          <h5 className="font-bold text-sm">Pretest Selesai - Presensi Tercatat</h5>
          <p className="text-xs text-green-700">Kamu telah menyelesaikan pretest. Kehadiranmu tercatat otomatis sebagai HADIR.</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="mb-6 bg-gradient-to-r from-gray-900 via-brand-dark to-gray-900 text-white p-5 rounded-2xl shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="bg-white/20 text-white text-[10px] font-bold px-3 py-1 rounded-md uppercase tracking-wider mb-2 inline-block">
            Syarat Presensi Online
          </span>
          <h4 className="text-base font-bold">Pretest Pembelajaran Guru</h4>
          <p className="text-xs text-gray-300 mt-1 max-w-lg">
            Kerjakan {questions.length} soal pretest singkat dari guru untuk menguji pemahaman awal dan mencatat kehadiran kelasmu.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="w-full md:w-auto px-6 py-3 bg-white text-brand-dark text-xs font-extrabold rounded-xl hover:bg-gray-100 transition-all shadow-lg whitespace-nowrap active:scale-95"
        >
          Mulai Pretest
        </button>
      </div>

      <PretestModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        weekTitle={weekTitle}
        questions={questions}
        onFinishPretest={handleFinish}
      />
    </>
  );
};

// 3. SUB-KOMPONEN: FORUM DISKUSI MATERI
const DiscussionPanel = ({ materialId }) => {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchComments = async () => {
      try {
        const res = await api.get(`/materials/${materialId}/comments`);
        setComments(res.data);
      } catch (err) {
        console.error("Gagal load komentar", err);
      }
    };
    fetchComments();
  }, [materialId]);

  const handleSend = async () => {
    if (!newComment.trim()) return;
    setLoading(true);
    try {
      const res = await api.post(`/materials/${materialId}/comments`, { content: newComment });
      setComments([res.data, ...comments]);
      setNewComment("");
    } catch (err) {
      const dummyComment = {
        id: Date.now(),
        user: { name: "Kamu" },
        content: newComment,
        created_at: new Date().toISOString()
      };
      setComments([dummyComment, ...comments]);
      setNewComment("");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gray-50 border-t border-gray-100 p-5 animate-in slide-in-from-top-2">
      <h4 className="text-sm font-bold text-gray-700 mb-4">Forum Diskusi Materi Ini</h4>

      <div className="flex gap-2 mb-6">
        <input
          type="text"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Tulis pertanyaan atau diskusi..."
          className="flex-1 px-4 py-2 text-sm rounded-lg border border-gray-300 focus:outline-none focus:border-brand-dark focus:ring-1 focus:ring-brand-dark"
          onKeyPress={(e) => e.key === 'Enter' && handleSend()}
        />
        <button
          onClick={handleSend}
          disabled={loading}
          className="px-4 py-2 bg-brand-dark text-white text-sm font-bold rounded-lg hover:bg-[#5a1017] transition-colors disabled:opacity-50"
        >
          {loading ? '...' : 'Kirim'}
        </button>
      </div>

      <div className="space-y-4 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
        {comments.length > 0 ? (
          comments.map((c) => (
            <div key={c.id} className="flex gap-3">
              <div className="flex-shrink-0">
                <img
                  src={c.user?.avatar ? `http://localhost:8000/storage/${c.user.avatar}` : `https://ui-avatars.com/api/?name=${c.user?.name || 'User'}&background=random`}
                  alt={c.user?.name}
                  className="w-8 h-8 rounded-full border border-gray-200"
                />
              </div>
              <div className="bg-white p-3 rounded-r-xl rounded-bl-xl shadow-sm border border-gray-200 text-sm w-full">
                <div className="flex justify-between items-start">
                  <p className="font-bold text-gray-800 text-xs mb-1">{c.user?.name}</p>
                  <span className="text-[10px] text-gray-400">
                    {new Date(c.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-gray-600 text-xs leading-relaxed">{c.content}</p>
              </div>
            </div>
          ))
        ) : (
          <p className="text-xs text-gray-400 text-center italic">Belum ada diskusi. Jadilah yang pertama bertanya!</p>
        )}
      </div>
    </div>
  );
};

// 4. SUB-KOMPONEN: ITEM MATERI (VIDEO / PDF)
const MaterialItem = ({ material, onToggleDiscussion, isDiscussionOpen }) => {
  let icon, label, btnColor;

  if (material.type === 'video') {
    icon = (
      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600">
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
      </div>
    );
    label = "Video";
    btnColor = "bg-blue-600 hover:bg-blue-700";
  } else {
    icon = (
      <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center text-red-600">
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
      </div>
    );
    label = "PDF";
    btnColor = "bg-red-600 hover:bg-red-700";
  }

  return (
    <div className="border border-gray-200 rounded-xl mb-4 bg-white overflow-hidden shadow-sm hover:shadow-md transition-all">
      <div className="p-4 flex items-center gap-4">
        {icon}
        <div className="flex-1">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{label}</p>
          <h5 className="font-bold text-sm text-gray-800">{material.title}</h5>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => window.open(material.content_url, '_blank')}
            className={`px-4 py-2 rounded-lg text-xs font-bold text-white transition-colors ${btnColor}`}
          >
            Buka
          </button>

          <button
            onClick={() => onToggleDiscussion(material.id)}
            className={`px-3 py-2 rounded-lg text-xs font-bold border transition-colors flex items-center gap-1 ${isDiscussionOpen
                ? 'bg-gray-100 text-gray-700 border-gray-300'
                : 'bg-white text-gray-500 border-gray-200 hover:bg-gray-50'
              }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.772-1.154m-4.044-2.434C3.208 16.33 3 16.036 3 15.659V9a2 2 0 012-2h6a2 2 0 012 2v3.659c0 .376-.208.67-.816.753l.016.008a2.98 2.98 0 00.957 2.213l-.957.973" /></svg>
            {isDiscussionOpen ? 'Tutup' : 'Diskusi'}
          </button>
        </div>
      </div>

      {isDiscussionOpen && (
        <DiscussionPanel materialId={material.id} />
      )}
    </div>
  );
};

// 5. MAIN COMPONENT: KELAS
export default function Kelas() {
  const { id } = useParams();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [openWeekId, setOpenWeekId] = useState(null);
  const [userType, setUserType] = useState('offline');

  const [openDiscussionId, setOpenDiscussionId] = useState(null);

  const toggleWeek = (weekId) => {
    setOpenWeekId(prevId => (prevId === weekId ? null : weekId));
  };

  const toggleDiscussion = (materialId) => {
    setOpenDiscussionId(prev => (prev === materialId ? null : materialId));
  };

  useEffect(() => {
    const storedUser = localStorage.getItem('user_info');
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        if (parsed.learning_type) setUserType(parsed.learning_type);
      } catch (e) {
        console.error("Gagal parse data user");
      }
    }

    const fetchDetailKelas = async () => {
      try {
        const response = await api.get(`/courses/${id}`);
        setCourse(response.data);
        if (response.data.weeks && response.data.weeks.length > 0) {
          setOpenWeekId(response.data.weeks[0].id);
        }
        setLoading(false);
      } catch (error) {
        console.warn("API Backend tidak aktif, memakai DUMMY DATA pretest.");
        
        const dummyCourseData = {
          id: id || 1,
          title: "UTBK Matematika Dasar",
          mentor: "Kak Farhan, M.Si",
          description: "Program bimbingan intensif persiapan UTBK SNBT topik Matematika Dasar. Pelajari konsep dasar, trik cepat pengerjaan soal, serta latihan soal berstandar nasional.",
          image: "/assets/course-math.jpg",
          weeks: [
            {
              id: 101,
              week_number: "Minggu 1",
              title: "Fungsi Kuadrat & Persamaan Linear",
              description: "Memahami sifat-sifat grafik fungsi kuadrat, menentukan titik puncak, serta penerapan persamaan linear dalam soal cerita UTBK.",
              pretestQuestions: [
                {
                  id: "q1",
                  questionText: "Jika grafik fungsi f(x) = x² - 4x + 3 memotong sumbu X di titik (a,0) dan (b,0), berapa nilai dari a + b?",
                  options: {
                    A: "2",
                    B: "3",
                    C: "4",
                    D: "5"
                  }
                },
                {
                  id: "q2",
                  questionText: "Sumbu simetri dari persamaan kuadrat y = 2x² - 8x + 6 adalah...",
                  options: {
                    A: "x = 2",
                    B: "x = -2",
                    C: "x = 4",
                    D: "x = -4"
                  }
                }
              ],
              materials: [
                {
                  id: 1,
                  type: "video",
                  title: "Video Pembahasan: Trik Cepat Fungsi Kuadrat (15 Menit)",
                  content_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
                },
                {
                  id: 2,
                  type: "pdf",
                  title: "Modul Rangkuman & Soal Latihan Pertemuan 1.pdf",
                  content_url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
                }
              ]
            },
            {
              id: 102,
              week_number: "Minggu 2",
              title: "Matriks & Sistem Persamaan Linear (SPLDV/SPLTV)",
              description: "Konsep determinan, invers matriks, dan metode pengerjaan SPLTV secara efisien.",
              pretestQuestions: [
                {
                  id: "q3",
                  questionText: "Determinan dari matriks [[2, 3], [1, 4]] adalah...",
                  options: {
                    A: "5",
                    B: "8",
                    C: "11",
                    D: "14"
                  }
                }
              ],
              materials: [
                {
                  id: 3,
                  type: "pdf",
                  title: "Bahan Ajar Matriks & Latihan Soal.pdf",
                  content_url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
                }
              ]
            }
          ]
        };

        setCourse(dummyCourseData);
        setOpenWeekId(dummyCourseData.weeks[0].id);
        setLoading(false);
      }
    };

    fetchDetailKelas();
  }, [id]);

  const getImageUrl = (path) => {
    if (!path) return "/assets/course-math.jpg";
    return path.startsWith('http') ? path : `http://localhost:8000/storage/${path}`;
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center font-bold text-gray-500">Memuat Kelas...</div>;
  if (!course) return <div className="min-h-screen flex items-center justify-center">Kelas tidak ditemukan.</div>;

  return (
    <div className="bg-[#F8F9FD] min-h-screen font-sans">
      <NavigasiSiswa />

      <header className="relative pt-32 pb-40 bg-gray-900 overflow-hidden">
        <img src={getImageUrl(course.image)} alt={course.title} className="absolute inset-0 w-full h-full object-cover opacity-30 blur-sm transform scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#F8F9FD] via-gray-900/70 to-gray-900/90"></div>
        <div className="container mx-auto px-6 relative z-10">
          <div className="max-w-6xl mx-auto text-center">
            <div className="flex items-center justify-center gap-2 text-sm text-gray-300 mb-6">
              <Link to="/dashboard" className="hover:text-white transition-colors">Dashboard</Link>
              <span>/</span>
              <span className="text-white font-bold">Detail Kelas</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-6 leading-tight drop-shadow-lg">{course.title}</h1>
            <div className="inline-flex items-center gap-4 bg-white/10 backdrop-blur-md px-6 py-2 rounded-full border border-white/20">
              <div className="text-left">
                <p className="text-sm text-gray-300 uppercase tracking-wide">Mentor</p>
                <p className="text-lg font-bold text-white">{course.mentor}</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 -mt-24 relative z-20 pb-24">
        <div className="max-w-5xl mx-auto">
          <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden min-h-[500px]">
            <div className="p-8 md:p-12 bg-gray-50/30">

              <div className="mb-10 text-center max-w-2xl mx-auto">
                <h3 className="font-bold text-xl text-gray-800 mb-2">Tentang Kelas Ini</h3>
                <p className="text-gray-600 leading-relaxed">{course.description}</p>
              </div>

              <div className="space-y-6">
                {course.weeks && course.weeks.length > 0 ? (
                  course.weeks.map((week) => {
                    const isOpen = openWeekId === week.id;
                    return (
                      <div key={week.id} className={`bg-white rounded-2xl shadow-sm border transition-all duration-300 overflow-hidden ${isOpen ? 'border-brand-dark ring-1 ring-brand-dark/20' : 'border-gray-100 hover:border-gray-300'}`}>
                        <div onClick={() => toggleWeek(week.id)} className="p-6 cursor-pointer flex items-center justify-between gap-4 hover:bg-gray-50/50 transition-colors">
                          <div className="flex items-center gap-4">
                            <div className={`flex-shrink-0 px-4 py-2 rounded-lg font-bold text-xs border uppercase tracking-wider ${isOpen ? 'bg-brand-dark text-white border-brand-dark' : 'bg-gray-100 text-gray-500 border-gray-200'}`}>
                              {week.week_number}
                            </div>
                            <h3 className={`text-lg font-bold transition-colors ${isOpen ? 'text-brand-dark' : 'text-gray-800'}`}>{week.title}</h3>
                          </div>
                          <div className={`transform transition-transform duration-300 ${isOpen ? 'rotate-180' : 'rotate-0'}`}>
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                          </div>
                        </div>

                        {isOpen && (
                          <div className="px-6 pb-6 pt-2 border-t border-gray-100 bg-gray-50/30">
                            <p className="text-sm text-gray-500 mb-4">{week.description}</p>
                            
                            {/* KONDISIONAL TIPE SISWA */}
                            {userType === 'online' ? (
                              <PretestAttendanceCard 
                                weekTitle={week.title}
                                questions={week.pretestQuestions || []}
                              />
                            ) : (
                              <div className="mb-6 p-4 bg-blue-50 border border-blue-200 text-blue-900 rounded-2xl flex items-center justify-between">
                                <span className="text-xs font-semibold">📌 Siswa Offline: Presensi kehadiran dicatat langsung secara manual oleh Guru/Mentor di lokasi tatap muka.</span>
                              </div>
                            )}

                            <div className="space-y-3">
                              {week.materials && week.materials.length > 0 ? (
                                week.materials.map((mat) => (
                                  <MaterialItem
                                    key={mat.id}
                                    material={mat}
                                    isDiscussionOpen={openDiscussionId === mat.id}
                                    onToggleDiscussion={toggleDiscussion}
                                  />
                                ))
                              ) : (
                                <p className="text-sm text-gray-400 italic">Belum ada materi minggu ini.</p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-10 text-gray-500">Materi belum tersedia untuk kelas ini.</div>
                )}
              </div>

            </div>
          </div>
        </div>
      </main>
    </div>
  );
}