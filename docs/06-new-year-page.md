# New Year page

"Start 2027 with your favourite moment." Pick a scene, keep the page open, and it plays by itself so its moment lands at midnight. It exists to spread, and to bring people to the club.

## How the idea grew

1. Play movie clips for New Year.
2. A calculator: type your moment, get the second to press play. Rejected, because people had to think. Kept in `archive/new-year-calculator.html`.
3. **Now:** preloaded scenes, a countdown, and the clip starts itself.

## Files

- `site/new-year.html`: the page, at `/new-year`
- `site/add.html`: "Add your scene", at `/new-year/add`
- `public/clips/`: the clips, one video each
- `lib/clips.mjs`: reads and checks them

## Naming a clip

`Film - Moment - second.mp4`. That's the only rule, and `lib/clips.mjs` is forgiving: any capitals, underscores, extra spaces, long or short dashes, `12.5`, `12,5s`, `1m11.6` or `at 12.5`. The moment can be left out. `4 to 12.5` starts later. A name after the second is the contributor's credit.

- A film typed in all small or all capital letters is tidied up: `om shanti om` becomes Om Shanti Om.
- The shortest wait comes first in the list.
- The link is made from the film's name: `/new-year?scene=om-shanti-om`.
- Optional: a `.jpg` with the same name as your own thumbnail, and a `.yaml` with the same name for a YouTube clip (`youtube:`) or a film with a colon in it (`film: "..."`).

## The page, from top to bottom

- `public/scene.js` draws the night: a castle made of chess pieces under the landing page's black hole. Tapping the sky sends up a firework.
- While a scene plays, only the video shows. Moving the mouse or tapping brings the buttons back for a moment.
- When the video ends: fireworks, 2027 written in sparks, "Happy New Year", then the fortune cookie, sharing and a one-field signup. Sounds are made in the browser.
- YouTube clips give way to the fireworks 45 seconds after midnight.
- On a TV, the ending is a picture of the castle (`public/happy-new-year.jpg`). The moving fireworks stay on the phone or laptop, unless you cast the whole tab.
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

## The tiny fortune

A small slip that appears after the fireworks. Questions and every line it can say are in `lib/fortune.mjs`.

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
