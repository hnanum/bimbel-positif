<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
 return response()->json([
        'status' => 'success',
        'message' => 'Bimbel Positive Backend API berjalan',
        'api_base_url' => url('/api'),
    ]);
});