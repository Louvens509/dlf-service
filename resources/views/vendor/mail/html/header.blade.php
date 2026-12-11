@props(['url'])
{{-- En-tête des e-mails DLF-Service : le nom de la boutique, sans image (les images d'un serveur local ne s'affichent pas dans Gmail). --}}
<tr>
<td class="header">
<a href="{{ $url }}" style="display: inline-block; text-decoration: none;">
<span class="brand-name">{{ trim($slot) }}</span>
<span class="brand-tagline">Boutique · Ventes &amp; Service</span>
</a>
</td>
</tr>
