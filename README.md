# Spellcaster Quest

A top-down wizard adventure that teaches spelling to kids in grades 1 to 5. Walk through ten storybook worlds and an endless tower, help villagers, find lost pages, and spell words to mend bridges, open chests and face dragons.

**Play it:** https://jeremyeguenther.github.io/spellcaster-quest/

## Playing

- **Move:** arrow keys or WASD, tap the ground, or use the on-screen arrows on a phone or tablet.
- **Spell:** hear the word, then tap the letters or type them. Press Enter to cast.
- **New spells:** beating monsters unlocks Fireball and Comet. Frost, Heal, Thunder, Star Shower and Dragon Fire unlock at levels 3, 5, 7, 9 and 12.
- **This week's words:** open Words and type your own spelling list to practice it.
- Words are read by the device's own voice. If there is none, the word is shown for a moment, then hidden.
- Progress is saved in the browser on that device only.
- **Move to another device:** open Settings and choose Move to another device. On the new device, choose I have a code, or open the copied link.

## Files

Plain HTML, CSS and JavaScript with no build step. Open `index.html` to run it.

| File | What it holds |
| --- | --- |
| `words.js` | The word lists: grade, then difficulty, as `word\|sentence with ~ for the word` |
| `world.js` | The realm maps and quest text |
| `art.js` | All the pictures, drawn as SVG |
| `transfer.js` | Packs a wizard into a transfer code. Raise `CODE_V` if you remove or reorder words in `words.js` |
| `game.js` | Rules, movement, spelling and screens |
