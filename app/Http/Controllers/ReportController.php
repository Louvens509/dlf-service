<?php

namespace App\Http\Controllers;

use App\Models\Expense;
use App\Models\Purchase;
use App\Models\Sale;
use App\Support\Period;
use App\Support\SalesStats;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    /**
     * Les rapports : chiffre d'affaires, bénéfice, meilleures ventes... sur une période.
     */
    public function index(Request $request): Response
    {
        [$period, $from, $to] = $this->range($request);

        $stats = new SalesStats($from, $to);

        return Inertia::render('reports/index', [
            'filters' => ['periode' => $period->key],
            'periods' => Period::options(['7d', '30d', 'month', 'last_month', 'year', 'all']),
            'range' => ['from' => $from->toDateString(), 'to' => $to->toDateString()],
            'totals' => $stats->totals(),
            'series' => $stats->series(),
            'topProducts' => $stats->topProducts(10),
            'byCategory' => $stats->byCategory(),
            'byPaymentMethod' => $stats->byPaymentMethod(),
            'purchases' => (int) Purchase::query()->whereBetween('purchased_at', [$from, $to])->sum('total'),
            'receivable' => SalesStats::receivable(),
        ]);
    }

    /**
     * Télécharge les ventes de la période en CSV (ouvrable dans Excel).
     */
    public function export(Request $request): StreamedResponse
    {
        [, $from, $to] = $this->range($request);

        $filename = sprintf('ventes-%s-au-%s.csv', $from->toDateString(), $to->toDateString());

        return response()->streamDownload(function () use ($from, $to) {
            $out = fopen('php://output', 'w');

            if ($out === false) {
                return;
            }

            // BOM UTF-8 : Excel affiche correctement les accents.
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['Numéro', 'Date', 'Client', 'Articles', 'Sous-total', 'Remise', 'Total', 'Payé', 'Reste à payer', 'Paiement'], ';', escape: '');

            Sale::query()
                ->with('customer:id,name')
                ->withSum('items as units', 'quantity')
                ->whereBetween('sold_at', [$from, $to])
                ->orderBy('sold_at')
                ->lazy()
                ->each(function (Sale $sale) use ($out) {
                    fputcsv($out, [
                        $sale->number,
                        $sale->sold_at->format('d/m/Y H:i'),
                        $sale->customer->name ?? 'Client de passage',
                        (int) $sale->getAttribute('units'),
                        $sale->subtotal,
                        $sale->discount,
                        $sale->total,
                        $sale->amount_paid,
                        $sale->balance,
                        $sale->payment_method->label(),
                    ], ';', escape: '');
                });

            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /**
     * La période demandée et ses bornes. "Tout" commence à la première vente (ou dépense).
     *
     * @return array{0: Period, 1: CarbonInterface, 2: CarbonInterface}
     */
    private function range(Request $request): array
    {
        $period = Period::fromKey($request->query('periode'), '30d');

        $first = collect([
            Sale::query()->min('sold_at'),
            Expense::query()->min('spent_on'),
        ])->filter()->min();

        $from = $period->from ?? ($first ? CarbonImmutable::parse((string) $first)->startOfDay() : now()->startOfDay());
        $to = $period->to ?? now()->endOfDay();

        return [$period, $from, $to];
    }
}
