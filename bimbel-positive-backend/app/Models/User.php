<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

// Import Model Course dan Attendance untuk relasi
use App\Models\Course;
use App\Models\Attendance;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'phone',
        'avatar',
        'jenis_pembelajaran',
        // Penting: field role harus ada di sini
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'email_verified_at' => 'datetime',
        'password' => 'hashed',
    ];

    /**
     * Relasi Many-to-Many ke Course (Kelas)
     * Digunakan untuk mengetahui siswa ini mengambil kelas apa saja.
     * Menggunakan tabel perantara 'course_user'.
     *
     * Relasi lama tetap dipertahankan,
     * dengan penambahan foreign key eksplisit dan timestamps.
     */
    public function courses()
    {
        return $this->belongsToMany(
            Course::class,
            'course_user',
            'user_id',
            'course_id'
        )->withTimestamps();
    }

    /**
     * Kelas yang diampu oleh akun guru.
     * Satu guru dapat mengampu beberapa kelas.
     */
    public function teachingCourses()
    {
        return $this->hasMany(Course::class, 'teacher_id');
    }

    /**
     * Kehadiran milik siswa/pengguna.
     * Relasi ini berasal dari kode yang sebelumnya
     * tersimpan di ClassSession.php.
     */
    public function attendances()
    {
        return $this->hasMany(
            Attendance::class,
            'user_id'
        );
    }

    /**
     * Catatan kehadiran yang dibuat oleh guru ini.
     * Relasi ini berasal dari kode yang sebelumnya
     * tersimpan di ClassSession.php.
     */
    public function recordedAttendances()
    {
        return $this->hasMany(
            Attendance::class,
            'recorded_by'
        );
    }
}