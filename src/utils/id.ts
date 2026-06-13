export function genId(prefix = ''): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 10);
  return prefix ? `${prefix}_${timestamp}${random}` : `${timestamp}${random}`;
}

export function genOpId(counter: number): string {
  return `op_${counter.toString().padStart(8, '0')}_${Math.random().toString(36).slice(2, 6)}`;
}
