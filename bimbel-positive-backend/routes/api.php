<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// =====================================================
// CONTROLLER PUBLIC & SISWA
// =====================================================
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CourseController;
use App\Http\Controllers\Api\CommentController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\TryoutController;
use App\Http\Controllers\Api\RekapController;

// =====================================================
// CONTROLLER GURU
// =====================================================
use App\Http\Controllers\Api\Teacher\RekapController as TeacherRekap;
use App\Http\Controllers\Api\Teacher\TryoutController as TeacherTryout;
use App\Http\Controllers\Api\Teacher\CourseManagementController as TeacherCourse;
use App\Http\Controllers\Api\Teacher\TeacherAttendanceController as TeacherAttendance;

// =====================================================
// CONTROLLER ADMIN
// =====================================================
// CONTROLLER ADMIN
use App\Http\Controllers\Api\Admin\DashboardController;
use App\Http\Controllers\Api\Admin\AdminUserController;
use App\Http\Controllers\Api\Admin\AdminCourseController;
use App\Http\Controllers\Api\Admin\PackageController;
use App\Http\Controllers\Api\Admin\AdminTransactionController;
use App\Http\Controllers\Api\Admin\AdminAbsensiController;
// =========================================================================
// 2. PUBLIC ROUTES (Tanpa Login)
// =========================================================================

Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1');
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

Route::get('/courses', [CourseController::class, 'index']);
Route::get('/packages', [PackageController::class, 'index']);
Route::get('/tutors', [AuthController::class, 'tutors']);

// Midtrans Webhook
Route::post('/payment/notification', [PaymentController::class, 'notificationHandler']);


// =========================================================================
// 3. PROTECTED ROUTES (Wajib Login)
// =========================================================================
Route::middleware('auth:sanctum')->group(function () {

    // --- User Profile & Logout ---
    Route::get('/user', function (Request $request) {
        return $request->user();
    });
    Route::post('/user/update', [AuthController::class, 'updateProfile']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/rekap', [RekapController::class, 'index'])->middleware('role:student');

    Route::get('/schedules/today', [CourseController::class, 'getTodaySchedule'])->middleware('role:student,guru');

    // =====================================================================
    // A. FITUR SISWA
    // =====================================================================

    // LMS
    Route::get('/courses/{id}', [CourseController::class, 'show'])->middleware('role:student,guru');
    Route::get('/materials/{id}/comments', [CommentController::class, 'index'])->middleware('role:student,guru');
    Route::post('/materials/{id}/comments', [CommentController::class, 'store'])->middleware('role:student,guru');

    // Tryout
    Route::get('/tryouts', [TryoutController::class, 'index'])->middleware('role:student');
    Route::get('/tryouts/{id}', [TryoutController::class, 'show'])->middleware('role:student');
    Route::post('/tryouts/{id}/submit', [TryoutController::class, 'submit'])->middleware('role:student');
    Route::get('/tryouts/{id}/discussion', [TryoutController::class, 'discussion'])->middleware('role:student');

    // Pembayaran
    Route::post('/payment/charge', [PaymentController::class, 'createTransaction'])->middleware('role:student');
    Route::get('/payment/history', [PaymentController::class, 'history'])->middleware('role:student');


    // =====================================================================
    // B. FITUR GURU (Prefix: /teacher)
    // =====================================================================
    Route::prefix('teacher')->middleware('role:guru')->group(function () {

        // Dashboard
        Route::get('/rekap', [TeacherRekap::class, 'index']);

        // Manajemen Tryout (CRUD)
        Route::get('/tryouts', [TeacherTryout::class, 'index']);     // List Tryout
        Route::get('/tryouts/{id}', [TeacherTryout::class, 'show']); // Detail Tryout
        Route::post('/tryouts/online-sessions', [TeacherTryout::class, 'storeOnlineSession']); // Pembuatan sesi Online Mandiri khusus Pre-Test
        Route::post('/tryouts', [TeacherTryout::class, 'store']);    // Buat Baru
        Route::put('/tryouts/{id}', [TeacherTryout::class, 'update']); // Edit Header
        Route::delete('/tryouts/{id}', [TeacherTryout::class, 'destroy']); // Hapus
        // Input Soal
        Route::post('/tryouts/{id}/questions', [TeacherTryout::class, 'storeQuestion']); //input soal manual
        Route::put('/tryouts/{id}/questions/{questionId}', [TeacherTryout::class, 'updateQuestion']); // EDIT SOAL
        Route::delete('/tryouts/{id}/questions/{questionId}', [TeacherTryout::class, 'destroyQuestion']); // HAPUS SOAL
        Route::post('/tryouts/{id}/import-questions', [TeacherTryout::class, 'importQuestions']); // IMPORT SOAL DARI CSV EXCEL

        // Manajemen Materi
        Route::get('/courses', [TeacherCourse::class, 'index']);
        Route::get('/courses/{courseId}', [TeacherCourse::class, 'show']);
        Route::post('/courses/{courseId}/weeks', [TeacherCourse::class, 'storeWeek']);
        Route::post('/weeks/{weekId}/materials', [TeacherCourse::class, 'storeMaterial']);

        // Daftar siswa kelas, filter online/offline
        Route::get('/attendance/classes/{courseId}/students', [TeacherAttendance::class, 'students']);
        Route::get('/attendance/classes', [TeacherAttendance::class, 'classes']); // Daftar kelas yang diampu guru
        Route::get('/attendance/classes/{courseId}/sessions', [TeacherAttendance::class, 'sessions']); // Daftar pertemuan pada kelas
        Route::post('/attendance/classes/{courseId}/sessions', [TeacherAttendance::class, 'storeSession']); // Buat pertemuan untuk absensi manual
        Route::put('/attendance/sessions/{sessionId}', [TeacherAttendance::class, 'updateSession']); // Edit jam/status sesi
        Route::post('/attendance/sessions/{sessionId}/close', [TeacherAttendance::class, 'closeSession']); // Tutup sesi + opsional alpha otomatis
        Route::delete('/attendance/sessions/{sessionId}', [TeacherAttendance::class, 'destroySession']); // Hapus sesi kosong
        Route::post('/attendance/sessions/{sessionId}/submit', [TeacherAttendance::class, 'submit']); // Simpan status kehadiran siswa
        Route::get('/attendance/sessions/{sessionId}/teacher-check-in', [TeacherAttendance::class, 'teacherCheckInStatus']); //Membaca status check-in guru
        Route::post('/attendance/sessions/{sessionId}/teacher-check-in', [TeacherAttendance::class, 'teacherCheckIn']); // Menyimpan check-in guru
        Route::get('/attendance/sessions/{sessionId}/recap', [TeacherAttendance::class, 'recap']);
    });


    // =====================================================================
    // C. FITUR ADMIN (Prefix: /admin)
    // =====================================================================
    Route::prefix('admin')->middleware('role:admin')->group(function () {

        // Dashboard
        Route::get('/stats', [DashboardController::class, 'stats']);

        // User Management
        Route::get('/teachers', [AdminUserController::class, 'getTeachers']);
        Route::get('/students', [AdminUserController::class, 'getStudents']);
        Route::post('/users', [AdminUserController::class, 'store']);
        Route::put('/users/{id}', [AdminUserController::class, 'update']);
        Route::delete('/users/{id}', [AdminUserController::class, 'destroy']);

        // Course Management
        Route::get('/courses', [AdminCourseController::class, 'index']);
        Route::post('/courses', [AdminCourseController::class, 'store']);
        Route::post('/courses/{id}', [AdminCourseController::class, 'update']);
        Route::delete('/courses/{id}', [AdminCourseController::class, 'destroy']);

        // Pricing Management
        Route::get('/packages', [PackageController::class, 'index']);
        Route::post('/packages', [PackageController::class, 'store']);
        Route::put('/packages/{id}', [PackageController::class, 'update']);
        Route::delete('/packages/{id}', [PackageController::class, 'destroy']);
        Route::get('/packages-chart', [PackageController::class, 'chartData']);

        // Payment & Absensi
        Route::get('/payments', [AdminTransactionController::class, 'index']);
        Route::post('/payments/delete', [AdminTransactionController::class, 'destroy']);
        Route::get('/absensi/classes', [AdminAbsensiController::class, 'getActiveClasses']);
        Route::get('/absensi/teachers', [AdminAbsensiController::class, 'getTeacherAttendance']);
        Route::get('/absensi/students', [AdminAbsensiController::class, 'getStudentAttendance']);
        Route::get('/absensi/history', [AdminAbsensiController::class, 'getAttendanceHistory']);
        Route::get('/absensi/analytics', [AdminAbsensiController::class, 'getAttendanceAnalytics']);  // Grafik analisis kehadiran Guru dan Siswa
    });

});