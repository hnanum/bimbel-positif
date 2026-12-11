<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\TryoutAttempt;
use App\Models\Tryout;
use Illuminate\Support\Facades\DB;

class RekapController extends Controller
{
    public function index(Request $request)
    {
        // 1. DATA DONUT CHART (Rata-rata Nilai per Mata Pelajaran)
        // Mengambil rata-rata skor dari semua percobaan siswa, dikelompokkan per Mapel
        $pieData = Tryout::join(
            'tryout_attempts',
            'tryouts.id',
            '=',
            'tryout_attempts.tryout_id'
        )
            ->join('courses', 'courses.id', '=', 'tryouts.course_id')
            ->where('tryouts.exam_type', 'tryout')
            ->where('courses.teacher_id', $request->user()->id)
            ->select(
                'tryouts.subject as name',
                DB::raw('ROUND(AVG(tryout_attempts.score)) as value')
            )
            ->groupBy('tryouts.subject')
            ->get();

        // Berikan warna untuk chart
        $pieData = $pieData->map(function ($item) {
            // Warna tetap per mata pelajaran, mengikuti tema Bimbel Positive
            $colors = [
                'Matematika' => '#74151E', // Maroon utama
                'Biologi' => '#9E4C55', // Merah burgundy
                'Kimia' => '#D9A441', // Gold
                'Fisika' => '#B76E79', // Dusty rose
                'Bahasa Inggris' => '#7A3040', // Maroon medium
                'PPKN' => '#C49A46', // Gold tua
                'IPA' => '#A65462', // Rose gelap
                'Bahasa Indonesia' => '#8B5E68', // Mauve
                'Sejarah' => '#D18B60', // Terracotta
                'Geografi' => '#A87C4F', // Bronze
            ];

            $item->value = (float) $item->value;
            $item->color = $colors[$item->name] ?? '#934D5B';
            return $item;
        });

        // 2. DATA LINE CHART (Aktivitas Pengerjaan per Bulan)
        // Menghitung berapa kali tryout dikerjakan per bulan
        $monthlyCounts = TryoutAttempt::query()
            ->join(
                'tryouts',
                'tryouts.id',
                '=',
                'tryout_attempts.tryout_id'
            )
            ->join('courses', 'courses.id', '=', 'tryouts.course_id')
            ->where('tryouts.exam_type', 'tryout')
            ->where('courses.teacher_id', $request->user()->id)
            ->where(
                'tryout_attempts.created_at',
                '>=',
                now()->startOfMonth()->subMonths(5)
            )
            ->selectRaw(
                "DATE_FORMAT(tryout_attempts.created_at, '%Y-%m') as month_key"
            )
            ->selectRaw('COUNT(*) as total_ujian')
            ->groupBy('month_key')
            ->get()
            ->keyBy('month_key');

        // Lengkapi bulan tanpa pengerjaan dengan nilai 0
        $lineData = collect(range(5, 0))
            ->map(function ($monthsAgo) use ($monthlyCounts) {
                $month = now()
                    ->startOfMonth()
                    ->subMonths($monthsAgo);

                $key = $month->format('Y-m');

                return [
                    'month_key' => $key,
                    'name' => $month->format('M Y'),
                    'total_ujian' => (int) (
                        $monthlyCounts->get($key)?->total_ujian ?? 0
                    ),
                ];
            });


        // 3. TABEL DETAIL (10 Riwayat Pengerjaan Terakhir Siswa)

        $recentActivities = TryoutAttempt::with(['user', 'tryout'])
            ->whereHas('tryout', function ($query) use ($request) {
                $query->whereHas('course', function ($courseQuery) use ($request) {
                    $courseQuery->where(
                        'teacher_id',
                        $request->user()->id
                    );
                });
            })
            ->orderByDesc('created_at')
            ->limit(10)
            ->get()

            ->map(function ($attempt) {
                return [
                    'id' => $attempt->id,
                    'siswa' => $attempt->user->name,
                    'tryout' => $attempt->tryout->title,
                    'mapel' => $attempt->tryout->subject,
                    'score' => $attempt->score,
                    'date' => $attempt->created_at->format('d M Y'),
                    'status' => $attempt->score >= 70 ? 'Lulus' : 'Remedial' // Logika sederhana
                ];
            });

        $totalParticipants = TryoutAttempt::query()
            ->join(
                'tryouts',
                'tryouts.id',
                '=',
                'tryout_attempts.tryout_id'
            )
            ->join('courses', 'courses.id', '=', 'tryouts.course_id')
            ->where('courses.teacher_id', $request->user()->id)
            ->where('tryouts.exam_type', 'tryout')
            ->distinct()
            ->count('tryout_attempts.user_id');

        return response()->json([
            'pie' => $pieData,
            'line' => $lineData,
            'recent' => $recentActivities,
            'total_participants' => $totalParticipants,
        ]);
    }
}
