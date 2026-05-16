'use client';

import { useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core';
import { KanbanColumn } from './KanbanColumn';
import { DealCard } from './DealCard';
import { useMoveDealStage } from '@/hooks/useDeals';

const STAGES = [
  { id: 'discovery',   label: 'Discovery',   color: 'bg-blue-400' },
  { id: 'proposal',    label: 'Proposal',    color: 'bg-yellow-400' },
  { id: 'negotiation', label: 'Negotiation', color: 'bg-purple-400' },
  { id: 'closed_won',  label: 'Closed Won',  color: 'bg-green-400' },
  { id: 'closed_lost', label: 'Closed Lost', color: 'bg-red-400' },
];

interface KanbanBoardProps {
  deals: any[];
}

export function KanbanBoard({ deals }: KanbanBoardProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [localDeals, setLocalDeals] = useState<any[]>(deals);
  const moveDealStage = useMoveDealStage();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  // Keep local deals in sync when props change
  if (JSON.stringify(deals.map(d => d.id)) !== JSON.stringify(localDeals.map(d => d.id))) {
    setLocalDeals(deals);
  }

  const activeDeal = localDeals.find((d) => d.id === activeId);

  function getDealsForStage(stage: string) {
    return localDeals.filter((d) => d.stage === stage);
  }

  function handleDragStart(event: DragStartEvent) {
    setActiveId(event.active.id as string);
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;

    const activeStage = localDeals.find((d) => d.id === active.id)?.stage;
    const overStage = STAGES.find((s) => s.id === over.id)?.id
      ?? localDeals.find((d) => d.id === over.id)?.stage;

    if (!activeStage || !overStage || activeStage === overStage) return;

    setLocalDeals((prev) =>
      prev.map((d) => d.id === active.id ? { ...d, stage: overStage } : d)
    );
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const deal = localDeals.find((d) => d.id === active.id);
    const targetStage = STAGES.find((s) => s.id === over.id)?.id
      ?? localDeals.find((d) => d.id === over.id)?.stage;

    if (!deal || !targetStage || deal.stage === targetStage) return;

    moveDealStage.mutate({ id: deal.id, stage: targetStage });
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 overflow-x-auto pb-4">
        {STAGES.map((stage) => (
          <KanbanColumn
            key={stage.id}
            id={stage.id}
            label={stage.label}
            color={stage.color}
            deals={getDealsForStage(stage.id)}
          />
        ))}
      </div>

      <DragOverlay>
        {activeDeal ? <DealCard deal={activeDeal} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
