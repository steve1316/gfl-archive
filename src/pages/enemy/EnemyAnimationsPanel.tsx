import { memo, useMemo, useState } from "react";

// MaterialUI imports
import type { SxProps, Theme } from "@mui/material";

import SpineStage from "../../components/SpineStage";
import { ANIMATION_STAGE_SX, AnimationsCard } from "archive-kit";
import type { AnimationsCardRow } from "archive-kit";
import { enemySpineImageBase, enemySpineUrl } from "../../lib/assets";
import type { SpineRig } from "../../types/spine";

/**
 * The dorm poses, which a captured unit plays in the dormitory and an enemy never plays at all.
 *
 * A doll keeps these in a second rig, so its page can offer Battle and Dorm as two sources. The 58 enemies that Protocol
 * Assimilation makes playable keep them inside the one combat rig instead. Splitting them here gives those enemies the same
 * two-way toggle a doll has, over the same skeleton.
 */
const DORM_ANIMATIONS = new Set(["lying", "pick", "r_move", "r_wait", "sit"]);

/** Props for EnemyAnimationsPanel. */
interface EnemyAnimationsPanelProps {
	/** Enemy id, used to build the rig's URLs. */
	id: number;
	/** The enemy's rig. */
	rig: SpineRig;
	/** Placement of the card in the page's row, such as the top offset that lines it up with the portrait. */
	sx?: SxProps<Theme>;
}

/**
 * One enemy's Animations card, with the doll page's own controls: a Battle/Dorm row when the rig has dorm poses, then archive-kit's animation
 * stage. Both modes play the same skeleton, so the row only changes which animations a tap steps through. The stage mounts once scrolled near.
 *
 * @param props Component props.
 * @returns The card.
 */
export default memo(function EnemyAnimationsPanel({ id, rig, sx }: EnemyAnimationsPanelProps) {
	const [dorm, setDorm] = useState(false);

	const names = useMemo(() => ({ battle: rig.anims.filter((name) => !DORM_ANIMATIONS.has(name)), dorm: rig.anims.filter((name) => DORM_ANIMATIONS.has(name)) }), [rig.anims]);

	const rows = useMemo(() => {
		if (names.dorm.length === 0) {
			return [];
		}
		const modeRow: AnimationsCardRow<"battle" | "dorm"> = {
			ariaLabel: "Animation mode",
			value: dorm ? "dorm" : "battle",
			options: [
				{ value: "battle", label: "Battle" },
				{ value: "dorm", label: "Dorm" }
			],
			onChange: (value) => setDorm(value === "dorm")
		};
		return [modeRow];
	}, [names.dorm.length, dorm]);

	const stage = (
		<SpineStage
			skelUrl={enemySpineUrl(id, rig.skel, "skel")}
			atlasUrl={enemySpineUrl(id, rig.atlas, "atlas")}
			imageBase={enemySpineImageBase(id)}
			anims={dorm ? names.dorm : names.battle}
			label="Enemy chibi animation"
			sx={ANIMATION_STAGE_SX}
		/>
	);

	return <AnimationsCard lazy rows={rows} stage={stage} sx={sx} />;
});
