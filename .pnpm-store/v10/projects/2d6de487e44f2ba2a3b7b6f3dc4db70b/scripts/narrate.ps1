param(
    [string]$Voice = 'Microsoft Kangkang',
    [int]$Rate = 1,
    [string]$Take = 'final'
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech

$video = Split-Path -Parent $PSScriptRoot
$script = Get-Content -LiteralPath (Join-Path $video 'src/sample-script.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$folder = Join-Path $video "out/voices/$Take"
$null = New-Item -ItemType Directory -Path $folder -Force
$synth = [System.Speech.Synthesis.SpeechSynthesizer]::new()
$synth.SelectVoice($Voice)
$synth.Rate = $Rate
$format = [System.Speech.AudioFormat.SpeechAudioFormatInfo]::new(
    24000,
    [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,
    [System.Speech.AudioFormat.AudioChannel]::Mono
)

try {
    $takes = foreach ($line in $script) {
        $wav = Join-Path $folder ($line.id + '.wav')
        $eventName = "BuffettSample:$($line.id)"
        $null = Register-ObjectEvent -InputObject $synth -EventName SpeakProgress -SourceIdentifier $eventName
        try {
            $synth.SetOutputToWaveFile($wav, $format)
            $synth.Speak([string]$line.spoken)
            $synth.SetOutputToNull()
            $words = @(Get-Event -SourceIdentifier $eventName -ErrorAction SilentlyContinue | ForEach-Object {
                $word = $_.SourceEventArgs
                [ordered]@{
                    text = $word.Text
                    at = [Math]::Round($word.AudioPosition.TotalSeconds, 4)
                    offset = $word.CharacterPosition
                    length = $word.CharacterCount
                }
            })
        } finally {
            Unregister-Event -SourceIdentifier $eventName
            Get-Event -SourceIdentifier $eventName -ErrorAction SilentlyContinue | Remove-Event
        }

        [ordered]@{ id = $line.id; display = $line.display; spoken = $line.spoken; words = $words }
    }
    [ordered]@{ voice = $Voice; rate = $Rate; lines = @($takes) } |
        ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $folder 'takes.json') -Encoding utf8NoBOM
} finally {
    $synth.Dispose()
}
