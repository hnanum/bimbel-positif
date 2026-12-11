import React, { useState, useEffect } from "react";
import { Search, Clock, FileText } from "lucide-react";
import { useNavigate } from "react-router-dom";
import NavigasiSiswa from "../../components/common/navigasisiswa";
import api from "../../api";

const Tryout = () => {
  const navigate = useNavigate();
  const [tryouts, setTryouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const fetchTryouts = async () => {
      try {
        const response = await api.get("/tryouts");
        const activeTryouts = response.data.filter(
          (t) => t.status === "active",
        );
        setTryouts(activeTryouts);
      } catch (error) {
        console.error("Gagal ambil tryout:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchTryouts();
  }, []);

  const filteredTryouts = tryouts.filter((item) => {
    return (
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.subject.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  const handleKerjakanSoal = (id) => {
    if (
      window.confirm("Mulai kerjakan tryout sekarang? Waktu akan berjalan.")
    ) {
      navigate(`/isi-tryout/${id}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FD] font-sans text-gray-800 pb-20">
      <NavigasiSiswa />

      <main className="pt-28 px-4 md:px-8 max-w-6xl mx-auto">
        <div className="mb-8 text-center md:text-left">
          <h1 className="text-3xl font-extrabold text-brand-dark">
            Daftar Tryout
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Pilih tryout yang tersedia dan kerjakan untuk mengasah kemampuanmu.
          </p>
        </div>

        {/* Search Bar */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-8 flex flex-col md:flex-row gap-4 items-center">
          <div className="relative w-full md:w-1/2">
            <Search
              className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-400"
              size={18}
            />
            <input
              type="text"
              placeholder="Cari tryout..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-brand-dark"
            />
          </div>
        </div>

        {/* List Tryout */}
        {loading ? (
          <div className="text-center py-20">
            <p className="animate-pulse text-gray-500 text-sm">
              Memuat Data Tryout...
            </p>
          </div>
        ) : filteredTryouts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTryouts.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all flex flex-col justify-between h-full"
              >
                <div>
                  <div className="flex justify-between items-start mb-4">
                    <span className="bg-red-50 text-brand-dark text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                      {item.subject}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-gray-800 mb-4 line-clamp-2">
                    {item.title}
                  </h3>
                  <div className="space-y-2 text-xs text-gray-600 mb-6">
                    <div className="flex items-center gap-3">
                      <Clock size={16} className="text-gray-400" />
                      <span className="font-semibold w-14">Durasi</span>:{" "}
                      {item.duration} Menit
                    </div>
                    <div className="flex items-center gap-3">
                      <FileText size={16} className="text-gray-400" />
                      <span className="font-semibold w-14">Soal</span>:{" "}
                      {item.total_questions} Butir
                    </div>
                  </div>
                </div>
                <button onClick={() => handleKerjakanSoal(item.id)} disabled={Number(item.total_questions) <= 0}className="w-full py-3 rounded-xl bg-brand-dark text-white text-xs font-bold hover:bg-brand-dark-accent transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed">
                  {Number(item.total_questions) > 0 ? "Kerjakan Sekarang" : "Soal Belum Tersedia"}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200 shadow-sm">
            <h3 className="text-base font-bold text-gray-700 mb-1">
              Belum ada Tryout Aktif.
            </h3>
            <p className="text-gray-400 text-xs">Silakan cek kembali nanti.</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default Tryout;
