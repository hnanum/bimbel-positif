<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AdminUserController extends Controller
{
    /**
     * Sinkronkan daftar kelas yang diampu oleh guru.
     */
    private function syncTeacherCourses(User $teacher, array $courseIds): void
    {
        $ids = collect($courseIds)
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();

        if (!empty($ids)) {
            $conflict = Course::whereIn('id', $ids)
                ->whereNotNull('teacher_id')
                ->where('teacher_id', '!=', $teacher->id)
                ->first();

            if ($conflict) {
                throw ValidationException::withMessages([
                    'teaching_course_ids' => [
                        "Kelas \"{$conflict->title}\" sudah diampu oleh guru lain.",
                    ],
                ]);
            }
        }

        // Lepas kelas yang sebelumnya diampu guru ini namun tidak dipilih lagi.
        $unassignedQuery = Course::where('teacher_id', $teacher->id);
        if (!empty($ids)) {
            $unassignedQuery->whereNotIn('id', $ids);
        }
        $unassignedQuery->update([
            'teacher_id' => null,
        ]);

        // Tetapkan guru sebagai pengampu pada kelas yang dipilih.
        if (!empty($ids)) {
            Course::whereIn('id', $ids)->update([
                'teacher_id' => $teacher->id,
                'mentor' => $teacher->name,
            ]);
        }
    }

    /**
     * Ambil Data Pengajar (Role = 'guru')
     */
    public function getTeachers()
    {
        $teachers = User::where('role', 'guru')
            ->with('teachingCourses')
            ->latest()
            ->get();
        return response()->json($teachers);
    }

    /**
     * Ambil Data Siswa (Role = 'student')
     * Dilengkapi dengan data kelas yang diambil (relasi 'courses')
     */
    public function getStudents()
    {
        $students = User::where('role', 'student')
            ->with('courses') // Eager load relasi kelas agar frontend tahu siswa ini masuk kelas mana
            ->latest()
            ->get();

        return response()->json($students);
    }

    /**
     * Tambah User Baru (Bisa Guru atau Siswa)
     */
    public function store(Request $request)
    {
        // 1. Validasi Input
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:8',
            'role' => 'required|in:guru,student',
            'jenis_pembelajaran' => 'required_if:role,student|nullable|in:online,offline',

            // Validasi Array ID Kelas (Hanya jika role student)
            'course_ids' => 'nullable|array',
            'course_ids.*' => 'integer|exists:courses,id',

            // Validasi Array ID Kelas yang Diampu (Hanya jika role guru)
            'teaching_course_ids' => 'nullable|array',
            'teaching_course_ids.*' => 'integer|exists:courses,id',
        ]);

        $user = DB::transaction(function () use ($request) {
            // 2. Buat User di Database
            $user = User::create([
                'name' => $request->name,
                'email' => $request->email,
                'password' => Hash::make($request->password),
                'role' => $request->role,
                'jenis_pembelajaran' => $request->role === 'student' ? $request->jenis_pembelajaran : null,
            ]);

            // 3. Jika Siswa & Memilih Kelas, Simpan ke Tabel Pivot (course_user)
            if ($request->role === 'student' && $request->filled('course_ids')) {
                $user->courses()->sync($request->course_ids);
            }

            // 4. Jika Guru & Memilih Kelas yang Diampu, Simpan teacher_id di tabel courses
            if ($request->role === 'guru' && $request->has('teaching_course_ids')) {
                $this->syncTeacherCourses($user, $request->input('teaching_course_ids', []));
            }

            return $user;
        });

        return response()->json([
            'message' => 'User berhasil ditambahkan',
            'data' => $user->load(['courses', 'teachingCourses'])
        ], 201);
    }

    /**
     * Update Data User
     */
    public function update(Request $request, $id)
    {
        $user = User::findOrFail($id);

        // 1. Validasi Input (Nullable agar tidak wajib isi semua saat edit)
        $request->validate([
            'name' => 'string|max:255',
            'email' => 'email|unique:users,email,' . $id, // Ignore email sendiri
            'password' => 'nullable|string|min:8',
            'role' => 'in:guru,student',
            'jenis_pembelajaran' => 'sometimes|nullable|in:online,offline',
            'course_ids' => 'nullable|array',
            'course_ids.*' => 'integer|exists:courses,id',
            'teaching_course_ids' => 'nullable|array',
            'teaching_course_ids.*' => 'integer|exists:courses,id',
        ]);

        DB::transaction(function () use ($request, $user) {
            $previousRole = $user->role;
            $previousName = $user->name;

            // 2. Update Data User
            $user->name = $request->name ?? $user->name;
            $user->email = $request->email ?? $user->email;
            $user->role = $request->role ?? $user->role;

            if ($user->role === 'student') {
                if ($request->has('jenis_pembelajaran')) {
                    $user->jenis_pembelajaran = $request->input('jenis_pembelajaran');
                }
            } else {
                $user->jenis_pembelajaran = null;
            }

            // Cek jika password diganti
            if ($request->filled('password')) {
                $user->password = Hash::make($request->password);
            }

            $user->save();

            // 3. Tangani perubahan role agar relasi lama bersih
            if ($previousRole === 'guru' && $user->role !== 'guru') {
                Course::where('teacher_id', $user->id)->update(['teacher_id' => null]);
            }

            if ($previousRole === 'student' && $user->role !== 'student') {
                $user->courses()->detach();
            }

            // 4. Update Relasi Kelas (Khusus Siswa)
            if ($user->role === 'student' && $request->has('course_ids')) {
                $user->courses()->sync($request->course_ids ?? []);
            }

            // 5. Update Relasi Kelas yang Diampu (Khusus Guru)
            if ($user->role === 'guru') {
                if ($request->has('teaching_course_ids')) {
                    $this->syncTeacherCourses($user, $request->input('teaching_course_ids', []));
                } elseif ($user->name !== $previousName) {
                    Course::where('teacher_id', $user->id)->update([
                        'mentor' => $user->name,
                    ]);
                }
            }
        });

        return response()->json([
            'message' => 'User berhasil diperbarui',
            'data' => $user->fresh()->load(['courses', 'teachingCourses'])
        ]);
    }

    /**
     * Hapus User
     */
    public function destroy($id)
    {
        $user = User::findOrFail($id);

        // Hapus user (Data di pivot course_user otomatis terhapus jika migration pakai onDelete cascade)
        $user->delete();

        return response()->json(['message' => 'User berhasil dihapus']);
    }
}
