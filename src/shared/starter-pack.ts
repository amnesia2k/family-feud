import type { Answer, Pack, Question } from "./types.ts";

// An original ready-to-play pack. The counts were written for rehearsal and
// are NOT results from a real survey; `practice: true` labels them as such.

type Row = [label: string, points: number, aliases?: string[]];

function q(id: string, prompt: string, rows: Row[]): Question {
  const answers: Answer[] = rows.map(([label, points, aliases = []], i) => ({
    id: `${id}-a${i + 1}`,
    label,
    points,
    aliases,
  }));
  return { id, prompt, answers };
}

export const STARTER_PACK_ID = "starter";

export const STARTER_PACK: Pack = {
  id: STARTER_PACK_ID,
  name: "House Party Starter",
  description: "An original practice pack for a first game night.",
  practice: true,
  main: [
    q("m1", "Name something people do right after they wake up.", [
      ["Check phone", 31, ["look at phone", "phone"]],
      ["Use the bathroom", 22, ["pee", "toilet", "bathroom"]],
      ["Brush teeth", 15, ["teeth"]],
      ["Make coffee", 12, ["coffee", "drink coffee"]],
      ["Shower", 8, ["take a shower", "bath"]],
      ["Stretch", 5, ["yawn"]],
      ["Pray", 4, ["meditate"]],
      ["Make the bed", 3, ["bed"]],
    ]),
    q("m2", "Name a food people bring to a picnic.", [
      ["Sandwiches", 34, ["sandwich", "subs"]],
      ["Potato salad", 19, ["salad"]],
      ["Fruit", 14, ["watermelon", "grapes"]],
      ["Chips", 11, ["crisps"]],
      ["Fried chicken", 9, ["chicken"]],
      ["Cookies", 6, ["dessert", "brownies"]],
      ["Lemonade", 4, ["juice", "drinks"]],
      ["Hot dogs", 3, ["hot dog", "burgers"]],
    ]),
    q("m3", "Name something you might lose in your couch cushions.", [
      ["Remote control", 38, ["remote", "tv remote"]],
      ["Coins", 24, ["change", "money"]],
      ["Phone", 15, ["cell phone"]],
      ["Keys", 10, ["car keys"]],
      ["Snacks", 7, ["food", "crumbs", "popcorn"]],
      ["Pen", 3, ["pencil"]],
      ["Earrings", 2, ["jewelry", "ring"]],
      ["Glasses", 1, ["sunglasses"]],
    ]),
    q("m4", "Name a reason you might be late for work.", [
      ["Traffic", 41, ["bad traffic", "accident"]],
      ["Overslept", 26, ["slept in", "alarm didn't go off", "alarm"]],
      ["Car trouble", 13, ["flat tire", "car broke down"]],
      ["Kids", 9, ["children", "school run"]],
      ["Weather", 6, ["snow", "rain"]],
      ["Missed the bus", 2, ["bus", "train"]],
      ["Sick", 2, ["ill"]],
      ["Lost keys", 1, ["keys"]],
    ]),
    q("m5", "Name something people do at a wedding reception.", [
      ["Dance", 36, ["dancing"]],
      ["Eat", 24, ["dinner", "food"]],
      ["Drink", 13, ["toast", "champagne"]],
      ["Take pictures", 9, ["photos", "selfies"]],
      ["Cry", 6, ["tears"]],
      ["Give speeches", 5, ["speech"]],
      ["Catch the bouquet", 4, ["bouquet"]],
      ["Cut the cake", 3, ["cake"]],
    ]),
  ],
  suddenDeath: [
    q("sd1", "Name a fruit that is yellow.", [
      ["Banana", 62],
      ["Lemon", 21],
      ["Pineapple", 9],
      ["Mango", 3],
      ["Grapefruit", 2],
      ["Pear", 1],
      ["Apple", 1, ["golden apple"]],
      ["Starfruit", 1],
    ]),
    q("sd2", "Name something people take to the beach.", [
      ["Towel", 44, ["beach towel"]],
      ["Sunscreen", 27, ["sunblock", "lotion"]],
      ["Umbrella", 14],
      ["Sunglasses", 5, ["shades"]],
      ["Cooler", 4, ["ice box"]],
      ["Swimsuit", 3, ["bathing suit", "swimwear"]],
      ["Book", 2],
      ["Ball", 1, ["beach ball"]],
    ]),
    q("sd3", "Name an animal that lives on a farm.", [
      ["Cow", 39, ["cattle"]],
      ["Pig", 23],
      ["Horse", 15],
      ["Chicken", 12, ["hen", "rooster"]],
      ["Sheep", 5],
      ["Goat", 3],
      ["Duck", 2],
      ["Dog", 1],
    ]),
  ],
  fastMoney: [
    q("fm1", "Name a month with a holiday in it.", [
      ["December", 46],
      ["July", 18],
      ["November", 15],
      ["October", 9],
      ["February", 7],
      ["January", 2, ["new year"]],
      ["May", 2],
      ["September", 1],
    ]),
    q("fm2", "Name something you put on a hot dog.", [
      ["Ketchup", 33],
      ["Mustard", 31],
      ["Relish", 14],
      ["Onions", 10, ["onion"]],
      ["Chili", 6],
      ["Cheese", 3],
      ["Sauerkraut", 2],
      ["Mayonnaise", 1, ["mayo"]],
    ]),
    q("fm3", "Name a word that comes after 'birthday'.", [
      ["Cake", 48],
      ["Party", 29],
      ["Present", 12, ["gift", "presents"]],
      ["Card", 7],
      ["Candle", 1, ["candles"]],
      ["Song", 1, ["birthday song"]],
      ["Suit", 1],
      ["Girl", 1, ["boy"]],
    ]),
    q("fm4", "Name something that has wheels.", [
      ["Car", 51, ["automobile"]],
      ["Bicycle", 20, ["bike"]],
      ["Skateboard", 9],
      ["Bus", 8],
      ["Wagon", 5],
      ["Truck", 3],
      ["Train", 2],
      ["Shopping cart", 2, ["cart", "trolley"]],
    ]),
    q("fm5", "Name a place where you have to be quiet.", [
      ["Library", 57],
      ["Church", 17, ["temple", "mosque"]],
      ["Hospital", 10],
      ["Movie theater", 8, ["movies", "cinema"]],
      ["Classroom", 3, ["school"]],
      ["Funeral", 2],
      ["Museum", 2],
      ["Test", 1, ["exam"]],
    ]),
  ],
};
