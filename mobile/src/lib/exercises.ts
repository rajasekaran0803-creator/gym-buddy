// Ready-made exercise library: trainers pick from this, or type their own.
export const MUSCLES = [
  "Chest", "Upper back", "Lower back", "Shoulders", "Biceps", "Triceps", "Forearms",
  "Abs", "Quads", "Hamstrings", "Glutes", "Calves", "Cardio",
] as const;

type Lib = { name: string; muscle: string; equipment: string };
const L = (muscle: string, rows: [string, string][]): Lib[] => rows.map(([name, equipment]) => ({ name, muscle, equipment }));

export const LIBRARY: Lib[] = [
  ...L("Chest", [["Barbell bench press", "Barbell"], ["Incline dumbbell press", "Dumbbells"], ["Dumbbell fly", "Dumbbells"], ["Push-up", "Bodyweight"], ["Cable crossover", "Cable"], ["Chest dip", "Dip bars"], ["Machine chest press", "Machine"]]),
  ...L("Upper back", [["Pull-up", "Pull-up bar"], ["Lat pulldown", "Cable"], ["Seated cable row", "Cable"], ["Barbell row", "Barbell"], ["One-arm dumbbell row", "Dumbbells"], ["T-bar row", "Barbell"], ["Face pull", "Cable"], ["Straight-arm pulldown", "Cable"], ["Inverted row", "Bar or table"]]),
  ...L("Lower back", [["Deadlift", "Barbell"], ["Back extension", "Bench"], ["Good morning", "Barbell"], ["Rack pull", "Barbell"], ["Superman", "Bodyweight"]]),
  ...L("Shoulders", [["Overhead press", "Barbell"], ["Dumbbell shoulder press", "Dumbbells"], ["Lateral raise", "Dumbbells"], ["Front raise", "Dumbbells"], ["Rear delt fly", "Dumbbells"], ["Arnold press", "Dumbbells"], ["Upright row", "Barbell"], ["Barbell shrug", "Barbell"]]),
  ...L("Biceps", [["Barbell curl", "Barbell"], ["Dumbbell curl", "Dumbbells"], ["Hammer curl", "Dumbbells"], ["Incline dumbbell curl", "Dumbbells"], ["Preacher curl", "EZ bar"], ["Cable curl", "Cable"]]),
  ...L("Triceps", [["Triceps pushdown", "Cable"], ["Skull crusher", "EZ bar"], ["Overhead triceps extension", "Dumbbells"], ["Close-grip bench press", "Barbell"], ["Bench dip", "Bench"], ["Triceps kickback", "Dumbbells"]]),
  ...L("Forearms", [["Wrist curl", "Barbell"], ["Reverse wrist curl", "Barbell"], ["Reverse curl", "EZ bar"], ["Farmer's carry", "Dumbbells"]]),
  ...L("Abs", [["Plank", "Bodyweight"], ["Crunch", "Bodyweight"], ["Hanging leg raise", "Pull-up bar"], ["Cable crunch", "Cable"], ["Russian twist", "Bodyweight"], ["Ab wheel rollout", "Ab wheel"], ["Bicycle crunch", "Bodyweight"]]),
  ...L("Quads", [["Barbell squat", "Barbell"], ["Leg press", "Machine"], ["Leg extension", "Machine"], ["Walking lunge", "Dumbbells"], ["Bulgarian split squat", "Dumbbells"], ["Front squat", "Barbell"], ["Goblet squat", "Dumbbell"], ["Hack squat", "Machine"], ["Bodyweight squat", "Bodyweight"], ["Bodyweight lunge", "Bodyweight"]]),
  ...L("Hamstrings", [["Romanian deadlift", "Barbell"], ["Lying leg curl", "Machine"], ["Seated leg curl", "Machine"], ["Stiff-leg deadlift", "Barbell"], ["Nordic curl", "Bodyweight"]]),
  ...L("Glutes", [["Hip thrust", "Barbell"], ["Glute bridge", "Bodyweight"], ["Cable kickback", "Cable"], ["Step-up", "Dumbbells"], ["Sumo deadlift", "Barbell"]]),
  ...L("Calves", [["Standing calf raise", "Machine"], ["Seated calf raise", "Machine"], ["Donkey calf raise", "Bodyweight"]]),
  ...L("Cardio", [["Treadmill run", "Treadmill"], ["Rowing machine", "Rower"], ["Cycling", "Bike"], ["Jump rope", "Rope"], ["Burpee", "Bodyweight"], ["Stair climber", "Machine"], ["Mountain climber", "Bodyweight"], ["Jumping jacks", "Bodyweight"]]),
];

export const WEEKDAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

const pad = (n: number) => String(n).padStart(2, "0");
// The member's / trainer's own local calendar date, as YYYY-MM-DD
export const localYmd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Monday of the week that contains `d` (local), as YYYY-MM-DD
export const mondayYmd = (d = new Date()) => {
  const x = new Date(d);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return localYmd(x);
};
export const daysSince = (ymd: string, now = new Date()) => {
  const [y, m, dd] = ymd.split("-").map(Number);
  return Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - new Date(y, m - 1, dd).getTime()) / 86400000);
};
