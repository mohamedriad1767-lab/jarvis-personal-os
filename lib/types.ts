export type WorkoutSet = {
  reps: number;
  weight: number;
};

export type WorkoutExercise = {
  name: string;
  sets: WorkoutSet[];
};

export type Workout = {
  id: string;
  date: string;
  name: string;
  exercises: WorkoutExercise[];
};

export type Measurement = {
  id: string;
  date: string;
  weight?: number;
  waist?: number;
  arm?: number;
  chest?: number;
};

export type BdConfig = {
  callsGoal: number;
  meetingsGoal: number;
  dealsWeeklyGoal: number;
};

export type BdDay = {
  date: string;
  calls: number;
  meetings: number;
  deals: number;
};

export type BdState = {
  config: BdConfig;
  current: BdDay;
  history: BdDay[];
};

export type ProspectStage = "scraped" | "contacted" | "meeting" | "signed";
export type Channel = "cold-call" | "cold-email" | "linkedin" | "reseau";

export type Prospect = {
  id: string;
  company: string;
  contact: string;
  channel: Channel;
  notes: string;
  stage: ProspectStage;
  createdAt: string;
};

export type RevenueType = "one-shot" | "recurrent";

export type Revenue = {
  id: string;
  client: string;
  amount: number;
  date: string;
  type: RevenueType;
};

export type AgenceGoals = {
  mrrGoal: number;
  totalGoal: number;
};
