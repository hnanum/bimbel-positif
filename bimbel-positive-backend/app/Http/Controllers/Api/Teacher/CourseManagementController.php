<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Course;
use App\Models\CourseWeek;
use App\Models\CourseMaterial;

class CourseManagementController extends Controller
{
    private function teacherCourse(Request $request, $courseId): Course
    {
        return Course::where('teacher_id', $request->user()->id)
            ->findOrFail($courseId);
    }

    // 0. DAFTAR KELAS YANG DIAMPU GURU LOGIN
    public function index(Request $request)
    {
        $courses = Course::where('teacher_id', $request->user()->id)
            ->orderByDesc('created_at')
            ->get()
            ->map(function (Course $course) {
                return [
                    'id' => $course->id,
                    'title' => $course->title,
                    'mentor' => $course->mentor,
                    'teacher_id' => $course->teacher_id,
                    'schedule' => $course->schedule,
                    'description' => $course->description,
                    'image' => $course->image,
                ];
            });

        return response()->json($courses);
    }

    // 0B. DETAIL KELAS MILIK GURU BESERTA MINGGU & MATERI
    public function show(Request $request, $courseId)
    {
        $course = $this->teacherCourse($request, $courseId)
            ->load(['weeks.materials']);

        return response()->json([
            'id' => $course->id,
            'title' => $course->title,
            'mentor' => $course->mentor,
            'teacher_id' => $course->teacher_id,
            'schedule' => $course->schedule,
            'description' => $course->description,
            'image' => $course->image,
            'weeks' => $course->weeks,
        ]);
    }

    // 1. TAMBAH TOPIK MINGGUAN (Create Week)
    // Dipanggil dari 'kelasguru.jsx' (TopicModal)
    public function storeWeek(Request $request, $courseId)
    {
        $course = $this->teacherCourse($request, $courseId);

        $request->validate([
            'week_number' => 'required|string', // "Minggu 1"
            'title' => 'required|string',       // "Aljabar Dasar"
        ]);

        $week = CourseWeek::create([
            'course_id' => $course->id,
            'week_number' => $request->week_number,
            'title' => $request->title
        ]);

        return response()->json($week, 201);
    }

    // 2. TAMBAH MATERI (PDF/Video)
    // Dipanggil dari 'kelasguru.jsx' (MaterialModal)
    public function storeMaterial(Request $request, $weekId)
    {
        $week = CourseWeek::whereHas('course', function ($query) use ($request) {
            $query->where('teacher_id', $request->user()->id);
        })->findOrFail($weekId);

        $request->validate([
            'title' => 'required|string',
            'type' => 'required|in:video,pdf,quiz',
            'file' => 'nullable|file|mimes:pdf,mp4,mkv|max:10240',
            'url' => 'nullable|url' // Jika video youtube
        ]);

        $contentUrl = $request->url;

        // Jika upload file PDF/Video
        if ($request->hasFile('file')) {
            $contentUrl = $request->file('file')->store('materials', 'public');
        }

        $material = CourseMaterial::create([
            'course_week_id' => $week->id,
            'title' => $request->title,
            'type' => $request->type,
            'content_url' => $contentUrl
        ]);

        return response()->json($material, 201);
    }
}
