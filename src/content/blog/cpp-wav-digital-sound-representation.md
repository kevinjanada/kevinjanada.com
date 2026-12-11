---
title: "WAV - Digital Sound Representation"
date: 2026-06-22T06:48:43+07:00
summary: "How the WAV format stores sound, and a small C++ program that writes a tone to a WAV file and plays it back."
draft: false
---

As part of my learning on audio programming, i wanted to know how audio is represented digitally at the lowest level i can possibly understand. We all know that everything digital is eventually turns into 1s and 0s, but those 1s and 0s has to be organized into some kind of format. Otherwise audio players wouldn't know what to do with it.

In this post, i'll be talking about the WAV file format, and write a C++ code to generate a simple sound and play it back.

## WAV File Format

The WAV file format is a subset of the [RIFF](https://en.wikipedia.org/wiki/Resource_Interchange_File_Format) spec. RIFF, short for Resource Interchange File Format, is a generic container format introduced by Microsoft and IBM in 1991 for storing structured multimedia data. It has been used for audio (WAV), video (AVI), and MIDI (RMID), among others.

Generically, RIFF file format structures a file in chunks of bytes, with a "Header" chunk at the start, a "data" marker, and the actual data bytes following it. RIFF is little-endian. If you don't know what little-endian means have a read on [endianness](https://en.wikipedia.org/wiki/Endianness).

For a WAV file, The header is 44 bytes long, and the following is the layout:
 | pos    | sample value    | description                                                               |
 | ------ | ------------    | -----------------------------------------------------------------------   |
 | 1-4    | "RIFF"          | Marks the files as a riff file                                            |
 | 5-8    | File size (int) | Size of file minus 8 bytes                                                |
 | 9-12   | "WAVE"          | File type header, always equals "WAVE"                                    |
 | 13-16  | "fmt"           | Format chunk marker, includes trailing null                               |
 | 17-20  | 16              | Length of format data as listed above                                     |
 | 21-22  | 1               | type of format. 1 for PCM - 2 byte int                                    |
 | 23-24  | 2               | number of channels - 2 byte int                                           |
 | 25-28  | 44100           | Sample Rate - 44100 CD, 48000 DAT.                                        |
 | 29-32  | 176400          | Byte Rate field: how many bytes of audio data are consumed per second.    |
 |        |                 | SampleRate * BitsPerSample * Channels / 8                                 |
 | 33-34  | 4               | Block Align Field: how many bytes make up 1 complete frame of audio       |
 |        |                 | 1 = 8-bit mono (8 bits * 1 channel / 8 = 1 byte / frame)                  |
 |        |                 | 2 = 8-bit stereo / 16-bit mono (16 bits * 1 channel / 8 = 2 byte / frame) |
 |        |                 | 4 = 16-bit stereo (16 bits * 2 channel / 8 = 4 byte / frame)              |
 | 35-36  | 16              | Bits per sample (bit depth)                                               |
 | 37-40  | "data"          | "data" chunk marker. marks beginning of data section                      |
 | 41-44  | Data size       | size of the data section                                                  |


## What is the Data?

So what do we actually store in the data? The data is just an array of numbers. Those numbers are laid out in frames, defined by the Block Align Field, bytes 33-34 in the Header chunk. A frame is a group of audio value(s) at a specific point in time.

A frame can either use 1 byte for 1 8-bit number in mono (single channel), 2 bytes for 2 8-bit numbers in stereo (2 channels) or 1 16-bit number in mono, or 4 bytes for 2 16-bit numbers for stereo. For example, in integer format, an 8-bit mono frame we would have `[[100], [300], [230], ...]`. Whereas for a 8-bit or 16-bit stereo we would have something like `[[100, 100], [300,300], [230,230], ...]`.

The time between each frame depends on the sample rate. Sample rate is how often audio signal is recorded (sampled) over each second. Usually the standard is 44,100 Hz. That just means audio is sampled 44,100 times per second.

So if our sample rate is 44,100 Hz, we would have 44,100 frames each second. If our audio is 10 seconds, then we would have 441,000 total frames.

If you're not coming from a low level programming background like i am, and all of that is confusing to you, it's ok. It was confusing for me too. Just know that it is all just a list of numbers, and the specification of how to play the sound encoded in those numbers is defined in the Header chunk.


## How Do Numbers Become Sound?

I have not dove deep into this yet. But all i know is this, the numbers get converted to voltage levels to send to your speakers. Your speakers will push/pull the air in proportion to the voltages it receives using its diaphragm/cone (the circle bits). By doing this, it creates air pressure waves that our ears interpret as sound.

Isn't that just mind blowing?


## Generating a WAV File in C++

Now let's do something more practical. I've written a simple C++ code that generate a simple sine wave in the note of A4.

```cpp
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <fstream>

const double MAX_AMPLITUDE = 30000.0;

int main() {
  std::ofstream file("sound.wav", std::ios::binary);

  const char* RIFF = "RIFF";
  uint32_t filesize_placeholder = 0;
  const char* WAVE = "WAVE";
  const char* fmt_marker = "fmt ";
  uint32_t format_data_length = 16;
  uint16_t format_pcm = 1;
  uint16_t num_channels = 2; // Stereo
  uint32_t sample_rate = 44100; // 44,100 Hz
  uint32_t byte_rate = 176400; // = sample_rate * num_channels * bits_per_sample / 8
  uint16_t block_align = 4;
  uint16_t bits_per_sample = 16;
  const char* data_marker = "data";
  uint32_t datasize_placeholder = 0;

  if (file.is_open()) {
    // write file header
    file.write(RIFF, 4);
    file.write((const char*)&filesize_placeholder, 4);
    file.write(WAVE, 4);
    file.write(fmt_marker, 4);
    file.write((const char*)&format_data_length, 4);
    file.write((const char*)&format_pcm, 2);
    file.write((const char*)&num_channels, 2);
    file.write((const char*)&sample_rate, 4);
    file.write((const char*)&byte_rate, 4);
    file.write((const char*)&block_align, 2);
    file.write((const char*)&bits_per_sample, 2);
    file.write(data_marker, 4);
    file.write((const char*)&datasize_placeholder, 4);

    // write audio samples
    // sine wave
    int duration_seconds = 5;
    int num_samples = sample_rate * duration_seconds;
    double amplitude = 28000.0; // below 32767 - 16 bit/sample (bitdepth)
    double frequency = 440.0; // A4

    // don't blow up speakers
    if (amplitude > MAX_AMPLITUDE) {
      amplitude = MAX_AMPLITUDE;
    }

    for (int i = 0; i < num_samples; i++) {
      double t = (double)i / sample_rate;
      int16_t left = (int16_t)(sin(2 * M_PI * frequency * t) * amplitude);
      int16_t right = (int16_t)(sin(2 * M_PI * frequency * t) * amplitude);
      file.write((const char*)&left, 2);
      file.write((const char*)&right, 2);
    }

    // write data and file size
    uint32_t data_size = num_samples * num_channels * (bits_per_sample / 8);
    uint32_t file_size = 36 + data_size; // file size exludes "RIFF": bytes 0-3, and value of "file_size": bytes 4-7.

    file.seekp(4);
    file.write((const char*)&file_size, 4);
    file.seekp(40);
    file.write((const char*)&data_size, 4);

    file.close();
  }
}
```

If you build and run the program, it will save a wav file that plays the A4 note sound for 5 seconds. I won't conver building/running a C++ program here since it is out of scope.

If you want to play around with the note you can change the frequency to a different number. Specifically this line:
```cpp
    double frequency = 440.0; // A4
```

Here's a [chart](https://mixbutton.com/music-tools/frequency-and-pitch/music-note-to-frequency-chart#1st) of music notes frequencies.

Thanks for reading!

---

If this post was helpful to you, consider donating. Your donation helps me a lot to continue writing. Thank you!
