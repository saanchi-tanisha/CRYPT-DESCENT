# CRYPT DESCENT 

A top-down dungeon crawler where you go down ten floors with one life. Every run is different, with different creatures with different powers on each.

**[Play it here](https://saanchi-tanisha.github.io/CRYPT-DESCENT/)** 

![Gameplay](<img width="1076" height="767" alt="Screenshot 2026-12-12 203051" src="https://github.com/user-attachments/assets/87722e82-d6da-44a2-b3ff-8a4a2720b89c" />
)

## What is it?

You're an adventurer with a torch and a  sword. Start at the top of a dungeon and find the stairs on each floor. The stairs get you deeper, and the deeper you go, the nastier and more powerful the monsters become.You can only see what your torch lights up. Rooms you've already passed stay dim on your map, so you can find your way back. Monsters wait in the dark until they spot you, then they chase.If you die, the run is over and your progress is erased. Your best score gets recorded.

## Interactive dashboard to talk about the game play as the player proceeds
<img width="997" height="820" alt="Screenshot 2026-12-12 203038" src="https://github.com/user-attachments/assets/fe978947-75ce-4475-b329-a565a887225d" />

## How to play

**Goal:** reach the stairs on floor 10 and go down them.
<img width="1000" height="682" alt="Screenshot 2026-12-12 202919" src="https://github.com/user-attachments/assets/ab25c624-0c64-44bd-8cc7-49abd09d9d2e" />

**Controls:**

| Key | What it does |
|---|---|
| Arrow keys or W A S D | Move, or attack a monster you walk into |
| . or Space | Wait one turn |
| Q | Drink a healing potion |
| > | Go down the stairs (stand on them first) |
| M | Mute or unmute sound |
| R | Abandon the run and start over |
- **N** starts a new run.
- **C** continues your last saved run.

<img width="1342" height="867" alt="Screenshot 2026-12-12 202902" src="https://github.com/user-attachments/assets/2c70c690-8145-4c40-af5e-82d0e998cfaf" />

## Things to know

- Monsters move when you move as soon as they notice you.
- **Slimes split** when you hit them but don't kill them, so fight them carefully.
- **You level up** by defeating monsters. Each level gives you more health and attack.

<img width="997" height="681" alt="Screenshot 2026-12-12 203011" src="https://github.com/user-attachments/assets/62d70d98-139d-4b15-8a86-7390e73bdead" />

## Items

- **Potions (!):** heal you when you press Q.
- **Gold ($):** adds to your score.
- **Weapons (/):** better ones are found deeper in the dungeon(they all look the same, will improve as I keep building on this project).

## Monsters

- **Rat:** weak, found on every floor.
- **Slime:** splits when hit.
- **Skeleton:** stronger, found from floor 3.
- **Ogre:** the toughest, found from floor 5.

## How to run it

You need VS Code and Chrome.

1. Download the code:
```sh
git clone https://github.com/saanchi-tanisha/CRYPT-DESCENT.git
cd CRYPT-DESCENT
```

2. Open the folder in VS Code.
3. Right-click `index.html` and choose **Open with Live Server**.

## How I made it

- Built with plain **HTML, CSS, and JavaScript**
- Sound effects are made in code with the **Web Audio API**, so there are no sound files.
- Art from itch.io(licensable asset pack)

## What I wish to add as I continue working on the project
- Replace the sounds I made using code, with better sounds like slashing slimes and achievement noises to make it more engaging.
- A real ending, with a STRONG FINAL BOSS, so game is tougher to beat.
- Smart monsters, that work together and fight the character, making the fights more tough to get by.
- Lighting updates, like when low on potion, light dims and vice versa.

## Problems I ran into:
- **The dungeon got stuck with no way down** in some layouts. Had to add the stairs to prevent that.

## AI disclosure

I used AI to plan the game's structure, especially how to place the tiles. I typed, tested, and fixed the code myself, and I found and fixed the assets in place through asset packs I found on the web
