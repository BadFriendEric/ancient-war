# New units, summons and champions

Ideas for a future round of development: more kinds of fighters, one-time summons, and champions that transform. **Only planned.** The owner wants to think this through before anything is built.

Items marked **(proposed)** are suggestions that haven't been agreed. All numbers are first guesses. [POSITIONING.md](POSITIONING.md) comes first.

## Why

The beast from the Beast Nest felt different from everything else. It changes the shape of a fight: you wait for it, it arrives, and everyone has to react. We want more of that, and **more units that each do a job no other unit does.**

## What is agreed

- A balance between cheap and expensive units.
- Some units cost more than one element.
- Not everything is there from the start, in three phases: first **unlocking** during a match, then **swapping** buildings for better ones, and later **decks**.
- **A ritual circle** for one-time summons, without using a plot. It opens at 3:00 and shows clearly and beautifully when.
- The circle glows for 10 seconds before a summon arrives, so that the enemy can react.
- Summons are limited by when they are useful, by their price and by a cooldown. Their price doesn't rise with use.
- **Champion buildings** change the champion dramatically. The four forms are Mammoth Rider, Magma Golem, Tide Shaman and Thunderbird.
- The Volcano Tortoise as a summon.

Everything else is **(proposed)**.

## Three ways to get a fighter

They must look different, so that nobody expects a stream and gets a single unit.

| Way       | Gives                                       | You recognise it by                         | On its card            |
| --------- | ------------------------------------------- | ------------------------------------------- | ---------------------- |
| **Lodge** | One unit after another, until you sell it   | A door that units walk out of               | "One every 48 s"       |
| **Nest**  | One big creature at a time, again and again | Something that grows and can be seen inside | "One every 2 to 4 min" |
| **Rite**  | One summon, once                            | The ritual circle                           | "Comes once"           |

No building summons once and then stands empty.

## Regular units

**A simple rule for prices:** basic units cost one element. Advanced ones cost two.

| Unit              | Price               | Opens   | Line             | What only it does                                                                             |
| ----------------- | ------------------- | ------- | ---------------- | --------------------------------------------------------------------------------------------- |
| **Ash Hounds**    | 100 Fire            | At once | Front            | Come as a pack of three. Very fast and hard to hit: they arrive first and keep the enemy busy |
| **Spirit Healer** | 120 Water, 80 Earth | 3:00    | Back             | Doesn't fight. Heals the most wounded friend within reach, a little every second              |
| **Hawk Riders**   | 120 Air, 80 Fire    | 3:00    | Breaks the rules | Fly over the front, land among the back line and fight on there. Strong, but they fall fast   |
| **Moss Rams**     | 120 Earth, 80 Fire  | 3:00    | Breaks the rules | Push through without fighting, straight to the castle, and only hurt that. Slow and tough     |

**All four are built,** and version 0.7 gave them their real looks. The Moss Rams were called Ram Bearers before. The owner played and keeps them, and [DESIGN.md](../DESIGN.md) has the rules as they are today. **Chapters and swapping are built too,** and wait for the owner to play them. Hawk Riders now cost 120 Air and 80 Fire.

| Unit          | One every | Health | Damage      | Attacks every | Reach | Crosses the road in |
| ------------- | --------- | ------ | ----------- | ------------- | ----- | ------------------- |
| Ash Hounds    | 30 s, 3   | 90     | 16          | 1 s           | 3%    | 11 s                |
| Spirit Healer | 60 s      | 160    | 50, healing | 2 s           | 22%   | 32 s                |
| Moss Rams     | 60 s      | 1,800  | 300         | 3 s           | 3%    | 39 s                |

- **Ash Hounds are hard to stop because there are three.** Nobody misses them. Slow, strong blows waste most of their damage on one hound. War Drums send a whole pack.
- **A Spirit Healer heals in one gulp every 2 seconds,** so that you see who gets it: the friend with the smallest share of its health left. It stays in the back line, also heals while walking, and never heals itself, champions or beasts. It doesn't hurt the castle either.
- **Moss Rams stop for nobody,** and everyone can attack them. They don't count as the front of their army, just like Hawk Riders who have flown.
- **Reforge** works only between lodges that cost one element.
- **The building menu has a fourth tab, "Special",** because nine units don't fit into one.
- Scripted opponents add one or two lodges of a random special unit in about half of all matches. In testing mode, you can choose which one.

An idea for a fifth: the **Totem Guardian** (Earth and Water). It walks to the bridge, plants its totem there and **holds that place** for as long as it lives. Friends near it take less damage.

**What they answer:**

- Hawk Riders beat Wind Slingers and Spirit Healers, and lose to units that stay close together.
- Moss Rams force the enemy to keep some damage near home. Watchfires and Sleeping Giants stop them well.
- Spirit Healers make a strong front line last. They are a reason to build Hawk Riders.
- Ash Hounds stop a charge, and lose to anything that hits several enemies.

**Each has one element for the wheel:** the one it costs more of. Levels, infusions and great tricks can come after the first playtest. Until then, these lodges have one level.

The regular **Mammoth** and the **Bone Caller** are left out, because two champion forms do the same.

## Not too much at once

### Phase 1: a match opens up in chapters

**Built,** apart from the ritual circle and the third Ascension, which have nothing to open yet.

| Time                       | New                                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------- |
| **Start**                  | The four basic lodges, Ash Hounds, Watchfire, Healing Pool, War Drums and Beast Nest        |
| **Second Ascension, 3:00** | Spirit Healer, Hawk Riders, Moss Rams, the other four buildings, and the ritual circle      |
| **Third Ascension, 6:00**  | The two largest summons: Grove Giant and Volcano Tortoise. The last step of a champion form |

- The Ascensions already stop the match and mark a chapter, so nobody has to learn another clock.
- **After the cards, a short line says what is new,** such as "New: Hawk Riders". New cards in the menu glow until you have looked at them.
- **You always see what is coming.** Cards that aren't open yet are dark and show their time, so you can save for them.
- No tab ever shows more than six cards.
- The Beast Nest opens at once, because its egg needs time.

### Phase 2: swap

**Built.** One rule was added: the new building needs its whole time first. Otherwise, swapping back and forth would send out units faster than waiting.

- Replace a building with another on the same plot, in one step.
- **Everything you paid counts towards the new price,** instead of half when selling. So building something cheap early is never a mistake.
- Nothing is given back if the old one was worth more.

### Phase 3: decks

- Before a match, choose the units, buildings and champion form your village can use, such as 10 of 20.
- This needs about 20 good options and players who know them. So it comes much later.
- Think about it then: a deck must always have an answer to each element, and new players need ready-made ones.

## The ritual circle

**[RITUAL.md](RITUAL.md) has the rules that count now.** This is the first idea, kept for its reasons. Since then, gatherers dance for a summon, it brings the gifts of its elements, and each arrives at its own place.

- **It has its own place in the village.** It gives you something to spend elements on when all plots are full, so it must not need one.
- **Tapping it shows the summons as cards:** picture, name, price, stones and one short sentence. One tap summons.
- Then the circle glows in the colours of the summon for 10 seconds, for both players, and the creature steps out at your castle.

### The ring of stones

**Six ancient stones stand around the circle.** There is no loading bar.

- **From the start, one stone wakes every 30 seconds.** Its rune begins to glow. At 3:00 all six are awake, light runs from one to the next, and the circle opens.
- **Each summon puts some stones to sleep.** They wake again one by one, every 15 seconds. So the same picture also shows how long you have to wait.
- Stronger summons need more stones. Even with endless elements, the strongest can only come every 90 seconds.
- Like the match, the stones stop during an Ascension.

### The summons

| Summon               | Elements        | What it does                                                       | Great when                            | Wasted when                               | Price of each | Stones |
| -------------------- | --------------- | ------------------------------------------------------------------ | ------------------------------------- | ----------------------------------------- | ------------- | ------ |
| **Mist Walkers**     | Fire and Water  | A hidden pack of four that appears behind the enemy's back line    | The enemy has many fragile units      | There are few, or only tough ones         | 80            | 2      |
| **Frost Spirit**     | Water and Air   | Freezes the enemy's front line for 5 seconds, then melts away      | Your army is ready to strike          | Nobody is there to use it                 | 80            | 2      |
| **Sand Worm**        | Earth and Air   | Dives under the front line and bursts out where most enemies stand | They are close together               | They are spread out                       | 120           | 3      |
| **Storm Serpent**    | Fire and Air    | Flies along the whole road, with lightning for everyone below      | The road is full of weak units        | They have a few giants                    | 120           | 4      |
| **Volcano Tortoise** | Fire and Earth  | Slow, and hurls lava far over the front line                       | A strong front line stands before it  | Something fast reaches it, or lands on it | 200           | 5      |
| **Grove Giant**      | Earth and Water | Very tough, and heals every friend near it                         | Almost always, with an army beside it | It walks alone                            | 200           | 6      |

- Each pair of elements calls one creature. This replaces the idea of rare elements in the [roadmap](../ROADMAP.md#rare-elements).
- **Summons are creatures,** not strikes on a spot. That is what Commands are for. Storm Serpent comes closest, and also to the Thunderhead, so it has to look and feel different from both, or go.
- Summons count as giants, like a beast: they don't double damage, and effects that count in shares of full health do only a fifth to them. Mist Walkers don't count as giants.

## Champion forms

**[CHAMPION-FORMS.md](CHAMPION-FORMS.md) has the rules that count now.** This is the first idea, kept for its reasons. Since then, forms are bought at the champion's lodge instead of on a plot, in two steps, and the Tide Shaman rides a wave.

**A champion building gives your champion a new form.** It should feel like having a different champion.

- It costs a plot and 100 of its element. Giving up a lodge for your champion is a big decision.
- **One form at a time.** You can change it later by building another, at full price. The old building then goes, and returns half.
- **It grows in three steps,** like the levels of a lodge. Each can be seen on the champion at once: a **weapon**, then **armor**, then the **full transformation**.
- The last step opens at 6:00, and the clash before it shows both champions as they are.
- What a champion gained at Ascensions stays. Commands and the wheel work as before.

| Form                      | 1. Weapon                                           | 2. Armor                                          | 3. Transformation                                                                                                       |
| ------------------------- | --------------------------------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **Mammoth Rider** (Earth) | A great horn lance that hits three enemies in a row | Thick hides: much more health                     | It rides a mammoth. Every 8 seconds it charges through the front line and throws units aside                            |
| **Magma Golem** (Fire)    | Burning fists: hits set enemies on fire             | Skin of black rock: less damage from everything   | It becomes a golem and leaves burning ground behind. **When it falls, it breaks into three small golems** that fight on |
| **Tide Shaman** (Water)   | A staff with a long reach. Each hit heals a friend  | A cloak of water: it fights from the back line    | Every 20 seconds, a wave brings back the last three units you lost, as water                                            |
| **Thunderbird** (Air)     | Spears of lightning, thrown from the middle line    | A cloak of feathers: it leaps over the front line | It becomes a giant bird, flies above the battle and dives at the back line                                              |

- Each belongs to a playstyle of the [Spirit Tree](SPIRIT-TREE.md#playstyles): Mammoth Rider to the Mountain, Magma Golem to the Swarm, Tide Shaman to the Tide, and Thunderbird to the Storm.
- The menu for building gets a fourth tab, **Champion,** with these four cards.

## Order of work

Each step is played before the next one starts.

1. **[Positioning](POSITIONING.md),** with Hawk Riders as the first rule breaker.
2. **Ash Hounds, Spirit Healer and Moss Rams,** and a match that opens up in chapters.
3. **Swapping buildings.**
4. **The ritual circle,** as described in [RITUAL.md](RITUAL.md), first with Frost Spirit, Sand Worm and Grove Giant.
5. **Champion forms,** first the Magma Golem and the Thunderbird, because they differ most. Then the other two.
6. **Decks,** much later.

**Use stand-ins first.** Every creature here is a new character with its own movements, and champion forms need one for each player. Draw only what stays.

## Questions to settle before building

1. **Where does the ritual circle stand?** The village has just been laid out around the tree.
2. **Is there room for all this on a phone,** next to lodges, other buildings, gatherers, the tree, cards and Commands? If not, what goes?
3. **Does the Storm Serpent do enough that a Thunderhead doesn't?**
4. **Tide Shaman and the bud Return of the Tide** both bring back the fallen. Should they strengthen each other, or is one enough?
5. **Should the Totem Guardian join the first round?**
6. **How does the enemy learn** about your form and your new buildings? They see the champion itself, but should they get a warning?

## Known risks

- **Too much.** This is the biggest addition so far. Each step has to earn its place, and something older may have to go.
- **Giants crowd out the army.** If beasts, summons and champions decide every match, lodges become pointless. An army has to stay the base.
- **Too many exciting moments** make each one smaller. Watch how often something big happens, and leave quiet time between.
- **Learning it.** A new player meets about 10 units, 8 buildings, 6 summons and 4 forms. Chapters help, but a first match needs even less.
