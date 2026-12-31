# New Year page

"Start 2027 with your favourite moment." Pick a scene, keep the page open, and it plays by itself so its moment lands at midnight. It exists to spread, and to bring people to the club.

## How the idea grew

1. Play movie clips for New Year.
2. A calculator: type your moment, get the second to press play. Rejected, because people had to think. Kept in `archive/new-year-calculator.html`.
3. **Now:** preloaded scenes, a countdown, and the clip starts itself.

## Files

- `public/icons/`: WhatsApp, X, Telegram and GitHub icons from [Simple Icons](https://simpleicons.org) (CC0)
- `site/new-year.html`: the page, at `/new-year`
- `site/add.html`: "Add your scene", at `/new-year/add`. A YouTube link with a start, a midnight and a fireworks second, or a video.
- `lib/links.mjs`: the YouTube links people send. They wait on the dashboard until someone puts them live, then show up within a minute, without a new deployment.
- `public/clips/`: the clips, one video each
- `content/scenes.yaml`: the list of scenes, each with its row and a YouTube link. If the video is in `public/clips`, it plays. If not, YouTube plays. The full film scenes stay on the laptop (`.gitignore`), so the public site uses YouTube for them.
- `lib/clips.mjs`: reads and checks them

## Naming a clip

`Film - Moment - second.mp4`. That's the only rule, and `lib/clips.mjs` is forgiving: any capitals, underscores, extra spaces, long or short dashes, `12.5`, `12,5s`, `1m11.6` or `at 12.5`. The moment can be left out. `4 to 12.5` starts later. A name after the second is the contributor's credit.

- A film typed in all small or all capital letters is tidied up: `om shanti om` becomes Om Shanti Om.
- The shortest wait comes first in each row.
- The link is made from the film's name: `/new-year?scene=om-shanti-om`.
- Optional: a `.jpg` with the same name as your own thumbnail, but `public/previews` comes first.
- In `content/scenes.yaml`, `genre: "Comedy"` picks the row, `feature: 1` puts it among the big ones on top (1, 2, 3 is the order), and `end: 72.2` starts the fireworks at that second of the video. All optional. A scene without a genre goes in the row "Sent in by you".

## The page, from top to bottom

- **Opening film:** 5, 4, 3, 2, 1, then seven scenes, 10.7 seconds, no sound (`public/previews/open.mp4`, upright for phones in `open-tall.mp4`). It has Skip and "Pick this one". It runs once per visit, never for a friend's link and never in the last 10 minutes before midnight. Add `?intro=1` to see it again. The words are in `REEL` in the page.
- **The horizon:** the promise, the time left, and a screen that shows one scene after another. On a phone it goes through all of them, 3 seconds each, and people can swipe.
- **The scenes:** a row for each kind. A card moves when you point at it. Its photo and clip are `public/previews/<scene link>.jpg` and `.mp4`, with `-tall` for phones and `-big` for the screen on top. Without them the card still works.
- **Playing:** only the video. Moving the mouse or tapping brings the buttons back.
- **Ending:** `public/castle.js`. It starts close to the walls, pulls back, writes 2027 in sparks, then "Happy New Year". How it was made: `docs/castle/`.
- **After that, for people who scroll:** a line made from how they used the page (their scene, how long they took to pick, how many they tried), a random dare, and the way to the real signup form at `/?from=newyear-finale#join`.
- **Sound:** made in the browser: a crack, a thump, a roar with an echo, and sparks. The speaker button turns it off.
- **Sharing:** warmer messages, and a picture with the castle and the name of their scene.
- The big moment plays at 12:00:00, and the castle with "Happy New Year" comes 1 to 2.5 seconds after it. `AFTER` in `site/new-year.html` sets that per scene. In Yeh Jawaani Hai Deewani they say "Happy New Year" at midnight, and the castle comes one second after they finish.
- A phone that cleared its graphics memory while waiting gets the finished picture of the castle, and the screen is kept awake again each time someone comes back to the page.
- On a TV, the ending is a picture (`public/castle/tv.jpg`), unless you cast the whole tab.
- People who asked their device for less motion get a still picture.

## Timing

- Start time = midnight minus (`midnight` minus `start`), on the visitor's own clock and time zone.
- If the clip starts late, it jumps to where it should be.
- If someone opens it late, it joins in at the right place. On 1 January it plays straight away.
- The whole video downloads as soon as a scene is picked.
- The screen stays awake where the browser allows it.
- If a phone blocks sound, the clip starts silent with a "Tap for sound" button.
- **Rehearse it now** counts down 10 seconds, then plays the clip from its start to its moment. A clip whose moment is 1:12 in takes 1:22.
- All through January, picking a clip starts those 10 seconds straight away.
- `?setup` lets you mark a scene's exact second. `?scene=yeh-jawaani-hai-deewani` opens on a friend's pick.

## Scenes now

| Clip | Midnight | Note |
|---|---|---|
| `yjhd` | 3 | **Check it.** The older project had both 3 and 11. 3 came with the current clip |
| `endgame` | 1:11.6 | Exact: the screen flashes white there. Ends 25 seconds into the new year |

Both clips came from the earlier project, `Dark-Knight499/New-Year-Perfect-Timingg`. Only the clips and timings were reused, not its design.

## Scenes to add

**First, because people can shout the line together**

- Om Shanti Om: "Picture abhi baaki hai, mere dost"
- Chak De! India: the "sattar minute" speech
- Gully Boy: the "Apna Time Aayega" drop

**Then**

- 3 Idiots: "All izz well"
- Jab We Met: "Main apni favourite hoon"
- Zindagi Na Milegi Dobara
- Star Wars: the Death Star exploding ([source](https://www.rebelforceradio.com/news/2015/12/29/blow-up-the-death-star-on-new-years-eve))
- The Great Gatsby: the toast ([source](https://www.aol.com/articles/moviegoing-exact-start-times-12-191019678.html))
- When Harry Met Sally: the midnight kiss ([source](https://www.cheatsheet.com/news/press-play-9-movies-watch-iconic-scenes-midnight.html/))
- Wicked: the "Defying Gravity" battle cry ([source](https://www.aol.com/articles/moviegoing-exact-start-times-12-191019678.html))

English lists of this are everywhere. Bollywood is barely covered, so that's our edge.

## Play on TV

- "Play on TV" is on every clip screen. It finds a Chromecast on the same Wi-Fi (Chrome) or an AirPlay TV (Safari), and says what to do if it finds none.
- The phone or laptop keeps the countdown and tells the TV when to start. If the TV drops out, the clip carries on where you are.
- It only works on the live https site, because the TV fetches the clip itself. Not on localhost, and not for YouTube clips.
- TVs fall asleep after a few minutes of waiting, so connect close to midnight. To show the countdown on the TV as well, cast the whole tab from Chrome's menu.
- **Tested only against a simulated TV.** Try a real one before the 31st.

## Clip rules

- MP4, under 25 MB, ideally under 30 seconds.
- Watch every contributed clip fully before merging.
- These are studio films, so a takedown notice is possible. Keep clips short. If one arrives, delete that clip's files and push. Hosting this page apart from the club site would protect the main site.
- If you use YouTube instead, pick the studio's own upload. Ads can still cover midnight.

## Launch post

Start with your own card: "What are you starting 2027 with?"
