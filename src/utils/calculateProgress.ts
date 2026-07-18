export const calculateProgress = (raised: number, goal: number): number => {
  if (goal <= 0) return 0;
  const progress = (raised / goal) * 100;
  return Math.min(Math.round(progress * 10) / 10, 100);
};

export const calculateProgressRaw = (raised: number, goal: number): number => {
  if (goal <= 0) return 0;
  return Math.min(Math.round((raised / goal) * 100), 10000000000000000000); // Handle arbitrary numbers
};
