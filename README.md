# No Man's Land

A browser game about trench warfare, no man's land and the life of a soldier in World War I.

**Play it here: https://dbassin12.github.io/no-mans-land/**

You run one section of eight men from Christmas Eve 1914 to eleven o'clock on 11 November 1918. Between the fighting you live in the trench: you talk to the men, brew tea, hunt rats, write home and sleep. Then somebody has to go out into no man's land. Men who are lost stay lost. Get as many home as you can.

There is also an endless night patrol, and 35 picture cards to find, each with a true fact on it.

It takes about half an hour, saves at the start of each chapter, and works on phones and computers.

## How to play

| | Computer | Phone |
|---|---|---|
| Walk | Left and right arrows, or A and D | Left thumb |
| Get down, get up | Space, or the down arrow | Right thumb |
| Talk, carry, cut wire, throw | E (hold it until the ring fills) | The button that appears |
| Pause | Esc | Top right corner |

Three rules keep you alive:

1. When a flare goes up, freeze.
2. When the bullets come, get down in a hole.
3. When you see a red ring, a shell is coming down there.

Difficulty, sound, and reduced flashing are under Options.

## What is true

The men are invented. The places, dates and events are real. The section goes where real London battalions went: Ploegsteert in 1914, Ypres in 1915, Gommecourt on the first day of the Somme, Glencorse Wood in 1917, and the country south of Mons on the last morning. The sources are listed in the game under "What's true".

The game shows men being hit, but there is no gore.

## Changing the game

The whole game is one file, `index.html`, built from the pieces in `src`. To change something, edit the files in `src` and run:

```
node build.mjs
```

The words are in `src/js/70-story.js` (the men, what they say, and the facts on the cards) and `src/js/85-camp.js` (the chapters and choices). There are no libraries to install.

## Credits

Pictures and sound are drawn and played by the code. The only tune taken from anywhere is "Silent Night" (Franz Gruber, 1818). The typefaces are League Gothic and Goudy Bookletter 1911, both under the SIL Open Font License. The licenses are in `src/fonts`.
