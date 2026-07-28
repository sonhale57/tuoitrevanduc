import React, { useState, useEffect } from "react";
import { api } from "@/services/api";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Users, Search, Loader2, ShieldCheck } from "lucide-react";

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
      member.identityCard.includes(query) ||
      member.phoneNumber.includes(query)
    );
  });

  return (
    <div className="h-[calc(100vh-112px)] flex flex-col font-sans overflow-hidden">
      <Card className="border border-stone-200 bg-white flex flex-col flex-1 h-full min-h-0 overflow-hidden">
        <CardHeader className="shrink-0 pb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b">
          <div>
            <CardTitle className="font-heading text-lg text-neutral-800 flex items-center gap-1.5">
              <Users className="h-5 w-5 text-primary" />
              Hồ Sơ Tu Sinh & Thành Viên
            </CardTitle>
            <CardDescription className="text-xs">
              Thống kê danh sách thành viên tham gia khóa tu dựa trên số CCCD để ghi nhận lịch sử tu học.
            </CardDescription>
          </div>
          
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
            <Input
              placeholder="Tìm theo Tên, Pháp danh, CCCD..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs"
            />
          </div>
        </CardHeader>

        <CardContent className="flex-1 overflow-hidden p-0 px-6 py-4 flex flex-col">
          {loading ? (
            <div className="py-20 text-center text-stone-400 text-sm animate-pulse flex-1 flex items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-primary mr-2" />
              Đang tải danh sách thành viên...
            </div>
          ) : filteredMembers.length === 0 ? (
            <div className="py-12 text-center text-stone-450 text-sm flex-1 flex flex-col items-center justify-center gap-4">
              <img src="/images/404.png" alt="Không tìm thấy" className="max-w-[200px] h-auto opacity-75 object-contain" />
              <span>Không tìm thấy thành viên nào phù hợp.</span>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto border border-stone-100 rounded-lg relative">
              <Table wrapperClassName="overflow-visible">
                <TableHeader className="sticky top-0 bg-primary z-10 shadow-[inset_0_-1px_0_rgba(0,0,0,0.05)]">
                  <TableRow>
                    <TableHead className="font-semibold text-white">Họ & Tên</TableHead>
                    <TableHead className="font-semibold text-white">Pháp Danh</TableHead>
                    <TableHead className="font-semibold text-white text-center">Năm Sinh</TableHead>
                    <TableHead className="font-semibold text-white text-center">Giới Tính</TableHead>
                    <TableHead className="font-semibold text-white">Số Điện Thoại</TableHead>
                    <TableHead className="font-semibold text-white">Số CCCD</TableHead>
                    <TableHead className="font-semibold text-white text-center">Số Khóa Đăng Ký</TableHead>
                    <TableHead className="font-semibold text-white text-center">Đã Tham Gia</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMembers.map((member, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-semibold text-stone-850 text-sm">
                        {member.fullName}
                      </TableCell>
                      <TableCell className="text-xs text-stone-600 italic">
                        {member.dharmaName || "—"}
                      </TableCell>
                      <TableCell className="text-xs text-stone-500 text-center">
                        {member.birthYear || "—"}
                      </TableCell>
                      <TableCell className="text-xs text-stone-500 text-center">
                        {member.gender || "—"}
                      </TableCell>
                      <TableCell className="text-xs text-stone-600 font-medium">
                        <div className="flex flex-col">
                          <span>{member.phoneNumber}</span>
                          {member.emergencyPhone && (
                            <span className="text-[10px] text-stone-400 font-normal">
                              Người thân: {member.emergencyPhone}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs font-mono text-stone-600">
                        {member.identityCard}
                      </TableCell>
                      <TableCell className="text-xs text-stone-500 text-center font-semibold">
                        {member.totalRegistrations}
                      </TableCell>
                      <TableCell className="text-xs text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          {member.participatedCount} khóa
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
