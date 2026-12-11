<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Course;
use App\Models\Attendance;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminAbsensiController extends Controller
{
    // A. Ambil Kelas yang Sedang Aktif (Untuk Card Merah)
    public function getActiveClasses()
    {
        // Ambil 4 kelas terbaru
        $courses = Course::latest()->take(4)->get()->map(function ($c) {
            return [
                'name' => $c->nama_kelas ?? $c->title, // Sesuaikan dengan kolom DB Course Anda
                'mentor' => $c->mentor ?? 'Guru Pengampu',
                'time' => $c->jadwal ?? $c->schedule ?? '08:00 - 10:00',
            ];
        });
        return response()->json($courses);
    }

    // B. Ambil Absensi Guru (Hari Ini)
    public function getTeacherAttendance()
    {
        $teachers = User::where('role', 'guru')->get()->map(function ($u) {
            // Cek apakah hari ini sudah absen?
            $log = Attendance::where('user_id', $u->id)
                ->whereDate('waktu_absen', Carbon::today())
                ->first();

            return [
                'name' => $u->name,
                'role' => 'Pengajar Utama',
                'status' => $log ? $log->status : 'Belum Absen',
                'time' => $log ? Carbon::parse($log->waktu_absen)->format('H:i') : '-',
                'date' => Carbon::now()->format('d M Y')
            ];
        });
        return response()->json($teachers);
    }

    // C. Ambil Absensi Siswa (Hari Ini)
    public function getStudentAttendance()
    {
        $today = Carbon::today()->toDateString();

        $students = User::where('role', 'student')
            ->get()
            ->map(function ($u) use ($today) {

                // Ambil absensi hari ini seperti kode lama
                $log = Attendance::where('user_id', $u->id)
                    ->whereDate('waktu_absen', $today)
                    ->latest('waktu_absen')
                    ->first();

                return [
                    'name' => $u->name,

                    // Jenis pembelajaran tetap dari database pengguna
                    'className' => match ($u->jenis_pembelajaran) {
                        'online' => 'Siswa Online',
                        'offline' => 'Siswa Offline',
                        default => 'Belum diatur',
                    },

                    'status' => $log ? $log->status : 'Belum Absen',

                    'time' => $log
                        ? Carbon::parse($log->waktu_absen)->format('H:i')
                        : '-',

                    'date' => $log
                        ? Carbon::parse($log->waktu_absen)->format('d M Y')
                        : Carbon::today()->format('d M Y'),
                ];
            });

        return response()->json($students);
    }

    /*
    |--------------------------------------------------------------------------
    | D. RIWAYAT ABSENSI GURU DAN SISWA
    | GET /api/admin/absensi/history
    |--------------------------------------------------------------------------
    */
    public function getAttendanceHistory(Request $request)
    {
        // 1. Validasi filter dari Administrator
        $filters = $request->validate([
            'role' => 'nullable|in:student,guru',
            'start_date' => 'nullable|date_format:Y-m-d',
            'end_date' => 'nullable|date_format:Y-m-d',
            'course_id' => 'nullable|integer|exists:courses,id',
            'per_page' => 'nullable|integer|min:1|max:100',
        ]);

        // Default: 30 hari terakhir
        $startDate = $filters['start_date']
            ?? Carbon::today()->subDays(29)->toDateString();

        $endDate = $filters['end_date']
            ?? Carbon::today()->toDateString();

        if ($startDate > $endDate) {
            return response()->json([
                'message' => 'Tanggal awal tidak boleh melewati tanggal akhir.',
            ], 422);
        }

        $perPage = (int) ($filters['per_page'] ?? 10);

        // 2. Tanggal sesi menjadi acuan untuk absensi berbasis sesi.
        // Data lama tanpa sesi menggunakan tanggal waktu_absen.
        $attendanceDate = "COALESCE(cs.session_date, DATE(a.waktu_absen))";

        // 3. Mengambil data dari tabel attendances yang sudah ada
        $query = DB::table('attendances as a')
            ->join('users as u', 'u.id', '=', 'a.user_id')
            ->leftJoin(
                'courses as c',
                'c.id',
                '=',
                'a.course_id'
            )
            ->leftJoin(
                'class_sessions as cs',
                'cs.id',
                '=',
                'a.class_session_id'
            )
            ->whereIn('u.role', ['student', 'guru'])
            ->whereBetween(
                DB::raw($attendanceDate),
                [$startDate, $endDate]
            );

        // 4. Filter role
        if (!empty($filters['role'])) {
            $query->where('u.role', $filters['role']);
        }

        // 5. Filter kelas
        if (!empty($filters['course_id'])) {
            $query->where(
                'a.course_id',
                $filters['course_id']
            );
        }

        // 6. Data yang dikirim ke frontend
        $history = $query
            ->select(
                'a.id',
                'a.user_id',
                'u.name',
                'u.role',
                'u.jenis_pembelajaran',
                'a.course_id',
                'c.title as class_name',
                'a.class_session_id',
                'cs.session_date',
                'cs.session_type',
                'a.status',
                'a.source',
                'a.recorded_by',
                'a.waktu_absen',
                'a.keterangan',
                DB::raw(
                    "$attendanceDate as attendance_date"
                )
            )
            ->orderByRaw("$attendanceDate DESC")
            ->orderByDesc('a.id')
            ->paginate($perPage);

        // 7. Respons khusus fitur riwayat
        return response()->json([
            'message' => 'Riwayat absensi berhasil dimuat.',
            'filters' => [
                'role' => $filters['role'] ?? null,
                'start_date' => $startDate,
                'end_date' => $endDate,
                'course_id' => $filters['course_id'] ?? null,
            ],
            'history' => $history,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | E. ANALISIS KEHADIRAN GURU DAN SISWA
    | GET /api/admin/absensi/analytics
    |--------------------------------------------------------------------------
    */
    public function getAttendanceAnalytics(Request $request)
    {
        // 1. Validasi periode analisis
        $filters = $request->validate([
            'start_date' => 'required|date_format:Y-m-d',
            'end_date' => 'required|date_format:Y-m-d',
            'course_id' => 'nullable|integer|exists:courses,id',
        ]);

        $startDate = $filters['start_date'];
        $endDate = $filters['end_date'];

        if ($startDate > $endDate) {
            return response()->json([
                'message' => 'Tanggal awal tidak boleh melewati tanggal akhir.',
            ], 422);
        }

        // 2. Mengambil ID absensi terbaru untuk setiap
        // kombinasi pengguna dan sesi pertemuan
        $latestAttendanceIds = DB::table('attendances')
            ->selectRaw('MAX(id) as id')
            ->whereNotNull('class_session_id')
            ->groupBy('class_session_id', 'user_id');

        // 3. Mengambil data kehadiran guru dan siswa
        $query = DB::table('attendances as a')
            ->joinSub($latestAttendanceIds, 'latest', function ($join) {
                $join->on('latest.id', '=', 'a.id');
            })
            ->join('users as u', 'u.id', '=', 'a.user_id')
            ->join(
                'class_sessions as cs',
                'cs.id',
                '=',
                'a.class_session_id'
            )
            ->whereIn('u.role', ['student', 'guru'])
            ->whereIn('a.status', [
                'Hadir',
                'Izin',
                'Sakit',
                'Alpha',
            ])
            ->whereBetween('cs.session_date', [
                $startDate,
                $endDate,
            ])
            ->whereColumn('a.course_id', 'cs.course_id');

        // 4. Filter kelas jika dipilih
        if (!empty($filters['course_id'])) {
            $query->where(
                'a.course_id',
                $filters['course_id']
            );
        }

        // 5. Hitung setiap status berdasarkan role
        $results = $query
            ->select('u.role', 'a.status')
            ->selectRaw('COUNT(*) as total')
            ->groupBy('u.role', 'a.status')
            ->get();

        // 6. Susun hasil analisis masing-masing role
        $buildSummary = function (string $role) use ($results) {
            $counts = [
                'Hadir' => 0,
                'Izin' => 0,
                'Sakit' => 0,
                'Alpha' => 0,
            ];

            foreach ($results->where('role', $role) as $item) {
                $counts[$item->status] = (int) $item->total;
            }

            $total = array_sum($counts);
            $percentages = [];

            foreach ($counts as $status => $count) {
                $percentages[$status] = $total > 0
                    ? round(($count / $total) * 100, 2)
                    : null;
            }

            return [
                'total_records' => $total,
                'counts' => $counts,
                'percentages' => $percentages,
                'attendance_percentage' => $percentages['Hadir'],
            ];
        };

        // 7. Kirim data ke Dashboard Administrator
        return response()->json([
            'message' => 'Analisis kehadiran berhasil dimuat.',
            'basis' => 'recorded_session_attendances',
            'filters' => [
                'start_date' => $startDate,
                'end_date' => $endDate,
                'course_id' => $filters['course_id'] ?? null,
            ],
            'students' => $buildSummary('student'),
            'teachers' => $buildSummary('guru'),
        ]);
    }


}
