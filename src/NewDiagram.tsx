import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  BackgroundVariant,
  ReactFlowProvider,
  useReactFlow,
  type Node,
  type Edge,
  type OnConnect,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useNavigate, useParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { EditableInputNode, EditableDefaultNode, EditableOutputNode } from './EditableNode';
import {
  createDiagram,
  getDiagram,
  saveDiagram,
  renameDiagram,
  type DiagramNode,
  type DiagramEdge,
} from './diagramService';
import './NewDiagram.css';

const nodeTypes = {
  input: EditableInputNode,
  default: EditableDefaultNode,
  output: EditableOutputNode,
};

const SIDEBAR_NODES = [
  { type: 'input',   label: 'Start',    icon: '▷', description: 'Entry point' },
  { type: 'default', label: 'Process',  icon: '▭', description: 'A step or action' },
  { type: 'output',  label: 'End',      icon: '◁', description: 'Exit point' },
];

let _id = 1;
const nextId = () => `node_${_id++}`;

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

const DiagramCanvas: React.FC<{ onBack: () => void; existingId?: string }> = ({ onBack, existingId }) => {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const { screenToFlowPosition } = useReactFlow();
  const wrapperRef = useRef<HTMLDivElement>(null);

  const [role, setRole] = useState('');
  const [diagramName, setDiagramName] = useState('Untitled Diagram');
  const [diagramId, setDiagramId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [isLoading, setIsLoading] = useState(!!existingId);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;
    getDoc(doc(db, 'users', user.uid)).then((snap) => {
      if (snap.exists()) setRole((snap.data().role as string) ?? '');
    });
  }, []);

  useEffect(() => {
    if (!existingId) return;
    setIsLoading(true);
    getDiagram(existingId).then((diagram) => {
      if (!diagram) return;
      setDiagramName(diagram.name);
      setDiagramId(diagram.id);
      setNodes(diagram.nodes as unknown as Node[]);
      setEdges(diagram.edges as unknown as Edge[]);
    }).finally(() => setIsLoading(false));
  }, [existingId, setNodes, setEdges]);

  const handleSave = async () => {
    const user = auth.currentUser;
    if (!user) return;
    setSaveStatus('saving');
    try {
      let id = diagramId;
      if (!id) {
        id = await createDiagram(user.uid, diagramName, 'custom');
        setDiagramId(id);
      } else {
        await renameDiagram(id, diagramName);
      }
      await saveDiagram(id, nodes as unknown as DiagramNode[], edges as unknown as DiagramEdge[]);
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch {
      setSaveStatus('error');
      setTimeout(() => setSaveStatus('idle'), 3000);
    }
  };

  const isEditor = role.toLowerCase() === 'editor';

  const onConnect: OnConnect = useCallback(
    (connection) => setEdges((eds) => addEdge(connection, eds)),
    [setEdges],
  );

  const onDragStart = (e: React.DragEvent, nodeType: string) => {
    e.dataTransfer.setData('application/reactflow', nodeType);
    e.dataTransfer.effectAllowed = 'move';
  };

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const type = e.dataTransfer.getData('application/reactflow');
      if (!type) return;
      const position = screenToFlowPosition({ x: e.clientX, y: e.clientY });
      const label = SIDEBAR_NODES.find((n) => n.type === type)?.label ?? type;
      const newNode: Node = { id: nextId(), type, position, data: { label } };
      setNodes((nds) => nds.concat(newNode));
    },
    [screenToFlowPosition, setNodes],
  );

  const saveLabel =
    saveStatus === 'saving' ? 'Saving…' :
    saveStatus === 'saved'  ? 'Saved ✓' :
    saveStatus === 'error'  ? 'Error ✗' : 'Save';

  if (isLoading) {
    return <div className="diagram-root" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading diagram…</div>;
  }

  return (
    <div className="diagram-root">
      <header className="diagram-header">
        <button className="back-btn" onClick={onBack}>← Back</button>
        <input
          className="diagram-name-input"
          value={diagramName}
          onChange={(e) => setDiagramName(e.target.value)}
          aria-label="Diagram name"
        />
        {isEditor && (
          <button
            className={`save-btn save-btn--${saveStatus}`}
            onClick={handleSave}
            disabled={saveStatus === 'saving'}
          >
            {saveLabel}
          </button>
        )}
      </header>

      <div className="diagram-body">
        {isEditor && (
          <aside className="sidebar">
            <p className="sidebar-heading">Nodes</p>
            <p className="sidebar-hint">Drag onto the canvas to add</p>
            {SIDEBAR_NODES.map((n) => (
              <div
                key={n.type}
                className="node-item"
                draggable
                onDragStart={(e) => onDragStart(e, n.type)}
              >
                <span className="node-icon">{n.icon}</span>
                <div className="node-text">
                  <span className="node-label">{n.label}</span>
                  <span className="node-desc">{n.description}</span>
                </div>
              </div>
            ))}
          </aside>
        )}

        <div className="diagram-canvas" ref={wrapperRef}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onDrop={onDrop}
            onDragOver={onDragOver}
            nodeTypes={nodeTypes}
            fitView
          >
            <Background variant={BackgroundVariant.Dots} gap={16} size={1} color="#d1d5db" />
            <Controls />
            <MiniMap nodeStrokeWidth={3} zoomable pannable />
          </ReactFlow>
        </div>
      </div>
    </div>
  );
};

const NewDiagram: React.FC = () => {
  const navigate = useNavigate();
  return (
    <ReactFlowProvider>
      <DiagramCanvas onBack={() => navigate('/dashboard')} />
    </ReactFlowProvider>
  );
};

export const ExistingDiagram: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  return (
    <ReactFlowProvider>
      <DiagramCanvas onBack={() => navigate('/dashboard')} existingId={id} />
    </ReactFlowProvider>
  );
};

export default NewDiagram;
