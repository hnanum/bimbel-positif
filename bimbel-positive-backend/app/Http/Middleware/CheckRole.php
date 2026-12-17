<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        // Cek apakah user login dan memiliki salah satu role yang diizinkan
        if (!$request->user() || !in_array($request->user()->role, $roles, true)) {
            return response()->json([
                'message' => 'Akses ditolak. Area khusus ' . implode(', ', $roles),
            ], 403);
        }

        return $next($request);
    }
}
