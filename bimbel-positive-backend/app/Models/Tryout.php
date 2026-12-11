<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Tryout extends Model
{
    use HasFactory;

    /**
     * Menentukan kolom mana saja yang boleh diisi secara massal (Mass Assignment).
     * Pastikan 'start_time' dan 'end_time' ada di sini.
     */
    protected $fillable = [
        'title',
        'subject',
        'duration',
        'total_questions',
        'status',
        'start_time', // <--- Kolom Baru
        'end_time',    // <--- Kolom Baru
        'course_id',    // <--- Kolom Baru perbaikan
        'class_session_id', // <--- Kolom Baru perbaikan
        'exam_type',    // <--- Kolom Baru perbaikan
    ];

    // Relasi: Satu Tryout memiliki banyak Soal (Questions)
    public function questions()
    {
        return $this->hasMany(Question::class);
    }

    // Relasi: Satu Tryout memiliki banyak Percobaan/Pengerjaan oleh Siswa
    public function attempts()
    {
        return $this->hasMany(TryoutAttempt::class);
    }

    // Kelas tempat tryout atau pre-test diberikan
    public function course()
    {
        return $this->belongsTo(Course::class);
    }

    // Sesi pertemuan untuk pre-test presensi
    public function classSession()
    {
        return $this->belongsTo(ClassSession::class);
    }
}
