# Recorded single-shot samples (CC0)

Source library: "The Free Firearm Sound Library" on OpenGameArt
(https://opengameart.org/content/the-free-firearm-sound-library), CC0 1.0.
Created and recorded by Ben Jaszczak, Brian Nelson, Kevin Heras and Matthew Nanney.
No attribution is legally required; credited here by courtesy.

These local 48 kHz mono WAVs are single-shot crops from the library's prepared
near-distance recordings:

| File | Gun / recording | Use |
|---|---|---|
| `volt_0.wav`, `volt_1.wav` | AR-15 near, D_32P.wav | VOLT local shots |
| `echo_0.wav`, `echo_1.wav` | Tikka T3 near, W_29P.wav | ECHO local shots |
| `nova_0.wav`, `nova_1.wav`, `nova_2.wav` | PPSh near, P_30P.wav | NOVA local shots |

Each crop is peak-normalised and faded; source files are 96 kHz 24-bit stereo.
The game may use these as the primary local shot layer with the existing WebAudio
synth as fallback, or process them further with HRTF/distance/reverb.
