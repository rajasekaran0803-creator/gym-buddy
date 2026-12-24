// Ready-made starting points. The trainer applies one, then edits any day for the client.
import { LIBRARY } from "./exercises";

type Ex = [name: string, sets: number, reps: string];
type DayT = { title: string; ex: Ex[] } | "rest";

export type Program = { key: string; name: string; blurb: string; week: DayT[]; diet: { title: string; content: string } };

export const PROGRAMS: Program[] = [
  {
    key: "muscle",
    name: "Muscle building",
    blurb: "6 days push, pull, legs",
    week: [
      { title: "Push (heavy)", ex: [["Barbell bench press", 4, "6-8"], ["Overhead press", 3, "8"], ["Incline dumbbell press", 3, "10"], ["Lateral raise", 3, "12-15"], ["Triceps pushdown", 3, "10-12"]] },
      { title: "Pull (heavy)", ex: [["Pull-up", 4, "6-8"], ["Barbell row", 4, "8"], ["Seated cable row", 3, "10-12"], ["Face pull", 3, "15"], ["Barbell curl", 3, "10"], ["Hammer curl", 3, "12"]] },
      { title: "Legs (heavy)", ex: [["Barbell squat", 4, "6-8"], ["Romanian deadlift", 3, "8-10"], ["Leg press", 3, "10-12"], ["Lying leg curl", 3, "12"], ["Standing calf raise", 4, "12-15"]] },
      "rest",
      { title: "Push (volume)", ex: [["Incline dumbbell press", 4, "10"], ["Dumbbell shoulder press", 3, "10"], ["Cable crossover", 3, "12-15"], ["Lateral raise", 3, "15"], ["Overhead triceps extension", 3, "12"]] },
      { title: "Pull (volume)", ex: [["Lat pulldown", 4, "10"], ["One-arm dumbbell row", 3, "10-12"], ["Rear delt fly", 3, "15"], ["Dumbbell curl", 3, "12"], ["Wrist curl", 3, "15"]] },
      { title: "Legs (volume)", ex: [["Walking lunge", 3, "12"], ["Hip thrust", 3, "10"], ["Leg extension", 3, "12-15"], ["Seated leg curl", 3, "12"], ["Seated calf raise", 4, "15"], ["Plank", 3, "45 sec"]] },
    ],
    diet: {
      title: "Muscle building nutrition",
      content: "Eat about 250-400 kcal above maintenance\nProtein: 1.6-2.2 g per kg body weight, spread over 4 meals\nBreakfast: oats, eggs, banana\nLunch: chicken or fish, rice, vegetables\nPost workout: protein shake and fruit\nDinner: lean meat or paneer, potatoes or roti, salad\nDrink 3 litres of water a day\n(Starter plan, adjust to your client.)",
    },
  },
  {
    key: "loss",
    name: "Weight loss",
    blurb: "3 strength days plus cardio",
    week: [
      { title: "Full body A", ex: [["Goblet squat", 3, "12"], ["Push-up", 3, "10-15"], ["Seated cable row", 3, "12"], ["Dumbbell shoulder press", 3, "12"], ["Plank", 3, "30 sec"]] },
      { title: "Cardio and abs", ex: [["Treadmill run", 1, "30 min"], ["Bicycle crunch", 3, "20"], ["Hanging leg raise", 3, "10"]] },
      { title: "Full body B", ex: [["Romanian deadlift", 3, "10"], ["Incline dumbbell press", 3, "12"], ["Lat pulldown", 3, "12"], ["Walking lunge", 3, "12"], ["Russian twist", 3, "20"]] },
      "rest",
      { title: "Full body C", ex: [["Leg press", 3, "12"], ["Machine chest press", 3, "12"], ["One-arm dumbbell row", 3, "12"], ["Hip thrust", 3, "12"], ["Burpee", 3, "10"], ["Rowing machine", 1, "10 min"]] },
      { title: "Cardio", ex: [["Cycling", 1, "40 min"], ["Jump rope", 3, "2 min"], ["Cable crunch", 3, "15"]] },
      "rest",
    ],
    diet: {
      title: "Weight loss nutrition",
      content: "Eat about 300-500 kcal below maintenance\nProtein: 1.6-2 g per kg body weight to keep muscle\nBreakfast: eggs or Greek yogurt, oats, fruit\nLunch: grilled chicken or fish, vegetables, small portion of rice\nSnack: fruit, nuts or a protein shake\nDinner: lean protein and a big salad\nLimit sugary drinks and fried food, drink 3 litres of water a day\n(Starter plan, adjust to your client.)",
    },
  },
  {
    key: "beginner",
    name: "Beginner full body",
    blurb: "3 days, simple machines",
    week: [
      { title: "Full body A", ex: [["Goblet squat", 3, "10"], ["Machine chest press", 3, "10"], ["Seated cable row", 3, "10"], ["Dumbbell shoulder press", 3, "10"], ["Plank", 3, "30 sec"]] },
      "rest",
      { title: "Full body B", ex: [["Leg press", 3, "12"], ["Incline dumbbell press", 3, "10"], ["Lat pulldown", 3, "10"], ["Romanian deadlift", 3, "10"], ["Dumbbell curl", 2, "12"], ["Triceps pushdown", 2, "12"]] },
      "rest",
      { title: "Full body A", ex: [["Goblet squat", 3, "10"], ["Machine chest press", 3, "10"], ["Seated cable row", 3, "10"], ["Dumbbell shoulder press", 3, "10"], ["Plank", 3, "30 sec"]] },
      "rest",
      "rest",
    ],
    diet: {
      title: "Beginner nutrition",
      content: "Eat around maintenance calories while you learn the movements\nProtein: 1.4-1.8 g per kg body weight\nBreakfast: eggs or yogurt, oats, fruit\nLunch: lean protein, rice or roti, vegetables\nDinner: lean protein, vegetables, a small portion of carbs\nDrink 2-3 litres of water a day\n(Starter plan, adjust to your client.)",
    },
  },
  {
    key: "upperlower",
    name: "Upper / Lower",
    blurb: "4 days, strength and volume",
    week: [
      { title: "Upper (strength)", ex: [["Barbell bench press", 4, "6"], ["Barbell row", 4, "6"], ["Overhead press", 3, "8"], ["Lat pulldown", 3, "10"], ["Barbell curl", 2, "10"], ["Triceps pushdown", 2, "10"]] },
      { title: "Lower (strength)", ex: [["Barbell squat", 4, "6"], ["Romanian deadlift", 3, "8"], ["Leg press", 3, "10"], ["Lying leg curl", 3, "10"], ["Standing calf raise", 4, "12"]] },
      "rest",
      { title: "Upper (volume)", ex: [["Incline dumbbell press", 4, "10"], ["One-arm dumbbell row", 4, "10"], ["Dumbbell shoulder press", 3, "12"], ["Cable crossover", 3, "12"], ["Face pull", 3, "15"], ["Hammer curl", 3, "12"]] },
      { title: "Lower (volume)", ex: [["Walking lunge", 3, "12"], ["Hip thrust", 3, "10"], ["Leg extension", 3, "12"], ["Seated leg curl", 3, "12"], ["Seated calf raise", 4, "15"], ["Hanging leg raise", 3, "10"]] },
      "rest",
      "rest",
    ],
    diet: {
      title: "Upper / Lower nutrition",
      content: "Eat about 200-300 kcal above maintenance\nProtein: 1.6-2 g per kg body weight, spread over 4 meals\nBreakfast: oats, eggs, fruit\nLunch: chicken or fish, rice, vegetables\nPost workout: protein shake and a banana\nDinner: lean meat or paneer, roti or potatoes, salad\nDrink 3 litres of water a day\n(Starter plan, adjust to your client.)",
    },
  },
  {
    key: "bro",
    name: "5-day body part split",
    blurb: "Chest, back, shoulders, arms, legs",
    week: [
      { title: "Chest", ex: [["Barbell bench press", 4, "8"], ["Incline dumbbell press", 4, "10"], ["Dumbbell fly", 3, "12"], ["Cable crossover", 3, "12"], ["Chest dip", 3, "10"]] },
      { title: "Back", ex: [["Deadlift", 3, "5"], ["Pull-up", 4, "8"], ["Barbell row", 4, "8"], ["Seated cable row", 3, "10"], ["Straight-arm pulldown", 3, "12"]] },
      { title: "Shoulders", ex: [["Overhead press", 4, "8"], ["Lateral raise", 4, "12-15"], ["Rear delt fly", 3, "15"], ["Upright row", 3, "10"], ["Barbell shrug", 3, "12"]] },
      { title: "Arms", ex: [["Barbell curl", 4, "10"], ["Skull crusher", 4, "10"], ["Hammer curl", 3, "12"], ["Triceps pushdown", 3, "12"], ["Preacher curl", 3, "12"], ["Overhead triceps extension", 3, "12"]] },
      { title: "Legs", ex: [["Barbell squat", 4, "8"], ["Romanian deadlift", 3, "10"], ["Leg press", 3, "12"], ["Leg extension", 3, "12"], ["Lying leg curl", 3, "12"], ["Standing calf raise", 4, "15"]] },
      "rest",
      "rest",
    ],
    diet: {
      title: "Body part split nutrition",
      content: "Eat about 250-350 kcal above maintenance\nProtein: 1.8-2.2 g per kg body weight, spread over 4-5 meals\nBreakfast: oats, eggs, banana\nLunch: chicken or fish, rice, vegetables\nPost workout: protein shake and fruit\nDinner: lean meat or paneer, potatoes or roti, salad\nDrink 3 litres of water a day\n(Starter plan, adjust to your client.)",
    },
  },
  {
    key: "home",
    name: "Home, no equipment",
    blurb: "4 days, bodyweight only",
    week: [
      { title: "Upper body", ex: [["Push-up", 4, "12-15"], ["Bench dip", 3, "12"], ["Superman", 3, "12"], ["Inverted row", 3, "10"], ["Plank", 3, "40 sec"]] },
      { title: "Lower body", ex: [["Bodyweight squat", 4, "20"], ["Bodyweight lunge", 3, "12"], ["Glute bridge", 4, "15"], ["Donkey calf raise", 4, "20"], ["Plank", 3, "40 sec"]] },
      "rest",
      { title: "Core and cardio", ex: [["Jumping jacks", 3, "1 min"], ["Mountain climber", 3, "40 sec"], ["Burpee", 3, "10"], ["Bicycle crunch", 3, "20"], ["Russian twist", 3, "20"]] },
      { title: "Full body", ex: [["Burpee", 3, "10"], ["Push-up", 3, "12"], ["Bodyweight squat", 3, "20"], ["Superman", 3, "12"], ["Mountain climber", 3, "30 sec"]] },
      "rest",
      "rest",
    ],
    diet: {
      title: "Home training nutrition",
      content: "Eat around maintenance calories\nProtein: 1.6 g per kg body weight\nBreakfast: eggs or yogurt, oats, fruit\nLunch: lean protein, rice or roti, vegetables\nDinner: lean protein, vegetables, a small portion of carbs\nDrink 3 litres of water a day\n(Starter plan, adjust to your client.)",
    },
  },
  {
    key: "strength",
    name: "Strength 5x5",
    blurb: "3 days, heavy compound lifts",
    week: [
      { title: "Workout A", ex: [["Barbell squat", 5, "5"], ["Barbell bench press", 5, "5"], ["Barbell row", 5, "5"]] },
      "rest",
      { title: "Workout B", ex: [["Barbell squat", 5, "5"], ["Overhead press", 5, "5"], ["Deadlift", 1, "5"]] },
      "rest",
      { title: "Workout A", ex: [["Barbell squat", 5, "5"], ["Barbell bench press", 5, "5"], ["Barbell row", 5, "5"]] },
      "rest",
      "rest",
    ],
    diet: {
      title: "Strength nutrition",
      content: "Eat about 200-300 kcal above maintenance\nProtein: 1.6-2 g per kg body weight\nEat a full meal 2 hours before training\nPost workout: protein and carbs within 2 hours\nSleep 7-9 hours, strength gains happen during recovery\nDrink 3 litres of water a day\n(Starter plan, adjust to your client.)",
    },
  },
];

const info = (name: string) => LIBRARY.find((x) => x.name === name);

// Turn a program into the body the API expects for each weekday (0 = Monday)
export const programDays = (p: Program) =>
  p.week.map((d, weekday) =>
    d === "rest"
      ? { weekday, title: "Rest day", is_rest: true, exercises: [] }
      : {
          weekday,
          title: d.title,
          is_rest: false,
          exercises: d.ex.map(([name, sets, reps]) => ({ name, muscle: info(name)?.muscle ?? "Other", equipment: info(name)?.equipment ?? "", sets, reps })),
        }
  );
