import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProvinceSelect } from "@/components/ui/ProvinceSelect";
import {
  FileCheck2, AlertTriangle, CheckCircle2, Phone,
  MapPin, Loader2, ShieldAlert, Mail, RefreshCw
} from "lucide-react";
import { LunarCalendarWidget } from "@/components/LunarCalendarWidget";
import { AdvertisementWidget } from "@/components/AdvertisementWidget";

export const PublicDynamicForm: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [form, setForm] = useState<any>(null);
  const [isClosed, setIsClosed] = useState(false);
  const [closedReason, setClosedReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Fixed fields input values
  const [fullName, setFullName] = useState("");
  const [dharmaName, setDharmaName] = useState("");
  const [birthYear, setBirthYear] = useState<number | "">("");
  const [identityCard, setIdentityCard] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [gender, setGender] = useState("Nam");
  const [address, setAddress] = useState("");

  // Custom 10 fields input values
  const [customValues, setCustomValues] = useState<Record<string, string>>({
    custom1: "", custom2: "", custom3: "", custom4: "", custom5: "",
    custom6: "", custom7: "", custom8: "", custom9: "", custom10: ""
  });

  // Ads & Contact settings
  const [adImage, setAdImage] = useState<string | null>(null);
  const [adLink, setAdLink] = useState<string | null>(null);
  const [additionalAds, setAdditionalAds] = useState<string | null>(null);
  const [contactSettings, setContactSettings] = useState<Record<string, string>>({});

  useEffect(() => {
    const fetchPublicForm = async () => {
      if (!slug) return;
      setLoading(true);
      try {
        const data = await api.dynamicForms.getPublicForm(slug);
        setForm(data.form);
        setIsClosed(data.isClosed);
        setClosedReason(data.closedReason);

        // Fetch system settings for ads & contact info
        const sysData = await api.systemSettings.getAll();
        setContactSettings(sysData || {});
        setAdImage(sysData["HomepageAdImage"] || sysData["SidebarAdImage"] || null);
        setAdLink(sysData["HomepageAdLink"] || sysData["SidebarAdLink"] || null);
        setAdditionalAds(sysData["HomepageAdImagesJson"] || null);
      } catch (err: any) {
        console.error("Error loading public form", err);
        setErrorMsg("Không tìm thấy mẫu đăng ký này hoặc đường dẫn không hợp lệ.");
      } finally {
        setLoading(false);
      }
    };
    fetchPublicForm();
  }, [slug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!form || !slug) return;

    const payload: any = {
      fullName,
      dharmaName: form.showDharmaName ? dharmaName : null,
      birthYear: form.showBirthYear && birthYear !== "" ? Number(birthYear) : null,
      identityCard: form.showIdentityCard ? identityCard : null,
      phoneNumber,
      gender: form.showGender ? gender : null,
      address: form.showAddress ? address : null,
    };

    // Attach custom values
    for (let i = 1; i <= 10; i++) {
      if (form[`custom${i}_Label`]) {
        payload[`custom${i}_Value`] = customValues[`custom${i}`] || "";
      }
    }

    setSubmitting(true);
    try {
      await api.dynamicForms.submitPublicForm(slug, payload);
      setSubmittedSuccess(true);
    } catch (err: any) {
      console.error("Error submitting form", err);
      setErrorMsg(err.message || "Lỗi khi gửi thông tin đăng ký. Vui lòng thử lại!");
    } finally {
      setSubmitting(false);
    }
  };

  const resetFormState = () => {
    setSubmittedSuccess(false);
    setFullName("");
    setDharmaName("");
    setBirthYear("");
    setIdentityCard("");
    setPhoneNumber("");
    setGender("Nam");
    setAddress("");
    setCustomValues({
      custom1: "", custom2: "", custom3: "", custom4: "", custom5: "",
      custom6: "", custom7: "", custom8: "", custom9: "", custom10: ""
    });
    setErrorMsg("");
  };

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center font-sans">
        <div className="flex items-center gap-2 text-stone-600 font-medium">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span>Đang tải Biểu mẫu Đăng ký...</span>
        </div>
      </div>
    );
  }

  if (errorMsg && !form) {
    return (
      <div className="py-16 flex items-center justify-center font-sans">
        <Card className="max-w-md w-full bg-white border border-stone-200 shadow-lg text-center p-6 space-y-4">
          <div className="h-12 w-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-neutral-800">Thông báo</h2>
          <p className="text-sm text-stone-600">{errorMsg}</p>
          <Link to="/">
            <Button className="bg-primary text-white mt-2">Về Trang Chủ</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 font-sans pb-12 mt-4">
      {/* Top Banner Card */}
      <Card className="border border-stone-200 bg-white shadow-sm overflow-hidden">
        <div className="bg-primary p-6 sm:p-8 text-white space-y-3">
          <h1 className="text-2xl sm:text-3xl uppercase text-stone-100 font-bold font-heading">{form.title}</h1>
          {form.description && (
            <p className="text-xs sm:text-sm text-stone-100 leading-relaxed max-w-3xl whitespace-pre-line pt-1 opacity-90">
              {form.description}
            </p>
          )}
        </div>
      </Card>

      {/* Main 2-Column Template matching RegisterRetreat */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Left Column (2 Cols): Form Card OR Success Card */}
        <div className="lg:col-span-2 space-y-6">
          {submittedSuccess ? (
            /* SUCCESS CARD (REPLACES FORM CARD ON SAME PAGE) */
            <Card className="border border-emerald-200 bg-white shadow-md p-6 sm:p-8 text-center space-y-6 animate-in zoom-in-95 duration-300">
              <div className="h-16 w-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="h-10 w-10" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold font-heading text-neutral-800">Đăng Ký Thành Công!</h2>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Thông tin đăng ký của bạn cho biểu mẫu <strong>"{form.title}"</strong> đã được Ban Quản Trị ghi nhận.
                </p>
              </div>

              <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 text-left text-xs space-y-2 text-stone-700 max-w-md mx-auto">
                <div>• <strong>Họ tên:</strong> {fullName}</div>
                <div>• <strong>Số điện thoại:</strong> {phoneNumber}</div>
                {form.showDharmaName && dharmaName && <div>• <strong>Pháp danh:</strong> {dharmaName}</div>}
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <Button
                  onClick={resetFormState}
                  variant="outline"
                  className="w-full sm:w-auto text-xs flex items-center gap-2 border-stone-300"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Đăng ký cho người khác</span>
                </Button>
                <Link to="/">
                  <Button className="w-full sm:w-auto text-xs bg-primary hover:bg-primary/90 text-white font-semibold">Quay Về Trang Chủ</Button>
                </Link>
              </div>
            </Card>
          ) : isClosed ? (
            <Card className="border border-amber-200 bg-amber-50/80 p-8 text-center space-y-3">
              <AlertTriangle className="h-10 w-10 text-amber-600 mx-auto" />
              <h3 className="text-lg font-bold text-amber-900">Thông báo ngưng nhận đăng ký</h3>
              <p className="text-sm text-amber-800 leading-relaxed">{closedReason}</p>
              <Link to="/">
                <Button variant="outline" className="mt-4 text-xs border-amber-300">Quay Về Trang Chủ</Button>
              </Link>
            </Card>
          ) : (
            <Card className="border border-stone-200 bg-white shadow-sm p-6 sm:p-8 space-y-6">
              <div className="border-b border-stone-100 pb-4">
                <h2 className="text-lg font-bold font-heading text-neutral-800 flex items-center gap-2">
                  <FileCheck2 className="h-5 w-5 text-primary" />
                  Vui lòng điền thông tin đăng ký bên dưới
                </h2>
                <p className="text-xs text-stone-500 mt-1">Các trường có dấu (*) là thông tin bắt buộc</p>
              </div>

              {errorMsg && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* FIXED FIELDS */}
                <div className="space-y-4">
                  {/* FullName & PhoneNumber */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="p-fullname" className="text-xs font-semibold text-stone-800">
                        Họ và tên *
                      </Label>
                      <Input
                        id="p-fullname"
                        placeholder="VD: Nguyễn Văn An..."
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required={form.requireFullName}
                        className="h-10 text-xs text-stone-800 border-stone-200 focus:ring-1 focus:ring-primary"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="p-phone" className="text-xs font-semibold text-stone-800">
                        Số điện thoại *
                      </Label>
                      <Input
                        id="p-phone"
                        type="tel"
                        placeholder="VD: 0912345678..."
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        required={form.requirePhoneNumber}
                        className="h-10 text-xs text-stone-800 border-stone-200 focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  </div>

                  {/* Optional Fixed Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {form.showDharmaName && (
                      <div className="space-y-1.5">
                        <Label htmlFor="p-dharma" className="text-xs font-semibold text-stone-800">
                          Pháp danh {form.requireDharmaName && "*"}
                        </Label>
                        <Input
                          id="p-dharma"
                          placeholder="VD: Chân Tâm..."
                          value={dharmaName}
                          onChange={(e) => setDharmaName(e.target.value)}
                          required={form.requireDharmaName}
                          className="h-10 text-xs text-stone-800 border-stone-200 focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    )}

                    {form.showBirthYear && (
                      <div className="space-y-1.5">
                        <Label htmlFor="p-byear" className="text-xs font-semibold text-stone-800">
                          Năm sinh {form.requireBirthYear && "*"}
                        </Label>
                        <Input
                          id="p-byear"
                          type="number"
                          min={1920}
                          max={2026}
                          placeholder="VD: 2000"
                          value={birthYear}
                          onChange={(e) => setBirthYear(e.target.value ? Number(e.target.value) : "")}
                          required={form.requireBirthYear}
                          className="h-10 text-xs text-stone-800 border-stone-200 focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    )}

                    {form.showIdentityCard && (
                      <div className="space-y-1.5">
                        <Label htmlFor="p-cccd" className="text-xs font-semibold text-stone-800">
                          Số CCCD {form.requireIdentityCard && "*"}
                        </Label>
                        <Input
                          id="p-cccd"
                          placeholder="VD: 079099012345..."
                          value={identityCard}
                          onChange={(e) => setIdentityCard(e.target.value)}
                          required={form.requireIdentityCard}
                          className="h-10 text-xs text-stone-800 border-stone-200 focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    )}

                    {form.showGender && (
                      <div className="space-y-1.5">
                        <Label htmlFor="p-gender" className="text-xs font-semibold text-stone-800">
                          Giới tính {form.requireGender && "*"}
                        </Label>
                        <select
                          id="p-gender"
                          value={gender}
                          onChange={(e) => setGender(e.target.value)}
                          required={form.requireGender}
                          className="w-full h-10 px-3 border border-stone-200 rounded-md bg-white text-xs text-stone-800 focus:ring-1 focus:ring-primary focus:outline-none cursor-pointer"
                        >
                          <option value="Nam">Nam</option>
                          <option value="Nữ">Nữ</option>
                        </select>
                      </div>
                    )}
                  </div>

                  {form.showAddress && (
                    <div className="space-y-1.5">
                      <Label htmlFor="p-address" className="text-xs font-semibold text-stone-800">
                        Địa chỉ cư trú {form.requireAddress && "*"}
                      </Label>
                      <ProvinceSelect
                        id="p-address"
                        value={address}
                        onChange={setAddress}
                        required={form.requireAddress}
                      />
                    </div>
                  )}
                </div>

                {/* DYNAMIC CUSTOM 10 FIELDS (ALL USING INPUT) */}
                <div className="space-y-4 pt-2">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(num => {
                    const label = form[`custom${num}_Label`];
                    const isReq = form[`custom${num}_Required`];
                    if (!label) return null;

                    return (
                      <div key={num} className="space-y-1.5">
                        <Label htmlFor={`p-custom-${num}`} className="text-xs font-semibold text-stone-800">
                          {label} {isReq && "*"}
                        </Label>
                        <Input
                          id={`p-custom-${num}`}
                          placeholder={`Nhập thông tin...`}
                          value={customValues[`custom${num}`] || ""}
                          onChange={(e) => setCustomValues({ ...customValues, [`custom${num}`]: e.target.value })}
                          required={isReq}
                          className="h-10 text-xs text-stone-800 border-stone-200 focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    );
                  })}
                </div>

                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 bg-primary hover:bg-primary-dark text-white font-bold rounded-xl shadow-md transition-all text-sm mt-6"
                >
                  {submitting ? (
                    <div className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Đang gửi thông tin...</span>
                    </div>
                  ) : (
                    <span>GỬI ĐĂNG KÝ NGAY</span>
                  )}
                </Button>
              </form>
            </Card>
          )}
        </div>

        {/* Right Column (1 Col): Sidebar Widgets */}
        <div className="space-y-6">
          {/* Support & Contact Card */}
          <Card className="border border-stone-200 bg-white shadow-sm p-5 space-y-4">
            <h3 className="text-sm font-bold font-heading text-neutral-800 flex items-center gap-2 border-b pb-3">
              <Phone className="h-4 w-4 text-primary" />
              Hỗ Trợ & Liên Hệ BQT
            </h3>
            <div className="space-y-3 text-xs text-stone-600">
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-emerald-600 shrink-0" />
                <div>
                  <div className="font-semibold text-stone-800">Hotline / Zalo:</div>
                  {(() => {
                    const hotline = contactSettings["ContactHotline"] || contactSettings["ContactPhone"] || "036 869 4822";
                    return (
                      <a href={`tel:${hotline.replace(/[^0-9+]/g, "")}`} className="text-primary hover:underline font-semibold">
                        {hotline}
                      </a>
                    );
                  })()}
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-blue-600 shrink-0" />
                <div>
                  <div className="font-semibold text-stone-800">Email tiếp nhận:</div>
                  {(() => {
                    const email = contactSettings["ContactEmail"] || "tuoitrevanduc@gmail.com";
                    return (
                      <a href={`mailto:${email}`} className="text-stone-700 hover:underline">
                        {email}
                      </a>
                    );
                  })()}
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-amber-600 shrink-0" />
                <div>
                  <div className="font-semibold text-stone-800">Địa chỉ:</div>
                  <span>
                    {contactSettings["ContactAddress"] ||
                      contactSettings["FooterAddress"] ||
                      "Chùa Vạn Đức, 502 Tô Ngọc Vân, Phường Tam Phú, TP. Thủ Đức, TP. Hồ Chí Minh"}
                  </span>
                </div>
              </div>
            </div>
          </Card>

          {/* Lunar Calendar Widget */}
          <LunarCalendarWidget />

          {/* Advertisement Widget */}
          <AdvertisementWidget imageUrl={adImage} linkUrl={adLink} additionalAds={additionalAds} />
        </div>
      </div>
    </div>
  );
};
