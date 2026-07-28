import React, { useEffect, useState } from "react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, MapPin, Users, Heart, ArrowLeft, Clock, DollarSign, CheckCircle2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Events: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"events" | "retreats">("events");
  const [events, setEvents] = useState<any[]>([]);
  const [retreats, setRetreats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Registration modal state
  const [selectedRetreat, setSelectedRetreat] = useState<any | null>(null);
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [pickupPoint, setPickupPoint] = useState("");
  const [notes, setNotes] = useState("");
  const [registering, setRegistering] = useState(false);
  const [registerSuccess, setRegisterSuccess] = useState(false);
  const [registerError, setRegisterError] = useState("");
  const [interactionError, setInteractionError] = useState<{ [key: string]: string }>({});

  const fetchData = async () => {
    setLoading(true);
    try {
      const eventsData = await api.events.getAll();
      const retreatsData = await api.retreats.getAll();
      setEvents(eventsData);
      setRetreats(retreatsData);
    } catch (err) {
      console.error("Error fetching events or retreats", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleInteract = async (eventId: string, type: "Interested" | "Attending") => {
    setInteractionError((prev) => ({ ...prev, [eventId]: "" }));
    try {
      const result = await api.events.interact(eventId, type);
      setEvents((prev) =>
        prev.map((e) => {
          if (e.id === eventId) {
            return { 
              ...e, 
              interestedCount: result.interestedCount,
              attendingCount: result.attendingCount 
            };
          }
          return e;
        })
      );
    } catch (err: any) {
      setInteractionError((prev) => ({ 
        ...prev, 
        [eventId]: err.message || "Bạn đã thực hiện hành động này hôm nay rồi." 
      }));
      // Auto clear error after 3 seconds
      setTimeout(() => {
        setInteractionError((prev) => ({ ...prev, [eventId]: "" }));
      }, 3000);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRetreat || !fullName.trim() || !phoneNumber.trim() || !pickupPoint) return;

    setRegistering(true);
    setRegisterError("");
    try {
      await api.retreats.register(selectedRetreat.id, {
        fullName,
        phoneNumber,
        email,
        pickupPoint,
        notes
      });
      setRegisterSuccess(true);
      setTimeout(() => {
        setSelectedRetreat(null);
        setRegisterSuccess(false);
        setFullName("");
        setPhoneNumber("");
        setEmail("");
        setPickupPoint("");
        setNotes("");
        fetchData();
      }, 2500);
    } catch (err: any) {
      setRegisterError(err.message || "Đăng ký thất bại. Vui lòng thử lại.");
    } finally {
      setRegistering(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-12 max-w-5xl font-sans">
      <div className="flex flex-col gap-8">
        <div>
          <Link to="/" className="text-sm font-semibold text-primary hover:underline flex items-center gap-1 mb-4">
            <ArrowLeft className="h-4 w-4" /> Quay lại trang chủ
          </Link>
          <h1 className="font-heading text-3xl font-bold text-neutral-800">Sự Kiện & Khóa Tu Học</h1>
          <p className="text-sm text-stone-500 mt-1">Tìm kiếm các khóa tu học thiền, khóa tu mùa hè và các hoạt động chánh niệm trong năm.</p>
        </div>

        {/* Tab Buttons */}
        <div className="flex border-b border-stone-200">
          <button
            onClick={() => setActiveTab("events")}
            className={`py-3 px-6 text-sm font-medium border-b-2 transition-all duration-200 ${
              activeTab === "events"
                ? "border-primary text-primary"
                : "border-transparent text-stone-500 hover:text-stone-850"
            }`}
          >
            Sự kiện sắp diễn ra
          </button>
          <button
            onClick={() => setActiveTab("retreats")}
            className={`py-3 px-6 text-sm font-medium border-b-2 transition-all duration-200 ${
              activeTab === "retreats"
                ? "border-primary text-primary"
                : "border-transparent text-stone-500 hover:text-stone-850"
            }`}
          >
            Khóa tu học
          </button>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-64 rounded-xl bg-stone-100 animate-pulse" />
            ))}
          </div>
        ) : activeTab === "events" ? (
          /* Events Tab */
          events.length === 0 ? (
            <div className="text-center py-20 border border-dashed rounded-xl bg-white text-stone-400">
              Hiện tại chưa có sự kiện nào được đăng ký. Vui lòng quay lại sau!
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {events.map((event) => (
                <Card key={event.id} className="border border-stone-200 bg-white flex flex-col justify-between overflow-hidden shadow-sm hover:shadow-md transition-all">
                  <div>
                    {event.thumbnail ? (
                      <div className="w-full aspect-video overflow-hidden bg-stone-100">
                        <img src={event.thumbnail} alt={event.title} className="w-full h-full object-cover" />
                      </div>
                    ) : (
                      <div className="w-full aspect-video bg-stone-50 flex items-center justify-center text-stone-300">
                        No image available
                      </div>
                    )}
                    <CardHeader className="pb-3">
                      <div className="flex items-center gap-1.5 text-xs text-primary font-semibold mb-2">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(event.date).toLocaleDateString("vi-VN", {
                          weekday: "long",
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit"
                        })}
                      </div>
                      <CardTitle className="font-heading text-lg text-neutral-800">{event.title}</CardTitle>
                    </CardHeader>
                  </div>
                  <CardContent className="pt-0 pb-6 flex flex-col gap-4">
                    <div className="flex items-center gap-1.5 text-xs text-stone-500">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>{event.location}</span>
                    </div>

                    {interactionError[event.id] && (
                      <div className="p-2 text-[10px] bg-rose-50 text-rose-600 rounded border border-rose-100">
                        ⚠️ {interactionError[event.id]}
                      </div>
                    )}

                    <div className="flex items-center justify-between border-t pt-4">
                      <div className="flex gap-4 text-xs">
                        <span className="flex items-center gap-1 text-stone-500">
                          <Heart className="h-3.5 w-3.5 text-rose-500" /> {event.interestedCount} quan tâm
                        </span>
                        <span className="flex items-center gap-1 text-stone-500">
                          <Users className="h-3.5 w-3.5 text-primary" /> {event.attendingCount} sẽ tham gia
                        </span>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleInteract(event.id, "Interested")}
                          className="text-xs h-8 px-3 text-stone-600 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200"
                        >
                          Quan tâm
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleInteract(event.id, "Attending")}
                          className="text-xs h-8 px-3 bg-primary hover:bg-primary/90 text-white"
                        >
                          Sẽ tham gia
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )
        ) : (
          /* Retreats Tab */
          retreats.length === 0 ? (
            <div className="text-center py-20 border border-dashed rounded-xl bg-white text-stone-400">
              Hiện tại chưa có khóa tu học nào được mở. Vui lòng quay lại sau!
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {retreats.map((retreat) => {
                const spotsLeft = Math.max(0, retreat.quantity - retreat.registeredCount);
                return (
                  <Card key={retreat.id} className="border border-stone-200 bg-white flex flex-col justify-between overflow-hidden shadow-sm hover:shadow-md transition-all">
                    <div>
                      {retreat.posterUrl ? (
                        <div className="w-full h-48 overflow-hidden bg-stone-100">
                          <img src={retreat.posterUrl} alt={retreat.title} className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <div className="w-full h-48 bg-stone-50 flex items-center justify-center text-stone-300">
                          No poster available
                        </div>
                      )}
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between text-xs text-primary font-semibold mb-2">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            {new Date(retreat.startDate).toLocaleDateString("vi-VN")} - {new Date(retreat.endDate).toLocaleDateString("vi-VN")}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] ${
                            spotsLeft > 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                          }`}>
                            {spotsLeft > 0 ? `Còn ${spotsLeft} chỗ` : "Hết chỗ"}
                          </span>
                        </div>
                        <CardTitle className="font-heading text-lg text-neutral-800">{retreat.title}</CardTitle>
                      </CardHeader>
                    </div>
                    <CardContent className="pt-0 pb-6 flex flex-col gap-4">
                      <div className="grid grid-cols-2 gap-2 text-xs text-stone-600 bg-stone-50 p-3 rounded-lg">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
                          <span className="truncate">{retreat.location}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <DollarSign className="h-3.5 w-3.5 text-primary shrink-0" />
                          <span>{retreat.cost === 0 ? "Miễn phí" : `${retreat.cost.toLocaleString("vi-VN")} đ`}</span>
                        </div>
                        <div className="flex items-center gap-1.5 col-span-2">
                          <Clock className="h-3.5 w-3.5 text-primary shrink-0" />
                          <span>Xuất phát: {retreat.departureTime}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t pt-4">
                        <div className="flex items-center gap-1 text-xs text-stone-500">
                          <Users className="h-3.5 w-3.5" />
                          <span>Đã đăng ký: {retreat.registeredCount} / {retreat.quantity}</span>
                        </div>

                        <Button
                          size="sm"
                          disabled={spotsLeft === 0}
                          onClick={() => {
                            setSelectedRetreat(retreat);
                            // Set initial pickup point to first option
                            const points = retreat.pickupPoints.split("|");
                            if (points.length > 0) setPickupPoint(points[0]);
                          }}
                          className="bg-primary hover:bg-primary/90 text-white text-xs h-8 px-4"
                        >
                          {spotsLeft > 0 ? "Đăng ký ngay" : "Hết chỗ"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )
        )}
      </div>

      {/* Registration Modal Dialog */}
      {selectedRetreat && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <Card className="w-full max-w-lg border bg-white max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <CardTitle className="font-heading text-xl text-neutral-850 flex items-center gap-2">
                Đăng Ký Tham Gia Khóa Tu
              </CardTitle>
              <CardDescription className="text-xs">
                Khóa tu: <span className="font-semibold text-stone-850">{selectedRetreat.title}</span>
              </CardDescription>
            </CardHeader>
            
            {registerSuccess ? (
              <CardContent className="py-12 text-center flex flex-col items-center gap-4">
                <CheckCircle2 className="h-16 w-16 text-emerald-500 animate-bounce" />
                <h3 className="font-heading text-lg font-bold text-neutral-850">Đăng Ký Thành Công!</h3>
                <p className="text-xs text-stone-500">
                  Thông tin đăng ký của bạn đã được ghi nhận. Ban Quản Trị sẽ sớm liên lạc lại với bạn.
                </p>
              </CardContent>
            ) : (
              <form onSubmit={handleRegisterSubmit}>
                <CardContent className="space-y-4">
                  {registerError && (
                    <div className="p-3 text-xs bg-rose-50 border border-rose-100 text-rose-600 rounded-lg">
                      ⚠️ {registerError}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label htmlFor="reg-name">Họ và Tên <span className="text-rose-500">*</span></Label>
                    <Input
                      id="reg-name"
                      placeholder="Nhập họ tên của bạn"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-phone">Số điện thoại <span className="text-rose-500">*</span></Label>
                      <Input
                        id="reg-phone"
                        type="tel"
                        placeholder="Số điện thoại liên hệ"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-email">Email</Label>
                      <Input
                        id="reg-email"
                        type="email"
                        placeholder="example@gmail.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="reg-pickup">Điểm đón <span className="text-rose-500">*</span></Label>
                    <select
                      id="reg-pickup"
                      value={pickupPoint}
                      onChange={(e) => setPickupPoint(e.target.value)}
                      className="w-full h-10 px-3 border border-stone-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      required
                    >
                      {selectedRetreat.pickupPoints.split("|").map((point: string, idx: number) => (
                        <option key={idx} value={point}>
                          {point}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="reg-notes">Ghi chú thêm</Label>
                    <textarea
                      id="reg-notes"
                      rows={3}
                      placeholder="Nếu có lưu ý đặc biệt, xin vui lòng điền ở đây..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full p-3 border border-stone-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>
                </CardContent>
                <CardContent className="pt-0 flex gap-2 justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSelectedRetreat(null)}
                    disabled={registering}
                  >
                    Hủy
                  </Button>
                  <Button
                    type="submit"
                    className="bg-primary hover:bg-primary/90 text-white"
                    disabled={registering}
                  >
                    {registering ? "Đang xử lý..." : "Xác nhận đăng ký"}
                  </Button>
                </CardContent>
              </form>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};
