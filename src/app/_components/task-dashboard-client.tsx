"use client";

import { useState } from "react";
// Using the standard T3/Next.js alias to resolve the tRPC react hooks
import { api } from "@/trpc/react";

interface User {
  id: string;
  username: string;
  role: "user" | "admin";
}

/**
 * CLIENT COMPONENT: TaskDashboardClient
 * Handles the interactive UI logic for the Task Manager.
 * Exported as default to ensure compatibility with the Home page import.
 */
export default function TaskDashboardClient({ user }: { user: User }) {
  // --- Form State ---
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");

  // --- UI Filter State ---
  const [filterPriority, setFilterPriority] = useState<string>("all");

  const utils = api.useUtils();
  
  // 1. Fetching tasks based on selected priority filters
  const tasks = api.task.getTasks.useQuery({ 
    limit: 50,
    priority: filterPriority === "all" ? undefined : (filterPriority as any)
  });

  // 2. Task Mutations (CRUD Operations)
  const createTask = api.task.createTask.useMutation({
    onSuccess: async () => {
      setTitle("");
      setDescription("");
      setPriority("medium");
      await utils.task.getTasks.invalidate();
    },
  });

  const updateTask = api.task.updateTask.useMutation({
    onSuccess: () => utils.task.getTasks.invalidate(),
  });

  const deleteTask = api.task.deleteTask.useMutation({
    onSuccess: () => utils.task.getTasks.invalidate(),
  });

  // --- Event Handlers ---
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    createTask.mutate({ title, description, priority });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Create Section: Left Column */}
      <aside className="lg:col-span-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sticky top-28">
          <h2 className="mb-6 text-lg font-bold text-slate-800">New Objective</h2>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-1.5 block text-[10px] font-black uppercase text-slate-400">Title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all"
                placeholder="What needs to be done?"
              />
            </div>
            
            <div>
              <label className="mb-1.5 block text-[10px] font-black uppercase text-slate-400">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as any)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
              >
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-[10px] font-black uppercase text-slate-400">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
                rows={3}
                placeholder="Context or details..."
              />
            </div>

            <button
              type="submit"
              disabled={createTask.isPending}
              className="w-full rounded-xl bg-slate-900 py-4 text-sm font-bold text-white transition-all hover:bg-slate-800 active:scale-[0.98] disabled:opacity-50 shadow-lg shadow-slate-200"
            >
              {createTask.isPending ? "Assigning..." : "Add to Board"}
            </button>
          </form>
        </div>
      </aside>

      {/* List Section: Right Column */}
      <section className="lg:col-span-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm min-h-[500px]">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-bold text-slate-800">Workspace Tasks</h2>
            
            <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl">
              <button 
                onClick={() => setFilterPriority("all")}
                className={`px-3 py-1.5 text-[10px] font-black uppercase rounded-lg transition-all ${filterPriority === "all" ? "bg-white shadow-sm text-blue-600" : "text-slate-500 hover:text-slate-700"}`}
              >
                All
              </button>
              <button 
                onClick={() => setFilterPriority("high")}
                className={`px-3 py-1.5 text-[10px] font-black uppercase rounded-lg transition-all ${filterPriority === "high" ? "bg-white shadow-sm text-red-600" : "text-slate-500 hover:text-slate-700"}`}
              >
                Urgent
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {tasks.data?.items.map((task) => (
              <div key={task.id} className="group relative flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/50 p-5 hover:bg-white hover:shadow-xl hover:shadow-slate-200/50 transition-all">
                <div className="flex-1 pr-4">
                  <div className="flex items-center gap-2.5 mb-1.5">
                    <span className={`h-2 w-2 rounded-full ${
                      task.priority === 'high' ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]' : 
                      task.priority === 'medium' ? 'bg-amber-500' : 'bg-slate-300'
                    }`} />
                    <h3 className={`font-bold tracking-tight ${task.status === 'completed' ? 'text-slate-400 line-through' : 'text-slate-800'}`}>
                      {task.title}
                    </h3>
                  </div>
                  {task.description && (
                    <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">{task.description}</p>
                  )}
                  {/* RBAC Visibility: Admin sees owner details */}
                  {user.role === 'admin' && (
                    <div className="mt-2 flex items-center gap-1.5 border-t border-slate-100 pt-2">
                      <span className="text-[9px] font-black uppercase text-slate-400">Owner ID:</span>
                      <span className="text-[9px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded truncate max-w-[150px]">
                        {task.userId}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {task.status !== 'completed' && (
                    <button 
                      onClick={() => updateTask.mutate({ id: task.id, status: 'completed' })}
                      className="rounded-xl bg-emerald-500 px-4 py-2 text-[10px] font-black uppercase text-white hover:bg-emerald-600 transition-all shadow-md active:scale-95"
                    >
                      Done
                    </button>
                  )}
                  <button 
                    onClick={() => { if(confirm("Permanently delete this task?")) deleteTask.mutate({ id: task.id }) }}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-[10px] font-black uppercase text-red-500 hover:bg-red-50 hover:border-red-100 transition-all active:scale-95"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}

            {!tasks.isLoading && tasks.data?.items.length === 0 && (
              <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                <div className="text-4xl mb-4">📭</div>
                <p className="text-sm font-medium">Workspace is clear.</p>
              </div>
            )}

            {tasks.isLoading && (
              <div className="py-20 text-center animate-pulse text-slate-400 text-sm font-medium">
                Syncing workspace...
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}