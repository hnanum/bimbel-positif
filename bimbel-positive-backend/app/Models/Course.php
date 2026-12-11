<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Models\User;
use App\Models\Attendance;
use App\Models\ClassSession;
use App\Models\CourseWeek; // <--- 1. PASTIKAN TAMBAH BARIS INI

class Course extends Model
{
    use HasFactory;

    protected $table = 'courses';

    protected $fillable = [
        'title',
        'mentor',
        'teacher_id',
        'description',
        'schedule',
        'image',
        'jenjang',
        'tingkat',
        'kapasitas',
        'durasi',
    ];
    // Guru penanggung jawab kelas
    public function teacher()
    {
        return $this->belongsTo(User::class, 'teacher_id');
    }

    // --- 2. TAMBAHKAN BAGIAN INI (INI YANG HILANG) ---
    public function weeks()
    {
        // Fungsi ini memberi tahu Laravel: "Satu Course punya banyak CourseWeek"
        return $this->hasMany(CourseWeek::class);
    }
    // ------------------------------------------------

    public function students()
    {
        return $this->belongsToMany(User::class, 'course_user');
    }

    // Relasi sesi pertemuan kelas
    public function classSessions()
    {
        return $this->hasMany(ClassSession::class, 'course_id');
    }

    // Relasi absensi siswa berdasarkan kelas
    public function attendances()
    {
        return $this->hasMany(Attendance::class, 'course_id');
    }
}
