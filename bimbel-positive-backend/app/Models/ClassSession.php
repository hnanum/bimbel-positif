<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ClassSession extends Model
{
    use HasFactory;

    protected $fillable = [
        'course_id',
        'session_date',
        'session_type',
        'starts_at',
        'ends_at',
        'status',
    ];

    // Sesi ini termasuk dalam kelas tertentu
    public function course()
    {
        return $this->belongsTo(Course::class, 'course_id');
    }

    // Satu sesi memiliki banyak catatan absensi
    public function attendances()
    {
        return $this->hasMany(Attendance::class, 'class_session_id');
    }
}