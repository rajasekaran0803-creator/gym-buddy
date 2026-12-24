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
