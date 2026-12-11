<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Support\ShopSettings;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ShopController extends Controller
{
    /**
     * Les informations de la boutique imprimées sur les reçus.
     */
    public function edit(): Response
    {
        return Inertia::render('settings/shop', [
            'shop' => ShopSettings::all(),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate(
            [
                'name' => ['required', 'string', 'max:80'],
                'slogan' => ['nullable', 'string', 'max:120'],
                'phone' => ['nullable', 'string', 'max:50'],
                'email' => ['nullable', 'email', 'max:255'],
                'address' => ['nullable', 'string', 'max:255'],
                'receipt_footer' => ['nullable', 'string', 'max:300'],
                'moncash_number' => ['nullable', 'string', 'regex:/^[0-9 +\-]{8,20}$/'],
                'natcash_number' => ['nullable', 'string', 'regex:/^[0-9 +\-]{8,20}$/'],
            ],
            [
                'moncash_number.regex' => 'Saisis un numéro de téléphone valide (8 chiffres).',
                'natcash_number.regex' => 'Saisis un numéro de téléphone valide (8 chiffres).',
            ],
            [
                'name' => 'nom de la boutique',
                'receipt_footer' => 'message du reçu',
                'moncash_number' => 'numéro MonCash',
                'natcash_number' => 'numéro NatCash',
            ],
        );

        ShopSettings::save($validated);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Informations de la boutique enregistrées.']);

        return back();
    }
}
