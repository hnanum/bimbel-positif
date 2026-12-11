<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. TABEL PERTEMUAN KELAS
        Schema::create('class_sessions', function (Blueprint $table) {
            $table->id();

            $table->foreignId('course_id')
                ->constrained('courses')
                ->cascadeOnDelete();

            $table->date('session_date');

            $table->dateTime('starts_at')->nullable();
            $table->dateTime('ends_at')->nullable();

            // Offline, online virtual, atau online mandiri
            $table->enum('session_type', [
                'offline',
                'online_virtual',
                'online_mandiri'
            ]);

            $table->enum('status', [
                'scheduled',
                'open',
                'closed'
            ])->default('scheduled');

            $table->timestamps();

            $table->index([
                'course_id',
                'session_date'
            ]);
        });

        // 2. TAMBAHAN KOLOM PADA ATTENDANCES
        Schema::table('attendances', function (Blueprint $table) {

            // Menghubungkan absensi dengan pertemuan
            $table->foreignId('class_session_id')
                ->nullable()
                ->constrained('class_sessions')
                ->nullOnDelete();

            // Cara absensi dicatat
            $table->enum('source', [
                'manual',
                'pretest'
            ])->nullable();

            // ID guru yang mencatat absensi manual
            $table->foreignId('recorded_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            // Satu siswa hanya punya satu absensi per sesi
            $table->unique(
                ['user_id', 'class_session_id'],
                'attendance_user_session_unique'
            );
        });
    }

    public function down(): void
    {
        Schema::table('attendances', function (Blueprint $table) {

            $table->dropUnique(
                'attendance_user_session_unique'
            );

            $table->dropConstrainedForeignId(
                'class_session_id'
            );

            $table->dropConstrainedForeignId(
                'recorded_by'
            );

            $table->dropColumn('source');
        });

        Schema::dropIfExists('class_sessions');
    }
};
