/**
 * The 8 team slots (docs/ui-revamp-plan.md §6): a colour and a shape each, so
 * a team is never told apart by colour alone. Class strings are written out in
 * full so Tailwind finds them.
 */

export type TeamShapeName = "circle" | "triangle" | "square" | "diamond" | "star" | "hexagon" | "heart" | "bolt";

export type TeamSlot = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface TeamStyle {
  /** Spoken name, for screen readers and the colour legend. */
  colour: string;
  shape: TeamShapeName;
  /** Solid fill with readable text on it. */
  fill: string;
  /** Text in the team colour, on paper. */
  text: string;
  /** A soft background in the team colour (follows light/dark). */
  tint: string;
  /** Border in the team colour. */
  border: string;
  /** CSS colour for the piece's lower edge. */
  edge: string;
}

export const TEAM_SLOTS: readonly TeamSlot[] = [1, 2, 3, 4, 5, 6, 7, 8];

export const TEAM_STYLE: Record<TeamSlot, TeamStyle> = {
  1: { colour: "Coral", shape: "circle", fill: "bg-team-1 text-on-team-1", text: "text-team-1", tint: "bg-team-1/15", border: "border-team-1", edge: "var(--color-team-1-edge)" },
  2: { colour: "Blue", shape: "triangle", fill: "bg-team-2 text-on-team-2", text: "text-team-2", tint: "bg-team-2/15", border: "border-team-2", edge: "var(--color-team-2-edge)" },
  3: { colour: "Sun", shape: "square", fill: "bg-team-3 text-on-team-3", text: "text-team-3-edge", tint: "bg-team-3/20", border: "border-team-3", edge: "var(--color-team-3-edge)" },
  4: { colour: "Green", shape: "diamond", fill: "bg-team-4 text-on-team-4", text: "text-team-4", tint: "bg-team-4/15", border: "border-team-4", edge: "var(--color-team-4-edge)" },
  5: { colour: "Grape", shape: "star", fill: "bg-team-5 text-on-team-5", text: "text-team-5", tint: "bg-team-5/15", border: "border-team-5", edge: "var(--color-team-5-edge)" },
  6: { colour: "Orange", shape: "hexagon", fill: "bg-team-6 text-on-team-6", text: "text-team-6-edge", tint: "bg-team-6/15", border: "border-team-6", edge: "var(--color-team-6-edge)" },
  7: { colour: "Teal", shape: "heart", fill: "bg-team-7 text-on-team-7", text: "text-team-7-edge", tint: "bg-team-7/15", border: "border-team-7", edge: "var(--color-team-7-edge)" },
  8: { colour: "Pink", shape: "bolt", fill: "bg-team-8 text-on-team-8", text: "text-team-8", tint: "bg-team-8/15", border: "border-team-8", edge: "var(--color-team-8-edge)" },
};
