import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

// MaterialUI imports
import { Fab } from "@mui/material";

// MaterialUI icon imports
import ZoomOutMapIcon from "@mui/icons-material/ZoomOutMap";

import Live2dStage from "../../components/Live2dStage";
import SpineStage from "../../components/SpineStage";
import { ANIMATION_STAGE_SX, AnimationsCard, FAB_EXPAND_SX } from "archive-kit";
import type { AnimationsCardRow } from "archive-kit";
import { hocLive2dModelUrl, hocSpineImageBase, hocSpineUrl } from "../../lib/assets";
import { hasHocLive2d } from "../../lib/processData";
import { useHocLive2dMotions } from "../../lib/useLive2dMotions";
import type { HocSpineEntry } from "../../types/spine";

/** The card's height from md up. It sits at the top of the column beside the hero rather than stretching to it, so it holds its own height. */
const CARD_SX = { minHeight: { md: 490 } };

/** Props for HocAnimationsPanel. */
interface HocAnimationsPanelProps {
	/** The HOC's id, used to build the Spine and Live2D asset URLs. */
	hocId: number;
	/** The HOC's published rigs: the combat rig and its crew. Undefined while the rig index loads, which draws the empty card at full height. */
	entry: HocSpineEntry | undefined;
}

/**
 * A HOC's Animations card: a row of the battle rig, each crew rig and, when the manifest lists one, the HOC's Live2D model, then archive-kit's
 * animation stage. A tap steps to the next animation or motion, as on the T-Doll page. The stage mounts once scrolled near. While the rigs
 * load it is the same card with an empty stage, so the page holds the column and the card is not remounted when they arrive.
 *
 * @param props Component props.
 * @returns The card.
 */
export default function HocAnimationsPanel({ hocId, entry }: HocAnimationsPanelProps) {
	const rigs = useMemo(() => (entry ? [entry.combat, ...entry.crew] : []), [entry]);
	// The selected rig's index, or `live2d` for the HOC's Live2D model.
	const [selection, setSelection] = useState<number | "live2d">(0);
	const live2dActive = selection === "live2d";
	const hasLive2d = hasHocLive2d(hocId);
	// Gated on Live2D being selected, as on the doll page, since the motions are their own network request.
	const motions = useHocLive2dMotions(hasLive2d && live2dActive ? hocId : undefined);
	// Opens the full-page viewer, as on the doll card. Memoised, so the Live2D stage's memo holds across this card's own re-renders.
	const live2dOverlay = useMemo(
		() => (
			<Fab color="primary" component={Link} to={`/hoc/${hocId}/live2d`} sx={FAB_EXPAND_SX} aria-label="view full-page Live2D model">
				<ZoomOutMapIcon />
			</Fab>
		),
		[hocId]
	);

	if (entry === undefined) {
		return <AnimationsCard sx={CARD_SX} />;
	}
	const rig = (typeof selection === "number" ? rigs[selection] : undefined) ?? entry.combat;

	const rigRow: AnimationsCardRow<number | "live2d"> = {
		ariaLabel: "Rig",
		value: selection,
		options: [...rigs.map((_rig, index) => ({ value: index, label: index === 0 ? "Battle" : `Crew ${index}` })), ...(hasLive2d ? [{ value: "live2d" as const, label: "Live2D" }] : [])],
		onChange: setSelection
	};

	const stage = live2dActive ? (
		<Live2dStage modelUrl={hocLive2dModelUrl(hocId)} motions={motions} label="HOC Live2D model" overlay={live2dOverlay} resetCorner="left" sx={ANIMATION_STAGE_SX} />
	) : (
		<SpineStage
			skelUrl={hocSpineUrl(hocId, rig.skel, "skel")}
			atlasUrl={hocSpineUrl(hocId, rig.atlas, "atlas")}
			imageBase={hocSpineImageBase(hocId)}
			anims={rig.anims}
			label="HOC chibi animation"
			sx={ANIMATION_STAGE_SX}
		/>
	);

	return <AnimationsCard lazy rows={[rigRow]} stage={stage} sx={CARD_SX} />;
}
