import React, { useEffect, useState } from "react";
import { api } from "@/services/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users, FileText, CalendarDays, ClipboardCheck, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

export const Dashboard: React.FC = () => {
  const [stats, setStats] = useState({
    users: 0,
    contents: 0,
    events: 0,
    attendances: 0,
  });
  const [recentEvents, setRecentEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [users, contents, events, attendances] = await Promise.all([
          api.system.getUsers(),
          api.contents.getAll(),
          api.events.getAll(),
          api.attendance.getAll(),
        ]);
        setStats({
          users: users.length,
          contents: contents.length,
          events: events.length,
          attendances: attendances.length,
        });
        setRecentEvents(events.slice(0, 5));
      } catch (err) {
        console.error("Error loading dashboard statistics", err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const metricCards = [
    {
      title: "Tổng số Tu sinh",
      value: stats.users,
      desc: "Tài khoản đăng ký trên hệ thống",
      icon: Users,
      color: "border-l-primary",
      bgColor: "bg-primary/5",
      iconColor: "text-primary",
    },
    {
      title: "Bài viết & Nội dung",
      value: stats.contents,
      desc: "Bài chia sẻ, banner quảng cáo",
      icon: FileText,
      color: "border-l-accent",
      bgColor: "bg-accent/5",
      iconColor: "text-accent",
    },
    {
      title: "Số lượng Sự kiện",
      value: stats.events,
      desc: "Khóa tu học & dã ngoại tâm linh",
      icon: CalendarDays,
      color: "border-l-amber-600",
      bgColor: "bg-amber-500/5",
      iconColor: "text-amber-600",
    },
    {
      title: "Lượt Điểm danh",
      value: stats.attendances,
      desc: "Lượt tu sinh đã được điểm danh",
      icon: ClipboardCheck,
      color: "border-l-emerald-600",
      bgColor: "bg-emerald-500/5",
      iconColor: "text-emerald-600",
    },
  ];

  return (
    <div className="space-y-8 font-sans">
      {/* Metrics Row */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {metricCards.map((card) => (
          <Card key={card.title} className={`border border-stone-200 border-l-4 ${card.color} bg-white`}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="text-xs font-semibold text-stone-500 uppercase tracking-wider">{card.title}</span>
              <div className={`p-1.5 rounded-lg ${card.bgColor} ${card.iconColor}`}>
                <card.icon className="h-4.5 w-4.5" />
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="h-8 w-16 bg-stone-100 animate-pulse rounded" />
              ) : (
                <div className="text-3xl font-bold text-neutral-800">{card.value}</div>
              )}
              <p className="text-[11px] text-stone-400 mt-1">{card.desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Grid split */}
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Recent Events Table */}
        <Card className="lg:col-span-2 border border-stone-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="font-heading text-lg text-neutral-800">Sự kiện & Khóa tu mới nhất</CardTitle>
              <CardDescription className="text-xs">Theo dõi lịch trình các khóa tu chuẩn bị tổ chức</CardDescription>
            </div>
            <Link to="/admin/events" className="text-xs font-semibold text-primary flex items-center gap-0.5 hover:underline">
              Quản lý <ArrowUpRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-10 bg-stone-100 animate-pulse rounded" />
                ))}
              </div>
            ) : recentEvents.length === 0 ? (
              <div className="text-center py-8 text-stone-400 text-sm">Chưa có sự kiện nào.</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tên sự kiện / Khóa tu</TableHead>
                    <TableHead>Thời gian</TableHead>
                    <TableHead>Địa điểm</TableHead>
                    <TableHead className="text-right">Đăng ký / Tham gia</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentEvents.map((event) => (
                    <TableRow key={event.id}>
                      <TableCell className="font-medium text-stone-850 text-sm">{event.title}</TableCell>
                      <TableCell className="text-xs text-stone-500">
                        {new Date(event.date).toLocaleDateString("vi-VN")}
                      </TableCell>
                      <TableCell className="text-xs text-stone-500 max-w-[150px] truncate">
                        {event.location}
                      </TableCell>
                      <TableCell className="text-right text-xs font-semibold">
                        {event.attendingCount} / {event.interestedCount}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Quick Operations panel */}
        <Card className="border border-stone-200 bg-white">
          <CardHeader>
            <CardTitle className="font-heading text-lg text-neutral-800">Thao tác nhanh</CardTitle>
            <CardDescription className="text-xs">Các chức năng quản trị quan trọng</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Link to="/admin/attendance" className="flex items-center justify-between p-3.5 bg-primary/5 hover:bg-primary/10 rounded-xl transition-colors text-primary font-semibold text-sm">
              <span>Điểm danh tu sinh khóa tu</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link to="/admin/content" className="flex items-center justify-between p-3.5 bg-accent/5 hover:bg-accent/10 rounded-xl transition-colors text-accent font-semibold text-sm">
              <span>Đăng bài viết mới</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link to="/admin/system" className="flex items-center justify-between p-3.5 bg-stone-50 hover:bg-stone-100 rounded-xl transition-colors text-stone-700 font-semibold text-sm">
              <span>Phân quyền Ban quản trị</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
