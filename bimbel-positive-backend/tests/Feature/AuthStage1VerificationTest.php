<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Laravel\Sanctum\PersonalAccessToken;
use Tests\TestCase;

/**
 * Verification tests for the Stage 1 Bimbel Positive auth patch.
 * Run only against an isolated testing database (e.g. SQLite :memory:).
 */
class AuthStage1VerificationTest extends TestCase
{
    use RefreshDatabase;

    private function studentRegistrationData(string $email, string $mode): array
    {
        return [
            'name' => 'Siswa Uji ' . ucfirst($mode),
            'email' => $email,
            'phone' => '081234567890',
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
            'jenis_pembelajaran' => $mode,
        ];
    }

    public function test_public_registration_saves_offline_mode_and_only_student_role(): void
    {
        $this->postJson('/api/register', $this->studentRegistrationData('offline-stage1@example.test', 'offline'))
            ->assertCreated()
            ->assertJsonPath('user.role', 'student')
            ->assertJsonPath('user.jenis_pembelajaran', 'offline')
            ->assertJsonMissingPath('access_token');

        $this->assertDatabaseHas('users', [
            'email' => 'offline-stage1@example.test',
            'role' => 'student',
            'jenis_pembelajaran' => 'offline',
        ]);
    }

    public function test_public_registration_saves_online_mode(): void
    {
        $this->postJson('/api/register', $this->studentRegistrationData('online-stage1@example.test', 'online'))
            ->assertCreated()
            ->assertJsonPath('user.jenis_pembelajaran', 'online');

        $this->assertDatabaseHas('users', [
            'email' => 'online-stage1@example.test',
            'jenis_pembelajaran' => 'online',
        ]);
    }

    public function test_public_registration_rejects_privileged_role(): void
    {
        $payload = $this->studentRegistrationData('unauthorized-guru@example.test', 'offline');
        $payload['role'] = 'guru';

        $this->postJson('/api/register', $payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors('role');

        $this->assertDatabaseMissing('users', ['email' => 'unauthorized-guru@example.test']);
    }

    public function test_login_rejects_wrong_password_and_accepts_correct_password(): void
    {
        $this->postJson('/api/register', $this->studentRegistrationData('login-stage1@example.test', 'online'))
            ->assertCreated();

        $this->postJson('/api/login', [
            'email' => 'login-stage1@example.test',
            'password' => 'WrongPassword123!',
        ])->assertUnauthorized()->assertJsonMissingPath('access_token');

        $this->postJson('/api/login', [
            'email' => 'login-stage1@example.test',
            'password' => 'Password123!',
        ])->assertOk()->assertJsonPath('user.role', 'student')
          ->assertJsonStructure(['access_token', 'token_type', 'user' => ['id', 'email', 'role']]);
    }

    public function test_student_token_is_forbidden_on_admin_and_teacher_endpoints(): void
    {
        $this->postJson('/api/register', $this->studentRegistrationData('role-stage1@example.test', 'offline'))
            ->assertCreated();

        $token = $this->postJson('/api/login', [
            'email' => 'role-stage1@example.test',
            'password' => 'Password123!',
        ])->assertOk()->json('access_token');

        $this->withToken($token)->getJson('/api/admin/stats')->assertForbidden();
        $this->withToken($token)->getJson('/api/teacher/tryouts')->assertForbidden();
    }

    public function test_logout_revokes_the_issued_personal_access_token(): void
    {
        $this->postJson('/api/register', $this->studentRegistrationData('logout-stage1@example.test', 'offline'))
            ->assertCreated();

        $token = $this->postJson('/api/login', [
            'email' => 'logout-stage1@example.test',
            'password' => 'Password123!',
        ])->assertOk()->json('access_token');

        $this->assertNotNull(PersonalAccessToken::findToken($token));
        $this->withToken($token)->postJson('/api/logout')->assertOk();
        $this->assertNull(PersonalAccessToken::findToken($token));
    }

    public function test_sensitive_routes_have_role_middleware(): void
    {
        foreach ([
            ['GET', '/api/admin/stats', 'role:admin'],
            ['GET', '/api/teacher/tryouts', 'role:guru'],
            ['GET', '/api/tryouts', 'role:student'],
        ] as [$method, $uri, $roleMiddleware]) {
            $route = Route::getRoutes()->match(Request::create($uri, $method));
            $middleware = $route->gatherMiddleware();
            $this->assertContains('auth:sanctum', $middleware, $uri . ' must require auth');
            $this->assertContains($roleMiddleware, $middleware, $uri . ' must enforce role');
        }
    }

    public function test_login_and_register_are_rate_limited(): void
    {
        foreach ([
            ['/api/login', 'throttle:5,1'],
            ['/api/register', 'throttle:10,1'],
        ] as [$uri, $throttle]) {
            $route = Route::getRoutes()->match(Request::create($uri, 'POST'));
            $this->assertContains($throttle, $route->gatherMiddleware(), $uri . ' must have rate limit');
        }
    }
}
