export const validateCampaignInput = (
  title: string,
  description: string,
  category: string,
  goalStr: string,
  deadlineStr: string,
  imageUrl: string
): string | null => {
  if (!title.trim()) return "Title is required";
  if (title.length < 5) return "Title must be at least 5 characters long";
  if (title.length > 50) return "Title cannot exceed 50 characters";

  if (!description.trim()) return "Description is required";
  if (description.length < 20) return "Description must be at least 20 characters long";
  if (description.length > 500) return "Description cannot exceed 500 characters";

  if (!category) return "Category is required";

  const goal = parseFloat(goalStr);
  if (isNaN(goal) || goal <= 0) return "Goal must be a positive number greater than 0 XLM";

  if (!deadlineStr) return "Deadline date is required";
  const deadlineDate = new Date(deadlineStr);
  if (isNaN(deadlineDate.getTime())) return "Invalid deadline date";
  if (deadlineDate.getTime() <= Date.now() + 60000) {
    return "Deadline must be in the future";
  }

  if (imageUrl) {
    try {
      new URL(imageUrl);
    } catch (_) {
      return "Image URL must be a valid URL starting with http/https";
    }
  }

  return null;
};
