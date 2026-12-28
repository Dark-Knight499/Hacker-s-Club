# New Year page

"Start 2027 with your favourite moment." Pick a scene, keep the page open, and it plays by itself so its moment lands at midnight. It exists to spread, and to bring people to the club.

## How the idea grew

1. Play movie clips for New Year.
2. A calculator: type your moment, get the second to press play. Rejected, because people had to think. Kept in `archive/new-year-calculator.html`.
3. **Now:** preloaded scenes, a countdown, and the clip starts itself.

## Files

- `site/new-year.html`: the page, at `/new-year`
- `site/add.html`: "Add your scene", at `/new-year/add`
- `public/clips/`: the clips. `name.mp4`, `name.yaml`, and `name.jpg` if you want your own thumbnail
- `lib/clips.mjs`: reads and checks them

## The .yaml file

| Line | Needed | Meaning |
|---|---|---|
| `film` | yes | Up to 60 letters |
| `scene` | yes | Up to 80 letters |
| `midnight` | yes | The time in the video that lands at 12:00, like `12.5` or `1:11.6` |
| `start` | no | Start playing here instead of at the beginning |
| `by` | no | Contributor's name, shown on the card |
| `order` | no | Smaller numbers come first |
| `youtube` | no | The 11 characters after `v=`, instead of an `.mp4` |

## Timing

- Start time = midnight minus (`midnight` minus `start`), on the visitor's own clock and time zone.
- If the clip starts late, it jumps to where it should be.
- If someone opens it late, it joins in at the right place. On 1 January it plays straight away.
- The whole video downloads as soon as a scene is picked.
- The screen stays awake where the browser allows it.
- If a phone blocks sound, the clip starts silent with a "Tap for sound" button.
- **Rehearse it now** counts down 10 seconds, then plays the clip from its start to its moment. A clip whose moment is 1:12 in takes 1:22.
- All through January, picking a clip starts those 10 seconds straight away.
- `?setup` lets you mark a scene's exact second. `?scene=yjhd` opens on a friend's pick.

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

- A "Play on TV" button appears on the clip screen when a Chromecast is on the same Wi-Fi (Chrome) or an AirPlay TV is near (Safari).
- The phone or laptop keeps the countdown and tells the TV when to start. If the TV drops out, the clip carries on where you are.
- It only works on the live https site, because the TV fetches the clip itself. Not on localhost, and not for YouTube clips.
- TVs fall asleep after a few minutes of waiting, so connect close to midnight. To show the countdown on the TV as well, cast the whole tab from Chrome's menu.
- **Tested only against a simulated TV.** Try a real one before the 31st.

## The tiny fortune

A small slip that appears after a clip lands. Questions and every line it can say are in `lib/fortune.mjs`.

| Tap | Borrowed idea | What it changes |
|---|---|---|
| What would sting more, a flop or never trying? | Regulatory focus | Your type, and one "why" |
| Where does your head go at midnight? | Past, present or future focus | One "why" |
| A wild idea at 2 am, you... | How you act on ideas | Your type |
| Was 2026 yours, or did it happen to you? | Locus of control | One "why" |
| 2027 should be the year you... | Goal | The fortune's first line |
| What gets in the way? | Obstacle | The second line, and an if-then rule |

- 8 types, 16 fortunes, 4 rules. The longest pause is mentioned only if it clearly stands out.
- After 30 cookies, people also see what share of the crowd has the same obstacle.
- It's inspired by psychology. It isn't a validated test, and the page says so. Don't present it as one.

## Clip rules

- MP4, under 25 MB, ideally under 30 seconds.
- Watch every contributed clip fully before merging.
- These are studio films, so a takedown notice is possible. Keep clips short. If one arrives, delete that clip's files and push. Hosting this page apart from the club site would protect the main site.
- If you use YouTube instead, pick the studio's own upload. Ads can still cover midnight.

## Launch post

Start with your own card: "What are you starting 2027 with?"
