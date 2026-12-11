<?php

namespace App\Http\Controllers;

use App\Enums\StockMovementType;
use App\Models\StockMovement;
use App\Support\Period;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StockMovementController extends Controller
{
    /**
     * Le journal de toutes les entrées et sorties de stock.
     */
    public function index(Request $request): Response
    {
        $period = Period::fromKey($request->query('periode'), '30d');
        $type = StockMovementType::tryFrom((string) $request->query('type'));
        $search = trim((string) $request->query('q'));

        $movements = StockMovement::query()
            ->with('user:id,name')
            ->when($period->from, fn ($q) => $q->whereBetween('created_at', [$period->from, $period->to]))
            ->when($type, fn ($q) => $q->where('type', $type))
            ->when($search !== '', fn ($q) => $q->where(fn ($q) => $q
                ->where('product_name', 'like', "%{$search}%")
                ->orWhere('variant_name', 'like', "%{$search}%")
                ->orWhere('reference', 'like', "%{$search}%")))
            ->latest()
            ->latest('id')
            ->paginate(25)
            ->withQueryString();

        return Inertia::render('stock-movements/index', [
            'movements' => $movements,
            'filters' => ['periode' => $period->key, 'type' => $type?->value, 'q' => $search],
            'periods' => Period::options(),
            'types' => StockMovementType::options(),
        ]);
    }
}
