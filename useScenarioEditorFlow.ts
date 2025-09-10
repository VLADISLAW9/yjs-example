import type { OnNodeDrag, OnNodesDelete, Viewport, XYPosition } from '@xyflow/react';
import type { MouseEvent } from 'react';

import { dragAndDrop, state } from '@formkit/drag-and-drop';
import { useThrottleCallback } from '@siberiacancode/reactuse';
import { getRouteApi } from '@tanstack/react-router';
import {
  getConnectedEdges,
  useNodesInitialized,
  useOnSelectionChange,
  useReactFlow
} from '@xyflow/react';
import { isEqual } from 'lodash';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { Scenario, ScenarioNode, Tags } from '@/generated/api';
import type { HotkeyItem } from '@/src/utils/helpers/hotkeys';

import { useGetNodesTagsSuspenseQuery, useGetScenarioSuspenseQuery } from '@/src/utils/api/hooks';
import { useI18n } from '@/src/utils/contexts/i18n';
import { useWorkspace } from '@/src/utils/contexts/workspace';
import { openModalConfirm } from '@/src/utils/helpers';
import { getMultiLayoutHotkeyHandler } from '@/src/utils/helpers/hotkeys';

import type { Node, ScenarioEditorNode } from '../../../-store';
import type { DragEndEvent, DragStartEvent, NodeElement } from '../types';

import { DRAGGABLE_ELEMENT_TYPES, NODE_TYPES } from '../../../-constants';
import { createScenarioNodeResponse, generateUUID } from '../../../-helpers';
import { socketActions } from '../../../-lib/socket';
import {
  SCENARIO_EDITOR_FLOW_NODE_DRAG_HANDLE_CLASS,
  useScenarioEditorCursorsStore,
  useScenarioEditorFlowShallowStore,
  useScenarioNodeContextMenuShallowStore,
  useScenarioNodeDrawerShallowStore
} from '../../../-store';
import { getNodeTemplates } from '../helpers';
import { useScenarioEditorMode } from './useScenarioEditorMode';

const routeApi = getRouteApi('/_auth/scenarios/$scenarioId/editor/$scenarioVersionId/_layout/');

export const useScenarioEditorFlow = () => {
  const i18n = useI18n();
  const reactFlow = useReactFlow();

  const { scenarioId } = routeApi.useParams();

  const nodesInitialized = useNodesInitialized();
  const workspace = useWorkspace();

  const [isInitViewFitted, setIsInitViewFitted] = useState<boolean>(false);

  const scenarioEditorCursorsStore = useScenarioEditorCursorsStore();
  const scenarioEditorFlowShallowStore = useScenarioEditorFlowShallowStore([
    'nodes',
    'edges',
    'cloneSelectedNodes',
    'onNodesChange',
    'onEdgesChange',
    'onEdgesDelete',
    'onConnect',
    'draggableElementGroup',
    'setNodes',
    'setDraggableElementGroup',
    'setEdges',
    'selectNode',
    'sortNodesDagre',
    'selectEdges',
    'nodesTags',
    'setNodesIsValid',
    'setOnFitView'
  ]);

  const scenarioNodeDrawerShallowStore = useScenarioNodeDrawerShallowStore([
    'onOpen',
    'onClose',
    'scenarioNode'
  ]);

  const scenarioNodeContextMenuShallowStore = useScenarioNodeContextMenuShallowStore([
    'setContainerRef',
    'onOpenMultiple',
    'onOpenSingle',
    'onClose'
  ]);

  const groupId = workspace.value!;

  const getScenarioSuspenseQuery = useGetScenarioSuspenseQuery({ groupId, scenarioId });
  const scenario = getScenarioSuspenseQuery.data.data as Scenario;

  const getNodesTagsSuspenseQuery = useGetNodesTagsSuspenseQuery({
    groupId,
    group_ids: String(scenario.group.id)
  });

  const tags = (getNodesTagsSuspenseQuery.data.data as Tags).objects
    .filter((tag) => !scenarioEditorFlowShallowStore.nodesTags.includes(tag.name))
    .map((tag) => tag.name);

  const dragAndDropRef = useRef<HTMLDivElement | null>(null);

  scenarioNodeContextMenuShallowStore.setContainerRef(dragAndDropRef);

  const { mode, isPanActive, setMode } = useScenarioEditorMode(reactFlow);

  const initNewNode = (
    appendedNodeElements: any,
    position: XYPosition,
    is_start: boolean = false
  ): ScenarioEditorNode => {
    const id = generateUUID();

    return {
      id,
      type: NODE_TYPES.SCENARIO_EDITOR_NODE,
      position,
      dragHandle: `.${SCENARIO_EDITOR_FLOW_NODE_DRAG_HANDLE_CLASS}`,
      data: {
        name: i18n.formatMessage({ id: 'newEditorNode.name' }),
        uid: id,
        description: '',
        significant: false,
        is_rate: false,
        is_start,
        activation_limit: 1,
        display_info: { coordinates: position },
        tag: tags[0],
        theme: null,
        ...appendedNodeElements
      }
    };
  };

  const onConnectEnd = (event, connectionState) => {
    if (connectionState.isValid) return;

    const { clientX, clientY } = 'changedTouches' in event ? event.changedTouches[0] : event;
    const position = reactFlow.screenToFlowPosition({ x: clientX, y: clientY });

    if (!connectionState.fromHandle && !connectionState.fromNode) return;

    const currentAppendedElement = {
      responses: [createScenarioNodeResponse(DRAGGABLE_ELEMENT_TYPES.TEXT)],
      actions: [],
      conditions: []
    };

    const newNode = initNewNode(
      currentAppendedElement,
      position,
      connectionState.fromNode.type === NODE_TYPES.START_FLAG_NODE
    );

    const newEdge = {
      id: newNode.id,
      sourceHandle: connectionState.fromHandle.id,
      targetHandle: newNode.id,
      target: newNode.id,
      source: connectionState.fromNode.id
    };

    if (connectionState.fromNode.type === NODE_TYPES.SCENARIO_EDITOR_NODE) {
      const sourceNode = connectionState.fromNode.data;
      const source = [...sourceNode.responses, ...sourceNode.conditions].find(
        (item) => item.id === connectionState.fromHandle.id
      );

      if (source) source.target = newNode.id;
    }

    scenarioEditorFlowShallowStore.setNodes([...scenarioEditorFlowShallowStore.nodes, newNode]);
    scenarioEditorFlowShallowStore.setEdges([...scenarioEditorFlowShallowStore.edges, newEdge]);

    socketActions.addNode({ payload: newNode.data });
  };

  const onNodeDrag: OnNodeDrag = (_, node) => {
    socketActions.moveNode({
      payload: { uid: node.id, display_info: { coordinates: node.position } }
    });
  };

  const onNodesDelete: OnNodesDelete = (deletedNodes) => {
    deletedNodes.forEach((deletedNode) =>
      socketActions.removeNode({ payload: { uid: deletedNode.id } })
    );
  };

  const onMouseMove = useThrottleCallback((event: MouseEvent) => {
    const cursorPosition = reactFlow.screenToFlowPosition({
      x: event.clientX,
      y: event.clientY
    });

    socketActions.moveCursor({ payload: cursorPosition });
  }, 200);

  const onViewportChange = (viewport: Viewport) => {
    const updatedCursors = scenarioEditorCursorsStore.cursors.map((cursor) => {
      const flowX = (cursor.x - viewport.x) / viewport.zoom;
      const flowY = (cursor.y - viewport.y) / viewport.zoom;

      return {
        ...cursor,
        x: viewport.x + flowX * viewport.zoom,
        y: viewport.y + flowY * viewport.zoom
      };
    });

    scenarioEditorCursorsStore.setCursors(updatedCursors);
  };

  const onNodesChange = (changes) => {
    const hasChangedPositions = changes.some((change) => change.type === 'position');
    const dimensionsChanges = changes.filter((change) => change.type === 'dimensions');

    const nodes = scenarioEditorFlowShallowStore.nodes;
    const drawerNode = scenarioNodeDrawerShallowStore.scenarioNode;

    const nodesIds = nodes.map((node) => node.id);
    const newNodeIds = dimensionsChanges.map((dimensionsChange) => dimensionsChange.id);

    if (newNodeIds.length && !isEqual(newNodeIds, nodesIds)) {
      const newNodes = nodes.filter((node) => newNodeIds.includes(node.id)) as ScenarioEditorNode[];
      newNodes.forEach((newNode) => socketActions.addNode({ payload: newNode.data }));
    }

    if (drawerNode && hasChangedPositions) scenarioNodeDrawerShallowStore.onClose();

    scenarioEditorFlowShallowStore.onNodesChange(changes);
  };

  const onBeforeDelete = ({ nodes }) =>
    new Promise<boolean>((resolve) => {
      if (!nodes.length) return resolve(true);

      openModalConfirm({
        title: i18n.formatMessage(
          {
            id: 'modal.deleteScenarioNodes.title'
          },
          { nodesCount: nodes.length }
        ),
        body: i18n.formatMessage(
          {
            id: 'modal.deleteScenarioNodes.body'
          },
          { nodesCount: nodes.length }
        ),
        danger: true,
        onConfirm: () => resolve(true),
        onClose: () => resolve(false),
        onCancel: () => resolve(false)
      });
    });

  const onNodeContextMenu = useCallback(
    (event: React.MouseEvent, node: Node) =>
      scenarioNodeContextMenuShallowStore.onOpenSingle(event, node),
    [scenarioNodeContextMenuShallowStore.onOpenSingle]
  );

  const onSelectionContextMenu = useCallback(
    (event: React.MouseEvent, nodes: Node[]) =>
      scenarioNodeContextMenuShallowStore.onOpenMultiple(event, nodes),
    [scenarioNodeContextMenuShallowStore.onOpenMultiple]
  );

  const onPaneClick = useCallback(
    (event: React.MouseEvent) => {
      event.preventDefault();

      scenarioNodeContextMenuShallowStore.onClose();
    },
    [scenarioNodeContextMenuShallowStore.onClose]
  );

  const hotkeyHandler: HotkeyItem[] = [
    ['mod+d', scenarioEditorFlowShallowStore.cloneSelectedNodes]
  ];

  state.on('dragStarted', (({ currentParent }: DragStartEvent) => {
    const group = currentParent.data?.config?.group;
    if (group) scenarioEditorFlowShallowStore.setDraggableElementGroup(group);
  }) as (data: unknown) => void);

  state.on('dragEnded', (({
    currentParent,
    coordinates,
    draggedNode
  }: DragEndEvent<NodeElement>) => {
    const draggedElementValue = draggedNode.data.value;
    const draggableElementGroup = scenarioEditorFlowShallowStore.draggableElementGroup;

    if (!draggableElementGroup || !draggedElementValue) return;

    if (!currentParent.el.dataset.isCanvas)
      return scenarioEditorFlowShallowStore.setDraggableElementGroup(undefined);

    const viewport = reactFlow.getViewport();

    const nodeCardWidth = 200;
    const nodeCardHeight = 140;

    const position = reactFlow.screenToFlowPosition({
      x: coordinates.x - (nodeCardWidth / 2) * viewport.zoom,
      y: coordinates.y - (nodeCardHeight / 2) * viewport.zoom
    });

    const currentAppendedElement = getNodeTemplates(draggedElementValue, draggableElementGroup);
    const newNode = initNewNode(currentAppendedElement, position);

    scenarioEditorFlowShallowStore.setNodes([...scenarioEditorFlowShallowStore.nodes, newNode]);
    scenarioEditorFlowShallowStore.setDraggableElementGroup(undefined);
  }) as (data: unknown) => void);

  useOnSelectionChange({
    onChange: async ({ nodes, edges }) => {
      if (!edges.length) {
        const connectedEdges = getConnectedEdges(nodes, scenarioEditorFlowShallowStore.edges);

        scenarioEditorFlowShallowStore.selectEdges(connectedEdges.map((edge) => edge.id));
      }

      scenarioEditorFlowShallowStore.setNodesIsValid(
        nodes.map((node) => node.id),
        true
      );

      if (!scenarioNodeDrawerShallowStore.scenarioNode || nodes.length > 1)
        return scenarioNodeDrawerShallowStore.onClose();

      const selectedNode = nodes[0];

      if (selectedNode?.id && scenarioNodeDrawerShallowStore.scenarioNode.uid !== selectedNode.id) {
        const success = await scenarioNodeDrawerShallowStore.onOpen(
          selectedNode.data as ScenarioNode,
          { name: 'main' }
        );

        if (success) return;

        scenarioEditorFlowShallowStore.selectNode(scenarioNodeDrawerShallowStore.scenarioNode.uid);
      }
    }
  });

  useEffect(() => {
    if (!dragAndDropRef.current) return;

    dragAndDrop({
      getValues: () => scenarioEditorFlowShallowStore.nodes,
      parent: dragAndDropRef.current,
      setValues: () => {},
      config: {
        group: scenarioEditorFlowShallowStore.draggableElementGroup,
        sortable: false,
        disabled: true,
        nativeDrag: false
      }
    });
  }, [scenarioEditorFlowShallowStore.draggableElementGroup]);

  useEffect(() => {
    if (
      nodesInitialized &&
      scenarioEditorFlowShallowStore.nodes.every((node) => {
        const isStartNode = node.type === NODE_TYPES.START_FLAG_NODE;
        const isZeroPosition = node.position.x === 0 && node.position.y === 0;

        return isStartNode || isZeroPosition;
      })
    )
      scenarioEditorFlowShallowStore.sortNodesDagre('TB');

    if (!isInitViewFitted) {
      window.requestAnimationFrame(() => reactFlow.fitView());
      setIsInitViewFitted(true);
    }
  }, [nodesInitialized]);

  useEffect(
    () => scenarioEditorFlowShallowStore.setOnFitView(reactFlow.fitView),
    [reactFlow.fitView]
  );

  return {
    state: {
      cursors: scenarioEditorCursorsStore.cursors,
      edges: scenarioEditorFlowShallowStore.edges,
      nodes: scenarioEditorFlowShallowStore.nodes,
      dragAndDropRef,
      mode,
      panOnDragEnabled: isPanActive || mode === 'pan',
      selectionOnDragEnabled: mode === 'selection'
    },
    functions: {
      reactFlow: {
        onMouseMove,
        onViewportChange,
        onNodeDrag,
        onNodesDelete,
        onConnectEnd,
        onConnect: scenarioEditorFlowShallowStore.onConnect,
        onEdgesChange: scenarioEditorFlowShallowStore.onEdgesChange,
        onEdgesDelete: scenarioEditorFlowShallowStore.onEdgesDelete,
        onNodesChange,
        onNodeContextMenu,
        onSelectionContextMenu,
        onPaneClick,
        onBeforeDelete,
        onKeyDown: getMultiLayoutHotkeyHandler(hotkeyHandler),
        onContextMenu: (event: React.MouseEvent) => event.preventDefault()
      },
      setCursors: scenarioEditorCursorsStore.setCursors,
      setMode
    }
  };
};
