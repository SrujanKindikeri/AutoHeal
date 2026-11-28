import React from "react";
import { TimelineEvent } from "@/lib/incidents/types";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  Bell,
  Cpu,
  Activity,
  CheckCircle2,
  Lock,
  Clock,
  Terminal,
  ShieldAlert,
} from "lucide-react";

interface IncidentTimelineProps {
  events: TimelineEvent[];
}

export function IncidentTimeline({ events }: IncidentTimelineProps) {
  const getEventIcon = (type: TimelineEvent["eventType"]) => {
    switch (type) {
      case "alert_received":
        return <Bell className="w-3.5 h-3.5 text-primary" />;
      case "recovery_decision":
        return <Activity className="w-3.5 h-3.5 text-status-info" />;
      case "recovery_executed":
        return <Terminal className="w-3.5 h-3.5 text-status-healthy" />;
      case "recovery_blocked":
        return <ShieldAlert className="w-3.5 h-3.5 text-status-warning" />;
      case "incident_resolved":
        return <CheckCircle2 className="w-3.5 h-3.5 text-status-healthy" />;
      default:
        return <Clock className="w-3.5 h-3.5 text-content-muted" />;
    }
  };

  if (events.length === 0) {
    return (
      <div className="py-6 text-center text-xs text-content-muted">
        No chronological timeline events available for this incident.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-border-subtle">
        {events.map((ev, idx) => (
          <div key={ev.id || idx} className="relative group">
            {/* Timeline Dot */}
            <div className="absolute -left-6 top-1 p-1 rounded-full bg-surface-elevated border border-border-subtle">
              {getEventIcon(ev.eventType)}
            </div>

            {/* Event Content Card */}
            <div className="p-3 rounded-xl bg-surface-subtle/70 border border-border-subtle space-y-1.5 transition-all hover:bg-surface-elevated">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-content-primary">{ev.title}</span>
                  <StatusBadge status={ev.status} label={ev.status.toUpperCase()} />
                </div>
                <span className="text-[11px] font-mono text-content-muted">
                  {new Date(ev.timestamp).toLocaleTimeString()}
                </span>
              </div>

              <p className="text-xs text-content-secondary leading-relaxed">{ev.description}</p>

              <div className="flex items-center justify-between pt-1 text-[10px] text-content-muted font-mono">
                <span>Source: {ev.source}</span>
                <span className="capitalize">
                  {ev.association.replace("_", " ")}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <p className="text-[11px] text-content-muted italic">
        * Timeline events are derived strictly from persistent SQLite timestamps and verified Ansible audit records.
      </p>
    </div>
  );
}
