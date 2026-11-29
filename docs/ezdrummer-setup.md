# Using EZdrummer with Drum Hero (Mac)

## 1. Turn on the IAC Driver (one time)
1. Open **Audio MIDI Setup** (Applications > Utilities).
2. Choose **Window > Show MIDI Studio**.
3. Double-click **IAC Driver** and tick **Device is online**. You should see "Bus 1" listed under Ports. Click Apply.

## 2. Set up EZdrummer (standalone app)
1. Open **Settings > Audio/MIDI Setup**.
2. Pick your audio output (headphones or speakers on the Mac or an audio interface).
3. Under MIDI inputs, enable:
   - **IAC Driver Bus 1**, for the game's backing drums.
   - **TD-17**, for your own pad hits (with a Roland preset in the e-drum settings).
4. Buffer: start at 256 samples and go down to 128 if it stays clean.
5. Turn the TD-17's own volume down so you only hear EZdrummer.

If EZdrummer only lets you pick one MIDI input, pick **IAC Driver Bus 1**. Then, in the game, tick **"Also send my pad hits to the MIDI output"**, and the game will pass your hits on to EZdrummer too.

## 3. In the game (Play tab)
1. Press **Connect kit** (Chrome or Edge).
2. Set **Backing drums** to **EZdrummer (MIDI out)**.
3. In **Send backing to**, choose **IAC Driver Bus 1** (picked automatically if it's there).
4. Press Start. EZdrummer plays the full beat along with you.

The game sends standard General MIDI drum notes on channel 10: kick 36, snare 38, closed hi-hat 42, open hi-hat 46, pedal 44, toms 48/45/43, crash 49/57, ride 51.

## No EZdrummer open?
Set **Backing drums** to **Built-in sounds**. You can also tick **Built-in sounds when I hit pads** to hear your own hits through the browser. These are simple synthesized drums, not sampled ones.

## Troubleshooting
- **No sound from EZdrummer:** check that IAC Driver Bus 1 is enabled as an input in EZdrummer, and that the drum page isn't muted.
- **Wrong drums play:** set EZdrummer's MIDI-in map for the IAC input back to the default (General MIDI).
- **Backing sounds a bit late:** lower the buffer size in EZdrummer.
- **Notes score twice or the highway goes wild:** make sure the game's input device (top right) is the TD-17, not the IAC Driver.
