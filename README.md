# Baseball Career

Baseball Career is a browser-based baseball game built with plain HTML, CSS, and JavaScript. Play through a live game as the batter and pitcher, make decisions pitch by pitch, and watch the scoreboard and field respond.

## Play the game

Open `index.html` in a current web browser. The game has no build step, package installation, or server requirement. An internet connection is used to load the optional Google Fonts; the game itself runs locally in the browser.

## How to play

- Edit the player name in the profile at the top of the page.
- While batting, choose an early, on-time, or late swing, or take the pitch. The pitch location and type affect the result, and swings can miss, produce fouls, or put the ball in play.
- A batted ball may be a ground ball, fly ball, line drive, or pop-up. Contact can produce an out or a single, double, triple, or home run.
- While pitching, choose a fastball, curveball, or changeup and try to retire the batter.
- Follow the score, inning, outs, balls, strikes, and runners on both the stadium scoreboard and the compact diamond indicator.
- Select **New game** to restart.

## What is included

- A responsive baseball stadium scene with lights, stands, crowd, outfield, infield, home plate, and a full four-base diamond.
- A pitcher windup and ball flight toward the catcher, with distinct flight paths for each pitch type.
- Nine defensive positions, a catcher receiving pitches, and fielding animations for balls in play.
- A batter with a wooden bat that animates on every swing attempt, including misses, then resets for the next swing.
- Ball-flight and base-running animations on hits, plus runner indicators on the mini diamond.
- At-bat logic for swings and called pitches, balls, strikes, fouls, walks, strikeouts, base hits, outs, and game scoring.
- Career batting and pitching statistics displayed in the player profile.

## Project files

- `index.html` contains the game layout, scoreboard, stadium, field, and player graphics.
- `styles.css` defines the visual design, responsive layout, and game animations.
- `script.js` implements the game state, pitch and swing decisions, outcomes, statistics, and animations.

## Technology

The project uses semantic HTML, CSS animations and responsive styling, SVG artwork, and vanilla JavaScript. It has no third-party runtime dependencies or build tooling.

## Source code

GitHub repository: <https://github.com/Ci2180/baseball-career-game>
