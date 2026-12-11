<?php

namespace App\Models;

use App\Enums\PaymentMethod;
use Database\Factories\SaleFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string|null $number
 * @property int|null $customer_id
 * @property int|null $user_id
 * @property int $subtotal
 * @property int $discount
 * @property int $total
 * @property int $amount_paid
 * @property PaymentMethod $payment_method
 * @property string|null $payment_reference
 * @property Carbon $sold_at
 * @property string|null $notes
 * @property-read int $balance
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['customer_id', 'user_id', 'subtotal', 'discount', 'total', 'amount_paid', 'payment_method', 'payment_reference', 'sold_at', 'notes'])]
class Sale extends Model
{
    /** @use HasFactory<SaleFactory> */
    use HasFactory;

    /**
     * "balance" (reste à payer) est ajouté automatiquement quand la vente est envoyée à React.
     *
     * @var list<string>
     */
    protected $appends = ['balance'];

    /**
     * @return BelongsTo<Customer, $this>
     */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return HasMany<SaleItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(SaleItem::class)->orderBy('id');
    }

    /**
     * Ce que le client doit encore (0 si tout est payé).
     *
     * @return Attribute<int<0, max>, never>
     */
    protected function balance(): Attribute
    {
        return Attribute::get(fn () => max(0, $this->total - $this->amount_paid));
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'subtotal' => 'integer',
            'discount' => 'integer',
            'total' => 'integer',
            'amount_paid' => 'integer',
            'payment_method' => PaymentMethod::class,
            'sold_at' => 'datetime',
        ];
    }
}
