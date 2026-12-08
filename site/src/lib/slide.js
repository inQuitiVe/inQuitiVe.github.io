// How the picture moves aside when a card opens or closes. It starts from rest and ends at rest (a smoothstep), and
// takes long enough that the whole scene never lurches: an ease that starts at full speed reads as a jolt, because
// it begins the very moment the walker stops.
export const SLIDE = 0.7; // seconds
export const slideAt = u => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };
