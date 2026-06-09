// @ts-nocheck — @xyflow/react has React 19 type incompatibility; suppressed here
'use client';

import { useState, useCallback } from 'react';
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
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useWorkflows, useCreateWorkflow, useUpdateWorkflow, useDeleteWorkflow, useTestWorkflow, useWorkflowExecutions, type Workflow } from '@/hooks/useWorkflows';
import { useTemplates } from '@/hooks/useTemplates';
import { useLeads } from '@/hooks/useLeads';
import { cn, formatRelativeTime } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { Plus, Play, Save, Trash2, ChevronLeft, Zap, GitBranch, Check, X, Bot, Loader2 } from 'lucide-react';
import api from '@/lib/api';

// ─── Node definitions ─────────────────────────────────────────────────────────

const TRIGGERS = [
  { nodeType: 'lead.created',      label: 'Lead Created',       color: '#8b5cf6' },
  { nodeType: 'lead.stage_changed', label: 'Lead Stage Changed', color: '#8b5cf6' },
  { nodeType: 'email.opened',      label: 'Email Opened',       color: '#8b5cf6' },
  { nodeType: 'email.clicked',     label: 'Email Link Clicked',  color: '#8b5cf6' },
  { nodeType: 'deal.won',          label: 'Deal Won',            color: '#8b5cf6' },
];

const ACTIONS = [
  { nodeType: 'send_email',  label: 'Send Email',      color: '#3b82f6' },
  { nodeType: 'create_task', label: 'Create Task',     color: '#3b82f6' },
  { nodeType: 'move_stage',  label: 'Move Lead Stage', color: '#3b82f6' },
  { nodeType: 'add_tag',     label: 'Add Tag',         color: '#3b82f6' },
  { nodeType: 'wait',        label: 'Wait N Days',     color: '#f59e0b' },
  { nodeType: 'webhook',     label: 'Call Webhook',    color: '#3b82f6' },
];

// ─── Custom node components ───────────────────────────────────────────────────

function TriggerNode({ data, selected }: { data: any; selected?: boolean }) {
  return (
    <div className={cn('rounded-xl border-2 bg-purple-50 px-4 py-3 min-w-40 shadow-sm transition-shadow', selected ? 'border-purple-500 shadow-md' : 'border-purple-300')}>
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
    <div className={cn('rounded-xl border-2 px-4 py-3 min-w-40 shadow-sm transition-shadow', isWait ? 'bg-orange-50' : 'bg-blue-50', selected ? (isWait ? 'border-orange-500' : 'border-blue-500') + ' shadow-md' : isWait ? 'border-orange-300' : 'border-blue-300')}>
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

// ─── Workflow canvas ──────────────────────────────────────────────────────────

function WorkflowCanvas({ workflow, onBack }: { workflow: Workflow; onBack: () => void }) {
  const { data: templates = [] } = useTemplates();
  const updateWorkflow = useUpdateWorkflow();
  const testWorkflow = useTestWorkflow();
  const { data: executions = [] } = useWorkflowExecutions(workflow.id);

  const initialNodes: Node[] = (workflow.nodes ?? []).map((n) => ({ ...n, type: n.data.nodeType === 'trigger' || TRIGGERS.some((t) => t.nodeType === n.data.nodeType) ? 'trigger' : 'action' })) as Node[];
  const initialEdges: Edge[] = (workflow.edges ?? []) as Edge[];

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [name, setName] = useState(workflow.name);
  const [saved, setSaved] = useState(false);
  const [showExecutions, setShowExecutions] = useState(false);

  const onConnect = useCallback((params: Connection) => {
    setEdges((eds) => addEdge({ ...params, id: `edge_${Date.now()}` }, eds));
  }, [setEdges]);

  function addNode(def: { nodeType: string; label: string }, isT: boolean) {
    const id = newNodeId();
    const newNode: Node = {
      id,
      type: isT ? 'trigger' : 'action',
      position: { x: 200 + Math.random() * 200, y: isT ? 50 : 200 + nodes.length * 80 },
      data: { label: def.label, nodeType: def.nodeType, config: {} },
    };
    setNodes((ns) => [...ns, newNode]);
    setSelectedNode(newNode);
  }

  async function handleSave() {
    await updateWorkflow.mutateAsync({ id: workflow.id, name, nodes: nodes as any, edges: edges as any });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  async function handleTest() {
    await testWorkflow.mutateAsync({ id: workflow.id, trigger: 'lead.created' });
  }

  function updateNodeConfig(key: string, value: any) {
    if (!selectedNode) return;
    setNodes((ns) => ns.map((n) => n.id === selectedNode.id ? { ...n, data: { ...n.data, config: { ...n.data.config, [key]: value } } } : n));
    setSelectedNode((sn) => sn ? { ...sn, data: { ...sn.data, config: { ...sn.data.config, [key]: value } } } : null);
  }

  return (
    <div className="h-full flex flex-col space-y-0" style={{ height: 'calc(100vh - 120px)' }}>
      {/* Top bar */}
      <div className="flex items-center gap-3 pb-3 flex-shrink-0">
        <Button variant="ghost" size="sm" onClick={onBack}><ChevronLeft className="h-4 w-4 mr-1" />Back</Button>
        <Input value={name} onChange={(e) => setName(e.target.value)} className="max-w-xs h-8 text-sm font-medium" />
        <Badge variant="outline" className={cn('text-xs', workflow.isActive ? 'text-green-700 border-green-200' : 'text-muted-foreground')}>
          {workflow.isActive ? 'Active' : 'Inactive'}
        </Badge>
        <div className="flex-1" />
        {saved && <span className="text-xs text-green-600 flex items-center gap-1"><Check className="h-3.5 w-3.5" />Saved</span>}
        <Button variant="outline" size="sm" onClick={() => setShowExecutions(true)}>
          Run history ({executions.length})
        </Button>
        <Button variant="outline" size="sm" onClick={handleTest} disabled={testWorkflow.isPending}>
          <Play className="h-3.5 w-3.5 mr-1" />{testWorkflow.isPending ? 'Testing...' : 'Test run'}
        </Button>
        <Button size="sm" onClick={handleSave} disabled={updateWorkflow.isPending}>
          <Save className="h-3.5 w-3.5 mr-1" />{updateWorkflow.isPending ? 'Saving...' : 'Save'}
        </Button>
        <Button size="sm" variant={workflow.isActive ? 'outline' : 'default'} onClick={() => updateWorkflow.mutate({ id: workflow.id, isActive: !workflow.isActive })}>
          {workflow.isActive ? 'Deactivate' : 'Activate'}
        </Button>
      </div>

      {/* Canvas + config */}
      <div className="flex-1 flex gap-3 min-h-0">
        {/* Node palette */}
        <div className="w-44 flex-shrink-0 space-y-3 overflow-y-auto">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Triggers</p>
            {TRIGGERS.map((t) => (
              <button key={t.nodeType} onClick={() => addNode(t, true)} className="w-full text-left rounded-lg border border-purple-200 bg-purple-50 px-3 py-2 mb-1.5 text-xs font-medium text-purple-800 hover:bg-purple-100 transition-colors">
                {t.label}
              </button>
            ))}
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Actions</p>
            {ACTIONS.map((a) => (
              <button key={a.nodeType} onClick={() => addNode(a, false)} className={cn('w-full text-left rounded-lg border px-3 py-2 mb-1.5 text-xs font-medium transition-colors', a.nodeType === 'wait' ? 'border-orange-200 bg-orange-50 text-orange-800 hover:bg-orange-100' : 'border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100')}>
                {a.label}
              </button>
            ))}
          </div>
        </div>

        {/* React Flow canvas */}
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

        {/* Node config panel */}
        {selectedNode && (
          <div className="w-56 flex-shrink-0 rounded-xl border border-border bg-card p-4 space-y-3 overflow-y-auto">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-foreground">Configure node</p>
              <button onClick={() => setSelectedNode(null)} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
            </div>
            <Badge variant="outline" className="text-xs capitalize">{(selectedNode.data as any).label}</Badge>

            {(selectedNode.data as any).nodeType === 'send_email' && (
              <div className="space-y-2">
                <div className="space-y-1">
                  <Label className="text-xs">Template</Label>
                  <Select value={(selectedNode.data as any).config?.templateId ?? ''} onValueChange={(v) => updateNodeConfig('templateId', v)}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Select template" /></SelectTrigger>
                    <SelectContent>
                      {templates.map((t) => <SelectItem key={t.id} value={t.id} className="text-xs">{t.name}</SelectItem>)}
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
                    {['new','contacted','qualified','proposal','won','lost'].map((s) => <SelectItem key={s} value={s} className="text-xs capitalize">{s}</SelectItem>)}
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
                <Input value={(selectedNode.data as any).config?.url ?? ''} onChange={(e) => updateNodeConfig('url', e.target.value)} className="h-8 text-xs" placeholder="https://..." />
              </div>
            )}

            <Button
              size="sm"
              variant="ghost"
              className="w-full text-destructive hover:text-destructive text-xs"
              onClick={() => { setNodes((ns) => ns.filter((n) => n.id !== selectedNode.id)); setSelectedNode(null); }}
            >
              <Trash2 className="h-3.5 w-3.5 mr-1" />Remove node
            </Button>
          </div>
        )}
      </div>

      {/* Execution history dialog */}
      <Dialog open={showExecutions} onOpenChange={setShowExecutions}>
        <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Run history</DialogTitle></DialogHeader>
          {executions.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">No runs yet — click "Test run" to trigger a test execution</p>
          ) : (
            <div className="space-y-2 pt-2">
              {executions.map((ex: any) => (
                <div key={ex.id} className="rounded-lg border border-border p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className={cn('text-xs capitalize', ex.status === 'completed' ? 'text-green-700 border-green-200' : ex.status === 'failed' ? 'text-red-700 border-red-200' : 'text-blue-700 border-blue-200')}>
                      {ex.status}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{formatRelativeTime(ex.startedAt)}</span>
                  </div>
                  {(ex.log ?? []).length > 0 && (
                    <div className="bg-muted/40 rounded p-2 space-y-0.5">
                      {ex.log.map((line: string, i: number) => <p key={i} className="text-xs font-mono text-muted-foreground">{line}</p>)}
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

// ─── Workflow list ────────────────────────────────────────────────────────────

function WorkflowList({ onEdit }: { onEdit: (w: Workflow) => void }) {
  const router = useRouter();
  const { data: workflows = [], isLoading } = useWorkflows();
  const createWorkflow = useCreateWorkflow();
  const deleteWorkflow = useDeleteWorkflow();
  const updateWorkflow = useUpdateWorkflow();

  async function handleCreate() {
    const wf = await createWorkflow.mutateAsync({ name: 'New Workflow' });
    router.push(`/automation/${wf.id}`);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Automation</h1>
          <p className="text-sm text-muted-foreground">Visual workflow builder — automate actions triggered by CRM events.</p>
        </div>
        <Button id="tour-new-workflow" onClick={handleCreate} disabled={createWorkflow.isPending}>
          <Plus className="h-4 w-4 mr-2" />New workflow
        </Button>
      </div>

      {isLoading ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">Loading...</div>
      ) : workflows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center space-y-3">
          <GitBranch className="h-8 w-8 text-muted-foreground mx-auto" />
          <p className="text-sm text-muted-foreground">No workflows yet — create your first automation</p>
          <Button variant="outline" size="sm" onClick={handleCreate}><Plus className="h-4 w-4 mr-1" />Create workflow</Button>
        </div>
      ) : (
        <div id="tour-workflow-list" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {workflows.map((wf) => (
            <div key={wf.id} className="rounded-xl border border-border bg-card p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{wf.name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {wf.nodes?.length ?? 0} nodes · {wf.executionCount ?? 0} runs
                  </p>
                </div>
                <Badge variant="outline" className={cn('flex-shrink-0 text-xs', wf.isActive ? 'text-green-700 border-green-200 bg-green-50' : 'text-muted-foreground')}>
                  {wf.isActive ? 'Active' : 'Draft'}
                </Badge>
              </div>
              <div className="flex items-center gap-2 pt-1 border-t border-border">
                <Button size="sm" className="flex-1" onClick={() => router.push(`/automation/${wf.id}`)}>Edit</Button>
                <Button size="sm" variant="outline" onClick={() => updateWorkflow.mutate({ id: wf.id, isActive: !wf.isActive })}>
                  {wf.isActive ? 'Pause' : 'Activate'}
                </Button>
                <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => deleteWorkflow.mutate(wf.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── AI SDR Agent panel ────────────────────────────────────────────────────────

function SdrPanel() {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  async function handleRun() {
    setRunning(true);
    setResult(null);
    setError('');
    try {
      const { data } = await api.post('/ai/sdr/run');
      setResult(data);
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'SDR run failed');
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Bot className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">AI SDR Agent</p>
            <p className="text-xs text-muted-foreground">Finds uncontacted leads, writes personalised emails, sends them automatically</p>
          </div>
        </div>
        <Button onClick={handleRun} disabled={running} size="sm">
          {running ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Running...</> : <><Play className="h-4 w-4 mr-2" />Run now</>}
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        {[
          { label: 'Trigger', value: 'Daily 9am' },
          { label: 'Min score', value: '50+' },
          { label: 'Max per run', value: '10 leads' },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-lg bg-muted/30 px-3 py-2">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-sm font-semibold text-foreground">{value}</p>
          </div>
        ))}
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {result && (
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-foreground">Run complete</span>
            <Badge variant="outline" className="text-xs text-green-700 border-green-200">{result.emailsQueued} emails sent</Badge>
            {result.skipped > 0 && <Badge variant="outline" className="text-xs text-muted-foreground">{result.skipped} skipped</Badge>}
          </div>
          <div className="rounded-lg bg-muted/30 p-3 max-h-48 overflow-y-auto">
            {result.log?.map((line: string, i: number) => (
              <p key={i} className="text-xs font-mono text-muted-foreground leading-5">{line}</p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AutomationPage() {
  const [editingWorkflow, setEditingWorkflow] = useState<Workflow | null>(null);

  if (editingWorkflow) {
    return <WorkflowCanvas workflow={editingWorkflow} onBack={() => setEditingWorkflow(null)} />;
  }

  return (
    <div className="space-y-5">
      <SdrPanel />
      <WorkflowList onEdit={setEditingWorkflow} />
    </div>
  );
}
