<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Attendance extends Model
{
    use HasFactory;
    protected $fillable = [
        'user_id',
        'course_id',
        'class_session_id',
        'status',
        'source',
        'recorded_by',
        'waktu_absen',
        'keterangan',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
