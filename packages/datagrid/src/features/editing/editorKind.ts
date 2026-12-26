import type { ComponentType } from 'react';
import type { EditorKind as CoreEditorKind } from '@gridwise/core';
import type { CellEditorProps } from '../../types';

/** A column's editor: a built-in one, or the app's own React component. */
export type EditorKind = CoreEditorKind<ComponentType<CellEditorProps>>;
