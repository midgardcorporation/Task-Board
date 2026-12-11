import React, { useEffect, useMemo } from "react";
import { Background, Controls, ReactFlow, useNodesState, type EdgeMouseHandler, type Node } from "@xyflow/react";
import type { Component } from "obsidian";
import type TaskBoard from "../../../../main.js";
import { getAllUIVisibleTaskProperties, mapViewNodeMapOrientation, viewTypeNames } from "../../../interfaces/Enums.js";
import type { taskItem } from "../../../interfaces/TaskItem.js";
import { t } from "../../../utils/lang/helper.js";
import TaskCardParent from "../../components/task_card/TaskCardParent.js";
import { makeDependencyEdge, showDependencyEdgeMenu, taskDependencyId } from "./DependencyEdges.js";
import ResizableNodeSelected from "./ResizableNodeSelected.js";

const nodeTypes = { ResizableNodeSelected };

interface Props {
	plugin: TaskBoard;
	parentComponent: Component;
	task: taskItem;
	blockedBy: taskItem[];
	blocking: taskItem[];
	onRemoveBlockedBy: (id: string) => void;
	onRemoveBlocking: (id: string) => Promise<void>;
}

export function TaskDependencyMap({ plugin, parentComponent, task, blockedBy, blocking, onRemoveBlockedBy, onRemoveBlocking }: Props) {
	const currentId = taskDependencyId(task);
	const horizontal = plugin.settings.data.mapView.mapOrientation === mapViewNodeMapOrientation.horizontal;
	const graph = useMemo(() => {
		const nodes = new Map<string, Node>();
		const properties = getAllUIVisibleTaskProperties(plugin.settings.data.taskProperties);
		const width = Number.parseFloat(plugin.settings.data.columnWidth) || 300;
		const addNode = (item: taskItem, column: number, row: number) => {
			const id = taskDependencyId(item);
			if (nodes.has(id)) return;
			nodes.set(id, {
				id,
				type: "ResizableNodeSelected",
				position: horizontal
					? { x: column * (width + 100), y: row * 200 }
					: { x: row * (width + 48), y: column * 240 },
				width,
				deletable: false,
				data: {
					label: <TaskCardParent
						dataAttributeIndex={row} plugin={plugin} parentComponent={parentComponent} task={item}
						activeBoardID="" activeViewIndex={0} activeViewType={viewTypeNames.map}
						propertiesVisibleInUI={properties}
					/>,
				},
			});
		};
		addNode(task, 0, 0);
		const edges = new Map<string, ReturnType<typeof makeDependencyEdge>>();
		blockedBy.forEach((item, index) => {
			const id = taskDependencyId(item);
			if (id === currentId) return;
			addNode(item, -1, index - (blockedBy.length - 1) / 2);
			const edge = makeDependencyEdge(plugin, item, id, currentId);
			edges.set(edge.id, edge);
		});
		blocking.forEach((item, index) => {
			const id = taskDependencyId(item);
			if (id === currentId) return;
			addNode(item, 1, index - (blocking.length - 1) / 2);
			const edge = makeDependencyEdge(plugin, task, currentId, id);
			edges.set(edge.id, edge);
		});
		return { nodes: [...nodes.values()], edges: [...edges.values()] };
	}, [plugin, parentComponent, task, currentId, blockedBy, blocking, horizontal]);
	const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);

	useEffect(() => {
		setNodes(previous => {
			const byId = new Map(previous.map(node => [node.id, node]));
			return graph.nodes.map(node => {
				const existing = byId.get(node.id);
				return existing ? { ...existing, data: node.data } : node;
			});
		});
	}, [graph.nodes, setNodes]);

	const handleEdgeClick: EdgeMouseHandler = (event, edge) => showDependencyEdgeMenu(event, () => {
		if (edge.target === currentId) onRemoveBlockedBy(edge.source);
		else void onRemoveBlocking(edge.target);
	});

	return (
		<div className="taskBoardMapViewContainer tb-task-dependency-map" role="region" aria-label={t("dependency-map")}>
			<ReactFlow nodes={nodes} edges={graph.edges} nodeTypes={nodeTypes} onNodesChange={onNodesChange}
				onEdgeClick={handleEdgeClick} onEdgeContextMenu={handleEdgeClick}
				nodesConnectable={false} deleteKeyCode={null} fitView proOptions={{ hideAttribution: true }}>
				<Background />
				<Controls showInteractive={false} />
			</ReactFlow>
		</div>
	);
}
