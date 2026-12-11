<?php

namespace Database\Seeders;

use App\Models\User;
use Hash;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DemoStaffSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
         // Akun guru khusus DEVELOPMENT LOKAL
        User::updateOrCreate(
            ['email' => 'guru@gmail.com'],
            [
                'name' => 'Guru Bimbel Positive',
                'password' => Hash::make('guru'),
                'role' => 'guru',
                'phone' => null,
                'jenis_pembelajaran' => null,
            ]
        );

         User::updateOrCreate(
            ['email' => 'admin@gmail.com'],
            [
                'name' => 'Administrator Bimbel Positive',
                'password' => Hash::make('admin'),
                'role' => 'admin',
                'phone' => null,
                'jenis_pembelajaran' => null,
            ]
        );
    }
}
