import React, { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Users,
  Bus,
  Loader2,
  Save,
  AlertTriangle,
  ArrowRightLeft,
  Search,
  Check,
  Edit2,
  X,
  BrainCircuit,
  FileSpreadsheet
} from "lucide-react";
import { Toast, type ToastMessage } from "@/components/ui/Toast";
import { useAuth } from "@/context/AuthContext";

interface ParticipantCluster {
  id: string; // cluster id (e.g. root reg id)
  members: any[];
  size: number;
  maleCount: number;
  femaleCount: number;
  avgBirthYear: number;
}

interface FamilyGroupData {
  groupNumber: number;
  groupName: string;
  members: any[];
}

export const RetreatGroupDivision: React.FC = () => {
  const { hasPermission } = useAuth();
  const canUpdate = hasPermission("ManageGroups", "update");
  const [searchParams, setSearchParams] = useSearchParams();
  const initialRetreatIdFromUrl = searchParams.get("retreatId");

  // Data state
  const [allRetreats, setAllRetreats] = useState<any[]>([]);
  const [showAllRetreats, setShowAllRetreats] = useState(false);
  const [loadingRetreats, setLoadingRetreats] = useState(true);
  const [selectedRetreatId, setSelectedRetreatId] = useState<string | null>(initialRetreatIdFromUrl);

  const [registrations, setRegistrations] = useState<any[]>([]);
  const [loadingRegistrations, setLoadingRegistrations] = useState(false);

  // Helper to determine if retreat is ended
  const isRetreatEnded = (r: any) => {
    if (!r.endDate) return false;
    const end = new Date(r.endDate);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    return end.getTime() < todayStart.getTime();
  };

  // Displayed retreats list based on filter
  const displayedRetreats = useMemo(() => {
    if (showAllRetreats) return allRetreats;
    return allRetreats.filter((r) => !isRetreatEnded(r));
  }, [allRetreats, showAllRetreats]);

  // Grouping configuration
  const [numGroups, setNumGroups] = useState<number>(4);
  const [familyGroups, setFamilyGroups] = useState<FamilyGroupData[]>([]);
  const [isDivided, setIsDivided] = useState(false);
  const [savingGroups, setSavingGroups] = useState(false);

  // Search filter inside group view
  const [searchQuery, setSearchQuery] = useState("");

  // Manual move modal
  const [movingParticipant, setMovingParticipant] = useState<any | null>(null);
  const [targetGroupNumber, setTargetGroupNumber] = useState<number>(1);

  // Edit group name state
  const [editingGroupIdx, setEditingGroupIdx] = useState<number | null>(null);
  const [tempGroupName, setTempGroupName] = useState("");

  // Alert Toast state
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ id: Date.now().toString(), message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Fetch retreats (does NOT exclude retreats with closed registration link!)
  const fetchRetreats = async () => {
    setLoadingRetreats(true);
    try {
      const data = await api.retreats.getAll();
      setAllRetreats(data);

      const activeOnly = data.filter((r: any) => !isRetreatEnded(r));

      // Auto select default retreat if not set from URL
      const candidateList = activeOnly.length > 0 ? activeOnly : data;
      if (candidateList.length > 0 && !selectedRetreatId) {
        const now = new Date().getTime();
        const sorted = [...candidateList].sort((a, b) => {
          const timeA = new Date(a.startDate).getTime();
          const timeB = new Date(b.startDate).getTime();
          const diffA = timeA - now;
          const diffB = timeB - now;
          if (diffA >= 0 && diffB >= 0) return diffA - diffB;
          if (diffA >= 0) return -1;
          if (diffB >= 0) return 1;
          return diffB - diffA;
        });
        setSelectedRetreatId(sorted[0].id);
      }
    } catch (err) {
      console.error("Error loading retreats", err);
      showToast("Lỗi khi tải danh sách khóa tu!", "error");
    } finally {
      setLoadingRetreats(false);
    }
  };

  // Fetch registrations for selected retreat
  const fetchRegistrations = async (retreatId: string) => {
    setLoadingRegistrations(true);
    try {
      const data = await api.retreats.getRegistrations(retreatId);
      setRegistrations(data);

      // Check if existing saved groups exist
      const checkedInMembers = data.filter((r: any) => r.checkInStatus === "CheckedIn");
      const hasSavedGroups = checkedInMembers.some((m: any) => m.familyGroupNumber && m.familyGroupNumber > 0);

      if (hasSavedGroups) {
        // Reconstruct saved groups
        const groupMap: Record<number, { name: string; members: any[] }> = {};
        let maxGrp = 1;

        checkedInMembers.forEach((m: any) => {
          const grpNum = m.familyGroupNumber || 1;
          if (grpNum > maxGrp) maxGrp = grpNum;
          if (!groupMap[grpNum]) {
            groupMap[grpNum] = {
              name: m.familyGroupName || `Gia Đình ${grpNum}`,
              members: [],
            };
          }
          groupMap[grpNum].members.push(m);
        });

        const reconstructed: FamilyGroupData[] = [];
        for (let i = 1; i <= maxGrp; i++) {
          reconstructed.push({
            groupNumber: i,
            groupName: groupMap[i]?.name || `Gia Đình ${i}`,
            members: groupMap[i]?.members || [],
          });
        }

        setNumGroups(maxGrp);
        setFamilyGroups(reconstructed);
        setIsDivided(true);
      } else {
        setIsDivided(false);
        setFamilyGroups([]);
      }
    } catch (err) {
      console.error("Error loading registrations", err);
      showToast("Lỗi khi tải danh sách tu sinh!", "error");
    } finally {
      setLoadingRegistrations(false);
    }
  };

  useEffect(() => {
    fetchRetreats();
  }, []);

  useEffect(() => {
    if (selectedRetreatId) {
      fetchRegistrations(selectedRetreatId);
      setSearchParams({ retreatId: selectedRetreatId });
    }
  }, [selectedRetreatId]);

  // Map id -> registration for referral lookup ("Đi cùng")
  const idToParticipantMap = useMemo(() => {
    const map: Record<string, any> = {};
    registrations.forEach((r) => {
      map[r.id] = r;
    });
    return map;
  }, [registrations]);

  // CRITICAL REQUIREMENT: Only include participants who are CheckedIn!
  const checkedInParticipants = useMemo(() => {
    return registrations.filter((r) => r.checkInStatus === "CheckedIn");
  }, [registrations]);

  // AUTOMATIC GROUPING ALGORITHM (Multi-criteria: Linked referral, Gender, Birth year)
  const runAutoGroupingAlgorithm = (k: number) => {
    if (checkedInParticipants.length === 0) {
      showToast("Hiện tại chưa có tu sinh nào điểm danh Check-in. Vui lòng điểm danh tu sinh trước khi chia gia đình!", "error");
      return;
    }

    if (k < 1) {
      showToast("Số lượng gia đình phải từ 1 trở lên!", "error");
      return;
    }

    // Map STT -> participant
    const sttToParticipant: Record<number, any> = {};
    const idToParticipant: Record<string, any> = {};
    checkedInParticipants.forEach((p) => {
      sttToParticipant[p.registrationNumber] = p;
      idToParticipant[p.id] = p;
    });

    // Build Union-Find / Connected Components for linked participants ("Đi cùng với ai")
    const parent: Record<string, string> = {};
    checkedInParticipants.forEach((p) => (parent[p.id] = p.id));

    const find = (id: string): string => {
      if (parent[id] === id) return id;
      parent[id] = find(parent[id]);
      return parent[id];
    };

    const union = (id1: string, id2: string) => {
      const root1 = find(id1);
      const root2 = find(id2);
      if (root1 !== root2) {
        parent[root1] = root2;
      }
    };

    // Connect linked participants
    checkedInParticipants.forEach((p) => {
      if (p.referralRegistrationId && idToParticipant[p.referralRegistrationId]) {
        union(p.id, p.referralRegistrationId);
      }
    });

    // Group into clusters
    const clusterMap: Record<string, any[]> = {};
    checkedInParticipants.forEach((p) => {
      const root = find(p.id);
      if (!clusterMap[root]) clusterMap[root] = [];
      clusterMap[root].push(p);
    });

    const clusters: ParticipantCluster[] = Object.entries(clusterMap).map(([rootId, members]) => {
      let maleCount = 0;
      let femaleCount = 0;
      let totalBirthYear = 0;

      members.forEach((m) => {
        const gender = (m.member?.gender || m.gender || "Nam").toLowerCase();
        if (gender.includes("nam")) maleCount++;
        else femaleCount++;

        const by = m.member?.birthYear || m.birthYear || 2000;
        totalBirthYear += by;
      });

      return {
        id: rootId,
        members,
        size: members.length,
        maleCount,
        femaleCount,
        avgBirthYear: Math.round(totalBirthYear / members.length),
      };
    });

    // Sort clusters: largest size first, then by avg birth year
    clusters.sort((a, b) => {
      if (b.size !== a.size) return b.size - a.size;
      return a.avgBirthYear - b.avgBirthYear;
    });

    // Cáp số gia đình nếu lớn hơn số lượng tu sinh điểm danh
    if (k > checkedInParticipants.length) {
      showToast(`Số gia đình (${k}) lớn hơn số tu sinh đã Check-in (${checkedInParticipants.length}). Đã tự động chỉnh về ${checkedInParticipants.length} gia đình!`, "info");
      k = checkedInParticipants.length;
      setNumGroups(k);
    }

    // Initialize K Groups
    const groups: FamilyGroupData[] = Array.from({ length: k }, (_, idx) => ({
      groupNumber: idx + 1,
      groupName: familyGroups[idx]?.groupName || `Gia Đình ${idx + 1}`,
      members: [],
    }));

    // Group state trackers for balanced greedy packing
    const groupStats = Array.from({ length: k }, () => ({
      size: 0,
      maleCount: 0,
      femaleCount: 0,
      totalBirthYear: 0,
    }));

    const totalParticipants = checkedInParticipants.length;
    const totalMales = clusters.reduce((acc, c) => acc + c.maleCount, 0);
    const targetMaleRatio = totalParticipants > 0 ? totalMales / totalParticipants : 0.5;
    const totalBirthYearsSum = clusters.reduce((acc, c) => acc + c.avgBirthYear * c.size, 0);
    const overallAvgBirthYear = totalParticipants > 0 ? totalBirthYearsSum / totalParticipants : 2000;

    // Greedy multi-objective assignment for each cluster
    clusters.forEach((cluster) => {
      let bestGroupIdx = 0;
      let minScore = Infinity;

      for (let g = 0; g < k; g++) {
        const stats = groupStats[g];
        const newSize = stats.size + cluster.size;
        const newMale = stats.maleCount + cluster.maleCount;
        const newTotalBirthYear = stats.totalBirthYear + cluster.avgBirthYear * cluster.size;
        const newAvgYear = newTotalBirthYear / Math.max(1, newSize);

        // 1. Size penalty: Phạt lũy thừa bậc hai theo newSize để ép tu sinh rải đều vào tất cả K gia đình
        const sizePenalty = Math.pow(newSize, 2) * 500;

        // 2. Gender penalty: Phạt độ lệch tỷ lệ Nam/Nữ so với tỷ lệ Nam/Nữ trung bình toàn bộ khóa tu
        const groupMaleRatio = newMale / Math.max(1, newSize);
        const genderPenalty = Math.pow(groupMaleRatio - targetMaleRatio, 2) * 2000;

        // 3. Age penalty: Phạt độ lệch độ tuổi trung bình so với độ tuổi trung bình chung
        const agePenalty = Math.pow(newAvgYear - overallAvgBirthYear, 2) * 5;

        const totalScore = sizePenalty + genderPenalty + agePenalty;

        if (totalScore < minScore) {
          minScore = totalScore;
          bestGroupIdx = g;
        }
      }

      // Assign cluster to best group
      groups[bestGroupIdx].members.push(...cluster.members);
      groupStats[bestGroupIdx].size += cluster.size;
      groupStats[bestGroupIdx].maleCount += cluster.maleCount;
      groupStats[bestGroupIdx].femaleCount += cluster.femaleCount;
      groupStats[bestGroupIdx].totalBirthYear += cluster.avgBirthYear * cluster.size;
    });

    // Sort members in each group by STT
    groups.forEach((g) => {
      g.members.sort((a, b) => (a.registrationNumber || 0) - (b.registrationNumber || 0));
    });

    setFamilyGroups(groups);
    setIsDivided(true);
    showToast(`Đã tự động chia ${checkedInParticipants.length} tu sinh vào ${k} gia đình!`, "success");
  };

  // Save groups to backend
  const handleSaveGroups = async () => {
    if (!selectedRetreatId) return;
    setSavingGroups(true);

    const assignments: Array<{ registrationId: string; groupNumber: number; groupName?: string }> = [];

    familyGroups.forEach((grp) => {
      grp.members.forEach((m) => {
        assignments.push({
          registrationId: m.id,
          groupNumber: grp.groupNumber,
          groupName: grp.groupName,
        });
      });
    });

    try {
      await api.retreats.saveRetreatGroups(selectedRetreatId, assignments);
      showToast("Đã lưu danh sách phân chia gia đình thành công!", "success");
      fetchRegistrations(selectedRetreatId);
    } catch (err: any) {
      showToast(err.message || "Lỗi khi lưu danh sách gia đình!", "error");
    } finally {
      setSavingGroups(false);
    }
  };

  // Manual Transfer Member between Groups
  const handleExecuteManualMove = () => {
    if (!movingParticipant || !targetGroupNumber) return;

    const sourceGrpIdx = familyGroups.findIndex((g) => g.members.some((m) => m.id === movingParticipant.id));
    const targetGrpIdx = familyGroups.findIndex((g) => g.groupNumber === targetGroupNumber);

    if (sourceGrpIdx === -1 || targetGrpIdx === -1 || sourceGrpIdx === targetGrpIdx) {
      setMovingParticipant(null);
      return;
    }

    const newGroups = [...familyGroups];
    // Remove from source group
    newGroups[sourceGrpIdx] = {
      ...newGroups[sourceGrpIdx],
      members: newGroups[sourceGrpIdx].members.filter((m) => m.id !== movingParticipant.id),
    };

    // Add to target group
    newGroups[targetGrpIdx] = {
      ...newGroups[targetGrpIdx],
      members: [...newGroups[targetGrpIdx].members, movingParticipant].sort(
        (a, b) => (a.registrationNumber || 0) - (b.registrationNumber || 0)
      ),
    };

    setFamilyGroups(newGroups);
    showToast(
      `Đã chuyển tu sinh STT #${movingParticipant.registrationNumber} - ${movingParticipant.member?.fullName || movingParticipant.fullName} sang ${newGroups[targetGrpIdx].groupName}!`,
      "info"
    );
    setMovingParticipant(null);
  };

  // Group Imbalance Warnings calculation
  const groupImbalanceWarnings = useMemo(() => {
    if (!isDivided || familyGroups.length === 0 || checkedInParticipants.length === 0) {
      return [];
    }

    const total = checkedInParticipants.length;
    const k = familyGroups.length;
    const avg = total / k;
    const minAllowed = Math.floor(avg);
    const maxAllowed = Math.ceil(avg);

    const warnings: string[] = [];

    familyGroups.forEach((g) => {
      const cnt = g.members.length;
      if (cnt > maxAllowed + 1) {
        warnings.push(`${g.groupName} đang dư sĩ số (${cnt} tu sinh so với mức trung bình ${Math.round(avg)})`);
      } else if (cnt < minAllowed - 1) {
        warnings.push(`${g.groupName} đang thiếu sĩ số (${cnt} tu sinh so với mức trung bình ${Math.round(avg)})`);
      }
    });

    return warnings;
  }, [familyGroups, isDivided, checkedInParticipants]);

  const selectedRetreat = useMemo(() => {
    return allRetreats.find((r: any) => r.id === selectedRetreatId);
  }, [allRetreats, selectedRetreatId]);

  // Export Family Group Division List to Excel
  const handleExportExcel = () => {
    if (familyGroups.length === 0) {
      showToast("Chưa có danh sách gia đình để xuất Excel!", "error");
      return;
    }

    const retreatTitle = selectedRetreat?.title || "Khóa Tu Học Vạn Đức";
    const fileName = `Danh_Sach_Gia_Dinh_${retreatTitle.replace(/[^a-zA-Z0-9_-]/g, "_")}.xls`;

    let html = `<html xmlns:o="urn:schemas-microsoft-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Danh Sách Gia Đình</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
  <style>
    body { font-family: 'Nunito Sans',Arial, sans-serif; }
    table { border-collapse: collapse; width: 100%; margin-bottom: 20px; }
    th { font-weight: bold; border: 1px solid #d1d5db; padding: 6px; }
    td { border: 1px solid #e5e7eb; padding: 6px; }
  </style>
</head>
<body>
  <div style="font-size: 15pt; font-weight: bold; text-align: center; color: #15803d; margin-bottom: 5px;">DANH SÁCH PHÂN CHIA GIA ĐÌNH</div>
  <div style="font-size: 11pt; text-align: center; color: #374151; margin-bottom: 15px;"><b>${retreatTitle}</b> <br/> Tổng số: <b>${checkedInParticipants.length}</b> tu sinh.</div>
  <br/>
`;

    familyGroups.forEach((group) => {
      let mCount = 0;
      let fCount = 0;
      group.members.forEach((m) => {
        const g = (m.member?.gender || m.gender || "Nam").toLowerCase();
        if (g.includes("nam")) mCount++;
        else fCount++;
      });

      html += `
  <table border="1">
    <thead>
      <tr>
        <th colspan="5" style="background-color: #059669; color: #ffffff; font-size: 11pt; font-weight: bold; text-align: left; padding: 8px;">
          ${group.groupName.toUpperCase()} (Sĩ số: ${group.members.length} tu sinh — Nam: ${mCount} | Nữ: ${fCount})
        </th>
      </tr>
      <tr style="background-color: #f3f4f6; font-weight: bold; color: #1f2937;">
        <th style="width: 50px; text-align: center;">STT</th>
        <th style="width: 220px; text-align: left;">Họ tên</th>
        <th style="width: 160px; text-align: left;">Pháp danh</th>
        <th style="width: 90px; text-align: center;">Giới tính</th>
        <th style="width: 100px; text-align: center;">Năm sinh</th>
      </tr>
    </thead>
    <tbody>`;

      group.members.forEach((m, idx) => {
        const stt = idx + 1; // STT thứ tự 1 2 3 theo từng gia đình như yêu cầu
        const name = m.member?.fullName || m.fullName || "";
        const dharma = m.member?.dharmaName || m.dharmaName || "—";
        const gender = m.member?.gender || m.gender || "Nam";
        const birthYear = m.member?.birthYear || m.birthYear || "—";

        html += `
      <tr style="background-color: ${idx % 2 === 0 ? '#ffffff' : '#f9fafb'};">
        <td style="text-align: center; font-weight: bold;">${stt}</td>
        <td><b>${name}</b></td>
        <td>${dharma}</td>
        <td style="text-align: center;">${gender}</td>
        <td style="text-align: center;">${birthYear}</td>
      </tr>`;
      });

      html += `
    </tbody>
  </table>
  <br/>`;
    });

    html += `</body></html>`;

    const blob = new Blob([html], { type: "application/vnd.ms-excel;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast("📊 Đã xuất file Excel danh sách gia đình thành công!", "success");
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto font-sans space-y-4 pr-2">
      {/* Toast Alert */}
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* TOP CONTROLS BAR: SELECT KHÓA TU + NHẬP SỐ LƯỢNG GIA ĐÌNH + NÚT CHIA */}
      <Card className="border border-stone-200 bg-white shadow-xs rounded-lg overflow-visible">
        <CardContent className="p-3.5 sm:p-4">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            {/* SELECT KHÓA TU */}
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between">
                <label htmlFor="group-select-retreat" className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                  <Bus className="h-3.5 w-3.5 text-emerald-600" /> Chọn Khóa Tu <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowAllRetreats(!showAllRetreats)}
                  className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
                >
                  {showAllRetreats ? "Chỉ khóa tu đang hoạt động" : "Xem tất cả (gồm đã kết thúc)"}
                </button>
              </div>
              <select
                id="group-select-retreat"
                value={selectedRetreatId || ""}
                onChange={(e) => setSelectedRetreatId(e.target.value)}
                className="w-full h-9 px-3 border border-stone-300 rounded-lg text-xs font-bold text-stone-850 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 shadow-xs cursor-pointer"
              >
                {loadingRetreats ? (
                  <option value="">Đang tải các khóa tu...</option>
                ) : displayedRetreats.length === 0 ? (
                  <option value="">Không có khóa tu nào đang hoạt động</option>
                ) : (
                  displayedRetreats.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title} {isRetreatEnded(r) ? "— [Đã kết thúc]" : r.isActive === false ? "" : "— [Đang mở ĐK]"}
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* NHẬP SỐ LƯỢNG GIA ĐÌNH */}
            <div className="w-full sm:w-44 space-y-1">
              <label htmlFor="num-groups-input" className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-emerald-600" /> Số Lượng Gia Đình <span className="text-rose-500">*</span>
              </label>
              <Input
                id="num-groups-input"
                type="number"
                min={1}
                max={50}
                value={numGroups}
                onChange={(e) => setNumGroups(Math.max(1, parseInt(e.target.value) || 1))}
                className="h-9 text-xs font-bold bg-white border-stone-300 rounded-lg"
              />
            </div>

            {/* ACTION BUTTONS */}
            <div className="flex flex-wrap items-center gap-2 pt-2 lg:pt-5">
              {canUpdate ? (
                <>
                  <Button
                    type="button"
                    onClick={() => runAutoGroupingAlgorithm(numGroups)}
                    className="h-9 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-lg shadow-xs flex items-center gap-1.5"
                  >
                    <BrainCircuit className="h-4 w-4" /> CHIA GIA ĐÌNH
                  </Button>

                  {isDivided && (
                    <Button
                      type="button"
                      disabled={savingGroups}
                      onClick={handleSaveGroups}
                      className="h-9 px-4 bg-stone-900 hover:bg-stone-800 text-white font-extrabold text-xs rounded-lg shadow-xs flex items-center gap-1.5"
                    >
                      {savingGroups ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                      LƯU DANH SÁCH
                    </Button>
                  )}
                </>
              ) : (
                <span className="text-xs text-stone-400 italic font-semibold self-center">Chế độ chỉ xem</span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* DISPLAY GROUPS GRID */}
      {loadingRegistrations ? (
        <div className="py-20 text-center text-stone-400 text-sm animate-pulse flex items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-emerald-600 mr-2" /> Đang tải danh sách tu sinh...
        </div>
      ) : !isDivided || familyGroups.length === 0 ? (
        <Card className="border border-dashed border-stone-300 bg-stone-50/50 p-12 text-center">
          <div className="flex flex-col items-center justify-center space-y-3">
            <div className="p-4 bg-emerald-100/70 rounded-lg text-emerald-700">
              <Users className="h-8 w-8" />
            </div>
            <h3 className="font-bold text-base text-stone-800">Chưa Phân Chia Gia Đình</h3>
            <p className="text-xs text-stone-500 max-w-md">
              Nhập số lượng gia đình và bấm nút <strong className="text-emerald-700">⚡ Chia gia đình</strong> để thuật toán tự động ghép nhóm đồng đều theo tiêu chí: <strong>Đi cùng nhau, Cân bằng giới tính Nam/Nữ, và Cân bằng độ tuổi</strong>.
            </p>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {/* Header Bar: Số lượng tham gia X tu sinh (chia Y gia đình); + Imbalance warning + Nút Export Excel + Search */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-3 rounded-lg border border-stone-200 gap-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-xs font-bold text-stone-800">
                Số lượng tham gia {checkedInParticipants.length} tu sinh (chia {familyGroups.length} gia đình);
              </span>

              {/* Warning tag placed directly after text */}
              {groupImbalanceWarnings.length > 0 && (
                <span className="inline-flex items-center gap-1 bg-amber-50 border border-amber-300 text-amber-900 px-2.5 py-1 rounded-lg text-[11px] font-bold animate-in fade-in">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                  {groupImbalanceWarnings[0]}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              {/* Nút Xuất File Excel */}
              <Button
                type="button"
                variant="outline"
                onClick={handleExportExcel}
                className="h-8 text-xs font-bold border-emerald-300 text-emerald-800 hover:bg-emerald-50 bg-emerald-50/50 rounded-lg flex items-center gap-1.5 shrink-0 shadow-sm"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" /> Xuất file Excel
              </Button>

              {/* Search filter */}
              <div className="relative w-full sm:w-56">
                <Search className="h-3.5 w-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <Input
                  type="text"
                  placeholder="Lọc nhanh tu sinh..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 h-8 text-xs bg-stone-50 border-stone-200"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600">
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* GROUPS CARDS GRID */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {familyGroups.map((group, gIdx) => {
              // Group statistics
              let maleCnt = 0;
              let femaleCnt = 0;

              group.members.forEach((m) => {
                const g = (m.member?.gender || m.gender || "Nam").toLowerCase();
                if (g.includes("nam")) maleCnt++;
                else femaleCnt++;
              });

              const filteredMembers = searchQuery.trim()
                ? group.members.filter((m) => {
                  const q = searchQuery.trim().toLowerCase();
                  const name = (m.member?.fullName || m.fullName || "").toLowerCase();
                  const dharma = (m.member?.dharmaName || m.dharmaName || "").toLowerCase();
                  const stt = (m.registrationNumber || "").toString();
                  return name.includes(q) || dharma.includes(q) || stt.includes(q);
                })
                : group.members;

              return (
                <Card key={group.groupNumber} className="border border-stone-200 bg-white shadow-sm flex flex-col overflow-hidden">
                  {/* Group Header */}
                  <div className="bg-stone-50 p-3.5 border-b border-stone-200 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="bg-emerald-600 text-white font-black text-xs px-2.5 py-1 rounded-lg">
                        GĐ {group.groupNumber}
                      </span>

                      {editingGroupIdx === gIdx ? (
                        <div className="flex items-center gap-1">
                          <Input
                            type="text"
                            value={tempGroupName}
                            onChange={(e) => setTempGroupName(e.target.value)}
                            className="h-7 text-xs font-bold bg-white border-stone-300 w-36"
                            autoFocus
                          />
                          <button
                            onClick={() => {
                              const updated = [...familyGroups];
                              updated[gIdx].groupName = tempGroupName || `Gia Đình ${group.groupNumber}`;
                              setFamilyGroups(updated);
                              setEditingGroupIdx(null);
                            }}
                            className="p-1 text-emerald-600 hover:text-emerald-700"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <h4
                          onClick={() => {
                            setEditingGroupIdx(gIdx);
                            setTempGroupName(group.groupName);
                          }}
                          className="font-bold text-sm text-stone-900 cursor-pointer hover:text-emerald-700 flex items-center gap-1.5"
                          title="Bấm để đổi tên Gia đình"
                        >
                          {group.groupName}
                          <Edit2 className="h-3 w-3 text-stone-400 hover:text-stone-600" />
                        </h4>
                      )}
                    </div>

                    <span className="bg-emerald-100 text-emerald-800 text-xs font-extrabold px-2.5 py-0.5 rounded-full">
                      {group.members.length} tu sinh
                    </span>
                  </div>

                  {/* Group Sub-Stats: KHÔNG hiển thị Năm sinh TB */}
                  <div className="px-3.5 py-2 bg-stone-100/60 border-b border-stone-100 text-[11px] text-stone-600 flex justify-between items-center font-medium">
                    <span>♂ Nam: <strong>{maleCnt}</strong> • ♀ Nữ: <strong>{femaleCnt}</strong></span>
                  </div>

                  {/* Group Members List */}
                  <CardContent className="p-0 flex-1 overflow-y-auto max-h-96 divide-y divide-stone-100">
                    {filteredMembers.length === 0 ? (
                      <div className="py-8 text-center text-xs text-stone-400">
                        {searchQuery ? "Không tìm thấy tu sinh phù hợp." : "Chưa có tu sinh nào trong gia đình này."}
                      </div>
                    ) : (
                      filteredMembers.map((m) => {
                        const name = m.member?.fullName || m.fullName;
                        const dharma = m.member?.dharmaName || m.dharmaName;
                        const gender = m.member?.gender || m.gender || "Nam";
                        const birthYear = m.member?.birthYear || m.birthYear;

                        // Check linked referral participant info ("Đi cùng với ai")
                        let referralText = "";
                        if (m.referralRegistrationId && idToParticipantMap[m.referralRegistrationId]) {
                          const refMember = idToParticipantMap[m.referralRegistrationId];
                          const refName = refMember.member?.fullName || refMember.fullName;
                          referralText = `Đi cùng #${refMember.registrationNumber} (${refName})`;
                        }

                        return (
                          <div key={m.id} className="p-3 flex items-center justify-between hover:bg-stone-50 text-xs transition-colors">
                            <div className="flex items-center gap-2.5 overflow-hidden">
                              <span className="font-black text-stone-800 bg-stone-100 px-2 py-0.5 rounded text-[11px] shrink-0">
                                #{m.registrationNumber}
                              </span>
                              <div className="overflow-hidden space-y-0.5">
                                <p className="font-bold text-stone-900 truncate flex items-center gap-1.5">
                                  {name}
                                  {dharma && <span className="text-[11px] font-normal text-emerald-700">({dharma})</span>}
                                </p>
                                <div className="text-[10px] text-stone-500 truncate flex items-center gap-1.5 flex-wrap">
                                  <span>{gender} • Năm sinh: {birthYear}</span>
                                  {referralText && (
                                    <span className="text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded text-[10px] font-medium">
                                      🤝 {referralText}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Move to another group button */}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setMovingParticipant(m);
                                setTargetGroupNumber(group.groupNumber === 1 ? 2 : 1);
                              }}
                              className="h-7 text-[11px] px-2 border-stone-200 text-stone-600 hover:bg-emerald-50 hover:text-emerald-700 shrink-0"
                              title="Chuyển gia đình thủ công"
                            >
                              <ArrowRightLeft className="h-3 w-3 mr-1" /> Chuyển
                            </Button>
                          </div>
                        );
                      })
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* MANUAL TRANSFER MODAL */}
      {movingParticipant && (
        <div className="fixed inset-0 !mt-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-5 shadow-2xl space-y-4 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-bold text-base text-stone-900 flex items-center gap-2">
                <ArrowRightLeft className="h-5 w-5 text-emerald-600" /> Chuyển Gia Đình Thủ Công
              </h3>
              <button onClick={() => setMovingParticipant(null)} className="text-stone-400 hover:text-stone-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="bg-emerald-50 p-3.5 rounded-lg border border-emerald-200 text-xs space-y-1">
              <p className="font-bold text-stone-900">
                STT #{movingParticipant.registrationNumber} - {movingParticipant.member?.fullName || movingParticipant.fullName}
              </p>
              <p className="text-stone-600">
                Pháp danh: {movingParticipant.member?.dharmaName || movingParticipant.dharmaName || "—"} • Giới tính: {movingParticipant.member?.gender || movingParticipant.gender}
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-stone-700">Chọn Gia Đình muốn chuyển tới:</label>
              <select
                value={targetGroupNumber}
                onChange={(e) => setTargetGroupNumber(parseInt(e.target.value))}
                className="w-full h-10 px-3 border border-stone-300 rounded-lg text-xs font-bold bg-white text-stone-900"
              >
                {familyGroups.map((g) => (
                  <option key={g.groupNumber} value={g.groupNumber}>
                    {g.groupName} ({g.members.length} tu sinh)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button type="button" variant="outline" size="sm" onClick={() => setMovingParticipant(null)}>
                Hủy bỏ
              </Button>
              <Button type="button" size="sm" onClick={handleExecuteManualMove} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                Xác Nhận Chuyển
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
