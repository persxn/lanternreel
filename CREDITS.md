# Credits

Nothing in this repository is copied from the projects below. We say what we use, what we learned, and where to get it. Licences as we read them on 25 December 2026; look again before you rely on them.

## Used when a film is made (installed by `lantern setup`, not part of this repository)

| Project | For | Licence |
|---|---|---|
| [HyperFrames](https://github.com/heygen-com/hyperframes) by HeyGen | draws the pages into video; its `tts` command can be the voice | Apache-2.0 |
| [GSAP](https://github.com/greensock/GSAP) by GreenSock / Webflow | all movement | [its own "no charge" licence](https://gsap.com/standard-license), not an open source one. It forbids tools that let people build animations *without code* and compete with Webflow. Read it before you build a product on top of this |
| [Playwright](https://github.com/microsoft/playwright) by Microsoft | recordings, measuring, contact sheets | Apache-2.0 |
| [sharp](https://github.com/lovell/sharp) by Lovell Fuller and others | cutting and sheets | Apache-2.0 |
| [FFmpeg](https://ffmpeg.org) | sound, joining, measuring | LGPL or GPL, depending on the build you install |

Only if you choose them: [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (voice model, Apache-2.0) through [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx) (MIT), and [faster-whisper](https://github.com/SYSTRAN/faster-whisper) (MIT) with OpenAI's Whisper model (MIT) as the ear. The demo film in the README speaks with Kokoro's voice "bf_emma".

## Skills we learned from, and tell Claude to load if you have them

| Project | What we took from it, in our own words | Licence | Install |
|---|---|---|---|
| [HyperFrames skills](https://github.com/heygen-com/hyperframes) | a film as pages with a paused timeline that can be asked for any second | Apache-2.0 | `npx skills add heygen-com/hyperframes` |
| [GSAP skills](https://github.com/greensock/gsap-skills) | one timeline, positions instead of delays, movement by transforms | MIT | `npx skills add https://github.com/greensock/gsap-skills` |
| [Taste skill](https://github.com/Leonxlnx/taste-skill) by Leonxlnx | decide a direction and look at real references before anything is built; also made for landing pages | MIT | `/plugin marketplace add Leonxlnx/taste-skill` |
| [Impeccable](https://github.com/pbakaus/impeccable) by Paul Bakaus | a shared vocabulary for judging design, and a detector that finds faults by rule | Apache-2.0 | `npx impeccable install` |
| [Skills for design engineers](https://github.com/emilkowalski/skills) by Emil Kowalski | movement needs a reason; few curves, few lengths; review motion on its own | MIT | `/plugin marketplace add emilkowalski/skills` |

## In the example

- Caprasimo, © 2023 The Caprasimo Project Authors, SIL Open Font License 1.1 (`examples/ovenlist/fonts/OFL-Caprasimo.txt`)
- Figtree, © 2022 The Figtree Project Authors, SIL Open Font License 1.1 (`examples/ovenlist/fonts/OFL-Figtree.txt`)
- Ovenlist, Ines and her street are invented. Their pictures are SVG drawn in code, their sounds are made from numbers.
