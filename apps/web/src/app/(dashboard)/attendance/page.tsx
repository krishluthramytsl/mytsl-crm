'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { toast } from 'sonner';
import { Clock, Users, CheckCircle2, XCircle, AlertCircle, Calendar, LogIn, LogOut, Edit2, Trash2, Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  useTodayAttendance, useTeamAttendanceSummary, useMarkAttendance,
  useUpdateAttendance, useDeleteAttendance, useAttendanceStats,
} from '@/hooks/useAttendance';

const STATUS_COLORS: Record<string, string> = {
  present: 'bg-green-100 text-green-700',
  absent: 'bg-red-100 text-red-700',
  late: 'bg-yellow-100 text-yellow-700',
  half_day: 'bg-orange-100 text-orange-700',
  work_from_home: 'bg-blue-100 text-blue-700',
  on_leave: 'bg-purple-100 text-purple-700',
};

const STATUS_LABELS: Record<string, string> = {
  present: 'Present',
  absent: 'Absent',
  late: 'Late',
  half_day: 'Half Day',
  work_from_home: 'WFH',
  on_leave: 'On Leave',
};

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

export default function AttendancePage() {
  const { data: session } = useSession();
  const user = (session as any)?.user;
  const isAdmin = user?.role === 'admin' || user?.role === 'manager';

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [showMarkDialog, setShowMarkDialog] = useState(false);
  const [editRecord, setEditRecord] = useState<any>(null);
  const [markForm, setMarkForm] = useState({
    userId: '', date: format(now, 'yyyy-MM-dd'), status: 'present',
    checkIn: '', checkOut: '', breakMins: '0', location: '', notes: '',
  });

  const { data: todayData = [], refetch: refetchToday } = useTodayAttendance();
  const { data: teamSummary = [] } = useTeamAttendanceSummary({ month, year });
  const { data: stats } = useAttendanceStats({ month, year });
  const markAttendance = useMarkAttendance();
  const updateAttendance = useUpdateAttendance();
  const deleteAttendance = useDeleteAttendance();

  const presentToday = todayData.filter((r: any) => r.status === 'present' || r.status === 'late').length;
  const absentToday = todayData.filter((r: any) => r.status === 'absent').length;
  const wfhToday = todayData.filter((r: any) => r.status === 'work_from_home').length;
  const lateToday = todayData.filter((r: any) => r.status === 'late').length;

  function prevMonth() {
    if (month === 1) { setMonth(12); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  }
  function nextMonth() {
    if (month === 12) { setMonth(1); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  }

  async function submitMark(e: React.FormEvent) {
    e.preventDefault();
    try {
      const body: any = { ...markForm };
      if (!body.checkIn) delete body.checkIn;
      if (!body.checkOut) delete body.checkOut;
      if (!body.location) delete body.location;
      if (!body.notes) delete body.notes;
      body.breakMins = parseInt(body.breakMins) || 0;

      if (editRecord) {
        await updateAttendance.mutateAsync({ id: editRecord.id, ...body });
        toast.success('Attendance updated');
      } else {
        await markAttendance.mutateAsync(body);
        toast.success('Attendance marked');
      }
      setShowMarkDialog(false);
      setEditRecord(null);
    } catch { /* global MutationCache */ }
  }

  async function handleDelete(id: string) {
    try {
      await deleteAttendance.mutateAsync(id);
      toast.success('Record deleted');
    } catch { /* global MutationCache */ }
  }

  function openEdit(rec: any) {
    setEditRecord(rec);
    setMarkForm({
      userId: rec.userId,
      date: format(new Date(rec.date), 'yyyy-MM-dd'),
      status: rec.status,
      checkIn: rec.checkIn ? format(new Date(rec.checkIn), "HH:mm") : '',
      checkOut: rec.checkOut ? format(new Date(rec.checkOut), "HH:mm") : '',
      breakMins: String(rec.breakMins ?? 0),
      location: rec.location ?? '',
      notes: rec.notes ?? '',
    });
    setShowMarkDialog(true);
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Attendance</h1>
          <p className="text-muted-foreground text-sm">{format(now, 'EEEE, MMMM d, yyyy')}</p>
        </div>
        {isAdmin && (
          <Button onClick={() => { setEditRecord(null); setMarkForm({ userId: '', date: format(now, 'yyyy-MM-dd'), status: 'present', checkIn: '', checkOut: '', breakMins: '0', location: '', notes: '' }); setShowMarkDialog(true); }}>
            <Plus className="w-4 h-4 mr-2" /> Mark Attendance
          </Button>
        )}
      </div>

      {/* Today Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Present Today', value: presentToday, icon: CheckCircle2, color: 'text-green-600' },
          { label: 'Absent Today', value: absentToday, icon: XCircle, color: 'text-red-600' },
          { label: 'Working from Home', value: wfhToday, icon: Users, color: 'text-blue-600' },
          { label: 'Late Arrivals', value: lateToday, icon: AlertCircle, color: 'text-yellow-600' },
        ].map(item => (
          <Card key={item.label}>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <item.icon className={`w-8 h-8 ${item.color}`} />
                <div>
                  <p className="text-2xl font-bold">{item.value}</p>
                  <p className="text-xs text-muted-foreground">{item.label}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="today">
        <TabsList>
          <TabsTrigger value="today">Today's Log</TabsTrigger>
          <TabsTrigger value="summary">Monthly Summary</TabsTrigger>
        </TabsList>

        {/* Today Tab */}
        <TabsContent value="today" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Today — {format(now, 'MMMM d, yyyy')}</CardTitle>
            </CardHeader>
            <CardContent>
              {todayData.length === 0 ? (
                <p className="text-muted-foreground text-sm py-8 text-center">No attendance records yet for today.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-muted-foreground">
                        <th className="text-left py-2 pr-4">Team Member</th>
                        <th className="text-left py-2 pr-4">Status</th>
                        <th className="text-left py-2 pr-4">Check In</th>
                        <th className="text-left py-2 pr-4">Check Out</th>
                        <th className="text-left py-2 pr-4">Work Hours</th>
                        <th className="text-left py-2 pr-4">Location</th>
                        {isAdmin && <th className="text-right py-2">Actions</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {todayData.map((rec: any) => (
                        <tr key={rec.id} className="border-b last:border-0 hover:bg-muted/30">
                          <td className="py-3 pr-4">
                            <div>
                              <p className="font-medium">{rec.user?.name}</p>
                              <p className="text-xs text-muted-foreground">{rec.user?.role?.replace('_', ' ')}</p>
                            </div>
                          </td>
                          <td className="py-3 pr-4">
                            <Badge className={STATUS_COLORS[rec.status]}>{STATUS_LABELS[rec.status]}</Badge>
                            {rec.isLate && rec.lateByMins > 0 && (
                              <p className="text-xs text-yellow-600 mt-0.5">{rec.lateByMins}m late</p>
                            )}
                          </td>
                          <td className="py-3 pr-4">
                            {rec.checkIn ? (
                              <span className="flex items-center gap-1 text-green-600">
                                <LogIn className="w-3 h-3" />{format(new Date(rec.checkIn), 'HH:mm')}
                              </span>
                            ) : '—'}
                          </td>
                          <td className="py-3 pr-4">
                            {rec.checkOut ? (
                              <span className="flex items-center gap-1 text-red-600">
                                <LogOut className="w-3 h-3" />{format(new Date(rec.checkOut), 'HH:mm')}
                              </span>
                            ) : '—'}
                          </td>
                          <td className="py-3 pr-4">
                            {rec.workHours ? `${rec.workHours}h` : '—'}
                          </td>
                          <td className="py-3 pr-4 text-muted-foreground">{rec.location || '—'}</td>
                          {isAdmin && (
                            <td className="py-3 text-right">
                              <div className="flex justify-end gap-1">
                                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(rec)}>
                                  <Edit2 className="w-3 h-3" />
                                </Button>
                                <Button size="icon" variant="ghost" className="h-7 w-7 text-red-500" onClick={() => handleDelete(rec.id)}>
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Monthly Summary Tab */}
        <TabsContent value="summary" className="space-y-4">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" onClick={prevMonth}><ChevronLeft className="w-4 h-4" /></Button>
            <span className="font-medium w-32 text-center">{MONTHS[month - 1]} {year}</span>
            <Button variant="outline" size="icon" onClick={nextMonth}><ChevronRight className="w-4 h-4" /></Button>
          </div>

          {stats && (
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
              {[
                { label: 'Present', value: stats.present, color: 'text-green-600' },
                { label: 'Absent', value: stats.absent, color: 'text-red-600' },
                { label: 'Late', value: stats.late, color: 'text-yellow-600' },
                { label: 'Half Day', value: stats.halfDay, color: 'text-orange-600' },
                { label: 'WFH', value: stats.wfh, color: 'text-blue-600' },
                { label: 'On Leave', value: stats.onLeave, color: 'text-purple-600' },
              ].map(s => (
                <Card key={s.label}>
                  <CardContent className="pt-4 pb-4 text-center">
                    <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
                    <p className="text-xs text-muted-foreground">{s.label}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Team Summary — {MONTHS[month - 1]} {year}</CardTitle>
            </CardHeader>
            <CardContent>
              {teamSummary.length === 0 ? (
                <p className="text-muted-foreground text-sm py-8 text-center">No data for this period.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-muted-foreground">
                        <th className="text-left py-2 pr-4">Name</th>
                        <th className="text-left py-2 pr-4">Role</th>
                        <th className="text-center py-2 pr-4 text-green-600">Present</th>
                        <th className="text-center py-2 pr-4 text-red-600">Absent</th>
                        <th className="text-center py-2 pr-4 text-yellow-600">Late</th>
                        <th className="text-center py-2 pr-4 text-orange-600">Half</th>
                        <th className="text-center py-2 pr-4 text-blue-600">WFH</th>
                        <th className="text-center py-2 pr-4 text-purple-600">Leave</th>
                        <th className="text-right py-2">Hrs</th>
                      </tr>
                    </thead>
                    <tbody>
                      {teamSummary.map((row: any) => (
                        <tr key={row.user.id} className="border-b last:border-0 hover:bg-muted/30">
                          <td className="py-3 pr-4 font-medium">{row.user.name}</td>
                          <td className="py-3 pr-4 text-muted-foreground capitalize">{row.user.role?.replace('_', ' ')}</td>
                          <td className="py-3 pr-4 text-center">{row.present}</td>
                          <td className="py-3 pr-4 text-center">{row.absent}</td>
                          <td className="py-3 pr-4 text-center">{row.late}</td>
                          <td className="py-3 pr-4 text-center">{row.halfDay}</td>
                          <td className="py-3 pr-4 text-center">{row.wfh}</td>
                          <td className="py-3 pr-4 text-center">{row.onLeave}</td>
                          <td className="py-3 text-right text-muted-foreground">{row.totalWorkHours}h</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Mark / Edit Dialog */}
      <Dialog open={showMarkDialog} onOpenChange={setShowMarkDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editRecord ? 'Edit Attendance' : 'Mark Attendance'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submitMark} className="space-y-4">
            {!editRecord && (
              <div className="space-y-1">
                <Label>Team Member (User ID)</Label>
                <Input
                  placeholder="User ID"
                  value={markForm.userId}
                  onChange={e => setMarkForm(p => ({ ...p, userId: e.target.value }))}
                  required
                />
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Date</Label>
                <Input type="date" value={markForm.date} onChange={e => setMarkForm(p => ({ ...p, date: e.target.value }))} required />
              </div>
              <div className="space-y-1">
                <Label>Status</Label>
                <Select value={markForm.status} onValueChange={v => setMarkForm(p => ({ ...p, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(STATUS_LABELS).map(([v, l]) => (
                      <SelectItem key={v} value={v}>{l}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Check In</Label>
                <Input type="time" value={markForm.checkIn} onChange={e => setMarkForm(p => ({ ...p, checkIn: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label>Check Out</Label>
                <Input type="time" value={markForm.checkOut} onChange={e => setMarkForm(p => ({ ...p, checkOut: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Break (mins)</Label>
                <Input type="number" value={markForm.breakMins} onChange={e => setMarkForm(p => ({ ...p, breakMins: e.target.value }))} min="0" />
              </div>
              <div className="space-y-1">
                <Label>Location</Label>
                <Input placeholder="Office / WFH" value={markForm.location} onChange={e => setMarkForm(p => ({ ...p, location: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Notes</Label>
              <Textarea value={markForm.notes} onChange={e => setMarkForm(p => ({ ...p, notes: e.target.value }))} rows={2} />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowMarkDialog(false)}>Cancel</Button>
              <Button type="submit" disabled={markAttendance.isPending || updateAttendance.isPending}>
                {editRecord ? 'Update' : 'Mark'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
