import { useCallback, useState } from "react";
import type { MouseEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { Location } from "react-router-dom";

// MaterialUI imports
import { ToggleButton, ToggleButtonGroup } from "@mui/material";

import { useCloseOnEscape } from "archive-kit";
import { hasHocArt, hasHocLive2d } from "../../lib/processData";

/** Which of the two full-page HOC viewers is showing. */
export type HocViewerMode = "art" | "live2d";

/** History state one HOC viewer hands the other when the reader switches between them. */
interface HocViewerState {
	/** True when the first viewer was opened from a pasted link, so closing still opens the HOC page rather than going back off the site. */
	fromLink?: boolean;
}

const styles = {
	group: { "& .MuiToggleButton-root": { color: "common.white" } }
};

/**
 * Whether this viewer was opened from a pasted link, directly or by switching from a viewer that was.
 *
 * @param location The viewer's location.
 * @returns True when there is no in-app page to go back to.
 */
function isFromLink(location: Location): boolean {
	return location.key === "default" || (location.state as HocViewerState | null)?.fromLink === true;
}

/**
 * Close handling for a full-page HOC viewer. Opened from the HOC page, closing goes back to it. Opened from a pasted link there is nothing to go
 * back to, so the HOC page opens instead. Escape closes too.
 *
 * @param id The HOC id from the route.
 * @returns The close handler.
 */
export function useHocViewerClose(id: string | undefined): () => void {
	const navigate = useNavigate();
	const location = useLocation();

	// Captured at open, so a pasted link's `default` key is read before anything else changes the location.
	const [fromLink] = useState(() => isFromLink(location));

	const close = useCallback(() => {
		if (!fromLink) {
			void navigate(-1);
			return;
		}
		void navigate(`/hoc/${id ?? ""}`, { replace: true });
	}, [navigate, id, fromLink]);

	useCloseOnEscape(close);

	return close;
}

/** Props for HocViewerSwitch. */
interface HocViewerSwitchProps {
	/** The HOC whose viewers to switch between. */
	hocId: number;
	/** The viewer showing now. */
	mode: HocViewerMode;
}

/**
 * Art | Live2D switch in a HOC viewer's header, drawn only when the HOC has both. It replaces the history entry and carries the pasted-link
 * flag across, so one close leaves the viewers to the HOC page whichever was picked.
 *
 * @param props Component props.
 * @returns The switch, or nothing when the HOC lacks its full art or its Live2D model.
 */
export function HocViewerSwitch({ hocId, mode }: HocViewerSwitchProps) {
	const navigate = useNavigate();
	const location = useLocation();
	const fromLink = isFromLink(location);

	// A click on the selected button passes null, so only a real switch navigates.
	const handleChange = useCallback(
		(_event: MouseEvent<HTMLElement>, value: HocViewerMode | null) => {
			if (value !== null) {
				void navigate(`/hoc/${hocId}/${value}`, { replace: true, state: { fromLink } satisfies HocViewerState });
			}
		},
		[navigate, hocId, fromLink]
	);

	if (!hasHocArt(hocId, "full") || !hasHocLive2d(hocId)) {
		return null;
	}

	return (
		<ToggleButtonGroup size="small" exclusive value={mode} onChange={handleChange} sx={styles.group} aria-label="Art or Live2D">
			<ToggleButton value="art">Art</ToggleButton>
			<ToggleButton value="live2d">Live2D</ToggleButton>
		</ToggleButtonGroup>
	);
}
