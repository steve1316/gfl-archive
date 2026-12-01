import { useMemo } from "react";

import { ViewerSwitch } from "archive-kit";
import type { ViewerSwitchView } from "archive-kit";

/** Props for ArtLive2dSwitch. */
interface ArtLive2dSwitchProps {
	/** The viewer showing now. */
	mode: "art" | "live2d";
	/** Route of the other viewer on what is showing now, or null when it has nothing to show there. */
	otherTo: string | null;
}

/**
 * Art | Live2D switch in a viewer's header, drawn only when the other viewer has something to show.
 *
 * @param props Component props.
 * @returns The switch, or nothing when the other viewer has nothing to show.
 */
export function ArtLive2dSwitch({ mode, otherTo }: ArtLive2dSwitchProps) {
	const views = useMemo<ViewerSwitchView[]>(
		() => [
			{ value: "art", label: "Art", to: mode === "live2d" ? otherTo : null },
			{ value: "live2d", label: "Live2D", to: mode === "art" ? otherTo : null }
		],
		[mode, otherTo]
	);
	return <ViewerSwitch views={views} value={mode} ariaLabel="Art or Live2D" />;
}
