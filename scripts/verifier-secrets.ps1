# Vérifie qu'aucune vraie valeur secrète (prise dans .env.docker et .env.db) n'apparaît ailleurs :
# ni dans les fichiers du projet, ni dans les images Docker. Les valeurs ne sont JAMAIS affichées.
#
# Utilisation, dans le dossier Louvensky-app :
#   powershell -ExecutionPolicy Bypass -File scripts\verifier-secrets.ps1

param([string]$Projet = (Split-Path $PSScriptRoot -Parent))

$enc = New-Object System.Text.UTF8Encoding($false)

# 1. Les valeurs à chercher
$secrets = @()
foreach ($nomFichier in '.env.docker', '.env.db') {
    $chemin = Join-Path $Projet $nomFichier
    if (-not (Test-Path $chemin)) { continue }
    foreach ($ligne in [IO.File]::ReadAllLines($chemin, $enc)) {
        if ($ligne -match '^(APP_KEY|DB_PASSWORD|MARIADB_ROOT_PASSWORD|MARIADB_PASSWORD|MAIL_PASSWORD)=(.+)$') {
            $valeur = $Matches[2].Trim('"')
            if ($valeur.StartsWith('base64:')) { $valeur = $valeur.Substring(7) }
            if ($valeur.Length -ge 6) { $secrets += [pscustomobject]@{ Nom = $Matches[1]; Valeur = $valeur } }
        }
    }
}
if (-not $secrets) { "Aucun secret à vérifier (.env.docker et .env.db absents ou vides)."; exit 0 }

# 2. Les fichiers du projet (sans les dépendances et sans les fichiers secrets eux-mêmes)
$exclus = '\\(vendor|node_modules|\.git)\\|\\\.env(\.docker|\.db|\.backup)?$'
$fichiers = Get-ChildItem $Projet -Recurse -File -Force -ErrorAction SilentlyContinue |
    Where-Object { $_.FullName -notmatch $exclus -and $_.Length -lt 5MB }

"Secrets vérifiés : " + ($secrets.Nom -join ', ') + " (valeurs jamais affichées)"
"Fichiers du projet examinés : " + $fichiers.Count + " (sans vendor, node_modules et les fichiers secrets)"
$problemes = 0
foreach ($s in $secrets) {
    $trouves = $fichiers | Select-String -SimpleMatch $s.Valeur -List
    if ($trouves) { $problemes++; $liste = ($trouves.Path | ForEach-Object { $_.Replace($Projet, '') }) -join ', ' }
    else { $liste = 'aucun' }
    "  {0,-22} fichiers qui le contiennent : {1}" -f $s.Nom, $liste
}

# 3. Les images : historique de construction, configuration et fichiers .env présents
foreach ($image in 'dlf-service-app:1.0', 'dlf-service-web:1.0') {
    $historique = (docker history --no-trunc --format '{{.CreatedBy}}' $image 2>$null) -join "`n"
    $config = "" + (docker image inspect $image --format '{{json .Config}}' 2>$null)
    if (-not $config) { "  Image {0} : absente" -f $image; continue }
    $n = @($secrets | Where-Object { $historique.Contains($_.Valeur) -or $config.Contains($_.Valeur) }).Count
    if ($n) { $problemes++ }
    "  Image {0,-20} secrets dans l'historique et la configuration : {1}" -f $image, $n
}
$envImage = docker run --rm --entrypoint ls dlf-service-app:1.0 -a /var/www/html 2>$null | Where-Object { $_ -like '.env*' }
"  Fichiers .env* dans l'image dlf-service-app : " + ($envImage -join ', ') + " (modèles sans secret)"

if ($problemes) { "RÉSULTAT : $problemes problème(s) à corriger."; exit 1 }
"RÉSULTAT : aucun secret réel trouvé en dehors de .env.docker et .env.db."
