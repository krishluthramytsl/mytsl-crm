// @ts-nocheck — @xyflow/react has React 19 type incompatibility; suppressed here
'use client';

import { useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import ReactFlow, {
  Background, Controls, MiniMap, Panel,
  addEdge, useNodesState, useEdgesState,
  type Connection, type Node, type Edge, type NodeTypes,
  Handle, Position,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useWorkflow, useUpdateWorkflow, useTestWorkflow, useWorkflowExecutions } from '@/hooks/useWorkflows';
import { useTemplates } from '@/hooks/useTemplates';
import { cn, formatRelativeTime } from '@/lib/utils';
import { ArrowLeft, Play, Save, Trash2, Check, X, Zap, Loader2 } from 'lucide-react';

const TRIGGERS = [
  { nodeType: 'lead.created',       label: 'Lead Created',        color: '#8b5cf6' },
  { nodeType: 'lead.stage_changed', label: 'Lead Stage Changed',  color: '#8b5cf6' },
  { nodeType: 'email.opened',       label: 'Email Opened',        color: '#8b5cf6' },
  { nodeType: 'email.clicked',      label: 'Email Link Clicked',  color: '#8b5cf6' },
  { nodeType: 'deal.won',           label: 'Deal Won',            color: '#8b5cf6' },
];

const ACTIONS = [
  { nodeType: 'send_email',  label: 'Send Email',       color: '#3b82f6' },
  { nodeType: 'create_task', label: 'Create Task',      color: '#3b82f6' },
  { nodeType: 'move_stage',  label: 'Move Lead Stage',  color: '#3b82f6' },
  { nodeType: 'add_tag',     label: 'Add Tag',          color: '#3b82f6' },
  { nodeType: 'wait',        label: 'Wait N Days',      color: '#f59e0b' },
  { nodeType: 'webhook',     label: 'Call Webhook',     color: '#3b82f6' },
];

function TriggerNode({ data, selected }: { data: any; selected?: boolean }) {
  return (
    <div className={cn('rounded-xl border-2 bg-purple-50 px-4 py-3 min-w-40 shadow-sm', selected ? 'border-purple-500 shadow-md' : 'border-purple-300')}>
      <div className="flex items-center gap-2">
        <Zap className="h-4 w-4 text-purple-600" />
        <p className="text-sm font-semibold text-purple-900">Trigger</p>
      </div>
      <p className="text-xs text-purple-700 mt-1">{data.label}</p>
      <Handle type="source" position={Position.Bottom} className="!bg-purple-400" />
    </div>
  );
}

function ActionNode({ data, selected }: { data: any; selected?: boolean }) {
  const isWait = data.nodeType === 'wait';
  return (
    <div className={cn(
      'rounded-xl border-2 px-4 py-3 min-w-40 shadow-sm',
      isWait ? 'bg-orange-50' : 'bg-blue-50',
      selected ? (isWait ? 'border-orange-500' : 'border-blue-500') + ' shadow-md' : isWait ? 'border-orange-300' : 'border-blue-300'
    )}>
      <p className={cn('text-sm font-semibold', isWait ? 'text-orange-900' : 'text-blue-900')}>{data.label}</p>
      {data.config?.title && <p className="text-xs text-muted-foreground mt-0.5 truncate">{data.config.title}</p>}
      {data.config?.days && <p className="text-xs text-orange-700 mt-0.5">{data.config.days} day{data.config.days !== 1 ? 's' : ''}</p>}
      <Handle type="target" position={Position.Top} className={cn(isWait ? '!bg-orange-400' : '!bg-blue-400')} />
      <Handle type="source" position={Position.Bottom} className={cn(isWait ? '!bg-orange-400' : '!bg-blue-400')} />
    </div>
  );
}

const nodeTypes: NodeTypes = { trigger: TriggerNode, action: ActionNode };
let nodeCounter = 100;
function newNodeId() { return `node_${++nodeCounter}`; }

export default function WorkflowDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: workflow, isLoading } = useWorkflow(id);
  const { data: templates = [] } = useTemplates();
  const updateWorkflow = useUpdateWorkflow();
  const testWorkflow   = useTestWorkflow();
  const { data: executions = [] } = useWorkflowExecutions(id);

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [initialized, setInitialized] = useState(false);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [name, setName] = useState('');
  const [saved, setSaved] = useState(false);
  const [showExecutions, setShowExecutions] = useState(false);

  // Initialize from workflow data once loaded
  if (workflow && !initialized) {
    const initNodes: Node[] = (workflow.nodes ?? []).map((n: any) => ({
      ...n,
      type: TRIGGERS.some((t) => t.nodeType === n.data?.nodeType) ? 'trigger' : 'action',
    }));
    setNodes(initNodes as any);
    setEdges((workflow.edges ?? []) as any);
    setName(workflow.name);
    setInitialized(true);
  }

  const onConnect = useCallback((params: Connection) => {
    setEdges((eds) => addEdge({ ...params, id: `edge_${Date.now()}` }, eds));
  }, [setEdges]);

  function addNode(def: { nodeType: string; label: string }, isTrigger: boolean) {
    const nid = newNodeId();
    const newNode: Node = {
      id: nid,
      type: isTrigger ? 'trigger' : 'action',
      position: { x: 200 + Math.random() * 200, y: isTrigger ? 50 : 200 + nodes.length * 80 },
      data: { label: def.label, nodeType: def.nodeType, config: {} },
    };
    setNodes((ns) => [...ns, newNode]);
    setSelectedNode(newNode);
  }

  async function handleSave() {
    await updateWorkflow.mutateAsync({ id, name, nodes: nodes as any, edges: edges as any });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  function updateNodeConfig(key: string, value: any) {
    if (!selectedNode) return;
    setNodes((ns) => ns.map((n) =>
      n.id === selectedNode.id
        ? { ...n, data: { ...n.data, config: { ...(n.data as any).config, [key]: value } } }
        : n
    ));
    setSelectedNode((sn) => sn ? { ...sn, data: { ...sn.data, config: { ...(sn.data as any).config, [key]: value } } } : null);
  }

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Loading workflow…</div>;
  if (!workflow) return (
    <div className="p-8 text-center space-y-3">
      <p className="text-muted-foreground">Workflow not found</p>
      <Button variant="outline" onClick={() => router.push('/automation')}>Back to automation</Button>
    </div>
  );

  return (
    <div className="flex flex-col" style={{ height: 'calc(100vh - 120px)' }}>
      {/* Top bar */}
      <div className="flex items-center gap-3 pb-3 flex-shrink-0">
        <Button variant="ghost" size="sm" onClick={() => router.push('/automation')}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="max-w-xs h-8 text-sm font-medium"
        />
        <Badge variant="outline" className={cn('text-xs', workflow.isActive ? 'text-green-700 border-green-200' : 'text-muted-foreground')}>
          {workflow.isActive ? 'Active' : 'Draft'}
        </Badge>
        <div className="flex-1" />
        {saved && (
          <span className="text-xs text-green-600 flex items-center gap-1">
            <Check className="h-3.5 w-3.5" /> Saved
          </span>
        )}
        <Button variant="outline" size="sm" onClick={() => setShowExecutions(true)}>
          Run history ({executions.length})
        </Button>
        <Button variant="outline" size="sm" onClick={() => testWorkflow.mutate({ id, trigger: 'lead.created' })} disabled={testWorkflow.isPending}>
          <Play className="h-3.5 w-3.5 mr-1" />{testWorkflow.isPending ? 'Testing…' : 'Test run'}
        </Button>
        <Button size="sm" onClick={handleSave} disabled={updateWorkflow.isPending}>
          <Save className="h-3.5 w-3.5 mr-1" />{updateWorkflow.isPending ? 'Saving…' : 'Save'}
        </Button>
        <Button
          size="sm"
          variant={workflow.isActive ? 'outline' : 'default'}
          onClick={() => updateWorkflow.mutate({ id, isActive: !workflow.isActive })}
        >
          {workflow.isActive ? 'Deactivate' : 'Activate'}
        </Button>
      </div>

      {/* Canvas row */}
      <div className="flex-1 flex gap-3 min-h-0">
        {/* Palette */}
        <div className="w-44 flex-shrink-0 space-y-3 overflow-y-auto">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Triggers</p>
            {TRIGGERS.map((t) => (
              <button
                key={t.nodeType}
                onClick={() => addNode(t, true)}
                className="w-full text-left rounded-lg border border-purple-200 bg-purple-50 px-3 py-2 mb-1.5 text-xs font-medium text-purple-800 hover:bg-purple-100 transition-colors"
              >
                {t.label}
              </button>
            ))}
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Actions</p>
            {ACTIONS.map((a) => (
              <button
                key={a.nodeType}
                onClick={() => addNode(a, false)}
                className={cn(
                  'w-full text-left rounded-lg border px-3 py-2 mb-1.5 text-xs font-medium transition-colors',
                  a.nodeType === 'wait'
                    ? 'border-orange-200 bg-orange-50 text-orange-800 hover:bg-orange-100'
                    : 'border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100'
                )}
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>

        {/* Flow canvas */}
        <div className="flex-1 rounded-xl border border-border overflow-hidden">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={(_, node) => setSelectedNode(node)}
            onPaneClick={() => setSelectedNode(null)}
            nodeTypes={nodeTypes}
            fitView
            deleteKeyCode="Delete"
          >
            <Background />
            <Controls />
            <MiniMap />
            {nodes.length === 0 && (
              <Panel position="top-center">
                <p className="text-sm text-muted-foreground bg-card border border-border rounded-lg px-4 py-2">
                  Click a trigger or action on the left to add it to the canvas
                </p>
              </Panel>
            )}
          </ReactFlow>
        </div>

        {/* Node config */}
        {selectedNode && (
          <div className="w-56 flex-shrink-0 rounded-xl border border-border bg-card p-4 space-y-3 overflow-y-auto">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Configure node</p>
              <button onClick={() => setSelectedNode(null)} className="text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>
            <Badge variant="outline" className="text-xs capitalize">{(selectedNode.data as any).label}</Badge>

            {(selectedNode.data as any).nodeType === 'send_email' && (
              <div className="space-y-2">
                <div className="space-y-1">
                  <Label className="text-xs">Template</Label>
                  <Select value={(selectedNode.data as any).config?.templateId ?? ''} onValueChange={(v) => updateNodeConfig('templateId', v)}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Select template" /></SelectTrigger>
                    <SelectContent>
                      {templates.map((t: any) => <SelectItem key={t.id} value={t.id} className="text-xs">{t.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Subject override</Label>
                  <Input value={(selectedNode.data as any).config?.subject ?? ''} onChange={(e) => updateNodeConfig('subject', e.target.value)} className="h-8 text-xs" placeholder="{{firstName}}, quick question" />
                </div>
              </div>
            )}

            {(selectedNode.data as any).nodeType === 'create_task' && (
              <div className="space-y-2">
                <div className="space-y-1">
                  <Label className="text-xs">Task title</Label>
                  <Input value={(selectedNode.data as any).config?.title ?? ''} onChange={(e) => updateNodeConfig('title', e.target.value)} className="h-8 text-xs" placeholder="Follow up call" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Due in (days)</Label>
                  <Input type="number" min="1" value={(selectedNode.data as any).config?.daysFromNow ?? 1} onChange={(e) => updateNodeConfig('daysFromNow', parseInt(e.target.value) || 1)} className="h-8 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Priority</Label>
                  <Select value={(selectedNode.data as any).config?.priority ?? 'medium'} onValueChange={(v) => updateNodeConfig('priority', v)}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low" className="text-xs">Low</SelectItem>
                      <SelectItem value="medium" className="text-xs">Medium</SelectItem>
                      <SelectItem value="high" className="text-xs">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {(selectedNode.data as any).nodeType === 'move_stage' && (
              <div className="space-y-1">
                <Label className="text-xs">New lead status</Label>
                <Select value={(selectedNode.data as any).config?.status ?? ''} onValueChange={(v) => updateNodeConfig('status', v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Select status" /></SelectTrigger>
                  <SelectContent>
                    {['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'].map((s) => (
                      <SelectItem key={s} value={s} className="text-xs capitalize">{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {(selectedNode.data as any).nodeType === 'add_tag' && (
              <div className="space-y-1">
                <Label className="text-xs">Tag name</Label>
                <Input value={(selectedNode.data as any).config?.tag ?? ''} onChange={(e) => updateNodeConfig('tag', e.target.value)} className="h-8 text-xs" placeholder="hot-lead" />
              </div>
            )}

            {(selectedNode.data as any).nodeType === 'wait' && (
              <div className="space-y-1">
                <Label className="text-xs">Wait days</Label>
                <Input type="number" min="1" max="365" value={(selectedNode.data as any).config?.days ?? 1} onChange={(e) => updateNodeConfig('days', parseInt(e.target.value) || 1)} className="h-8 text-xs" />
              </div>
            )}

            {(selectedNode.data as any).nodeType === 'webhook' && (
              <div className="space-y-1">
                <Label className="text-xs">Webhook URL</Label>
                <Input value={(selectedNode.data as any).config?.url ?? ''} onChange={(e) => updateNodeConfig('url', e.target.value)} className="h-8 text-xs" placeholder="https://…" />
              </div>
            )}

            <Button
              size="sm"
              variant="ghost"
              className="w-full text-destructive hover:text-destructive text-xs"
              onClick={() => { setNodes((ns) => ns.filter((n) => n.id !== selectedNode.id)); setSelectedNode(null); }}
            >
              <Trash2 className="h-3.5 w-3.5 mr-1" /> Remove node
            </Button>
          </div>
        )}
      </div>

      {/* Execution history dialog */}
      <Dialog open={showExecutions} onOpenChange={setShowExecutions}>
        <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Run history</DialogTitle></DialogHeader>
          {executions.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">No runs yet — click "Test run" to trigger a test</p>
          ) : (
            <div className="space-y-2 pt-2">
              {executions.map((ex: any) => (
                <div key={ex.id} className="rounded-lg border border-border p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className={cn(
                      'text-xs capitalize',
                      ex.status === 'completed' ? 'text-green-700 border-green-200' :
                      ex.status === 'failed'    ? 'text-red-700 border-red-200' :
                      'text-blue-700 border-blue-200'
                    )}>
                      {ex.status}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{formatRelativeTime(ex.startedAt)}</span>
                  </div>
                  {(ex.log ?? []).length > 0 && (
                    <div className="bg-muted/40 rounded p-2 space-y-0.5">
                      {ex.log.map((line: string, i: number) => (
                        <p key={i} className="text-xs font-mono text-muted-foreground">{line}</p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
