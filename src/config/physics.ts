// World units: the flying area is always FLY_H units tall; width follows the screen aspect ratio.
// Physics is in world units per second, so it feels the same on every screen size.

export const FLY_H = 1000;
export const GROUND_H = 70;
export const WORLD_H = FLY_H + GROUND_H;

/** Gentle gravity (units/s²). */
export const GRAVITY = 1500;
/** Upward velocity set on every flap (units/s). */
export const FLAP_VELOCITY = -600;
/** Max falling speed (units/s). */
export const MAX_FALL_SPEED = 650;

/** Avatar sprite size (units) and the smaller hitbox. */
export const AVATAR_SIZE = 96;
export const HITBOX_H = 66;
export const HITBOX_W = 66;

/** Horizontal avatar position as a fraction of world width (with a minimum in units). */
export const AVATAR_X_FRACTION = 0.28;
export const AVATAR_X_MIN = 110;

/** Gate column width (units). */
export const GATE_W = 160;

/** Share of the hitbox height that must be inside one lane to choose it. */
export const LANE_THRESHOLD = 0.6;

export const LIVES = 3;
export const RESPAWN_INVULN_MS = 1500;
export const GAME_OVER_DELAY_MS = 1300;
export const COUNTDOWN_STEP_MS = 900;
export const RESUME_COUNTDOWN_STEP_MS = 550;
