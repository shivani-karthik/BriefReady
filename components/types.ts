// Props shared by the panels. Both members review changes.
import type { Derived } from "../lib/brief/buildBrief";
import type { Action, State } from "../lib/state";

export type PanelProps = { state: State; derived: Derived; dispatch: (action: Action) => void };