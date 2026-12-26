# What went wrong, and what stops it now

Lanternreel was written after one real film: seventeen minutes, a trailer, and a person who watched every draft and said what was wrong. Each line below happened.

| What happened | What we do now | Who watches |
|---|---|---|
| A body with joined arms looked wrong at every shoulder and hand | Whole drawings, exchanged on a strong word | `prompts` asks for whole poses, three on a sheet at most |
| Somebody stood too high, the head outside the picture, beside sad words. It could be read in a very dark way | Feet on the floor, whole head, no cord near a head, gentle words | `build` stops for heads, feet, hard words, and for anything that hangs above a place for people |
| Somebody stood in the middle of the chairs and grew into one | Every room has a map: places, heights, what is before and behind | `build` |
| "This is X. It is for Y." twenty times | Begin with the person | `build` counts the formula |
| A trailer cut out of the long film told no story | A script of its own | `build` finds words used twice |
| Seven cropped screens at seven scales looked unneat | Whole windows, one scale, a name on each | the `windows` and `screen` components allow nothing else |
| A camera went into a screen until headings and menus were cut at the frame | The whole window first, for 1.2 s at least; then one whole part comes forward and the rest goes dim. Too small to read: record a narrower window | `capture` finds text that an edge cuts, `build` wants the whole window first |
| The film jumped between screens nobody knew | Trouble, introduction, at work | `build` stops at a screen that nobody introduced |
| A dark stretch without words looked broken | A typographic moment | `join` measures black and still stretches |
| A cure was shown before anybody understood the mistake | Explain the puzzle first | you |
| Text ran out of a card | Boxes grow with their words, or have fewer | `build` measures all text twice a second |
| The name of the product was spoken differently each time | Numbered takes, the person chooses one, it is the measure | `voice takes`, `voice.name` |
| The voice said a word wrong and nobody noticed | A recogniser listens to every sentence | `voice` with `"ear": true` |
| The small name in the corner blinked ten times a second, told to be there and not there | One state for each scene | `join` measures the corner, and flashes of the whole picture |
| Empty places looked like missing pictures | Dim drawings of what will come, lists with all rows | you, on the contact sheet |
| An agent opened a very large picture and hung | Small contact sheets, one for each look, a watcher after 12 minutes | `look` |
| Polish began before anybody had seen a sketch | A sketch within the first hour, silent if it must be | `"engine": "quiet"` |
| Nobody knew how long a render takes | Measure one chapter first | `render` prints it |
| A film of 200 MB could not be sent to a phone | A copy under 28 MB | `phone` |
| The voice program was free, its model was not | Look up both licences | you |
| A picture maker's sign in the corner | Keep the corner empty and out of the frame, never paint over it | the prompts, `cut` leaves it out |
| Remarks were built one by one, and the next undid the last | Collect until the person says that this was all, then one pass | the `review` skill |
| A screen showed something that was not live yet | A state on every scene, a stamp for what is not ready | `build` |

## From the second film

A demo of two and a half minutes, recorded while the product was still being built.

| What happened | What we do now | Who watches |
|---|---|---|
| An invented person had the first name of a real one | Compare every part of the invented names before the test data is handed out | `names <list> --people <invented>` |
| A real, small place stood beside an invented bad number: whoever works there could take it for a verdict | A small place counts as a person. "Sample data" on every scene with a number, one line at the start | you |
| The words said what a screen does before the screen was there, and it came out different | Neutral words until the recording exists, then the real ones | you |
| The same window before and after a plain cut was reported as text on text | What lies under a later, fully open scene is not read | `build` |
| Each sentence loaded a large voice model again | One call speaks all sentences | `voice.speakAll` |
| "59%" was heard for "fifty-nine percent", and a name was written the way it sounds; both came back as faults | A per cent sign is a word; what the ear may write for a name stands in the settings | `voice`, `voice.heard` |
| A strict page refused the film's own style without a word | The recording browser goes past that rule | `capture` |
| A long page was called cut at every scroll, and the list was too long to read | With a `focus`, only the focus must stand whole from top to bottom | `capture` |
| `init` refused a folder in which the pictures had been planned first | It adds what is missing and never writes over a film | `init` |
