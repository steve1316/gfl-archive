import { ArtLive2dSwitch } from "../../components/ArtLive2dSwitch";
import { hasHocArt, hasHocLive2d } from "../../lib/processData";

/** Props for HocViewerSwitch. */
interface HocViewerSwitchProps {
	/** The HOC whose viewers to switch between. */
	hocId: number;
	/** The viewer showing now. */
	mode: "art" | "live2d";
}

/**
 * Art | Live2D switch in a HOC viewer's header, drawn only when the HOC has both its full art and a Live2D model.
 *
 * @param props Component props.
 * @returns The switch, or nothing when the HOC lacks either.
 */
export function HocViewerSwitch({ hocId, mode }: HocViewerSwitchProps) {
	const otherHosted = mode === "art" ? hasHocLive2d(hocId) : hasHocArt(hocId, "full");
	const otherTo = otherHosted ? `/hoc/${hocId}/${mode === "art" ? "live2d" : "art"}` : null;
	return <ArtLive2dSwitch mode={mode} otherTo={otherTo} />;
}
