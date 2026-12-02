export type HapticPattern = 'tap' | 'confirm' | 'spell' | 'damage' | 'fanfare';

export function triggerHaptic(enabled: boolean, pattern: HapticPattern): void {
  if (!enabled || typeof navigator === 'undefined') return;

  try {
    if (typeof navigator.vibrate === 'function') {
      switch (pattern) {
        case 'tap':
          navigator.vibrate(10);
          break;
        case 'confirm':
          navigator.vibrate(18);
          break;
        case 'spell':
          navigator.vibrate([16, 24, 32]);
          break;
        case 'damage':
          navigator.vibrate([38, 25, 45]);
          break;
        case 'fanfare':
          navigator.vibrate([15, 25, 15, 25, 40]);
          break;
      }
    }
  } catch {
    // Ignore unsupported vibration
  }

  try {
    if (typeof navigator.getGamepads === 'function') {
      const pads = navigator.getGamepads();
      for (const pad of pads) {
        const actuator = (
          pad as unknown as {
            vibrationActuator?: {
              playEffect?: (
                type: string,
                params: { duration: number; strongMagnitude: number; weakMagnitude: number }
              ) => Promise<unknown>;
            };
          }
        )?.vibrationActuator;
        if (actuator && typeof actuator.playEffect === 'function') {
          const duration = pattern === 'tap' ? 22 : pattern === 'damage' ? 110 : 60;
          const strong = pattern === 'damage' ? 0.65 : pattern === 'spell' ? 0.45 : 0.15;
          const weak = pattern === 'tap' ? 0.25 : 0.4;
          void actuator.playEffect('dual-rumble', {
            duration,
            strongMagnitude: strong,
            weakMagnitude: weak,
          });
        }
      }
    }
  } catch {
    // Ignore gamepad rumble restrictions
  }
}
