import React, { useState, useEffect, useRef } from "react";
import NavigasiAdmin from "../common/navigasiadmin";
import api from "../../api";
import {
  Search,
  Bell,
  Plus,
  MoreVertical,
  X,
  Eye,
  EyeOff,
  Upload,
  Trash2,
  Edit2,
  ChevronDown,
  Loader2,
  MinusCircle,
  BookOpen,
} from "lucide-react";

const AdminPengguna = () => {
  // ==============================
  // 1. STATE MANAGEMENT
  // ==============================

  // --- Data dari API ---
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);

  // --- UI State ---
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [activeModal, setActiveModal] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  // --- Form State (Gabungan User & Kelas) ---
  const [formData, setFormData] = useState({
    // Field User
    name: "",
    email: "",
    password: "",
    role: "",
    jenis_pembelajaran: "",

    // Field Kelas
    title: "",
    mentor: "",
    teacher_id: "",
    schedule: "",
    description: "",
    jenjang: "SMA",
    tingkat: 10,
    kapasitas: 30,
    durasi: 90,
  });

  // --- State Khusus Upload Gambar Kelas ---
  const [imageFile, setImageFile] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  // --- State Khusus Edit Siswa ---
  const [userCourses, setUserCourses] = useState([]);

  // --- State Khusus Kelas yang Diampu Guru ---
  const [teacherCourses, setTeacherCourses] = useState([]);

  const dropdownRef = useRef(null);

  // ==============================
  // 2. API INTEGRATION
  // ==============================

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);

    try {
      const [resGuru, resSiswa, resKelas] = await Promise.all([
        api.get("/admin/teachers"),
        api.get("/admin/students"),
        api.get("/admin/courses"),
      ]);

      setTeachers(Array.isArray(resGuru.data) ? resGuru.data : []);

      setStudents(Array.isArray(resSiswa.data) ? resSiswa.data : []);

      setCourses(Array.isArray(resKelas.data) ? resKelas.data : []);
    } catch (error) {
      console.error("Gagal mengambil data:", error);

      alert(
        error.response?.data?.message ||
          "Gagal mengambil data dari backend Laravel.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  // ==============================
  // 3. HANDLERS & LOGIC
  // ==============================

  // --- Tutup dropdown saat klik di luar ---
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setOpenDropdownId(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const toggleDropdown = (id) => {
    setOpenDropdownId(openDropdownId === id ? null : id);
  };

  // --- Helper: Pesan Error Laravel ---
  const getErrorMessage = (error) => {
    const errors = error.response?.data?.errors;

    if (errors) {
      const firstError = Object.values(errors)[0];

      if (Array.isArray(firstError) && firstError.length > 0) {
        return firstError[0];
      }
    }

    return (
      error.response?.data?.message ||
      "Gagal menyimpan data. Pastikan input valid."
    );
  };

  // --- Helper: URL Gambar Kelas ---
  const getImageUrl = (image) => {
    if (!image) {
      return "/assets/course-placeholder.jpg";
    }

    if (
      image.startsWith("http://") ||
      image.startsWith("https://") ||
      image.startsWith("data:") ||
      image.startsWith("blob:")
    ) {
      return image;
    }

    if (image.startsWith("/assets/")) {
      return image;
    }

    return `http://127.0.0.1:8000${image.startsWith("/") ? "" : "/"}${image}`;
  };

  // --- MODAL HANDLERS ---
  const openAddModal = (type) => {
    setSelectedItem(null);
    setActiveModal(type);
    setOpenDropdownId(null);
    setImageFile(null);
    setPreviewImage(null);
    setUserCourses([]);
    setTeacherCourses([]);
    setShowPassword(false);

    // Reset Form ke Default
    setFormData({
      name: "",
      email: "",
      password: "",
      role: "",
      jenis_pembelajaran: "",
      title: "",
      mentor: "",
      teacher_id: "",
      schedule: "",
      description: "",
      jenjang: "SMA",
      tingkat: 10,
      kapasitas: 30,
      durasi: 90,
    });
  };

  const openEditModal = (item, type) => {
    setSelectedItem(item);
    setActiveModal(type);
    setOpenDropdownId(null);
    setImageFile(null);
    setPreviewImage(null);
    setShowPassword(false);
    setUserCourses([]);
    setTeacherCourses([]);

    // 1. Jika Edit KELAS
    if (type.includes("CLASS")) {
      setPreviewImage(item.image || null);

      setFormData({
        name: "",
        email: "",
        password: "",
        role: "",
        title: item.title || "",
        mentor: item.mentor || "",
        teacher_id: item.teacher_id ? String(item.teacher_id) : "",
        schedule: item.schedule || "",
        description: item.description || "",
        jenjang: item.jenjang || "SMA",
        tingkat: item.tingkat || 10,
        kapasitas: item.kapasitas || 30,
        durasi: item.durasi || 90,
      });
    }

    // 2. Jika Edit USER (Guru/Siswa)
    else {
      setFormData({
        name: item.name || "",
        email: item.email || "",
        password: "",
        role: item.role || "",
        jenis_pembelajaran: item.jenis_pembelajaran || "",
        title: "",
        mentor: "",
        teacher_id: "",
        schedule: "",
        description: "",
        jenjang: "SMA",
        tingkat: 10,
        kapasitas: 30,
        durasi: 90,
      });

      // Khusus Edit GURU
      if (item.role === "guru") {
        const assignedCourses = courses
          .filter((course) => Number(course.teacher_id) === Number(item.id))
          .map((course) => Number(course.id));

        setTeacherCourses(assignedCourses);
      }

      // Khusus Edit SISWA
      if (item.role === "student") {
        if (Array.isArray(item.courses) && item.courses.length > 0) {
          setUserCourses(item.courses.map((c) => Number(c.id)));
        } else {
          setUserCourses([]);
        }
      }
    }
  };

  const closeModal = () => {
    if (isSubmitting) return;

    setActiveModal(null);
    setSelectedItem(null);
    setShowPassword(false);
    setImageFile(null);
    setPreviewImage(null);
    setUserCourses([]);
    setTeacherCourses([]);
  };

  // --- INPUT HANDLERS ---
  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // --- Pengajar Dipilih Berdasarkan ID Akun Guru ---
  const handleTeacherChange = (e) => {
    const teacherId = e.target.value;

    const selectedTeacher = teachers.find(
      (teacher) => String(teacher.id) === teacherId,
    );

    setFormData((prev) => ({
      ...prev,
      teacher_id: teacherId,
      mentor: selectedTeacher?.name || "",
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert("Ukuran gambar maksimal 2 MB.");
      e.target.value = "";
      return;
    }

    if (!file.type.startsWith("image/")) {
      alert("File harus berupa gambar.");
      e.target.value = "";
      return;
    }

    setImageFile(file);

    const reader = new FileReader();

    reader.onload = () => {
      setPreviewImage(reader.result);
    };

    reader.readAsDataURL(file);
  };

  // --- LOGIC DAFTAR KELAS SISWA ---

  // Ganti kelas di dropdown tertentu
  const handleUserCourseChange = (index, newCourseId) => {
    const updatedCourses = [...userCourses];

    updatedCourses[index] = Number(newCourseId);

    setUserCourses(updatedCourses);
  };

  // Tambah slot dropdown baru
  const handleAddCourseSlot = () => {
    const availableCourse = courses.find(
      (course) => !userCourses.includes(Number(course.id)),
    );

    if (availableCourse) {
      setUserCourses([...userCourses, Number(availableCourse.id)]);
    } else {
      alert("Tidak ada kelas lain yang tersedia untuk dipilih.");
    }
  };

  // Hapus slot dropdown
  const handleRemoveCourseSlot = (index) => {
    const updatedCourses = userCourses.filter((_, i) => i !== index);

    setUserCourses(updatedCourses);
  };

  // --- SAVE DATA (CREATE / UPDATE) ---
  const handleSave = async () => {
    if (!activeModal || isSubmitting) return;

    const isClass = activeModal.includes("CLASS");

    // Validasi Frontend
    if (isClass) {
      if (!formData.title.trim()) {
        alert("Nama kelas wajib diisi.");
        return;
      }

      if (!formData.teacher_id) {
        alert("Pilih akun pengajar terlebih dahulu.");
        return;
      }

      if (!formData.schedule.trim()) {
        alert("Jadwal kelas wajib diisi.");
        return;
      }
    } else {
      if (!formData.name.trim()) {
        alert("Nama lengkap wajib diisi.");
        return;
      }

      if (!formData.email.trim()) {
        alert("Email wajib diisi.");
        return;
      }

      if (!selectedItem && !formData.password) {
        alert("Password pengguna baru wajib diisi.");
        return;
      }
    }

    const isStudent =
      activeModal === "ADD_STUDENT" || selectedItem?.role === "student";

    if (!isClass && isStudent && !formData.jenis_pembelajaran) {
      alert("Pilih jenis pembelajaran siswa.");
      return;
    }

    setIsSubmitting(true);

    try {
      // A. SIMPAN KELAS
      // Pakai FormData untuk File Upload
      if (isClass) {
        const data = new FormData();

        data.append("title", formData.title);
        data.append("mentor", formData.mentor);

        // Kirim ID akun guru ke Laravel
        data.append("teacher_id", formData.teacher_id);

        data.append("schedule", formData.schedule);
        data.append("description", formData.description);
        data.append("jenjang", formData.jenjang);
        data.append("tingkat", formData.tingkat);
        data.append("kapasitas", formData.kapasitas);
        data.append("durasi", formData.durasi);

        if (imageFile) {
          data.append("image", imageFile);
        }

        if (selectedItem) {
          // Route update kelas menggunakan POST
          await api.post(`/admin/courses/${selectedItem.id}`, data);
        } else {
          await api.post("/admin/courses", data);
        }
      }

      // B. SIMPAN USER (JSON)
      else {
        let role = "";

        if (
          activeModal === "ADD_TEACHER" ||
          (selectedItem && selectedItem.role === "guru")
        ) {
          role = "guru";
        }

        if (
          activeModal === "ADD_STUDENT" ||
          (selectedItem && selectedItem.role === "student")
        ) {
          role = "student";
        }

        const payload = {
          name: formData.name.trim(),
          email: formData.email.trim(),
          role,
        };

        if (formData.password) {
          payload.password = formData.password;
        }

        // Kirim jenis pembelajaran dan ID kelas khusus siswa
        if (role === "student") {
          payload.jenis_pembelajaran = formData.jenis_pembelajaran;

          const uniqueIds = [...new Set(userCourses.map(Number))];

          payload.course_ids = uniqueIds;
        }

        // Kirim kelas yang diampu guru
        if (role === "guru") {
          payload.teaching_course_ids = [
            ...new Set(teacherCourses.map(Number)),
          ];
        }

        if (selectedItem) {
          await api.put(`/admin/users/${selectedItem.id}`, payload);
        } else {
          await api.post("/admin/users", payload);
        }
      }

      alert("Data berhasil disimpan!");

      setActiveModal(null);
      setSelectedItem(null);
      setShowPassword(false);
      setImageFile(null);
      setPreviewImage(null);
      setUserCourses([]);
      setTeacherCourses([]);

      await fetchData();
    } catch (error) {
      console.error("Error saving:", error);
      alert(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- DELETE DATA ---
  const handleDelete = async (id, type) => {
    if (
      !window.confirm(
        "Yakin ingin menghapus data ini? Data terkait mungkin ikut terhapus.",
      )
    ) {
      return;
    }

    try {
      const endpoint =
        type === "course" ? `/admin/courses/${id}` : `/admin/users/${id}`;

      await api.delete(endpoint);

      setOpenDropdownId(null);
      await fetchData();

      alert("Data berhasil dihapus.");
    } catch (error) {
      console.error("Gagal menghapus:", error);
      alert(getErrorMessage(error));
    }
  };

  // ==============================
  // 4. RENDER MODAL CONTENT
  // ==============================

  const renderModalContent = () => {
    if (!activeModal) return null;

    const isEdit = activeModal.includes("EDIT");
    const isClass = activeModal.includes("CLASS");

    // --- FORM KELAS ---
    if (isClass) {
      return (
        <>
          <h2 className="text-xl font-bold text-[#67051a] mb-6">
            {isEdit ? "Edit Kelas" : "Tambah Kelas"}
          </h2>

          <div className="space-y-4">
            {/* Upload Foto */}
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:bg-gray-50 transition-colors cursor-pointer relative group">
              <input
                type="file"
                onChange={handleFileChange}
                accept="image/jpeg,image/png,image/gif"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />

              {previewImage ? (
                <div className="relative h-40 w-full">
                  <img
                    src={getImageUrl(previewImage)}
                    alt="Preview Kelas"
                    className="h-full w-full object-contain rounded-md"
                  />

                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-md">
                    <p className="text-white text-xs font-bold">Ganti Foto</p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-4 text-gray-400">
                  <Upload size={32} className="mb-2" />
                  <span className="text-sm font-medium">Upload Foto Kelas</span>
                  <span className="text-xs">Max 2MB</span>
                </div>
              )}
            </div>

            {/* Input Fields Kelas */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nama Kelas
              </label>

              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#67051a] focus:outline-none"
              />
            </div>

            {/* Pengajar Berdasarkan Akun Guru */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Pengajar (Mentor)
              </label>

              <div className="relative">
                <select
                  name="teacher_id"
                  value={formData.teacher_id}
                  onChange={handleTeacherChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg appearance-none bg-white focus:ring-2 focus:ring-[#67051a] focus:outline-none"
                >
                  <option value="">Pilih Pengajar</option>

                  {teachers.map((teacher) => (
                    <option key={teacher.id} value={teacher.id}>
                      {teacher.name} — {teacher.email}
                    </option>
                  ))}
                </select>

                <ChevronDown
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                  size={16}
                />
              </div>

              <p className="text-[11px] text-gray-500 mt-1">
                Pengajar disimpan berdasarkan ID akun guru.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Jenjang
                </label>

                <select
                  name="jenjang"
                  value={formData.jenjang}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-[#67051a] focus:outline-none"
                >
                  <option value="SD">SD</option>
                  <option value="SMP">SMP</option>
                  <option value="SMA">SMA</option>
                  <option value="UTBK">UTBK</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tingkat
                </label>

                <select
                  name="tingkat"
                  value={formData.tingkat}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-[#67051a] focus:outline-none"
                >
                  {[...Array(12)].map((_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {i + 1}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Kapasitas
                </label>

                <input
                  type="number"
                  min="1"
                  name="kapasitas"
                  value={formData.kapasitas}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Durasi (Menit)
                </label>

                <input
                  type="number"
                  min="1"
                  name="durasi"
                  value={formData.durasi}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Jadwal
              </label>

              <input
                type="text"
                name="schedule"
                value={formData.schedule}
                onChange={handleInputChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#67051a] focus:outline-none"
                placeholder="Contoh: Senin, 14:00"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Deskripsi
              </label>

              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#67051a] focus:outline-none"
                rows={2}
              />
            </div>
          </div>
        </>
      );
    }

    // --- FORM USER (PENGAJAR & SISWA) ---
    const isStudentEdit =
      (isEdit || activeModal === "ADD_STUDENT") &&
      (!selectedItem || selectedItem?.role === "student") &&
      activeModal !== "ADD_TEACHER";

    const isTeacherEdit =
      activeModal === "ADD_TEACHER" || selectedItem?.role === "guru";

    return (
      <>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-[#67051a]">
            {isEdit
              ? "Edit User"
              : activeModal === "ADD_TEACHER"
                ? "Tambah Pengajar"
                : "Tambah Siswa"}
          </h2>
        </div>

        <div className="space-y-5">
          {/* Nama Lengkap */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Nama Lengkap
            </label>

            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-700 focus:ring-2 focus:ring-[#67051a] focus:outline-none transition-all"
              placeholder="Nama Lengkap"
            />
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Email
            </label>

            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-700 focus:ring-2 focus:ring-[#67051a] focus:outline-none transition-all"
              placeholder="email@domain.com"
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Password
            </label>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-700 focus:ring-2 focus:ring-[#67051a] focus:outline-none transition-all"
                placeholder={
                  isEdit ? "Biarkan kosong jika tetap" : "Minimal 8 karakter"
                }
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {/* BAGIAN KHUSUS GURU */}
          {isTeacherEdit && (
            <div className="pt-4 border-t border-gray-100">
              <label className="block text-sm font-bold text-gray-800 mb-3">
                Daftar Kelas yang Diampu
              </label>

              {courses.length === 0 ? (
                <p className="text-xs text-gray-400">
                  Belum ada kelas yang tersedia.
                </p>
              ) : (
                <div className="space-y-3">
                  {courses.map((course) => {
                    const isChecked = teacherCourses.includes(
                      Number(course.id),
                    );

                    const assignedToOtherTeacher =
                      course.teacher_id != null &&
                      Number(course.teacher_id) !== Number(selectedItem?.id);

                    return (
                      <label
                        key={course.id}
                        className={`flex items-center gap-3 p-3 border border-gray-200 rounded-lg ${
                          assignedToOtherTeacher
                            ? "bg-gray-50 opacity-60"
                            : "hover:border-[#67051a] cursor-pointer"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={assignedToOtherTeacher}
                          onChange={(e) => {
                            const courseId = Number(course.id);

                            setTeacherCourses((prev) =>
                              e.target.checked
                                ? [...new Set([...prev, courseId])]
                                : prev.filter((id) => id !== courseId),
                            );
                          }}
                          className="w-4 h-4 accent-[#67051a]"
                        />

                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-800">
                            {course.title}
                          </p>

                          <p className="text-xs text-gray-500">
                            {course.jenjang} - {course.tingkat}
                          </p>

                          {assignedToOtherTeacher && (
                            <p className="text-xs text-amber-700 mt-1">
                              Sudah diampu guru lain
                            </p>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* BAGIAN KHUSUS SISWA */}
          {isStudentEdit && (
            <div className="pt-2 border-t border-gray-100 mt-4">
              {/* Keterangan Jenis Pembelajaran */}
              <div className="mb-5">
                <label className="block text-sm font-bold text-gray-800 mb-2">
                  Jenis Pembelajaran
                </label>

                <div className="relative">
                  <select
                    name="jenis_pembelajaran"
                    value={formData.jenis_pembelajaran}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-white text-gray-700 appearance-none focus:ring-2 focus:ring-[#67051a] focus:outline-none"
                  >
                    <option value="">Pilih Jenis Pembelajaran</option>
                    <option value="online">Online</option>
                    <option value="offline">Offline</option>
                  </select>

                  <ChevronDown
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                    size={18}
                  />
                </div>
              </div>

              {/* Daftar Kelas */}
              <label className="block text-sm font-bold text-gray-800 mb-3">
                Daftar Kelas yang Diambil
              </label>

              {userCourses.length === 0 && (
                <p className="text-xs text-gray-400 mb-3 italic">
                  Belum ada kelas yang dipilih.
                </p>
              )}

              <div className="space-y-3">
                {userCourses.map((courseId, index) => (
                  <div key={index} className="flex gap-2 items-center">
                    <div className="relative flex-1 group">
                      <select
                        value={courseId}
                        onChange={(e) =>
                          handleUserCourseChange(index, e.target.value)
                        }
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-white text-gray-600 appearance-none focus:ring-2 focus:ring-[#67051a] focus:outline-none hover:border-[#67051a] transition-colors cursor-pointer"
                      >
                        <option value="" disabled>
                          Pilih Kelas
                        </option>

                        {courses.map((course) => (
                          <option key={course.id} value={course.id}>
                            {course.title} ({course.jenjang}-{course.tingkat})
                          </option>
                        ))}
                      </select>

                      <ChevronDown
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                        size={18}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveCourseSlot(index)}
                      className="p-3 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      title="Hapus Kelas"
                    >
                      <MinusCircle size={20} />
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={handleAddCourseSlot}
                  className="text-sm text-[#67051a] font-semibold hover:bg-red-50 px-3 py-2 rounded-lg flex items-center gap-2 mt-2 transition-colors border border-transparent hover:border-red-100"
                >
                  <Plus size={16} />
                  Tambah Kelas Lain
                </button>
              </div>
            </div>
          )}
        </div>
      </>
    );
  };

  // ==============================
  // 5. RENDER UI UTAMA
  // ==============================

  return (
    <div className="flex bg-gray-50 min-h-screen font-sans">
      <NavigasiAdmin />

      <div className="flex-1 ml-64 p-8 relative">
        {/* HEADER */}
        <header className="sticky top-0 z-30 mb-8 bg-white p-4 rounded-xl shadow-sm flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-700">Pengguna & Kelas</h1>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3 border-l pl-6 border-gray-200">
              <img
                src="https://i.pravatar.cc/150?u=admin"
                alt="Admin"
                className="w-10 h-10 rounded-full"
              />

              <div className="hidden md:block">
                <p className="text-sm font-bold text-gray-800">Admin Utama</p>
              </div>
            </div>
          </div>
        </header>

        {isLoading ? (
          <div className="h-64 flex items-center justify-center">
            <Loader2 className="animate-spin text-[#67051a]" size={40} />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* SECTION 1: LIST PENGAJAR */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-fit">
              <div className="flex justify-between items-center mb-6">
                <h2 className="font-bold text-gray-800 text-lg">
                  Kelola Pengajar
                </h2>

                <button
                  onClick={() => openAddModal("ADD_TEACHER")}
                  className="bg-[#67051a] text-white px-4 py-2 rounded-lg text-xs font-medium flex items-center gap-2 hover:bg-[#8a0a24]"
                >
                  <Plus size={16} />
                  Tambah
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto pr-2">
                {teachers.map((teacher) => {
                  // Kelas berdasarkan teacher_id
                  const teachingCourses = courses.filter(
                    (course) =>
                      Number(course.teacher_id) === Number(teacher.id),
                  );

                  return (
                    <div
                      key={teacher.id}
                      className="flex items-start p-3 border border-gray-100 rounded-xl bg-gray-50/50 relative"
                    >
                      <img
                        src={`https://i.pravatar.cc/150?u=${teacher.id}`}
                        alt={teacher.name}
                        className="w-10 h-10 rounded-full mr-3 object-cover"
                      />

                      <div className="overflow-hidden flex-1">
                        <h3 className="text-sm font-bold text-gray-800 truncate">
                          {teacher.name}
                        </h3>

                        <p className="text-[10px] text-gray-500 truncate">
                          {teacher.email}
                        </p>

                        {/* TAMBAHAN: KELAS DIAMPU */}
                        <div className="mt-2 pt-2 border-t border-gray-200">
                          <p className="text-[10px] font-bold text-gray-700 mb-1">
                            Kelas yang Diampu:
                          </p>

                          {teachingCourses.length > 0 ? (
                            teachingCourses.map((course) => (
                              <div
                                key={course.id}
                                className="flex items-center gap-1 text-[10px] text-gray-500 mt-1"
                              >
                                <BookOpen size={11} />
                                <span>{course.title}</span>
                              </div>
                            ))
                          ) : (
                            <p className="text-[10px] text-gray-400">
                              Belum ada kelas
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="relative">
                        <button
                          onClick={() =>
                            toggleDropdown(`teacher-${teacher.id}`)
                          }
                          className="p-1 text-gray-400 hover:text-gray-600 rounded-full"
                        >
                          <MoreVertical size={16} />
                        </button>

                        {openDropdownId === `teacher-${teacher.id}` && (
                          <div
                            ref={dropdownRef}
                            className="absolute right-0 top-full mt-1 w-32 bg-white rounded-lg shadow-xl border z-10 overflow-hidden"
                          >
                            <button
                              onClick={() =>
                                openEditModal(teacher, "EDIT_USER")
                              }
                              className="w-full text-left px-4 py-2 text-xs hover:bg-gray-50 flex items-center gap-2"
                            >
                              <Edit2 size={12} />
                              Edit
                            </button>

                            <button
                              onClick={() => handleDelete(teacher.id, "user")}
                              className="w-full text-left px-4 py-2 text-xs hover:bg-red-50 text-red-600 flex items-center gap-2"
                            >
                              <Trash2 size={12} />
                              Hapus
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* SECTION 2: LIST KELAS */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-fit">
              <div className="flex justify-between items-center mb-6">
                <h2 className="font-bold text-gray-800 text-lg">
                  Daftar Kelas
                </h2>

                <button
                  onClick={() => openAddModal("ADD_CLASS")}
                  className="bg-[#67051a] text-white px-4 py-2 rounded-lg text-xs font-medium flex items-center gap-2 hover:bg-[#8a0a24]"
                >
                  <Plus size={16} />
                  Tambah
                </button>
              </div>

              <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2">
                {courses.map((course) => (
                  <div
                    key={course.id}
                    className="flex border border-gray-100 rounded-xl overflow-hidden hover:shadow-sm transition-shadow"
                  >
                    <div className="w-24 bg-gray-100 relative flex-shrink-0">
                      <img
                        src={
                          course.image && course.image.startsWith("http")
                            ? course.image
                            : `http://127.0.0.1:8000${course.image}`
                        }
                        alt="Kelas"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.src =
                            "https://via.placeholder.com/150?text=No+Image";
                        }}
                      />
                    </div>

                    <div className="p-3 flex-1 flex flex-col justify-center relative">
                      <div className="absolute top-2 right-2">
                        <button
                          onClick={() => toggleDropdown(`course-${course.id}`)}
                          className="p-1 text-gray-400 hover:text-gray-600 rounded-full"
                        >
                          <MoreVertical size={16} />
                        </button>

                        {openDropdownId === `course-${course.id}` && (
                          <div
                            ref={dropdownRef}
                            className="absolute right-0 top-full mt-1 w-32 bg-white rounded-lg shadow-xl border z-10 overflow-hidden"
                          >
                            <button
                              onClick={() =>
                                openEditModal(course, "EDIT_CLASS")
                              }
                              className="w-full text-left px-4 py-2 text-xs hover:bg-gray-50 flex items-center gap-2"
                            >
                              <Edit2 size={12} />
                              Edit
                            </button>

                            <button
                              onClick={() => handleDelete(course.id, "course")}
                              className="w-full text-left px-4 py-2 text-xs hover:bg-red-50 text-red-600 flex items-center gap-2"
                            >
                              <Trash2 size={12} />
                              Hapus
                            </button>
                          </div>
                        )}
                      </div>

                      <h3 className="font-bold text-gray-800 text-sm mb-1 pr-8">
                        {course.title}
                      </h3>

                      <div className="space-y-1">
                        <p className="text-[10px] text-gray-500">
                          Mentor: {course.teacher?.name || course.mentor}
                        </p>

                        <p className="text-[10px] text-gray-500">
                          {course.tingkat} {course.jenjang} | {course.kapasitas}{" "}
                          Siswa
                        </p>

                        {/* STATUS RELASI GURU */}
                        <p
                          className={`text-[10px] ${
                            course.teacher_id
                              ? "text-green-700"
                              : "text-amber-700"
                          }`}
                        >
                          {course.teacher_id
                            ? "Akun guru terhubung"
                            : "Belum terhubung ke akun guru"}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* SECTION 3: LIST SISWA */}
            <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <div className="flex justify-between items-center mb-6">
                <h2 className="font-bold text-gray-800 text-lg">
                  Kelola Siswa
                </h2>

                <button
                  onClick={() => openAddModal("ADD_STUDENT")}
                  className="bg-[#67051a] text-white px-4 py-2 rounded-lg text-xs font-medium flex items-center gap-2 hover:bg-[#8a0a24]"
                >
                  <Plus size={16} />
                  Tambah
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {students.map((student) => (
                  <div
                    key={student.id}
                    className="flex items-start p-3 border border-gray-100 rounded-xl bg-gray-50/50 relative group"
                  >
                    <img
                      src={`https://i.pravatar.cc/150?u=${student.id + 50}`}
                      alt={student.name}
                      className="w-10 h-10 rounded-full mr-3 object-cover"
                    />

                    <div className="overflow-hidden flex-1">
                      <h3 className="text-sm font-bold text-gray-800 truncate">
                        {student.name}
                      </h3>

                      <p className="text-[10px] text-gray-500 truncate">
                        {student.email}
                      </p>

                      {/* JENIS PEMBELAJARAN */}
                      <p className="text-[10px] text-[#67051a] font-bold mt-1">
                        {student.jenis_pembelajaran === "online"
                          ? "Online"
                          : student.jenis_pembelajaran === "offline"
                            ? "Offline"
                            : "Belum diatur"}
                      </p>

                      {/* DAFTAR KELAS */}
                      <p className="text-[10px] text-gray-500 mt-1">
                        {student.courses?.length > 0
                          ? student.courses.map((c) => c.title).join(", ")
                          : "Belum mengambil kelas"}
                      </p>
                    </div>

                    <div className="relative">
                      <button
                        onClick={() => toggleDropdown(`student-${student.id}`)}
                        className="p-1 text-gray-400 hover:text-gray-600 rounded-full"
                      >
                        <MoreVertical size={16} />
                      </button>

                      {openDropdownId === `student-${student.id}` && (
                        <div
                          ref={dropdownRef}
                          className="absolute right-0 top-full mt-1 w-32 bg-white rounded-lg shadow-xl border z-10 overflow-hidden"
                        >
                          <button
                            onClick={() => openEditModal(student, "EDIT_USER")}
                            className="w-full text-left px-4 py-2 text-xs hover:bg-gray-50 flex items-center gap-2"
                          >
                            <Edit2 size={12} />
                            Edit
                          </button>

                          <button
                            onClick={() => handleDelete(student.id, "user")}
                            className="w-full text-left px-4 py-2 text-xs hover:bg-red-50 text-red-600 flex items-center gap-2"
                          >
                            <Trash2 size={12} />
                            Hapus
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* MODAL WRAPPER */}
        {activeModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
            <div
              className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-2xl transform scale-100 transition-all max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-end mb-2">
                <button
                  onClick={closeModal}
                  disabled={isSubmitting}
                  className="p-1 rounded-full hover:bg-gray-100 text-gray-400"
                >
                  <X size={20} />
                </button>
              </div>

              {/* ISI MODAL */}
              {renderModalContent()}

              {/* FOOTER MODAL */}
              <div className="flex justify-end gap-3 mt-8 pt-4 border-t border-gray-100">
                <button
                  onClick={closeModal}
                  disabled={isSubmitting}
                  className="px-8 py-2.5 border border-[#67051a] text-[#67051a] rounded-lg text-sm font-bold hover:bg-red-50 transition-all"
                >
                  Tutup
                </button>

                <button
                  onClick={handleSave}
                  disabled={isSubmitting}
                  className="px-8 py-2.5 bg-[#67051a] text-white rounded-lg text-sm font-bold hover:bg-[#8a0a24] shadow-md hover:shadow-lg transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting
                    ? "Menyimpan..."
                    : activeModal.includes("EDIT")
                      ? "Simpan Perubahan"
                      : "Simpan"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPengguna;
