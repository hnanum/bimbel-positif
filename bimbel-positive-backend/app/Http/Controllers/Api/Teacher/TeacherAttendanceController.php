<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\ClassSession;
use App\Models\Course;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class TeacherAttendanceController extends Controller
{
    /*
    |--------------------------------------------------------------------------
    | HELPER: PASTIKAN KELAS MILIK GURU LOGIN
    |--------------------------------------------------------------------------
    */
    private function teacherCourse(Request $request, $courseId): Course
    {
        return Course::where('teacher_id', $request->user()->id)
            ->findOrFail($courseId);
    }

    /*
    |--------------------------------------------------------------------------
    | HELPER: SISWA SESUAI JENIS PEMBELAJARAN
    |--------------------------------------------------------------------------
    */
    private function studentQuery(Course $course, string $mode)
    {
        return $course->students()
            ->where('users.role', 'student')
            ->where('users.jenis_pembelajaran', $mode);
    }

    /*
    |--------------------------------------------------------------------------
    | HELPER: MODE SESI
    |--------------------------------------------------------------------------
    */
    private function modeFromSession(ClassSession $session, bool $allowOnlineMandiri = false): string
    {
        if ($session->session_type === 'offline') {
            return 'offline';
        }

        if ($session->session_type === 'online_virtual') {
            return 'online';
        }

        if ($allowOnlineMandiri && $session->session_type === 'online_mandiri') {
            return 'online';
        }

        throw ValidationException::withMessages([
            'session' => [
                'Sesi online mandiri menggunakan absensi pre-test.',
            ],
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 1. GET KELAS YANG DIAMPU GURU
    | GET /api/teacher/attendance/classes
    |--------------------------------------------------------------------------
    */
    public function classes(Request $request)
    {
        $courses = Course::where(
            'teacher_id',
            $request->user()->id
        )
            ->withCount([
                'students as online_students_count' => function ($query) {
                    $query->where('users.role', 'student')
                        ->where(
                            'users.jenis_pembelajaran',
                            'online'
                        );
                },

                'students as offline_students_count' => function ($query) {
                    $query->where('users.role', 'student')
                        ->where(
                            'users.jenis_pembelajaran',
                            'offline'
                        );
                },
            ])
            ->orderBy('title')
            ->get([
                'id',
                'title',
                'mentor',
                'teacher_id',
                'schedule',
            ]);

        return response()->json([
            'message' => 'Daftar kelas berhasil dimuat',
            'data' => $courses,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 2. GET SISWA ONLINE / OFFLINE
    | GET /api/teacher/attendance/classes/{courseId}/students
    |
    | Query:
    | mode=online atau mode=offline
    | session_id=opsional
    |--------------------------------------------------------------------------
    */
    public function students(Request $request, $courseId)
    {
        $data = $request->validate([
            'mode' => [
                'required',
                Rule::in(['online', 'offline']),
            ],
            'session_id' => [
                'nullable',
                'integer',
            ],
        ]);

        $course = $this->teacherCourse($request, $courseId);

        $students = $this->studentQuery(
            $course,
            $data['mode']
        )
            ->orderBy('users.name')
            ->get([
                'users.id',
                'users.name',
                'users.email',
                'users.jenis_pembelajaran',
            ]);

        $attendanceMap = [];

        if (!empty($data['session_id'])) {
            $session = $course->classSessions()
                ->findOrFail($data['session_id']);

            $expectedMode = $this->modeFromSession($session, true);

            if ($expectedMode !== $data['mode']) {
                throw ValidationException::withMessages([
                    'mode' => [
                        'Mode siswa tidak sesuai jenis pertemuan.',
                    ],
                ]);
            }

            $attendanceMap = Attendance::where(
                'class_session_id',
                $session->id
            )
                ->get()
                ->keyBy('user_id');
        }

        $result = $students->map(function ($student) use ($attendanceMap) {
            $attendance = $attendanceMap[$student->id] ?? null;

            return [
                'id' => $student->id,
                'name' => $student->name,
                'email' => $student->email,
                'jenis_pembelajaran' => $student->jenis_pembelajaran,
                'status' => $attendance?->status,
                'source' => $attendance?->source,
                'waktu_absen' => $attendance?->waktu_absen,
            ];
        });

        return response()->json([
            'course' => [
                'id' => $course->id,
                'title' => $course->title,
            ],
            'mode' => $data['mode'],
            'total_students' => $result->count(),
            'students' => $result,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 3. GET DAFTAR SESI KELAS
    | GET /api/teacher/attendance/classes/{courseId}/sessions
    |--------------------------------------------------------------------------
    */
    public function sessions(Request $request, $courseId)
    {
        $course = $this->teacherCourse($request, $courseId);

        $sessions = $course->classSessions()
            ->orderByDesc('session_date')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'course_id' => $course->id,
            'sessions' => $sessions,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 4. BUAT SESI ABSENSI MANUAL
    | POST /api/teacher/attendance/classes/{courseId}/sessions
    |--------------------------------------------------------------------------
    */
    public function storeSession(Request $request, $courseId)
    {
        $data = $request->validate([
            'session_date' => [
                'required',
                'date_format:Y-m-d',
            ],
            'session_type' => [
                'required',
                Rule::in(['offline', 'online_virtual']),
            ],
            'starts_at' => [
                'nullable',
                'date',
            ],
            'ends_at' => [
                'nullable',
                'date',
                'after:starts_at',
            ],
        ]);

        if (
            !empty($data['ends_at']) &&
            empty($data['starts_at'])
        ) {
            throw ValidationException::withMessages([
                'starts_at' => [
                    'Waktu mulai harus diisi jika waktu selesai diisi.',
                ],
            ]);
        }

        if (!empty($data['starts_at'])) {
            $startDate = Carbon::parse(
                $data['starts_at']
            )->toDateString();

            if ($startDate !== $data['session_date']) {
                throw ValidationException::withMessages([
                    'starts_at' => [
                        'Tanggal waktu mulai harus sesuai tanggal sesi.',
                    ],
                ]);
            }
        }

        $course = $this->teacherCourse($request, $courseId);

        $session = DB::transaction(function () use ($course, $data) {
            // Kunci kelas selama pengecekan sesi.
            Course::whereKey($course->id)
                ->lockForUpdate()
                ->firstOrFail();

            $existing = ClassSession::where(
                'course_id',
                $course->id
            )
                ->where('session_date', $data['session_date'])
                ->where('session_type', $data['session_type'])
                ->where(function ($query) use ($data) {
                    if (empty($data['starts_at'])) {
                        $query->whereNull('starts_at');
                    } else {
                        $query->where(
                            'starts_at',
                            Carbon::parse(
                                $data['starts_at']
                            )->format('Y-m-d H:i:s')
                        );
                    }
                })
                ->first();

            if ($existing) {
                throw ValidationException::withMessages([
                    'session' => [
                        'Sesi dengan tanggal, jenis, dan waktu mulai yang sama sudah ada. Pilih sesi yang tersedia.',
                    ],
                ]);
            }

            return $course->classSessions()->create([
                'session_date' => $data['session_date'],
                'session_type' => $data['session_type'],
                'starts_at' => $data['starts_at'] ?? null,
                'ends_at' => $data['ends_at'] ?? null,
                'status' => 'open',
            ]);
        });

        return response()->json([
            'message' => 'Sesi absensi berhasil dibuat',
            'data' => $session,
        ], 201);
    }

    /*
    |--------------------------------------------------------------------------
    | 5. SIMPAN ABSENSI MANUAL SISWA
    | POST /api/teacher/attendance/sessions/{sessionId}/submit
    |--------------------------------------------------------------------------
    */
    public function submit(Request $request, $sessionId)
    {
        $data = $request->validate([
            'attendances' => [
                'required',
                'array',
                'min:1',
            ],
            'attendances.*.student_id' => [
                'required',
                'integer',
                'distinct',
            ],
            'attendances.*.status' => [
                'required',
                Rule::in([
                    'Hadir',
                    'Izin',
                    'Sakit',
                    'Alpha',
                ]),
            ],
        ]);

        $session = ClassSession::with('course')
            ->findOrFail($sessionId);

        if (
            !$session->course ||
            (int) $session->course->teacher_id !==
            (int) $request->user()->id
        ) {
            abort(404, 'Sesi tidak ditemukan.');
        }

        $mode = $this->modeFromSession($session);

        DB::transaction(function () use ($session, $mode, $data, $request) {
            // Jangan mengubah sesi yang sudah ditutup.
            $lockedSession = ClassSession::whereKey(
                $session->id
            )
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedSession->status !== 'open') {
                throw ValidationException::withMessages([
                    'session' => [
                        'Sesi tidak terbuka untuk pengisian absensi.',
                    ],
                ]);
            }

            // Ambil ID siswa sah langsung dari database.
            $allowedIds = $this->studentQuery(
                $session->course,
                $mode
            )
                ->pluck('users.id')
                ->map(fn($id) => (int) $id)
                ->sort()
                ->values()
                ->all();

            $submittedIds = collect(
                $data['attendances']
            )
                ->pluck('student_id')
                ->map(fn($id) => (int) $id)
                ->sort()
                ->values()
                ->all();

            // Tidak boleh mengabsen siswa asing,
            // dan semua siswa harus mendapat status.
            if ($allowedIds !== $submittedIds) {
                throw ValidationException::withMessages([
                    'attendances' => [
                        'Daftar siswa tidak sesuai data kelas. Muat ulang daftar siswa sebelum mengirim absensi.',
                    ],
                ]);
            }

            foreach ($data['attendances'] as $item) {
                $existing = Attendance::where(
                    'class_session_id',
                    $session->id
                )
                    ->where(
                        'user_id',
                        $item['student_id']
                    )
                    ->first();

                // Jangan timpa hasil absensi pre-test.
                if (
                    $existing &&
                    $existing->source === 'pretest'
                ) {
                    throw ValidationException::withMessages([
                        'attendances' => [
                            'Terdapat absensi otomatis pre-test. Data tersebut tidak boleh ditimpa manual.',
                        ],
                    ]);
                }

                Attendance::updateOrCreate(
                    [
                        'class_session_id' => $session->id,
                        'user_id' => $item['student_id'],
                    ],
                    [
                        'course_id' => $session->course_id,
                        'status' => $item['status'],
                        'source' => 'manual',
                        'recorded_by' => $request->user()->id,
                        'waktu_absen' => now(),
                    ]
                );
            }
        });

        return response()->json([
            'message' => 'Absensi manual berhasil disimpan ke database',
            'total_saved' => count($data['attendances']),
            'session_id' => $session->id,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 6. LIHAT REKAP ABSENSI PER SESI
    | GET /api/teacher/attendance/sessions/{sessionId}/recap
    |--------------------------------------------------------------------------
    */
    public function recap(Request $request, $sessionId)
    {
        $session = ClassSession::with('course')
            ->findOrFail($sessionId);

        if (
            !$session->course ||
            (int) $session->course->teacher_id !==
            (int) $request->user()->id
        ) {
            abort(404, 'Sesi tidak ditemukan.');
        }

        $mode = $this->modeFromSession($session, true);

        $students = $this->studentQuery(
            $session->course,
            $mode
        )
            ->orderBy('users.name')
            ->get([
                'users.id',
                'users.name',
                'users.jenis_pembelajaran',
            ]);

        $logs = Attendance::where(
            'class_session_id',
            $session->id
        )
            ->get()
            ->keyBy('user_id');

        $result = $students->map(function ($student) use ($logs) {
            $log = $logs[$student->id] ?? null;

            return [
                'student_id' => $student->id,
                'student_name' => $student->name,
                'jenis_pembelajaran' => $student->jenis_pembelajaran,
                'status' => $log?->status ?? 'Belum Absen',
                'source' => $log?->source,
                'waktu_absen' => $log?->waktu_absen,
            ];
        });

        return response()->json([
            'session' => $session,
            'total_students' => $result->count(),
            'total_hadir' => $result
                ->where('status', 'Hadir')
                ->count(),
            'total_izin' => $result
                ->where('status', 'Izin')
                ->count(),
            'total_sakit' => $result
                ->where('status', 'Sakit')
                ->count(),
            'total_alpha' => $result
                ->where('status', 'Alpha')
                ->count(),
            'total_belum_absen' => $result
                ->where('status', 'Belum Absen')
                ->count(),
            'students' => $result->values(),
        ]);
    }

    /**
     * Membaca status check-in guru pada sesi yang dipilih.
     */
    public function teacherCheckInStatus(Request $request, int $sessionId)
    {
        $teacher = $request->user();

        $session = ClassSession::with('course')
            ->findOrFail($sessionId);

        // Pastikan hanya guru pengampu yang dapat melihat sesi.
        abort_unless(
            $teacher->role === 'guru'
            && $session->course
            && (int) $session->course->teacher_id === (int) $teacher->id,
            403,
            'Anda bukan guru pengampu kelas ini.'
        );

        $attendance = Attendance::query()
            ->where('user_id', $teacher->id)
            ->where('class_session_id', $session->id)
            ->first();

        return response()->json([
            'checked_in' => $attendance?->status === 'Hadir',
            'attendance' => $attendance ? [
                'id' => $attendance->id,
                'status' => $attendance->status,
                'waktu_absen' => $attendance->waktu_absen
                    ? Carbon::parse($attendance->waktu_absen)->toIso8601String()
                    : null,
            ] : null,
        ]);
    }

    /**
     * Menyimpan kehadiran guru ke tabel attendances.
     */
    public function teacherCheckIn(Request $request, int $sessionId)
    {
        $teacher = $request->user();

        return DB::transaction(function () use ($teacher, $sessionId) {

            // Kunci sesi selama transaksi agar tidak terjadi
            // dua check-in bersamaan pada sesi yang sama.
            $session = ClassSession::with('course')
                ->lockForUpdate()
                ->findOrFail($sessionId);

            abort_unless(
                $teacher->role === 'guru'
                && $session->course
                && (int) $session->course->teacher_id === (int) $teacher->id,
                403,
                'Anda bukan guru pengampu kelas ini.'
            );

            // Tidak boleh check-in pada sesi yang ditutup.
            if ($session->status !== 'open') {
                return response()->json([
                    'message' => 'Sesi pertemuan tidak sedang dibuka.',
                ], 422);
            }

            // Check-in hanya untuk tanggal sesi hari ini.
            $today = now()->toDateString();
            $sessionDate = Carbon::parse(
                $session->session_date
            )->toDateString();

            if ($sessionDate !== $today) {
                return response()->json([
                    'message' => 'Check-in hanya tersedia pada tanggal sesi.',
                ], 422);
            }

            // Cek apakah guru sudah pernah melakukan presensi.
            $existing = Attendance::query()
                ->where('user_id', $teacher->id)
                ->where('class_session_id', $session->id)
                ->first();

            if ($existing) {
                if ($existing->status !== 'Hadir') {
                    return response()->json([
                        'message' => 'Status presensi sudah tercatat dan tidak dapat diubah melalui check-in.',
                    ], 409);
                }

                return response()->json([
                    'message' => 'Guru sudah melakukan check-in.',
                    'checked_in' => true,
                    'attendance' => [
                        'id' => $existing->id,
                        'status' => $existing->status,
                        'waktu_absen' => Carbon::parse(
                            $existing->waktu_absen
                        )->toIso8601String(),
                    ],
                ]);
            }

            // Menyimpan guru ke tabel attendances yang sama.
            $attendance = Attendance::create([
                'user_id' => $teacher->id,
                'course_id' => $session->course_id,
                'class_session_id' => $session->id,
                'status' => 'Hadir',
                'source' => 'manual',
                'recorded_by' => $teacher->id,
                'waktu_absen' => now(),
                'keterangan' => 'Check-in guru',
            ]);

            return response()->json([
                'message' => 'Check-in guru berhasil disimpan.',
                'checked_in' => true,
                'attendance' => [
                    'id' => $attendance->id,
                    'status' => $attendance->status,
                    'waktu_absen' => Carbon::parse(
                        $attendance->waktu_absen
                    )->toIso8601String(),
                ],
            ], 201);
        });
    }

    /*
    |--------------------------------------------------------------------------
    | 7. PERBARUI WAKTU / STATUS SESI PERTEMUAN
    | PUT /api/teacher/attendance/sessions/{sessionId}
    |--------------------------------------------------------------------------
    */
    public function updateSession(Request $request, int $sessionId)
    {
        $data = $request->validate([
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after:starts_at'],
            'status' => ['sometimes', Rule::in(['scheduled', 'open', 'closed'])],
        ]);

        if (!empty($data['ends_at']) && empty($data['starts_at'])) {
            throw ValidationException::withMessages([
                'starts_at' => ['Waktu mulai harus diisi jika waktu selesai diisi.'],
            ]);
        }

        $session = ClassSession::with('course')->findOrFail($sessionId);

        if (!$session->course || (int) $session->course->teacher_id !== (int) $request->user()->id) {
            abort(404, 'Sesi tidak ditemukan.');
        }

        if (!empty($data['starts_at'])) {
            $startDate = Carbon::parse($data['starts_at'])->toDateString();
            $sessionDate = Carbon::parse($session->session_date)->toDateString();
            if ($startDate !== $sessionDate) {
                throw ValidationException::withMessages([
                    'starts_at' => ['Tanggal waktu mulai harus sesuai tanggal sesi.'],
                ]);
            }
        }

        $updatePayload = [];
        if (array_key_exists('starts_at', $data)) {
            $updatePayload['starts_at'] = $data['starts_at'];
        }
        if (array_key_exists('ends_at', $data)) {
            $updatePayload['ends_at'] = $data['ends_at'];
        }
        if (isset($data['status'])) {
            $updatePayload['status'] = $data['status'];
        }

        $session->update($updatePayload);

        return response()->json([
            'message' => 'Sesi pertemuan berhasil diperbarui.',
            'data' => $session->fresh(),
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 8. TUTUP SESI PERTEMUAN (+ OPSIONAL TANDAI ALPHA OTOMATIS)
    | POST /api/teacher/attendance/sessions/{sessionId}/close
    |--------------------------------------------------------------------------
    */
    public function closeSession(Request $request, int $sessionId)
    {
        $data = $request->validate([
            'mark_absent_alpha' => ['nullable', 'boolean'],
        ]);

        $markAbsentAlpha = (bool) ($data['mark_absent_alpha'] ?? true);

        $result = DB::transaction(function () use ($request, $sessionId, $markAbsentAlpha) {
            $session = ClassSession::with('course')
                ->lockForUpdate()
                ->findOrFail($sessionId);

            if (!$session->course || (int) $session->course->teacher_id !== (int) $request->user()->id) {
                abort(404, 'Sesi tidak ditemukan.');
            }

            if ($session->status === 'closed') {
                throw ValidationException::withMessages([
                    'session' => ['Sesi pertemuan sudah ditutup sebelumnya.'],
                ]);
            }

            $session->update(['status' => 'closed']);

            $alphaMarked = 0;

            if ($markAbsentAlpha) {
                $mode = $this->modeFromSession($session, true);
                $studentIds = $this->studentQuery($session->course, $mode)
                    ->pluck('users.id');

                $existingUserIds = Attendance::where('class_session_id', $session->id)
                    ->pluck('user_id')
                    ->all();

                $existingLookup = array_flip($existingUserIds);

                foreach ($studentIds as $studentId) {
                    if (isset($existingLookup[$studentId])) {
                        continue;
                    }

                    Attendance::create([
                        'user_id' => $studentId,
                        'course_id' => $session->course_id,
                        'class_session_id' => $session->id,
                        'status' => 'Alpha',
                        'source' => 'manual',
                        'recorded_by' => $request->user()->id,
                        'waktu_absen' => now(),
                        'keterangan' => 'Alpha otomatis saat sesi ditutup.',
                    ]);
                    $alphaMarked++;
                }
            }

            return [
                'session' => $session->fresh(),
                'alpha_marked' => $alphaMarked,
            ];
        });

        return response()->json([
            'message' => 'Sesi pertemuan berhasil ditutup.',
            'data' => $result['session'],
            'alpha_marked' => $result['alpha_marked'],
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 9. HAPUS SESI PERTEMUAN (JIKA BELUM ADA ABSENSI / PRE-TEST)
    | DELETE /api/teacher/attendance/sessions/{sessionId}
    |--------------------------------------------------------------------------
    */
    public function destroySession(Request $request, int $sessionId)
    {
        $session = ClassSession::with('course')->findOrFail($sessionId);

        if (!$session->course || (int) $session->course->teacher_id !== (int) $request->user()->id) {
            abort(404, 'Sesi tidak ditemukan.');
        }

        $hasAttendances = Attendance::where('class_session_id', $session->id)->exists();
        $hasTryouts = \App\Models\Tryout::where('class_session_id', $session->id)->exists();

        if ($hasAttendances || $hasTryouts) {
            return response()->json([
                'message' => 'Sesi tidak dapat dihapus karena sudah memiliki data absensi atau Pre-Test.',
            ], 409);
        }

        $session->delete();

        return response()->json([
            'message' => 'Sesi pertemuan berhasil dihapus.',
        ]);
    }

}

