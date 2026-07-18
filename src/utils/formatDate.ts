export const formatDate = (timestampSeconds: number): string => {
  return new Date(timestampSeconds * 1000).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

export const getDaysLeft = (deadlineSeconds: number): number => {
  const diffTime = deadlineSeconds * 1000 - Date.now();
  if (diffTime <= 0) return 0;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

export const isExpired = (deadlineSeconds: number): boolean => {
  return deadlineSeconds * 1000 < Date.now();
};
