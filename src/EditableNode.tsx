import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Handle, Position, useReactFlow, type NodeProps } from '@xyflow/react';
import './EditableNode.css';

type Variant = 'start' | 'process' | 'end';

interface BaseProps {
  id: string;
  data: Record<string, unknown>;
  selected?: boolean;
  variant: Variant;
  showTarget: boolean;
  showSource: boolean;
}

const EditableNodeBase: React.FC<BaseProps> = ({
  id,
  data,
  selected,
  variant,
  showTarget,
  showSource,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const { updateNodeData } = useReactFlow();

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const startEdit = useCallback(() => {
    setDraft(data.label as string);
    setEditing(true);
  }, [data.label]);

  const commit = useCallback(() => {
    const trimmed = draft.trim() || (data.label as string);
    updateNodeData(id, { label: trimmed });
    setEditing(false);
  }, [draft, data.label, id, updateNodeData]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') commit();
    if (e.key === 'Escape') setEditing(false);
  };

  return (
    <div
      className={[
        'en-node',
        `en-node--${variant}`,
        selected ? 'en-node--selected' : '',
      ].join(' ').trim()}
    >
      {showTarget && <Handle type="target" position={Position.Top} />}

      {editing ? (
        <input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={onKeyDown}
          className="en-input nodrag nopan"
        />
      ) : (
        <span className="en-label" onDoubleClick={startEdit}>
          {data.label as string}
        </span>
      )}

      {showSource && <Handle type="source" position={Position.Bottom} />}
    </div>
  );
};

export const EditableInputNode: React.FC<NodeProps> = ({ id, data, selected }) => (
  <EditableNodeBase id={id} data={data as Record<string, unknown>} selected={selected} variant="start" showTarget={false} showSource={true} />
);

export const EditableDefaultNode: React.FC<NodeProps> = ({ id, data, selected }) => (
  <EditableNodeBase id={id} data={data as Record<string, unknown>} selected={selected} variant="process" showTarget={true} showSource={true} />
);

export const EditableOutputNode: React.FC<NodeProps> = ({ id, data, selected }) => (
  <EditableNodeBase id={id} data={data as Record<string, unknown>} selected={selected} variant="end" showTarget={true} showSource={false} />
);
