import type { ComponentType } from "react";

/** The host console's game area. The shell has already checked the room is the caller's. */
export interface HostScreenProps {
  room: string;
}

/** The TV board's game area. The shell owns the toolbar, so sound on/off comes in. */
export interface DisplayScreenProps {
  room: string;
  soundOn: boolean;
}

/** A guest's phone for one game, from the room code onwards. */
export interface PlayerScreenProps {
  code: string;
}

/**
 * The three screens a game draws inside the platform's shells. Each is loaded
 * on demand, so a room only downloads the game it is running.
 */
export interface GameScreens {
  Host: ComponentType<HostScreenProps>;
  Display: ComponentType<DisplayScreenProps>;
  Player: ComponentType<PlayerScreenProps>;
}
