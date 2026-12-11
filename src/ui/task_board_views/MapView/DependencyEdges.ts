import { MarkerType, type Edge } from "@xyflow/react";
import { Menu } from "obsidian";
import type { MouseEvent } from "react";
import type TaskBoard from "../../../../main.js";
import { mapViewArrowDirection } from "../../../interfaces/Enums.js";
import type { taskItem } from "../../../interfaces/TaskItem.js";
import { isTaskCompleted } from "../../../utils/CheckBoxUtils.js";
import { t } from "../../../utils/lang/helper.js";
import { isTaskNotePresentInTags } from "../../../utils/task_note/TaskNoteUtils.js";

export function taskDependencyId(task: taskItem) {
	return task.legacyId || String(task.id ?? "");
}

export function makeDependencyEdge(plugin: TaskBoard, blocker: taskItem, source: string, target: string): Edge {
	const settings = plugin.settings.data;
	const map = settings.mapView;
	const isNote = isTaskNotePresentInTags(settings.taskNoteIdentifierTag, blocker.tags ?? []);
	const completed = isTaskCompleted(isNote ? blocker.status : blocker.title, isNote, plugin.settings);
	return {
		id: `${encodeURIComponent(source)}:${encodeURIComponent(target)}`,
		source,
		target,
		type: map.edgeType,
		animated: !completed && map.animatedEdges,
		style: { opacity: completed ? "50%" : "100%" },
		markerStart: map.arrowDirection !== mapViewArrowDirection.childToParent ? { type: MarkerType.ArrowClosed } : undefined,
		markerEnd: map.arrowDirection !== mapViewArrowDirection.parentToChild ? { type: MarkerType.ArrowClosed } : undefined,
	};
}

export function showDependencyEdgeMenu(event: MouseEvent, onDelete: () => void) {
	event.preventDefault();
	const menu = new Menu();
	menu.addItem(item => item.setTitle(t("delete-dependency")).setIcon("trash").onClick(onDelete));
	menu.addItem(item => item.setTitle(t("toggle-animation")).setIcon("sparkles").setDisabled(true));
	menu.addItem(item => item.setTitle(t("change-color")).setIcon("palette").setDisabled(true));
	menu.showAtMouseEvent(event.nativeEvent);
}
