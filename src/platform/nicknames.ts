// Friendly party names ("Brave Panda"). Two uses: a host can have the game
// give every phone one, so nobody joins as something rude, and a guest who
// can't think of a name can roll one on the join screen.

const ADJECTIVES = [
  "Brave", "Bubbly", "Cheeky", "Clever", "Cosy", "Daring", "Dizzy", "Fancy", "Fearless", "Fizzy",
  "Funky", "Gentle", "Giddy", "Golden", "Groovy", "Happy", "Jazzy", "Jolly", "Lucky", "Mighty",
  "Nimble", "Peppy", "Plucky", "Quick", "Quirky", "Rapid", "Sassy", "Shiny", "Snappy", "Sparkly",
  "Speedy", "Spicy", "Sunny", "Swift", "Witty", "Zesty",
] as const;

const ANIMALS = [
  "Alpaca", "Badger", "Beaver", "Bison", "Cheetah", "Dolphin", "Eagle", "Falcon", "Ferret", "Flamingo",
  "Fox", "Gecko", "Giraffe", "Hedgehog", "Hippo", "Koala", "Lemur", "Leopard", "Lion", "Llama",
  "Meerkat", "Moose", "Narwhal", "Otter", "Owl", "Panda", "Parrot", "Penguin", "Puffin", "Rabbit",
  "Raccoon", "Seal", "Sloth", "Tiger", "Toucan", "Walrus", "Zebra",
] as const;

const COMBINATIONS = ADJECTIVES.length * ANIMALS.length;

function nameAt(n: number): string {
  const i = ((n % COMBINATIONS) + COMBINATIONS) % COMBINATIONS;
  return `${ADJECTIVES[i % ADJECTIVES.length]} ${ANIMALS[Math.floor(i / ADJECTIVES.length) % ANIMALS.length]}`;
}

/** A small, stable hash, so the same seed always gets the same name (engines must be deterministic). */
function hash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * A friendly name picked from `seed` (a participant ID), stepping on until it
 * isn't one of `taken`. There are over a thousand names, more than a room
 * holds, so it always finds a free one.
 */
export function friendlyName(seed: string, taken: ReadonlySet<string>): string {
  const start = hash(seed);
  for (let step = 0; step < COMBINATIONS; step += 1) {
    const name = nameAt(start + step);
    if (!taken.has(name)) return name;
  }
  return nameAt(start);
}

/** A random friendly name, for the join screen's dice button. */
export function randomFriendlyName(random: () => number = Math.random): string {
  return nameAt(Math.floor(random() * COMBINATIONS));
}
