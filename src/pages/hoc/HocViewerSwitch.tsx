import { useCallback } from "react";
import { useNavigate } from "react-router-dom";

import { useCloseOnEscape } from "archive-kit";
import { useOpenedFromLink, ViewerSwitch } from "../../components/ViewerSwitch";
import type { ViewerMode } from "../../components/ViewerSwitch";
import { hasHocArt, hasHocLive2d } from "../../lib/processData";

/**
 * Close handling for a full-page HOC viewer. Opened from the HOC page, closing goes back to it. Opened from a pasted link there is nothing to go
 * back to, so the HOC page opens instead. Escape closes too.
 *
 * @param id The HOC id from the route.
 * @returns The close handler.
 */
export function useHocViewerClose(id: string | undefined): () => void {
	const navigate = useNavigate();
	const fromLink = useOpenedFromLink();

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
	mode: ViewerMode;
}

/**
 * Art | Live2D switch in a HOC viewer's header, drawn only when the HOC has both its full art and a Live2D model.
 *
 * @param props Component props.
 * @returns The switch, or nothing when the HOC lacks either.
 */
export function HocViewerSwitch({ hocId, mode }: HocViewerSwitchProps) {
	const fromLink = useOpenedFromLink();
	const otherHosted = mode === "art" ? hasHocLive2d(hocId) : hasHocArt(hocId, "full");
	const otherTo = otherHosted ? `/hoc/${hocId}/${mode === "art" ? "live2d" : "art"}` : null;
	return <ViewerSwitch mode={mode} otherTo={otherTo} fromLink={fromLink} />;
}
