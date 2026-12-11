<?php

namespace App\Http\Controllers;

use App\Enums\ExpenseCategory;
use App\Enums\PaymentMethod;
use App\Http\Requests\ExpenseRequest;
use App\Models\Expense;
use App\Support\Period;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class ExpenseController extends Controller
{
    /**
     * Les dépenses de la boutique, avec un total par catégorie.
     */
    public function index(Request $request): Response
    {
        $period = Period::fromKey($request->query('periode'), 'month');
        $category = ExpenseCategory::tryFrom((string) $request->query('categorie'));

        $filtered = fn (): Builder => Expense::query()
            ->when($period->from, fn ($q) => $q->whereBetween('spent_on', [$period->from->toDateString(), $period->to?->toDateString()]))
            ->when($category, fn ($q) => $q->where('category', $category));

        $byCategory = $filtered()
            ->toBase()
            ->selectRaw('category, SUM(amount) AS total, COUNT(*) AS count')
            ->groupBy('category')
            ->orderByDesc('total')
            ->get()
            ->map(fn ($row) => [
                'category' => (string) $row->category,
                'label' => ExpenseCategory::tryFrom((string) $row->category)?->label() ?? 'Autre',
                'total' => (int) $row->total,
                'count' => (int) $row->count,
            ]);

        return Inertia::render('expenses/index', [
            'expenses' => $filtered()
                ->with('user:id,name')
                ->latest('spent_on')
                ->latest('id')
                ->paginate(20)
                ->withQueryString(),
            'summary' => [
                'total' => (int) $filtered()->sum('amount'),
                'count' => $filtered()->count(),
                'byCategory' => array_values($byCategory->all()),
            ],
            'filters' => ['periode' => $period->key, 'categorie' => $category?->value],
            'periods' => Period::options(),
            'categories' => ExpenseCategory::options(),
            'paymentMethods' => array_values(array_filter(
                PaymentMethod::options(),
                fn ($option) => $option['value'] !== PaymentMethod::Credit->value,
            )),
        ]);
    }

    public function store(ExpenseRequest $request): RedirectResponse
    {
        Expense::query()->create([...$request->validated(), 'user_id' => Auth::id()]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Dépense enregistrée.']);

        return back();
    }

    public function update(ExpenseRequest $request, Expense $expense): RedirectResponse
    {
        $expense->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Dépense modifiée.']);

        return back();
    }

    public function destroy(Expense $expense): RedirectResponse
    {
        $expense->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Dépense supprimée.']);

        return back();
    }
}
