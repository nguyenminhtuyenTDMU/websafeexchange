# Doc cac cau trong file JSON bang giong tieng Viet co san cua Windows (Microsoft An), moi cau mot file WAV.
param([string]$In,[string]$Out,[double]$Rate=1.0)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[void][Windows.Media.SpeechSynthesis.SpeechSynthesizer,Windows.Media,ContentType=WindowsRuntime]
[void][Windows.Media.SpeechSynthesis.SpeechSynthesisStream,Windows.Media,ContentType=WindowsRuntime]
$m=([System.WindowsRuntimeSystemExtensions].GetMethods()|?{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'})[0].MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
$s=New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$s.Voice=[Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices|?{$_.Language -eq 'vi-VN'}|select -First 1
$s.Options.SpeakingRate=$Rate
$lines=[IO.File]::ReadAllText($In,[Text.Encoding]::UTF8)|ConvertFrom-Json
$i=0
foreach($l in $lines){$t=$m.Invoke($null,@($s.SynthesizeTextToStreamAsync($l)));$t.Wait();$r=[System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($t.Result);$f=[IO.File]::Create((Join-Path $Out ('{0:d3}.wav' -f $i)));$r.CopyTo($f);$f.Close();$i++}
"$($s.Voice.DisplayName): $i"
