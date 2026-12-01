import { useMemo, useState } from "react";

import Live2dStage from "../../components/Live2dStage";
import SpineStage from "../../components/SpineStage";
import { ANIMATION_STAGE_SX, AnimationsCard } from "archive-kit";
import type { AnimationsCardRow } from "archive-kit";
import { hocLive2dModelUrl, hocSpineImageBase, hocSpineUrl } from "../../lib/assets";
import { hasHocLive2d } from "../../lib/processData";
import { useHocLive2dMotions } from "../../lib/useLive2dMotions";
import type { HocSpineEntry } from "../../types/spine";

/** The card's height from md up, which keeps the stage about as tall as the doll page's (340px) with nothing beside it to stretch it. */
const CARD_SX = { minHeight: { md: 490 } };

/** Props for HocAnimationsPanel. */
interface HocAnimationsPanelProps {
	/** The HOC's id, used to build the Spine and Live2D asset URLs. */
	hocId: number;
	/** The HOC's published rigs: the combat rig and its crew. */
	entry: HocSpineEntry;
}

/**
 * A HOC's Animations card: a row of the battle rig, each crew rig and, when the manifest lists one, the HOC's Live2D model, then archive-kit's
 * animation stage. A tap steps to the next animation or motion, as on the T-Doll page. The stage mounts once scrolled near.
 *
 * @param props Component props.
 * @returns The card.
 */
export default function HocAnimationsPanel({ hocId, entry }: HocAnimationsPanelProps) {
	const rigs = useMemo(() => [entry.combat, ...entry.crew], [entry]);
	const [rigIndex, setRigIndex] = useState(0);
	// Whether the Live2D option is selected, instead of one of the Spine rigs. Kept separate from `rigIndex` so leaving
	// Live2D and coming back returns to the same rig.
	const [live2dActive, setLive2dActive] = useState(false);

	const rig = rigs[rigIndex] ?? entry.combat;
	const hasLive2d = hasHocLive2d(hocId);
	// Gated on Live2D being selected, as on the doll page, since the motions are their own network request.
	const motions = useHocLive2dMotions(hasLive2d && live2dActive ? hocId : undefined);

	const rows = useMemo(() => {
		const rigRow: AnimationsCardRow<number | "live2d"> = {
			ariaLabel: "Rig",
			value: live2dActive ? "live2d" : rigIndex,
			options: [...rigs.map((_rig, index) => ({ value: index, label: index === 0 ? "Battle" : `Crew ${index}` })), ...(hasLive2d ? [{ value: "live2d" as const, label: "Live2D" }] : [])],
			onChange: (value) => {
				setLive2dActive(value === "live2d");
				if (value !== "live2d") {
					setRigIndex(value);
				}
			}
		};
		return [rigRow];
	}, [rigs, rigIndex, live2dActive, hasLive2d]);

	const stage = live2dActive ? (
		<Live2dStage modelUrl={hocLive2dModelUrl(hocId)} motions={motions} label="HOC Live2D model" sx={ANIMATION_STAGE_SX} />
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

	// The card spans a whole row with nothing beside it to give it a height, so it holds one that keeps the stage about 340px tall.
	return <AnimationsCard lazy rows={rows} stage={stage} sx={CARD_SX} />;
}
