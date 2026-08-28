import React, { useState, useEffect } from "react";
import { api } from "@/services/api";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Users, Search, Loader2 } from "lucide-react";

export const MemberManagement: React.FC = () => {
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchMembers = async () => {
    setLoading(true);
    try {
      const data = await api.retreats.getMembers();
      setMembers(data);
    } catch (err) {
      console.error("Error fetching members", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  const filteredMembers = members.filter((member) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;
    return (
      member.fullName.toLowerCase().includes(query) ||
      (member.dharmaName && member.dharmaName.toLowerCase().includes(query)) ||
      (member.identityCard && member.identityCard.includes(query)) ||
      (member.phoneNumber && member.phoneNumber.includes(query))
    );
  });

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden font-sans">
      {/* Table Container - Fixed Thead & Padding */}
      <Card className="border border-stone-200 shadow-xs bg-white rounded-2xl flex flex-col flex-1 min-h-0 overflow-hidden">
        <CardHeader className="bg-stone-50/70 border-b border-stone-200 px-4 py-3 shrink-0 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-emerald-600" />
            <CardTitle className="text-sm font-bold text-stone-900">
              Danh Sách Tu Sinh ({filteredMembers.length})
            </CardTitle>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <Input
                placeholder="Tìm theo Tên, Pháp danh, CCCD, SĐT..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs rounded-xl border-stone-300 font-medium bg-white"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchMembers}
              disabled={loading}
              className="h-9 px-3 text-xs font-bold border-stone-300 text-stone-700 hover:bg-stone-100 rounded-xl flex items-center gap-1.5 shadow-xs shrink-0"
            >
              <Loader2 className={`h-3.5 w-3.5 ${loading ? "animate-spin text-emerald-600" : "text-stone-500"}`} />
              <span className="hidden sm:inline">Tải lại</span>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-4 flex-1 min-h-0 overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-stone-400 text-xs">
              <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-emerald-600" />
              Đang tải danh sách thành viên...
            </div>
          ) : filteredMembers.length === 0 ? (
            <div className="p-12 text-center text-stone-400 text-xs">
              Không tìm thấy tu sinh nào phù hợp với từ khóa tìm kiếm.
            </div>
          ) : (
            <div className="h-full overflow-y-auto border border-stone-200 rounded-xl relative">
              <Table>
                <TableHeader className="sticky top-0 bg-stone-100/95 z-20 border-b border-stone-200 shadow-xs">
                  <TableRow className="h-10">
                    <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">Họ & Tên</TableHead>
                    <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">Pháp Danh</TableHead>
                    <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider text-center w-24">Năm Sinh</TableHead>
                    <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider text-center w-24">Giới Tính</TableHead>
                    <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">Số Điện Thoại</TableHead>
                    <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">Số CCCD</TableHead>
                    <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider text-center w-36">Số Khóa Đăng Ký</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMembers.map((member, idx) => (
                    <TableRow key={idx} className="hover:bg-emerald-50/40 text-xs transition-colors border-b border-stone-100">
                      <TableCell className="font-bold text-stone-900">{member.fullName}</TableCell>
                      <TableCell className="text-stone-600 font-medium italic">{member.dharmaName || "—"}</TableCell>
                      <TableCell className="text-center text-stone-600">{member.birthYear || "—"}</TableCell>
                      <TableCell className="text-center font-medium text-stone-700">{member.gender || "—"}</TableCell>
                      <TableCell className="text-stone-700">
                        <div>{member.phoneNumber}</div>
                        {member.emergencyPhone && (
                          <div className="text-[10px] text-stone-400 font-normal">
                            KC: {member.emergencyPhone}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-stone-600 text-[11px]">{member.identityCard}</TableCell>
                      <TableCell className="text-center font-bold text-emerald-700 text-xs">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                          {member.totalRegistrations} khóa
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
