# Champion forms

Your champion takes a form, and becomes a different fighter. **Agreed with the owner on 1 January 2027, and not built yet.** It comes after the [ritual circle](RITUAL.md). Details and numbers marked **(proposed)** are first guesses.

It replaces the part about champion forms in [NEW-UNITS.md](NEW-UNITS.md).

## Why

- **The champion is the most important figure on the road, and you never decide anything about it** between Ascensions.
- **The champion's lodge has no purpose.** The owner almost never taps it.
- **Something worth buying late,** which needs no plot.

## What is agreed

- **Forms are bought at the champion's lodge.** No plot, and no new building. The lodge changes with the form, and the enemy can see that.
- **Two steps:** a **relic**, then the **transformation**.
- **Relics open at 4:00,** a minute after the special units, more buildings and the ritual circle, so that not everything is new at once. The transformation doesn't wait for a time of its own. Its price sets the pace, because a typical automated match ends after about 7:20.
- **One form, final for the match.**
- **Every form is open to everyone.** Your element decides Devotions and Commands, but not this.
- **It must be very clear when you can buy something there.**

## The two steps

| Step               | Needs     | Price **(proposed)** | What happens                                                       |
| ------------------ | --------- | -------------------- | ------------------------------------------------------------------ |
| **Relic**          | 4:00      | 150 of its element   | Your champion carries a new weapon with a new ability              |
| **Transformation** | The relic | 250 of its element   | It roars, glows in the colour of its element, and becomes the form |

- **The relic works at once,** also if the champion is on the road.
- **The transformation takes 2 seconds,** in which it can't be hurt. Then it stands there **with full health.** So there is a choice of moment: at once, or when it is about to fall. **(proposed)**
- **If your champion is away,** it returns transformed.
- **It keeps its form** when it falls and returns, and everything it gained at Ascensions. **(proposed)** A transformation adds 30% health.
- **Commands stay as they are,** and don't grow with a form. **(proposed)**
- **Champions still have no element,** also in a form. So the wheel doesn't count for them. **(proposed)**

## The four forms

Every number here is **(proposed)**.

### Tide Shaman (Water)

- **Relic, the Tide Staff:** each hit also heals the most wounded friend nearby, by as much as the hit.
- **Transformation:** it fights from the back line, and hits from there. Every 20 seconds, it rides **a great wave** down the road. Your units in its way are carried forward by 6% of the road, and enemies are washed back by 6%.
- The wave only comes when there is an enemy near your army. Champions, beasts and summons stay where they are.
- **Weakness:** whoever reaches the back line, such as Hawk Riders. It has less health than other forms.

### Magma Golem (Fire)

- **Relic, the Burning Fists:** each hit leaves an ember, as the gift of Fire does.
- **Transformation:** it leaves burning ground behind, where enemies catch an ember each second. **When it falls, it breaks into three small golems** that fight on, with a quarter of its health and damage each. The time until it returns starts when the last one has fallen.
- **Weakness:** slow. Attacks that hit several enemies clear the small golems, and healing holds against the embers.

### Thunderbird (Air)

- **Relic, the Lightning Spears:** it throws them from the middle line, over the heads of its own front.
- **Transformation:** it flies above your army and dives at the enemy's back line every 6 seconds. **Front line units can't reach it.**
- Everyone else can: units of the middle and back, defences, champions and beasts.
- **Weakness:** Wind Slingers and Tide Spears. It has less health than other forms.

### Mammoth Rider (Earth)

- **Relic, the Great Lance:** each hit strikes three enemies in a row.
- **Transformation:** it rides a mammoth. Every 8 seconds it charges through the enemy's front line, and throws units aside. **Up to three of your units nearby jump onto its back and ride along,** and jump off where the charge ends.
- **Weakness:** slow, and between two charges it strikes weakly.

## Knowing when to buy

The lodge has a banner for each element. They become the sign.

- **Before 4:00** they hang dark. Tapping the lodge already shows the four forms and the time, so you can plan and save.
- **At 4:00,** the lodge's eyes open and a line says "New: your champion can take a form". No Ascension stops the match then, so the line must be seen during a fight, without covering it.
- **Each banner fills with its colour** as you save up, like the baskets for a gatherer. A full one waves and glows.
- **As soon as one is full, a plus stands above the lodge,** the same sign as above the gatherer who waves. The first time at each step, the champion's roar is heard too. After that it stays calm, because saving for something else is a fair choice.
- **After the relic,** only the banner of your form is left, and fills again for the transformation.
- **After the transformation,** the lodge has its new look, and there is no sign any more.

**Tapping the lodge** opens four cards side by side, one for each form, with the relic below and the transformation above it, like the twigs of the [Spirit Tree](TREE-MENU.md). Tap one to read it. A button beside the text buys it, because it can't be undone. What the lodge shows today, such as powers, stays below.

## What the enemy sees

- **The relic** in your champion's hands, and the new look of its lodge. So they know which transformation may come.
- **The transformation,** with the same sound and light for both players.
- Never how much you have saved.

## Order of work

1. **The lodge, the signs and the cards,** with **Tide Shaman** and **Magma Golem**. The owner wants to try the Tide Shaman first, and the golem is its opposite: one fights from the back and moves armies, the other stands in front. Use stand-ins, then play.
2. **Thunderbird and Mammoth Rider.**
3. **Real art** for what stays. Each form needs a relic on the usual champion, and a figure of its own for each player. The owner already liked the drawings of the Magma Golem and the Thunderbird on `feature/creature-looks`.

**The clash at 6:00** shows the usual champions with their relics at first. Drawing every form for that scene is a lot of work, so decide that later.

## Notes for building it

- One command buys the next step, and names the form.
- The wave, the charge and the dive affect the enemy. Resolve them for both players together.
- Spirit Healers already choose the most wounded friend. Flying over the front exists for Hawk Riders, and the gift of Fire as embers: reuse them.
- "Can't be reached by the front line" is a new rule. A unit that only finds the Thunderbird marches on.
- The form, its step and whether the champion is transforming belong in the enemy's view. What is saved doesn't.
- The opponent should choose a form that suits its playstyle, and not always at once.
- New numbers go into `src/sim/data/tunables.ts`. The balance report should show how often each form is bought, and how often its owner wins.

## Questions while playing

1. Did you know without searching when you could buy something?
2. Did you plan for a form before you could pay for it?
3. Did you choose the moment of the transformation, or just tap as soon as you could?
4. Did you change what you built because of the enemy's form?
5. Does each form feel like a different champion?

## Known risks

- **Snowballing.** Whoever is ahead transforms first. Full health at the transformation may also help whoever is behind: watch which one it is.
- **A wave, a Trample, a Snatch and a whirlwind all move units.** Together, they could freeze the front line or make the road hard to follow.
- **The Thunderbird may be unfair** to an army of only Ember Dancers and Stone Bearers. Champions and defences have to be enough of an answer.
- **4:00 has no pause of its own.** Everything else opens with an Ascension, so this one is easier to miss.
