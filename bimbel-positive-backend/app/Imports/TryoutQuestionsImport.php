<?php

namespace App\Imports;

use Illuminate\Validation\ValidationException;

class TryoutQuestionsImport
{
    public function read(string $path): array
    {
        $handle = fopen($path, 'rb');

        if ($handle === false) {
            throw ValidationException::withMessages([
                'file' => ['File gagal dibaca.'],
            ]);
        }

        try {
            // Tentukan pemisah CSV: koma atau titik koma
            $line = fgets($handle);

            if ($line === false) {
                throw ValidationException::withMessages([
                    'file' => ['File kosong.'],
                ]);
            }

            $delimiter = substr_count($line, ';') >
                substr_count($line, ',') ? ';' : ',';

            rewind($handle);

            $headers = fgetcsv(
                $handle,
                null,
                $delimiter,
                '"',
                ''
            );

            if (!$headers) {
                throw ValidationException::withMessages([
                    'file' => ['Header CSV tidak ditemukan.'],
                ]);
            }

            // Bersihkan BOM UTF-8 dari Excel
            $headers = array_map(
                static fn ($header) => strtolower(
                    trim(
                        preg_replace(
                            '/^\xEF\xBB\xBF/',
                            '',
                            (string) $header
                        )
                    )
                ),
                $headers
            );

            $expected = [
                'question_text',
                'option_a',
                'option_b',
                'option_c',
                'option_d',
                'option_e',
                'correct_answer',
                'explanation',
            ];

            if ($headers !== $expected) {
                throw ValidationException::withMessages([
                    'file' => [
                        'Urutan header harus: ' .
                        implode(', ', $expected)
                    ],
                ]);
            }

            $rows = [];
            $lineNumber = 1;

            while (
                ($values = fgetcsv(
                    $handle,
                    null,
                    $delimiter,
                    '"',
                    ''
                )) !== false
            ) {
                $lineNumber++;

                // Lewati baris kosong
                if (
                    count($values) === 1 &&
                    trim((string) $values[0]) === ''
                ) {
                    continue;
                }

                if (count($values) !== count($headers)) {
                    throw ValidationException::withMessages([
                        'file' => [
                            "Jumlah kolom salah pada baris $lineNumber."
                        ],
                    ]);
                }

                $row = array_combine(
                    $headers,
                    array_map('trim', $values)
                );

                $answer = strtoupper(
                    $row['correct_answer']
                );

                if (
                    $row['question_text'] === '' ||
                    !in_array(
                        $answer,
                        ['A', 'B', 'C', 'D', 'E'],
                        true
                    )
                ) {
                    throw ValidationException::withMessages([
                        'file' => [
                            "Soal atau kunci tidak valid pada baris $lineNumber."
                        ],
                    ]);
                }

                $options = [];

                foreach (
                    ['A', 'B', 'C', 'D', 'E'] as $letter
                ) {
                    $text = $row[
                        'option_' . strtolower($letter)
                    ];

                    if ($text === '') {
                        throw ValidationException::withMessages([
                            'file' => [
                                "Pilihan $letter kosong pada baris $lineNumber."
                            ],
                        ]);
                    }

                    $options[] = [
                        'option_text' => $text,
                        'is_correct' => $letter === $answer,
                    ];
                }

                $rows[] = [
                    'row_number' => $lineNumber,
                    'question_text' => $row['question_text'],
                    'explanation' => $row['explanation'] ?: null,
                    'options' => $options,
                ];

                if (count($rows) > 500) {
                    throw ValidationException::withMessages([
                        'file' => [
                            'Maksimal 500 soal per impor.'
                        ],
                    ]);
                }
            }

            if (!$rows) {
                throw ValidationException::withMessages([
                    'file' => ['Tidak ada baris soal.'],
                ]);
            }

            return $rows;

        } finally {
            fclose($handle);
        }
    }
}
