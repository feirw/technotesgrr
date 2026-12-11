import type {
  BinaryTreeState,
  GeneralTreeState,
  GraphState,
  LinkedListState,
  StructureKind,
  StructureState,
} from '../types';
import { createId } from './ids';

export function emptyGeneralTree(): GeneralTreeState {
  return { rootId: null, nodes: {} };
}

export function emptyBinaryTree(): BinaryTreeState {
  return { rootId: null, nodes: {} };
}

export function emptyLinkedList(): LinkedListState {
  return { headId: null, nodes: {} };
}

export function emptyGraph(): GraphState {
  return { vertices: {}, edges: [] };
}

function sampleBinaryShape(kind: 'binary-tree' | 'bst'): StructureState {
  const root = createId('bt');
  const left = createId('bt');
  const right = createId('bt');
  const leftLeft = createId('bt');
  const leftRight = createId('bt');
  const rightLeft = createId('bt');
  const rightRight = createId('bt');
  // ΔΔΑ: ταξινομημένο. Απλό δυαδικό: τιμές χωρίς σειρά αναζήτησης.
  const values =
    kind === 'bst'
      ? { root: 40, l: 20, r: 60, ll: 10, lr: 30, rl: 50, rr: 70 }
      : { root: 8, l: 3, r: 12, ll: 14, lr: 1, rl: 5, rr: 9 };
  return {
    kind,
    data: {
      rootId: root,
      nodes: {
        [root]: { id: root, value: values.root, left, right },
        [left]: { id: left, value: values.l, left: leftLeft, right: leftRight },
        [right]: { id: right, value: values.r, left: rightLeft, right: rightRight },
        [leftLeft]: { id: leftLeft, value: values.ll, left: null, right: null },
        [leftRight]: { id: leftRight, value: values.lr, left: null, right: null },
        [rightLeft]: { id: rightLeft, value: values.rl, left: null, right: null },
        [rightRight]: { id: rightRight, value: values.rr, left: null, right: null },
      },
    },
  };
}

export function createInitialStructure(kind: StructureKind): StructureState {
  switch (kind) {
    case 'general-tree':
      return { kind, data: emptyGeneralTree() };
    case 'binary-tree':
    case 'bst':
      return { kind, data: emptyBinaryTree() };
    case 'linked-list':
      return { kind, data: emptyLinkedList() };
    case 'directed-graph':
    case 'undirected-graph':
      return { kind, data: emptyGraph() };
  }
}

export function sampleStructure(kind: StructureKind): StructureState {
  switch (kind) {
    case 'general-tree': {
      const a = createId('gt');
      const b = createId('gt');
      const c = createId('gt');
      const d = createId('gt');
      const e = createId('gt');
      const f = createId('gt');
      const g = createId('gt');
      return {
        kind,
        data: {
          rootId: a,
          nodes: {
            [a]: { id: a, label: 'A', children: [b, c, d] },
            [b]: { id: b, label: 'B', children: [e, f] },
            [c]: { id: c, label: 'C', children: [] },
            [d]: { id: d, label: 'D', children: [g] },
            [e]: { id: e, label: 'E', children: [] },
            [f]: { id: f, label: 'F', children: [] },
            [g]: { id: g, label: 'G', children: [] },
          },
        },
      };
    }
    case 'binary-tree':
    case 'bst':
      return sampleBinaryShape(kind);
    case 'linked-list': {
      const a = createId('ll');
      const b = createId('ll');
      const c = createId('ll');
      const d = createId('ll');
      const e = createId('ll');
      return {
        kind,
        data: {
          headId: a,
          nodes: {
            [a]: { id: a, value: 5, next: b },
            [b]: { id: b, value: 12, next: c },
            [c]: { id: c, value: 7, next: d },
            [d]: { id: d, value: 20, next: e },
            [e]: { id: e, value: 3, next: null },
          },
        },
      };
    }
    case 'directed-graph':
    case 'undirected-graph': {
      const a = createId('v');
      const b = createId('v');
      const c = createId('v');
      const d = createId('v');
      const e = createId('v');
      const directed = kind === 'directed-graph';
      return {
        kind,
        data: {
          vertices: {
            [a]: { id: a, label: 'A', x: 220, y: 40 },
            [b]: { id: b, label: 'B', x: 40, y: 180 },
            [c]: { id: c, label: 'C', x: 400, y: 180 },
            [d]: { id: d, label: 'D', x: 120, y: 340 },
            [e]: { id: e, label: 'E', x: 320, y: 340 },
          },
          edges: directed
            ? [
                { id: createId('e'), source: a, target: b },
                { id: createId('e'), source: a, target: c },
                { id: createId('e'), source: b, target: d },
                { id: createId('e'), source: c, target: e },
                { id: createId('e'), source: d, target: e },
                { id: createId('e'), source: b, target: c },
              ]
            : [
                { id: createId('e'), source: a, target: b },
                { id: createId('e'), source: b, target: c },
                { id: createId('e'), source: c, target: a },
                { id: createId('e'), source: b, target: d },
                { id: createId('e'), source: c, target: e },
                { id: createId('e'), source: d, target: e },
              ],
        },
      };
    }
  }
}
