<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Controller;
use App\Imports\TryoutQuestionsImport;
use App\Models\Tryout;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use App\Models\Course;
use App\Models\ClassSession;
use Illuminate\Validation\Rule;
use Carbon\Carbon;

class TryoutController extends Controller
{
    // Hanya Tryout dari kelas yang diampu guru login
    private function teacherTryouts(Request $request)
    {
        return Tryout::query()
            ->whereHas('course', function ($query) use ($request) {
                $query->where(
                    'teacher_id',
                    $request->user()->id
                );
            });
    }

    // Membuat sesi Online Mandiri khusus Pre-Test
    public function storeOnlineSession(Request $request)
    {
        $data = $request->validate([
            'course_id' => [
                'required',
                'integer',
                Rule::exists('courses', 'id')
                    ->where('teacher_id', $request->user()->id),
            ],
            'session_date' => [
                'required',
                'date_format:Y-m-d',
                'after_or_equal:today',
            ],
        ]);

        $course = Course::where(
            'teacher_id',
            $request->user()->id
        )->findOrFail($data['course_id']);

        $result = DB::transaction(function () use ($course, $data) {
            // Mencegah dua permintaan bersamaan membuat sesi ganda
            Course::whereKey($course->id)
                ->lockForUpdate()
                ->firstOrFail();

            $existing = ClassSession::where('course_id', $course->id)
                ->whereDate('session_date', $data['session_date'])
                ->where('session_type', 'online_mandiri')
                ->whereNull('starts_at')
                ->first();

            if ($existing) {
                if ($existing->status !== 'open') {
                    throw ValidationException::withMessages([
                        'session_date' => [
                            'Sesi Online Mandiri pada tanggal ini sudah ditutup.',
                        ],
                    ]);
                }

                return [
                    'session' => $existing,
                    'created' => false,
                ];
            }

            $session = $course->classSessions()->create([
                'session_date' => $data['session_date'],
                'session_type' => 'online_mandiri',
                'starts_at' => null,
                'ends_at' => null,
                'status' => 'open',
            ]);

            return [
                'session' => $session,
                'created' => true,
            ];
        });

        return response()->json([
            'message' => $result['created']
                ? 'Sesi Online Mandiri berhasil dibuat.'
                : 'Sesi Online Mandiri sudah tersedia.',
            'data' => $result['session'],
        ], $result['created'] ? 201 : 200);
    }

    // 1. LIST TRYOUT
    public function index(Request $request)
    {
        return response()->json(
            Tryout::query()
                ->with('course:id,title')
                ->whereHas('course', function ($query) use ($request) {
                    $query->where(
                        'teacher_id',
                        $request->user()->id
                    );
                })
                ->orderByDesc('created_at')
                ->get()
        );
    }

    // 2. DETAIL TRYOUT DAN SOAL
    public function show(Request $request, $id)
    {
        $tryout = $this->teacherTryouts($request)
            ->with(['questions.options'])
            ->findOrFail($id);

        return response()->json($tryout);
    }

    // 3. BUAT TRYOUT BARU
    public function store(Request $request)
    {
        $teacher = $request->user();

        $data = $request->validate([
            'title' => 'required|string|max:255',
            'course_id' => [
                'required',
                'integer',
                Rule::exists('courses', 'id')
                    ->where('teacher_id', $teacher->id),
            ],
            'subject' => 'required|string|max:255',
            'duration' => 'required|integer|min:1',
            'status' => 'required|in:active,upcoming,finished',
            'exam_type' => 'required|in:tryout,pretest',
            'class_session_id' => 'nullable|integer',
        ]);

        $course = Course::where('teacher_id', $teacher->id)
            ->findOrFail($data['course_id']);

        if ($data['exam_type'] === 'pretest') {
            if (empty($data['class_session_id'])) {
                throw ValidationException::withMessages([
                    'class_session_id' =>
                        'Pre-Test wajib memiliki sesi Online Mandiri.',
                ]);
            }

            $session = ClassSession::where(
                'course_id',
                $course->id
            )->findOrFail($data['class_session_id']);

            if ($session->session_type !== 'online_mandiri') {
                throw ValidationException::withMessages([
                    'class_session_id' =>
                        'Pre-Test harus menggunakan sesi Online Mandiri.',
                ]);
            }

            if ($session->status !== 'open') {
                throw ValidationException::withMessages([
                    'class_session_id' =>
                        'Sesi harus terbuka untuk digunakan sebagai Pre-Test.',
                ]);
            }
        } else {
            if (!empty($data['class_session_id'])) {
                throw ValidationException::withMessages([
                    'class_session_id' =>
                        'Tryout biasa tidak menggunakan sesi presensi.',
                ]);
            }

            $data['class_session_id'] = null;
        }

        $data['total_questions'] = 0;

        $tryout = DB::transaction(function () use ($data) {
            if ($data['exam_type'] === 'pretest') {
                // Mengunci sesi untuk mencegah pembuatan bersamaan.
                $session = ClassSession::where('course_id', $data['course_id'])
                    ->whereKey($data['class_session_id'])
                    ->lockForUpdate()
                    ->firstOrFail();

                if (
                    $session->session_type !== 'online_mandiri' ||
                    $session->status !== 'open'
                ) {
                    throw ValidationException::withMessages([
                        'class_session_id' => [
                            'Sesi Online Mandiri tidak tersedia.'
                        ],
                    ]);
                }

                // Satu sesi hanya boleh memiliki satu Pre-Test.
                $alreadyUsed = Tryout::where(
                    'class_session_id',
                    $session->id
                )
                    ->where('exam_type', 'pretest')
                    ->exists();

                if ($alreadyUsed) {
                    throw ValidationException::withMessages([
                        'class_session_id' => [
                            'Pertemuan ini sudah digunakan oleh Pre-Test lain.'
                        ],
                    ]);
                }
            }

            return Tryout::create($data);
        });

        return response()->json([
            'message' => 'Tryout berhasil dibuat',
            'data' => $tryout,
        ], 201);
    }

    // VALIDASI BERSAMA UNTUK TAMBAH DAN EDIT SOAL
    private function validatedQuestion(Request $request): array
    {
        $data = $request->validate([
            'question_text' => 'required|string',
            'explanation' => 'nullable|string',
            'options' => 'required|array|min:2|max:5',
            'options.*.option_text' => 'required|string',
            'options.*.is_correct' => 'required|boolean',
        ]);

        $correctCount = collect($data['options'])
            ->filter(fn($option) => (bool) $option['is_correct'])
            ->count();

        if ($correctCount !== 1) {
            throw ValidationException::withMessages([
                'options' => [
                    'Setiap soal harus memiliki tepat satu jawaban benar.'
                ],
            ]);
        }

        return $data;
    }

    // 4. TAMBAH SOAL BARU
    public function storeQuestion(Request $request, $tryoutId)
    {
        $data = $this->validatedQuestion($request);

        $question = DB::transaction(function () use ($request, $tryoutId, $data) {
            $tryout = $this->teacherTryouts($request)
                ->whereKey($tryoutId)
                ->lockForUpdate()
                ->firstOrFail();

            $question = $tryout->questions()->create([
                'question_text' => $data['question_text'],
                'explanation' => $data['explanation'] ?? null,
            ]);

            foreach ($data['options'] as $option) {
                $question->options()->create([
                    'option_text' => $option['option_text'],
                    'is_correct' => (bool) $option['is_correct'],
                ]);
            }

            $tryout->update([
                'total_questions' => $tryout->questions()->count(),
            ]);

            return $question->load('options');
        });

        return response()->json([
            'message' => 'Soal berhasil disimpan',
            'data' => $question,
        ], 201);
    }

    // 5. EDIT SOAL YANG SUDAH TERSIMPAN
    public function updateQuestion(
        Request $request,
        $tryoutId,
        $questionId
    ) {
        $data = $this->validatedQuestion($request);

        $question = DB::transaction(function () use ($request, $tryoutId, $questionId, $data) {
            $tryout = $this->teacherTryouts($request)
                ->whereKey($tryoutId)
                ->lockForUpdate()
                ->firstOrFail();

            $question = $tryout->questions()
                ->findOrFail($questionId);

            $question->update([
                'question_text' => $data['question_text'],
                'explanation' => $data['explanation'] ?? null,
            ]);

            // Sinkronkan seluruh pilihan A-E
            $question->options()->delete();

            foreach ($data['options'] as $option) {
                $question->options()->create([
                    'option_text' => $option['option_text'],
                    'is_correct' => (bool) $option['is_correct'],
                ]);
            }

            return $question->load('options');
        });

        return response()->json([
            'message' => 'Soal berhasil diperbarui',
            'data' => $question,
        ]);
    }

    // 6. HAPUS SOAL DARI DATABASE
    public function destroyQuestion(Request $request, $tryoutId, $questionId)
    {
        DB::transaction(function () use ($request, $tryoutId, $questionId) {
            $tryout = $this->teacherTryouts($request)
                ->whereKey($tryoutId)
                ->lockForUpdate()
                ->firstOrFail();

            $question = $tryout->questions()
                ->findOrFail($questionId);

            $question->options()->delete();
            $question->delete();

            $tryout->update([
                'total_questions' => $tryout->questions()->count(),
            ]);
        });

        return response()->json([
            'message' => 'Soal berhasil dihapus',
        ]);
    }

    // 7. IMPORT SOAL DARI CSV EXCEL
    public function importQuestions(Request $request, $id)
    {
        $request->validate([
            'file' => 'required|file|max:2048',
        ]);

        $file = $request->file('file');

        if (
            strtolower($file->getClientOriginalExtension()) !== 'csv'
        ) {
            throw ValidationException::withMessages([
                'file' => ['Gunakan file CSV UTF-8 (.csv).'],
            ]);
        }

        $rows = (new TryoutQuestionsImport())
            ->read($file->getRealPath());

        $added = DB::transaction(function () use ($request, $rows, $id) {
            $tryout = $this->teacherTryouts($request)
                ->whereKey($id)
                ->lockForUpdate()
                ->firstOrFail();

            // Periksa duplikasi dalam tryout yang sama
            $existing = $tryout->questions()
                ->pluck('question_text')
                ->map(fn($text) => mb_strtolower(trim($text)))
                ->all();

            $known = array_fill_keys($existing, true);

            foreach ($rows as $row) {
                $key = mb_strtolower(
                    trim($row['question_text'])
                );

                if (isset($known[$key])) {
                    throw ValidationException::withMessages([
                        'file' => [
                            "Soal duplikat ditemukan pada baris {$row['row_number']}."
                        ],
                    ]);
                }

                $known[$key] = true;
            }

            foreach ($rows as $row) {
                $question = $tryout->questions()->create([
                    'question_text' => $row['question_text'],
                    'explanation' => $row['explanation'],
                ]);

                foreach ($row['options'] as $option) {
                    $question->options()->create($option);
                }
            }

            $tryout->update([
                'total_questions' => $tryout->questions()->count(),
            ]);

            return count($rows);
        });

        return response()->json([
            'message' => "$added soal berhasil diimpor",
            'imported' => $added,
        ], 201);
    }

    // 8. UPDATE HEADER TRYOUT
    public function update(Request $request, $id)
    {
        $tryout = $this->teacherTryouts($request)
            ->findOrFail($id);

        $data = $request->validate([
            'title' => 'required|string|max:255',
            'subject' => 'nullable|string|max:255',
            'duration' => 'required|integer|min:1',
            'start_time' => 'nullable|date',
            'end_time' => 'nullable|date|after:start_time',
        ]);

        // Konversi Waktu Buka dan Waktu Tutup dari WIB ke UTC.
        // Input datetime-local Guru menggunakan waktu Asia/Jakarta.
        if (!empty($data['start_time'])) {
            $data['start_time'] = Carbon::parse(
                $data['start_time'],
                'Asia/Jakarta'
            )->utc()->format('Y-m-d H:i:s');
        }

        if (!empty($data['end_time'])) {
            $data['end_time'] = Carbon::parse(
                $data['end_time'],
                'Asia/Jakarta'
            )->utc()->format('Y-m-d H:i:s');
        }

        $tryout->update($data);

        return response()->json([
            'message' => 'Info Tryout berhasil diupdate',
        ]);
    }

    // 9. HAPUS TRYOUT
    public function destroy(Request $request, $id)
    {
        $tryout = $this->teacherTryouts($request)
            ->findOrFail($id);

        $tryout->delete();

        return response()->json([
            'message' => 'Tryout dihapus',
        ]);
    }
}
