export const stroopsToXlm = (stroops: bigint | number | string): number => {
  const s = BigInt(stroops.toString());
  return Number(s) / 10_000_000;
};

export const xlmToStroops = (xlm: number | string): bigint => {
  const x = parseFloat(xlm.toString());
  return BigInt(Math.round(x * 10_000_000));
};

export const formatXlm = (amount: number): string => {
  return amount.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 7,
  }) + " XLM";
};
