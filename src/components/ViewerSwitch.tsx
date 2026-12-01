import { useCallback, useState } from "react";
import type { MouseEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";

// MaterialUI imports
import { ToggleButton, ToggleButtonGroup } from "@mui/material";

/** Which of an entity's two full-page viewers is showing. */
export type ViewerMode = "art" | "live2d";

/** History state one viewer hands the other when the reader switches between them. */
interface ViewerSwitchState {
	/** True when the first viewer was opened from a pasted link, so closing still opens the entity page rather than going back off the site. */
	fromLink?: boolean;
}

const styles = {
	group: { "& .MuiToggleButton-root": { color: "common.white" } }
};

/**
 * Whether this viewer was opened from a pasted link, directly or by switching from a viewer that was. Captured at mount, since a viewer's own
 * picker replaces the address and would drop both the pasted link's `default` key and the state the switch carried over.
 *
 * @returns True when there is no in-app page to go back to.
 */
export function useOpenedFromLink(): boolean {
	const location = useLocation();
	const [fromLink] = useState(() => location.key === "default" || (location.state as ViewerSwitchState | null)?.fromLink === true);
	return fromLink;
}

/** Props for ViewerSwitch. */
interface ViewerSwitchProps {
	/** The viewer showing now. */
	mode: ViewerMode;
	/** Route of the other viewer on what is showing now, or null when it has nothing to show there. */
	otherTo: string | null;
	/** This viewer's {@link useOpenedFromLink}, carried across so one close leaves the viewers to the entity page whichever was picked. */
	fromLink: boolean;
}

/**
 * Art | Live2D switch in a viewer's header, drawn only when the other viewer has something to show. It replaces the history entry, so Back
 * and close still leave the viewers in one step.
 *
 * @param props Component props.
 * @returns The switch, or nothing when the other viewer has nothing to show.
 */
export function ViewerSwitch({ mode, otherTo, fromLink }: ViewerSwitchProps) {
	const navigate = useNavigate();

	// A click on the selected button passes null, so only a real switch navigates.
	const handleChange = useCallback(
		(_event: MouseEvent<HTMLElement>, value: ViewerMode | null) => {
			if (value !== null && value !== mode && otherTo !== null) {
				void navigate(otherTo, { replace: true, state: { fromLink } satisfies ViewerSwitchState });
			}
		},
		[navigate, mode, otherTo, fromLink]
	);

	if (otherTo === null) {
		return null;
	}

	return (
		<ToggleButtonGroup size="small" exclusive value={mode} onChange={handleChange} sx={styles.group} aria-label="Art or Live2D">
			<ToggleButton value="art">Art</ToggleButton>
			<ToggleButton value="live2d">Live2D</ToggleButton>
		</ToggleButtonGroup>
	);
}
