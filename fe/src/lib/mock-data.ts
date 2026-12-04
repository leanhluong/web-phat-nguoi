import { detectVehicleType, isValidPlate, normalizePlate, provinceFromPlate } from "./plate";

export type ViolationStatus = "chua_nop" | "da_nop" | "da_xu_ly";

export type VehicleInfo = {
  plateNumber: string;
  vehicleType: "oto" | "xemay";
  province: string;
};

export type Violation = {
  id: string;
  date: string;
  time?: string;
  type: string;
  fine: number;
  location: string;
  agency: string;
  status: ViolationStatus;
  plateNumber: string;
  decisionNumber: string;
};

export type LookupResult = {
  vehicleInfo: VehicleInfo;
  violations: Violation[];
  totalViolations: number;
  totalUnpaid: number;
  lastChecked: string;
  fromCache: boolean;
};

export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  author: string;
  publishedAt: string;
  updatedAt: string;
  readingTime: number;
  thumbnailUrl: string;
  tags: string[];
};

export type InsurancePlan = {
  id: string;
  provider: string;
  planName: string;
  vehicleType: "oto" | "xemay";
  price: number;
  benefits: string[];
  commissionHint: string;
  affiliateUrl: string;
};

export type AffiliateProduct = {
  id: string;
  name: string;
  category: string;
  price: number;
  imageUrl: string;
  affiliateUrl: string;
  vehicleType: "oto" | "xemay" | "all";
};

export const homeStats = {
  todaySearchCount: 12847,
  totalSearchCount: 2839412,
  registeredAlerts: 48216,
  avgResponseSeconds: 2.1
};

const seededViolations: Record<string, Violation[]> = {
  "51A-12345": [
    {
      id: "vio_hcm_001",
      date: "2026-03-15",
      time: "14:30",
      type: "Vượt đèn đỏ",
      fine: 4500000,
      location: "Ngã tư Hàng Xanh, Q.Bình Thạnh, TP.HCM",
      agency: "Phòng CSGT Đường bộ - Đường sắt TP.HCM",
      status: "chua_nop",
      plateNumber: "51A-12345",
      decisionNumber: "QD-001234/2026"
    },
    {
      id: "vio_hcm_002",
      date: "2026-02-21",
      time: "09:12",
      type: "Đi sai làn đường",
      fine: 2500000,
      location: "Đường Nguyễn Văn Linh, Q.7, TP.HCM",
      agency: "CSGT Nam Sài Gòn",
      status: "da_nop",
      plateNumber: "51A-12345",
      decisionNumber: "QD-000982/2026"
    }
  ],
  "43A-99999": [
    {
      id: "vio_dn_001",
      date: "2026-04-02",
      time: "16:45",
      type: "Quá tốc độ 12 km/h",
      fine: 1200000,
      location: "Đường Võ Nguyên Giáp, Sơn Trà, Đà Nẵng",
      agency: "CSGT Đà Nẵng",
      status: "chua_nop",
      plateNumber: "43A-99999",
      decisionNumber: "QD-004321/2026"
    }
  ],
  "51A1-23456": [
    {
      id: "vio_xm_001",
      date: "2026-01-18",
      time: "07:22",
      type: "Không đội mũ bảo hiểm",
      fine: 400000,
      location: "Đường Cách Mạng Tháng 8, Q.3, TP.HCM",
      agency: "Đội CSGT Bàn Cờ",
      status: "da_xu_ly",
      plateNumber: "51A1-23456",
      decisionNumber: "QD-000114/2026"
    }
  ]
};

export const affiliateProducts: AffiliateProduct[] = [
  {
    id: "dashcam-4k",
    name: "Camera hành trình 4K cảnh báo làn đường",
    category: "Camera hành trình",
    price: 1290000,
    imageUrl: "https://images.unsplash.com/photo-1605515298946-d062f2e9da53?auto=format&fit=crop&w=600&q=80",
    affiliateUrl: "https://shopee.vn/search?keyword=camera%20hanh%20trinh&utm_source=phatnguoi&utm_medium=affiliate&utm_campaign=shopee-dashcam",
    vehicleType: "oto"
  },
  {
    id: "helmet-34",
    name: "Mũ bảo hiểm 3/4 đạt chuẩn QCVN",
    category: "Mũ bảo hiểm",
    price: 329000,
    imageUrl: "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=600&q=80",
    affiliateUrl: "https://shopee.vn/search?keyword=mu%20bao%20hiem%203%2F4&utm_source=phatnguoi&utm_medium=affiliate&utm_campaign=shopee-helmet",
    vehicleType: "xemay"
  },
  {
    id: "tire-kit",
    name: "Bộ vá lốp khẩn cấp kèm bơm điện",
    category: "Dụng cụ sửa xe",
    price: 459000,
    imageUrl: "https://images.unsplash.com/photo-1503736334956-4c8f8e92946d?auto=format&fit=crop&w=600&q=80",
    affiliateUrl: "https://shopee.vn/search?keyword=bo%20va%20lop%20xe&utm_source=phatnguoi&utm_medium=affiliate&utm_campaign=shopee-toolkit",
    vehicleType: "all"
  },
  {
    id: "brake-pad",
    name: "Má phanh chính hãng cho xe phổ thông",
    category: "Phụ tùng an toàn",
    price: 219000,
    imageUrl: "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=600&q=80",
    affiliateUrl: "https://shopee.vn/search?keyword=ma%20phanh%20xe&utm_source=phatnguoi&utm_medium=affiliate&utm_campaign=shopee-brake",
    vehicleType: "all"
  }
];

export const insurancePlans: InsurancePlan[] = [
  {
    id: "pti-oto",
    provider: "PTI",
    planName: "TNDS ô tô + tai nạn người ngồi trên xe",
    vehicleType: "oto",
    price: 437000,
    benefits: ["Bồi thường TNDS bắt buộc", "Tư vấn bồi thường 24/7", "Giấy chứng nhận điện tử"],
    commissionHint: "10-15%",
    affiliateUrl: "https://www.pti.com.vn/?utm_source=phatnguoi&utm_medium=affiliate&utm_campaign=insurance-pti"
  },
  {
    id: "mic-xemay",
    provider: "MIC",
    planName: "Bảo hiểm xe máy bắt buộc",
    vehicleType: "xemay",
    price: 66000,
    benefits: ["Chứng nhận điện tử", "Hiệu lực nhanh", "Phù hợp xe cá nhân"],
    commissionHint: "10%",
    affiliateUrl: "https://mic.vn/?utm_source=phatnguoi&utm_medium=affiliate&utm_campaign=insurance-mic"
  },
  {
    id: "baoviet-oto",
    provider: "Bảo Việt",
    planName: "Bảo hiểm vật chất ô tô",
    vehicleType: "oto",
    price: 3200000,
    benefits: ["Sửa chữa garage liên kết", "Cứu hộ 24/7", "Bồi thường thủy kích tùy chọn"],
    commissionHint: "8-12%",
    affiliateUrl: "https://www.baoviet.com.vn/?utm_source=phatnguoi&utm_medium=affiliate&utm_campaign=insurance-baoviet"
  }
];

export const blogPosts: BlogPost[] = [
  {
    slug: "cach-tra-cuu-phat-nguoi-2026",
    title: "Cách tra cứu phạt nguội nhanh nhất 2026",
    excerpt: "Các bước kiểm tra biển số ô tô, xe máy và cách đọc trạng thái xử lý vi phạm.",
    content:
      "<h2>Tra cứu trong vài bước</h2><p>Nhập biển số đã chuẩn hóa, kiểm tra kết quả và lưu lại trang kết quả để theo dõi. Nếu có vi phạm chưa nộp, người dùng nên kiểm tra thông tin quyết định và liên hệ cơ quan xử lý.</p><h2>Khi nào nên đăng ký thông báo?</h2><p>Nếu xe di chuyển thường xuyên hoặc thuộc đội xe doanh nghiệp, đăng ký thông báo giúp phát hiện vi phạm mới sớm hơn.</p>",
    category: "Hướng dẫn",
    author: "Ban biên tập",
    publishedAt: "2026-04-01",
    updatedAt: "2026-04-10",
    readingTime: 5,
    thumbnailUrl: "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=900&q=80",
    tags: ["tra cứu", "phạt nguội", "hướng dẫn"]
  },
  {
    slug: "muc-phat-vuot-den-do",
    title: "Vượt đèn đỏ bị phạt nguội bao nhiêu tiền?",
    excerpt: "Bảng mức phạt tham khảo, tình huống thường gặp và lưu ý khi nhận thông báo vi phạm.",
    content:
      "<h2>Mức phạt tham khảo</h2><p>Mức phạt phụ thuộc loại phương tiện và hành vi cụ thể. Người dùng cần đối chiếu quyết định xử phạt chính thức trước khi nộp.</p><h2>Lưu ý an toàn</h2><p>Giảm tốc trước giao lộ, giữ khoảng cách và không cố vượt khi đèn vàng nếu không an toàn.</p>",
    category: "Luật giao thông",
    author: "Ban biên tập",
    publishedAt: "2026-04-03",
    updatedAt: "2026-04-09",
    readingTime: 4,
    thumbnailUrl: "https://images.unsplash.com/photo-1493238792000-8113da705763?auto=format&fit=crop&w=900&q=80",
    tags: ["vượt đèn đỏ", "mức phạt"]
  },
  {
    slug: "bao-hiem-xe-may-bat-buoc",
    title: "Bảo hiểm xe máy bắt buộc 2026 mua ở đâu?",
    excerpt: "So sánh nhanh giấy chứng nhận điện tử, mức phí và kênh mua phù hợp.",
    content:
      "<h2>Chọn nhà cung cấp</h2><p>Ưu tiên đơn vị có giấy chứng nhận điện tử, hỗ trợ xuất hóa đơn và hướng dẫn bồi thường rõ ràng.</p>",
    category: "Bảo hiểm",
    author: "Ban biên tập",
    publishedAt: "2026-04-05",
    updatedAt: "2026-04-07",
    readingTime: 3,
    thumbnailUrl: "https://images.unsplash.com/photo-1558981285-6f0c94958bb6?auto=format&fit=crop&w=900&q=80",
    tags: ["bảo hiểm", "xe máy"]
  }
];

export const savedPlates = [
  { id: "plate_001", plateNumber: "51A-12345", nickname: "Xe nhà", status: "Có 1 vi phạm chưa nộp" },
  { id: "plate_002", plateNumber: "30K-56789", nickname: "Xe công ty", status: "Không có vi phạm" },
  { id: "plate_003", plateNumber: "43A-99999", nickname: "Xe Đà Nẵng", status: "Có 1 vi phạm mới" }
];

export const searchHistory = [
  { plateNumber: "51A-12345", searchedAt: "2026-04-13 14:20", totalViolations: 2, source: "CACHE" },
  { plateNumber: "30K-56789", searchedAt: "2026-04-13 13:02", totalViolations: 0, source: "PARTNER_API" },
  { plateNumber: "43A-99999", searchedAt: "2026-04-12 18:44", totalViolations: 1, source: "PARTNER_API" }
];

export const adminMetrics = {
  dailySearches: 12847,
  activeUsers: 48216,
  affiliateClicks: 923,
  estimatedRevenue: 18450000,
  searchSeries: [
    { day: "T2", searches: 9200 },
    { day: "T3", searches: 10450 },
    { day: "T4", searches: 11880 },
    { day: "T5", searches: 12100 },
    { day: "T6", searches: 12847 },
    { day: "T7", searches: 15300 },
    { day: "CN", searches: 14120 }
  ]
};

export function getMockLookupResult(plateValue: string): LookupResult {
  const plateNumber = normalizePlate(plateValue);

  if (!isValidPlate(plateNumber)) {
    throw new Error("INVALID_PLATE");
  }

  const violations = seededViolations[plateNumber] ?? [];

  return {
    vehicleInfo: {
      plateNumber,
      vehicleType: detectVehicleType(plateNumber),
      province: provinceFromPlate(plateNumber)
    },
    violations,
    totalViolations: violations.length,
    totalUnpaid: violations.filter((violation) => violation.status === "chua_nop").length,
    lastChecked: "2026-04-13T09:00:00+07:00",
    fromCache: plateNumber === "51A-12345"
  };
}

export function getRelatedSearches(plateValue: string): string[] {
  const prefix = normalizePlate(plateValue).slice(0, 2);

  if (prefix === "51" || prefix === "59") {
    return ["51A-67890", "51B-24680", "59C-11223"];
  }

  if (prefix === "30" || prefix === "29") {
    return ["30K-56789", "29A-11223", "31F-44556"];
  }

  return ["43A-99999", "60A-13579", "61C-97531"];
}

export function getBlogPost(slug: string): BlogPost | undefined {
  return blogPosts.find((post) => post.slug === slug);
}

export function recommendedProducts(vehicleType: "oto" | "xemay"): AffiliateProduct[] {
  return affiliateProducts.filter((product) => product.vehicleType === vehicleType || product.vehicleType === "all");
}
