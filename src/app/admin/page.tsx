import { redirect } from "next/navigation";
import { validateRequest } from "~/server/auth"; 
import { api } from "~/trpc/server"; 
import { 
  Users, 
  LayoutDashboard, 
  ShieldCheck, 
  Trash2, 
  Activity,
  CheckCircle2,
  Clock,
  AlertCircle
} from "lucide-react";
import Link from "next/link";

/**
 * ADMIN DASHBOARD PAGE
 * Requirement 2: RBAC - System Oversight & User Management
 */
export default async function AdminDashboardPage() {
  // 1. SECURITY GATE: Verify identity and role on the server
  const { user } = await validateRequest();

  if (!user || user.role !== "admin") {
    return redirect("/");
  }

  // 2. DATA FETCHING: Parallel fetch for system oversight
  const stats = await api.admin.getStats();
  const allUsers = await api.admin.listUsers();

  // Helper for status colors
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed": return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      case "in-progress": return <Clock className="w-4 h-4 text-amber-500" />;
      default: return <AlertCircle className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50">
      {/* Top Header */}
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-2 rounded-lg">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-black text-slate-900 uppercase tracking-tight">Admin Console</h1>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">System Oversight</p>
            </div>
          </div>
          <Link href="/" className="text-xs font-bold text-slate-500 hover:text-blue-600 transition-colors">
            Back to App
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* STATS GRID: Requirement - System Oversight */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
            <div className="flex justify-between items-start mb-4">
              <div className="p-2 bg-blue-50 rounded-xl">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg">LIVE</span>
            </div>
            <p className="text-2xl font-black text-slate-900">{stats.totalUsers}</p>
            <p className="text-xs font-bold text-slate-500 uppercase">Registered Users</p>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
            <div className="flex justify-between items-start mb-4">
              <div className="p-2 bg-purple-50 rounded-xl">
                <LayoutDashboard className="w-5 h-5 text-purple-600" />
              </div>
            </div>
            <p className="text-2xl font-black text-slate-900">{stats.totalTasks}</p>
            <p className="text-xs font-bold text-slate-500 uppercase">Global Tasks</p>
          </div>

          {stats.statusBreakdown.map((item) => (
            <div key={item.status} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
              <div className="flex justify-between items-start mb-4">
                <div className="p-2 bg-slate-50 rounded-xl">
                  {getStatusIcon(item.status)}
                </div>
              </div>
              <p className="text-2xl font-black text-slate-900">{item.count}</p>
              <p className="text-xs font-bold text-slate-500 uppercase">{item.status} Tasks</p>
            </div>
          ))}
        </section>

        {/* USER MANAGEMENT: Requirement - Monitoring & Oversight */}
        <section className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600" />
              <h2 className="font-black text-slate-900 uppercase text-sm tracking-tight">User Management Directory</h2>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50">
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">User Details</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Access Level</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/30 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center font-black text-slate-400 group-hover:bg-blue-100 group-hover:text-blue-600 transition-colors">
                          {u.username.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-black text-slate-900">{u.username}</p>
                          <p className="text-[10px] text-slate-400 font-bold tracking-tight">ID: {u.id.substring(0, 8)}...</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        u.role === 'admin' 
                        ? 'bg-purple-100 text-purple-700' 
                        : 'bg-blue-50 text-blue-700'
                      }`}>
                        {u.role === 'admin' && <ShieldCheck className="w-3 h-3 mr-1" />}
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {u.id !== user.id ? (
                        <button className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      ) : (
                        <span className="text-[10px] font-black text-slate-300 uppercase italic">Current User</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}