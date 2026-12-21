# Mic Drop Karaoke

[Play in your browser](https://bkotrys.github.io/advent-of-slop-20-vibe-karaoking/) · [Advent of AI Slop](https://advent-of-slop.quesma.com), Day 20 · Vibe karaoking

Pick a song and try to earn five stars with a cat, a pigeon and a very patient dog. Switch between English and Polish with **EN / PL**.

- Type a title or artist, or paste a YouTube video link. **Enter** opens the first match. The local index contains 245 YouTube songs and 12 studio tracks. **Search YouTube** opens a wider search in a new tab. Paste the result’s link anywhere in the songbook. Saved videos reappear in searches by title.
- **Sing with mic** tracks your pitch in any octave on studio tracks. On YouTube, follow the video lyrics and build a streak by singing. A pasted video has no built-in pitch chart, so the game measures vocal activity. Optional text and LRC lyrics stay in the tab.
- **Simulation** works without a microphone. Tap the pad or press **Space** as each dot crosses the yellow line. On video tracks the beat is approximate. Tap **Sync beat** four times with the music to align it. **P** pauses and resumes. **Watch demo** lets the band play a full song and leaves personal bests alone.
- Save favorites and queue songs for the next turn. Scores, settings, recent songs, favorites and the queue live in local browser storage. Mic audio is analyzed on the device and is never saved or uploaded by the app. Headphones help prevent the backing track from reaching the mic.
- **Challenge a friend** after scoring points. Pass the mic or copy a link with the song, mode, score and settings. Targets use the honor system. No voice audio or pasted lyrics are in the link. [Try the cat's disco track](https://bkotrys.github.io/advent-of-slop-20-vibe-karaoking/#play=cat&mode=sim).

## Sources

- [Video credits and all 352 links](./VIDEOS.md). Playback uses the [YouTube IFrame Player API](https://developers.google.com/youtube/iframe_api_reference). Pasted YouTube URLs can request a title via [oEmbed](https://oembed.com/). Availability varies by location and publisher. The game contains no copies of the videos.
- [Studio music](./src/data/tunes.ts), [arrangements](./src/audio/arrange.ts) and [instruments and effects](./src/audio/synth.ts) were written for this page. The Web Audio synthesizer uses no audio files. The studio act names are fictional. Melody references include [Jingle Bells](https://en.wikipedia.org/wiki/Jingle_Bells), [We Wish You a Merry Christmas](https://en.wikipedia.org/wiki/We_Wish_You_a_Merry_Christmas), [Happy Birthday](https://en.wikipedia.org/wiki/Happy_Birthday_to_You), [Twinkle, Twinkle, Little Star](https://en.wikipedia.org/wiki/Twinkle,_Twinkle,_Little_Star), [Przybieżeli do Betlejem](https://prostenuty.pl/przybiezeli-do-betlejem-nuty-literowe/), [Auld Lang Syne](https://en.wikipedia.org/wiki/Auld_Lang_Syne), [Ode to Joy](https://en.wikipedia.org/wiki/Ode_to_Joy), [Sto lat](https://prostenuty.pl/sto-lat-nuty-literowe/) and [O Christmas Tree](https://en.wikipedia.org/wiki/O_Tannenbaum).
- [Original illustrations and ImageGen prompts](./ARTWORK.md), [animated SVG stage cat](./src/ui/mascot.ts), [Lucide](https://lucide.dev/), [Bricolage Grotesque](https://fontsource.org/fonts/bricolage-grotesque), [Nunito Sans](https://fontsource.org/fonts/nunito-sans).
- [Advent template](https://github.com/QuesmaOrg/advent-of-slop-template) with [Vite](https://vite.dev/) and [TypeScript](https://www.typescriptlang.org/).

## How it was made

Built by the Codex agent with `gpt-6.3-astra`. Day 20 session usage measured at 2026-12-21 08:27 UTC was 58,013,890 tokens. This includes 57,873,426 input tokens (57,240,652 cached, including repeated context) and 140,464 output tokens.

Use the Node version in [`.nvmrc`](./.nvmrc) and pnpm. Run `pnpm install`, `pnpm dev`, `pnpm test` and `pnpm build`. GitHub Actions tests and deploys `main` to Pages. There is no backend or API key. Some videos restrict embedding on localhost.
