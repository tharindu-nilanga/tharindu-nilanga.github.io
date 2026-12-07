/**
 * The distractor taxonomy. Ten sentences cover the whole bank.
 * `note` (optional, ≤ 8 words) is authored per question for contextual errors.
 */

export const ERROR_KINDS = {
  'sign-flip': 'You had the magnitude right but the sign wrong.',
  'quadrant-miss': 'Right formula, wrong quadrant sign.',
  'double-angle': 'The double-angle identity looks like it slipped.',
  'reciprocal': 'That is the reciprocal — tan and cot got swapped.',
  'factor-two': 'Off by a factor of two.',
  'complement': 'That is the complementary-angle value.',
  'degree-radian': 'Degrees and radians got mixed.',
  'half-angle': 'Looks like a half-angle identity leaked in.',
  'arithmetic': 'Right method, arithmetic slip.',
  unknown: 'Not the value this expression lands on.',
};

export function autopsyText(kind, note) {
  const base = ERROR_KINDS[kind] || ERROR_KINDS.unknown;
  const clean = typeof note === 'string' ? note.trim() : '';
  return clean ? `${base} — ${clean}` : base;
}
