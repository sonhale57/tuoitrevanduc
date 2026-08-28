import React, { useEffect, useState } from "react";
import { api } from "@/services/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users, FileText, CalendarDays, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

export const Dashboard: React.FC = () => {
  const [stats, setStats] = useState({
    users: 0,
    contents: 0,
    events: 0,
  });
  const [recentEvents, setRecentEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const [users, contents, events] = await Promise.all([
        api.system.getUsers(),
        api.contents.getAll(),
        api.events.getAll(),
      ]);
      setStats({
        users: users.length,
        contents: contents.length,
        events: events.length,
      });
      setRecentEvents(events.slice(0, 5));
    } catch (err) {
      console.error("Error loading dashboard statistics", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const metricCards = [
    {
      title: "Tổng số Tu sinh",
      value: stats.users,
      desc: "Tài khoản đăng ký trên hệ thống",
      icon: Users,
      color: "border-l-emerald-600",
      bgColor: "bg-emerald-50 text-emerald-700",
    },
    {
      title: "Bài viết & Nội dung",
      value: stats.contents,
      desc: "Bài chia sẻ, banner quảng cáo",
      icon: FileText,
      color: "border-l-sky-600",
      bgColor: "bg-sky-50 text-sky-700",
    },
    {
      title: "Số lượng Sự kiện",
      value: stats.events,
      desc: "Khóa tu học & dã ngoại tâm linh",
      icon: CalendarDays,
      color: "border-l-amber-600",
      bgColor: "bg-amber-50 text-amber-700",
    },
  ];

  return (
    <div className="flex-1 min-h-0 overflow-y-auto space-y-4 font-sans pr-1">
      {/* Metrics Row */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {metricCards.map((card) => (
          <Card key={card.title} className={`border border-stone-200 border-l-4 ${card.color} bg-white shadow-xs rounded-2xl`}>
            <CardHeader className="flex flex-row items-center justify-between pb-2 p-4">
              <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">{card.title}</span>
              <div className={`p-2 rounded-xl ${card.bgColor}`}>
                <card.icon className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              {loading ? (
                <div className="h-8 w-16 bg-stone-100 animate-pulse rounded-lg" />
              ) : (
                <div className="text-2xl font-black text-stone-900">{card.value}</div>
              )}
              <p className="text-[11px] text-stone-400 mt-0.5">{card.desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Grid split */}
      <div className="grid lg:grid-cols-3 gap-5">
        {/* Recent Events Table */}
        <Card className="lg:col-span-2 border border-stone-200 bg-white shadow-xs rounded-2xl overflow-hidden flex flex-col">
          <CardHeader className="bg-stone-50/70 border-b border-stone-200 px-4 py-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="font-heading text-sm font-bold text-stone-900">Sự kiện & Khóa tu mới nhất</CardTitle>
            </div>
            <Link to="/admin/events" className="text-xs font-bold text-emerald-700 flex items-center gap-0.5 hover:underline">
              Quản lý <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="p-4">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-10 bg-stone-100 animate-pulse rounded-xl" />
                ))}
              </div>
            ) : recentEvents.length === 0 ? (
              <div className="text-center py-8 text-stone-400 text-xs">Chưa có sự kiện nào.</div>
            ) : (
              <div className="border border-stone-200 rounded-xl overflow-hidden">
                <Table>
                  <TableHeader className="bg-stone-100/90">
                    <TableRow className="h-9">
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase">Tên sự kiện / Khóa tu</TableHead>
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase">Thời gian</TableHead>
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase">Địa điểm</TableHead>
                      <TableHead className="text-right text-[11px] font-extrabold text-stone-700 uppercase">Đăng ký</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentEvents.map((event) => (
                      <TableRow key={event.id} className="hover:bg-stone-50 text-xs">
                        <TableCell className="font-bold text-stone-900 max-w-[200px] truncate">{event.title}</TableCell>
                        <TableCell className="text-xs text-stone-500 font-medium">
                          {new Date(event.date).toLocaleDateString("vi-VN")}
                        </TableCell>
                        <TableCell className="text-xs text-stone-500 max-w-[150px] truncate">
                          {event.location || "—"}
                        </TableCell>
                        <TableCell className="text-right text-xs font-bold text-emerald-700">
                          {event.attendingCount} / {event.interestedCount}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Operations panel */}
        <Card className="border border-stone-200 bg-white shadow-xs rounded-2xl overflow-hidden">
          <CardHeader className="bg-stone-50/70 border-b border-stone-200 px-4 py-3">
            <CardTitle className="font-heading text-sm font-bold text-stone-900">Thao tác nhanh</CardTitle>
          </CardHeader>
          <CardContent className="p-4 flex flex-col gap-2.5">
            <Link to="/admin/content" className="flex items-center justify-between p-3 bg-emerald-50 hover:bg-emerald-100/80 rounded-xl transition-colors text-emerald-800 font-bold text-xs border border-emerald-200/60">
              <span className="flex items-center gap-2"><FileText className="h-4 w-4" /> Đăng bài viết mới</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link to="/admin/retreats" className="flex items-center justify-between p-3 bg-sky-50 hover:bg-sky-100/80 rounded-xl transition-colors text-sky-800 font-bold text-xs border border-sky-200/60">
              <span className="flex items-center gap-2"><CalendarDays className="h-4 w-4" /> Quản lý Khóa tu</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link to="/admin/system" className="flex items-center justify-between p-3 bg-stone-50 hover:bg-stone-100 rounded-xl transition-colors text-stone-700 font-bold text-xs border border-stone-200/80">
              <span className="flex items-center gap-2"><Users className="h-4 w-4" /> Phân quyền Thành viên</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
