'use client';

import { useState } from 'react';
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { toast } from 'sonner';
import { Clock, LogIn, LogOut, Calendar, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useMyAttendance, useMyAttendanceStats, useCheckIn, useCheckOut, useTodayAttendance } from '@/hooks/useAttendance';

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

export default function MyAttendancePage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [showCheckInDialog, setShowCheckInDialog] = useState(false);
  const [showCheckOutDialog, setShowCheckOutDialog] = useState(false);
  const [checkInForm, setCheckInForm] = useState({ location: '', notes: '' });
  const [checkOutForm, setCheckOutForm] = useState({ breakMins: '0', notes: '' });

  const startDate = format(new Date(year, month - 1, 1), 'yyyy-MM-dd');
  const endDate = format(new Date(year, month, 0), 'yyyy-MM-dd');

  const { data: myData } = useMyAttendance({ startDate, endDate, limit: 100 });
  const { data: stats } = useMyAttendanceStats({ month, year });
  const { data: todayData = [] } = useTodayAttendance();
  const checkIn = useCheckIn();
  const checkOut = useCheckOut();

  const records = myData?.data ?? [];

  // Check today's status from todayData (filter by current user via session — we'll rely on the /my endpoint filtering)
  const todayRecord = records.find((r: any) => {
    const d = new Date(r.date);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  });

  const hasCheckedIn = !!todayRecord?.checkIn;
  const hasCheckedOut = !!todayRecord?.checkOut;

  function prevMonth() {
    if (month === 1) { setMonth(12); setYear(y => y - 1); } else setMonth(m => m - 1);
  }
  function nextMonth() {
    if (month === 12) { setMonth(1); setYear(y => y + 1); } else setMonth(m => m + 1);
  }

  async function submitCheckIn(e: React.FormEvent) {
    e.preventDefault();
    try {
      await checkIn.mutateAsync(checkInForm);
      toast.success('Checked in successfully!');
      setShowCheckInDialog(false);
    } catch { /* global MutationCache */ }
  }

  async function submitCheckOut(e: React.FormEvent) {
    e.preventDefault();
    try {
      await checkOut.mutateAsync({ ...checkOutForm, breakMins: parseInt(checkOutForm.breakMins) || 0 });
      toast.success('Checked out successfully!');
      setShowCheckOutDialog(false);
    } catch { /* global MutationCache */ }
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">My Attendance</h1>
          <p className="text-muted-foreground text-sm">{format(now, 'EEEE, MMMM d, yyyy')}</p>
        </div>
        <div className="flex gap-2">
          {!hasCheckedIn && (
            <Button onClick={() => setShowCheckInDialog(true)} className="bg-green-600 hover:bg-green-700">
              <LogIn className="w-4 h-4 mr-2" /> Check In
            </Button>
          )}
          {hasCheckedIn && !hasCheckedOut && (
            <Button onClick={() => setShowCheckOutDialog(true)} variant="outline">
              <LogOut className="w-4 h-4 mr-2" /> Check Out
            </Button>
          )}
        </div>
      </div>

      {/* Today Card */}
      <Card className={todayRecord ? 'border-green-200 bg-green-50/30 dark:bg-green-950/10' : 'border-dashed'}>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Calendar className="w-4 h-4" /> Today
          </CardTitle>
        </CardHeader>
        <CardContent>
          {todayRecord ? (
            <div className="flex flex-wrap gap-6">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Status</p>
                <Badge className={STATUS_COLORS[todayRecord.status]}>{STATUS_LABELS[todayRecord.status]}</Badge>
                {todayRecord.isLate && <p className="text-xs text-yellow-600 mt-1">{todayRecord.lateByMins}m late</p>}
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Check In</p>
                <p className="font-medium flex items-center gap-1 text-green-600">
                  <LogIn className="w-3.5 h-3.5" />
                  {todayRecord.checkIn ? format(new Date(todayRecord.checkIn), 'HH:mm') : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Check Out</p>
                <p className="font-medium flex items-center gap-1 text-red-500">
                  <LogOut className="w-3.5 h-3.5" />
                  {todayRecord.checkOut ? format(new Date(todayRecord.checkOut), 'HH:mm') : '—'}
                </p>
              </div>
              {todayRecord.workHours && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Work Hours</p>
                  <p className="font-medium flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />{todayRecord.workHours}h
                  </p>
                </div>
              )}
              {todayRecord.location && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Location</p>
                  <p className="font-medium flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />{todayRecord.location}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">You haven't checked in yet today.</p>
          )}
        </CardContent>
      </Card>

      {/* Monthly Stats */}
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

      {stats && (
        <Card>
          <CardContent className="pt-4 pb-4 flex gap-6">
            <div>
              <p className="text-xs text-muted-foreground">Avg Work Hours</p>
              <p className="text-lg font-bold">{stats.avgWorkHours?.toFixed(1)}h</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Work Hours</p>
              <p className="text-lg font-bold">{stats.totalWorkHours?.toFixed(1)}h</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Attendance %</p>
              <p className="text-lg font-bold">
                {stats.total > 0 ? Math.round(((stats.present + stats.late + stats.halfDay + stats.wfh) / stats.total) * 100) : 0}%
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* History Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Attendance Log — {MONTHS[month - 1]} {year}</CardTitle>
        </CardHeader>
        <CardContent>
          {records.length === 0 ? (
            <p className="text-muted-foreground text-sm py-8 text-center">No records for this period.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="text-left py-2 pr-4">Date</th>
                    <th className="text-left py-2 pr-4">Status</th>
                    <th className="text-left py-2 pr-4">Check In</th>
                    <th className="text-left py-2 pr-4">Check Out</th>
                    <th className="text-left py-2 pr-4">Work Hours</th>
                    <th className="text-left py-2 pr-4">Break</th>
                    <th className="text-left py-2">Location</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((rec: any) => (
                    <tr key={rec.id} className="border-b last:border-0 hover:bg-muted/30">
                      <td className="py-3 pr-4 font-medium">{format(new Date(rec.date), 'EEE, MMM d')}</td>
                      <td className="py-3 pr-4">
                        <Badge className={STATUS_COLORS[rec.status]}>{STATUS_LABELS[rec.status]}</Badge>
                        {rec.isLate && <p className="text-xs text-yellow-600 mt-0.5">{rec.lateByMins}m late</p>}
                      </td>
                      <td className="py-3 pr-4">{rec.checkIn ? format(new Date(rec.checkIn), 'HH:mm') : '—'}</td>
                      <td className="py-3 pr-4">{rec.checkOut ? format(new Date(rec.checkOut), 'HH:mm') : '—'}</td>
                      <td className="py-3 pr-4">{rec.workHours ? `${rec.workHours}h` : '—'}</td>
                      <td className="py-3 pr-4">{rec.breakMins ? `${rec.breakMins}m` : '—'}</td>
                      <td className="py-3 text-muted-foreground">{rec.location || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Check In Dialog */}
      <Dialog open={showCheckInDialog} onOpenChange={setShowCheckInDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Check In — {format(now, 'HH:mm')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submitCheckIn} className="space-y-4">
            <div className="space-y-1">
              <Label>Location</Label>
              <Input
                placeholder="e.g. Office, Home, Client Site"
                value={checkInForm.location}
                onChange={e => setCheckInForm(p => ({ ...p, location: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>Notes (optional)</Label>
              <Textarea value={checkInForm.notes} onChange={e => setCheckInForm(p => ({ ...p, notes: e.target.value }))} rows={2} />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowCheckInDialog(false)}>Cancel</Button>
              <Button type="submit" disabled={checkIn.isPending} className="bg-green-600 hover:bg-green-700">Check In</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Check Out Dialog */}
      <Dialog open={showCheckOutDialog} onOpenChange={setShowCheckOutDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Check Out — {format(now, 'HH:mm')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submitCheckOut} className="space-y-4">
            <div className="space-y-1">
              <Label>Break Duration (minutes)</Label>
              <Input
                type="number"
                min="0"
                value={checkOutForm.breakMins}
                onChange={e => setCheckOutForm(p => ({ ...p, breakMins: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>Notes (optional)</Label>
              <Textarea value={checkOutForm.notes} onChange={e => setCheckOutForm(p => ({ ...p, notes: e.target.value }))} rows={2} />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowCheckOutDialog(false)}>Cancel</Button>
              <Button type="submit" disabled={checkOut.isPending}>Check Out</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
