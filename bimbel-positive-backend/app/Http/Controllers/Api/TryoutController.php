<?php

namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\Tryout;
use App\Models\TryoutAttempt; // Import Model untuk simpan nilai
use App\Models\Attendance;
use App\Models\ClassSession;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;
use Carbon\Carbon;

class TryoutController extends Controller
{
    // Hanya Tryout dari kelas yang diikuti siswa login
    private function studentTryouts(Request $request)
    {
        return Tryout::query()
            ->whereIn('course_id', function ($query) use ($request) {
                $query->select('course_id')
                    ->from('course_user')
                    ->where('user_id', $request->user()->id);
            });
    }

    // Hanya pre-test yang bisa diakses siswa login (aktif + sesuai jenis pembelajaran)
    private function availableStudentTryouts(Request $request)
    {
        $query = $this->studentTryouts($request)
            ->where('status', 'active');

        return $query->where(function ($query) use ($request) {
            // Tryout biasa dapat diakses siswa terdaftar.
            $query->where('exam_type', 'tryout');

            // Pre-Test hanya untuk siswa Online.
            if ($request->user()->jenis_pembelajaran === 'online') {
                $query->orWhere(function ($pretestQuery) {
                    $pretestQuery
                        ->where('exam_type', 'pretest')
                        ->whereHas('classSession', function ($sessionQuery) {
                            $sessionQuery
                                ->where('session_type', 'online_mandiri')
                                ->where('status', 'open')
                                ->whereColumn(
                                    'class_sessions.course_id',
                                    'tryouts.course_id'
                                );
                        });
                });
            }
        });
    }


    // Memeriksa jadwal ujian menggunakan UTC.
    // Waktu dari database harus sudah disimpan dalam UTC.
    private function scheduleError(Tryout $tryout, bool $forSubmit = false)
    {
        $now = Carbon::now('UTC');

        $startTime = $tryout->getRawOriginal('start_time');
        $endTime = $tryout->getRawOriginal('end_time');

        if ($startTime) {
            $start = Carbon::parse($startTime, 'UTC');

            if ($now->lt($start)) {
                return response()->json([
                    'message' => 'Ujian belum dibuka sesuai jadwal Guru.',
                ], 403);
            }
        }

        if ($endTime) {
            $end = Carbon::parse($endTime, 'UTC');

            // Toleransi pengiriman jawaban otomatis maksimal 60 detik.
            // Tidak berlaku untuk membuka soal baru.
            $deadline = $forSubmit
                ? $end->copy()->addSeconds(60)
                : $end;

            if ($now->gte($deadline)) {
                return response()->json([
                    'message' => 'Waktu pengerjaan ujian sudah ditutup.',
                ], 403);
            }
        }

        return null;
    }

    // 1. Halaman List Tryout
    public function index(Request $request)
    {
        $tryouts = $this->availableStudentTryouts($request)
            ->orderByDesc('created_at')
            ->get();

        return response()->json($tryouts);
    }

    // 2. Halaman Mengerjakan Soal (Isi Tryout)
    // PENTING: Kita sembunyikan 'is_correct' agar tidak bisa diintip di Network tab browser
    public function show(Request $request, $id)
    {
        $tryout = $this->availableStudentTryouts($request)
            ->with([
                'questions.options' => function ($query) {
                    $query->select(
                        'id',
                        'question_id',
                        'option_text'
                    );
                }
            ])
            ->findOrFail($id);

        // Tolak akses sebelum Waktu Buka atau setelah Waktu Tutup.
        $scheduleError = $this->scheduleError($tryout);
        if ($scheduleError) {
            return $scheduleError;
        }

        if ($tryout->questions->isEmpty()) {
            return response()->json([
                'message' => 'Tryout belum memiliki soal.',
            ], 422);
        }

        return response()->json($tryout);
    }

    // 3. Submit Jawaban & Hitung Nilai (Disimpan ke Database)

    public function submit(Request $request, $id)
    {
        // Format jawaban dari frontend:
        // { "answers": { "0": 105, "1": 108 } }
        $data = $request->validate([
            'answers' => 'present|array',
            'answers.*' => 'nullable|integer',
        ]);

        $user = $request->user();
        $userAnswers = $data['answers'];

        // Hanya ujian aktif dari kelas yang diikuti siswa
        $tryout = $this->studentTryouts($request)
            ->where('status', 'active')
            ->with(['questions.options'])
            ->findOrFail($id);

        // Periksa jadwal sebelum memproses dan menyimpan jawaban.
        $scheduleError = $this->scheduleError($tryout, true);
        if ($scheduleError) { return $scheduleError;}

        if ($tryout->questions->isEmpty()) {
            return response()->json([
                'message' => 'Ujian belum memiliki soal.',
            ], 422);
        }

        $isPretest = $tryout->exam_type === 'pretest';

        // Pre-Test hanya untuk siswa pembelajaran Online
        if (
            $isPretest &&
            $user->jenis_pembelajaran !== 'online'
        ) {
            return response()->json([
                'message' => 'Pre-Test Online Mandiri hanya untuk siswa Online.',
            ], 403);
        }

        // Hitung nilai berdasarkan opsi milik soal tersebut
        $totalCorrect = 0;
        $totalWrong = 0;

        foreach ($tryout->questions as $index => $question) {
            $selectedOptionId = $userAnswers[$index] ?? null;

            if ($selectedOptionId === null || $selectedOptionId === '') {
                continue;
            }

            $option = $question->options->first(
                fn($item) => (int) $item->id === (int) $selectedOptionId
            );

            if (!$option) {
                return response()->json([
                    'message' => 'Terdapat pilihan jawaban yang tidak valid.',
                ], 422);
            }

            if ((bool) $option->is_correct) {
                $totalCorrect++;
            } else {
                $totalWrong++;
            }
        }

        $totalQuestions = $tryout->questions->count();

        $score = round(
            ($totalCorrect / $totalQuestions) * 100
        );

        // Simpan nilai dan kehadiran secara konsisten
        $result = DB::transaction(function () use ($tryout, $user, $totalCorrect, $totalWrong, $score, $isPretest) {
            if ($isPretest) {
                if (!$tryout->class_session_id) {
                    return [
                        'error' => 'Pre-Test belum terhubung dengan sesi.',
                        'status' => 422,
                    ];
                }

                // Kunci sesi agar submit bersamaan tidak menggandakan data
                $session = ClassSession::whereKey(
                    $tryout->class_session_id
                )
                    ->lockForUpdate()
                    ->first();

                if (
                    !$session ||
                    (int) $session->course_id !== (int) $tryout->course_id ||
                    $session->session_type !== 'online_mandiri' ||
                    $session->status !== 'open'
                ) {
                    return [
                        'error' => 'Sesi Online Mandiri tidak valid atau sudah ditutup.',
                        'status' => 422,
                    ];
                }

                // Satu siswa hanya boleh submit sekali per Pre-Test
                $alreadyAttempted = TryoutAttempt::where(
                    'user_id',
                    $user->id
                )
                    ->where('tryout_id', $tryout->id)
                    ->exists();

                if ($alreadyAttempted) {
                    return [
                        'error' => 'Pre-Test ini sudah pernah dikerjakan.',
                        'status' => 409,
                    ];
                }

                // Jangan menimpa absensi yang sudah ada di sesi yang sama
                $alreadyAttended = Attendance::where(
                    'user_id',
                    $user->id
                )
                    ->where('class_session_id', $session->id)
                    ->exists();

                if ($alreadyAttended) {
                    return [
                        'error' => 'Kehadiran pada sesi ini sudah tercatat.',
                        'status' => 409,
                    ];
                }
            }

            // Tetap menyimpan nilai seperti proses sebelumnya
            $attempt = TryoutAttempt::create([
                'user_id' => $user->id,
                'tryout_id' => $tryout->id,
                'total_correct' => $totalCorrect,
                'total_wrong' => $totalWrong,
                'score' => $score,
            ]);

            // Hanya Pre-Test yang menghasilkan presensi otomatis
            if ($isPretest) {
                Attendance::create([
                    'user_id' => $user->id,
                    'course_id' => $tryout->course_id,
                    'class_session_id' => $session->id,
                    'status' => 'Hadir',
                    'source' => 'pretest',
                    'recorded_by' => null,
                    'waktu_absen' => now(),
                    'keterangan' => 'Hadir otomatis setelah menyelesaikan Pre-Test.',
                ]);
            }

            return [
                'attempt' => $attempt,
            ];
        });

        if (isset($result['error'])) {
            return response()->json([
                'message' => $result['error'],
            ], $result['status']);
        }

        // Pertahankan format respons agar halaman hasil siswa tetap bekerja
        return response()->json($tryout);
    }

    // 4. Halaman Pembahasan (Soal + Kunci + Penjelasan)
    public function discussion(Request $request, $id)
    {
        $tryout = $this->studentTryouts($request)
            ->with(['questions.options'])
            ->findOrFail($id);

        $hasAttempt = TryoutAttempt::where('user_id', $request->user()->id)
            ->where('tryout_id', $tryout->id)
            ->exists();

        if (!$hasAttempt) {
            return response()->json([
                'message' => 'Selesaikan ujian terlebih dahulu untuk membuka pembahasan.',
            ], 403);
        }

        return response()->json($tryout);
    }

}
