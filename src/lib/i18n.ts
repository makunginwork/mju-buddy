import type { AppLanguage, ScopeZone, UserRole } from "@/types";

export interface RoleMetadata {
  id: UserRole;
  label: string;
  shortLabel: string;
  badge: string;
  greeting: string;
  quickActions: string[];
}

export interface LocalizedUiCopy {
  shareLabel: string;
  copiedLabel: string;
  scopeOptions: { id: ScopeZone; label: string }[];
  navLabels: {
    chat: string;
    snap: string;
    map: string;
    portal: string;
  };
  chat: {
    currentMode: string;
    suggestedLabel: string;
    listenLabel: string;
    stopListenLabel: string;
    loadingLabel: string;
    listeningBanner: string;
    inputPlaceholder: string;
    openHoursPrefix: string;
    phonePrefix: string;
    noticePrefix: string;
    viewOnMap: string;
    openGoogleMaps: string;
    speechTag: string;
    workspace: {
      studentTitle: string;
      studentActivities: string;
      studentDeadlines: string;
      studentNextTask: string;
      studentScanBtn: string;
      studentPortalBtn: string;
      staffTitle: string;
      staffDocs: string;
      staffQueue: string;
      staffGaps: string;
      staffIngestBtn: string;
      staffOpsBtn: string;
      visitorTitle: string;
      visitorLiveBoard: string;
      visitorSnapSignBtn: string;
      visitorMapBtn: string;
    };
  };
  snap: {
    title: string;
    subtitlePrefix: string;
    pdpaNotice: string;
    takePhoto: string;
    uploadPhoto: string;
    analyzing: string;
    summaryTitle: string;
    listen: string;
    stop: string;
    whatToDo: string;
    whereToSubmit: string;
    deadline: string;
    checklistTitle: string;
    addCalendar: string;
    savePortal: string;
    savedPortal: string;
    openPortalLink: string;
    openGoogleMaps: string;
    openCampusMap: string;
  };
  map: {
    pilotBanner: string;
    liveSimTitle: string;
    atStop: string;
    nextStop: string;
    boarding: string;
    etaPrefix: string;
    etaSuffix: string;
    noticePrefix: string;
    openGoogleMaps: string;
    viewPin: string;
    categories: { id: string; label: string }[];
  };
}

export const ROLE_CONFIGS: Record<UserRole, RoleMetadata> = {
  student: {
    id: "student",
    label: "นักศึกษา",
    shortLabel: "นักศึกษา",
    badge: "โหมดนักศึกษา • Mock-up Pilot",
    greeting:
      "สวัสดีครับ (ข้อมูลภายใน ม.แม่โจ้เป็นชุดจำลอง Pilot พร้อมขยายสู่ร้านค้ารอบมอและการท่องเที่ยว) ถามเรื่องเรียน รถราง หรือที่เที่ยวใกล้เคียงได้เลยครับ",
    quickActions: [
      "ปฏิทินลงทะเบียน และเพิ่ม-ถอน มจ.16 ทำยังไง?",
      "เช็กเกณฑ์ชั่วโมงกิจกรรมจบการศึกษา",
      "ข้อมูลทุนการศึกษาและ กยศ. ติดต่อที่ไหน?",
      "กาดหน้ามอ & คาเฟ่อ่านหนังสือรอบ ม.แม่โจ้มีที่ไหนบ้าง?",
    ],
  },
  staff: {
    id: "staff",
    label: "บุคลากร/อาจารย์",
    shortLabel: "บุคลากร",
    badge: "โหมดบุคลากรและอาจารย์ • Mock-up Pilot",
    greeting:
      "สวัสดีครับ พร้อมช่วยค้นหาข้อมูลระบบงานบุคลากร การจองห้องประชุม กองคลัง และข้อมูลร้านค้า/สถานที่ใกล้เคียงครับ",
    quickActions: [
      "ระบบจองห้องประชุมออนไลน์และงานสารบรรณกลาง",
      "ระบบ MJU ERP และเบิกจ่ายกองคลังเข้าที่ไหน?",
      "ขอเบอร์ติดต่อหน่วยงานและคณะภายใน ม.แม่โจ้",
      "เวลาเปิด-ปิดสำนักหอสมุดและสถานพยาบาล",
    ],
  },
  visitor: {
    id: "visitor",
    label: "ผู้มาติดต่อ/นักท่องเที่ยว",
    shortLabel: "ผู้มาติดต่อ",
    badge: "โหมดผู้มาติดต่อและท่องเที่ยว 3 ภาษา",
    greeting:
      "สวัสดีครับ ยินดีต้อนรับสู่ ม.แม่โจ้ และพื้นที่ท่องเที่ยวเชียงใหม่ ถามเส้นทาง จุดจอดรถ ร้านค้ารอบมอ หรือดอยสุเทพ/ม่อนแจ่มได้เลยครับ",
    quickActions: [
      "จะไปอาคารอำนวย ยศสุข ไปทางไหนครับ?",
      "จาก ม.แม่โจ้ ไปวัดพระธาตุดอยสุเทพหรือม่อนแจ่มยังไง?",
      "กาดหน้ามอ & ร้านอาหารรอบมหาวิทยาลัยเปิดกี่โมง?",
      "จุดจอดรถและงานเกษตรแม่โจ้ติดต่อตรงไหน?",
    ],
  },
};

const ROLE_LABELS_I18N: Record<
  AppLanguage,
  Record<UserRole, Omit<RoleMetadata, "quickActions"> & { externalQuickActions: string[]; campusQuickActions: string[] }>
> = {
  th: {
    student: {
      ...ROLE_CONFIGS.student,
      campusQuickActions: [
        "ปฏิทินลงทะเบียน และเพิ่ม-ถอน มจ.16 ทำยังไง?",
        "เช็กเกณฑ์ชั่วโมงกิจกรรมจบการศึกษา",
        "ข้อมูลทุนการศึกษาและ กยศ. ติดต่อที่ไหน?",
        "นั่งรถรางไปตึกเรียน / คณะวิทยาศาสตร์ยังไง?",
      ],
      externalQuickActions: [
        "กาดหน้ามอ & ร้านอาหารรอบมหาวิทยาลัยเปิดกี่โมง?",
        "แนะนำคาเฟ่อ่านหนังสือรอบ ม.แม่โจ้",
        "จาก ม.แม่โจ้ ไปม่อนแจ่มหรือประตูท่าแพยังไง?",
        "ร้านซักอบรีด & ถ่ายเอกสารหน้ามออยู่ตรงไหน?",
      ],
    },
    staff: {
      ...ROLE_CONFIGS.staff,
      campusQuickActions: ROLE_CONFIGS.staff.quickActions,
      externalQuickActions: [
        "ร้านอาหารและคาเฟ่แนะนำรอบมหาวิทยาลัยแม่โจ้",
        "วัดพระธาตุดอยสุเทพเปิด-ปิดกี่โมง?",
        "เส้นทางท่องเที่ยวแม่ริม-ม่อนแจ่มใกล้แม่โจ้",
        "จุดเช็กอินไนท์บาซาร์ & ถนนคนเดินท่าแพ",
      ],
    },
    visitor: {
      ...ROLE_CONFIGS.visitor,
      campusQuickActions: [
        "จะไปอาคารอำนวย ยศสุข ไปทางไหนครับ?",
        "จุดจอดรถและงานเกษตรแม่โจ้ติดต่อตรงไหน?",
        "ศูนย์อาหารกลางและโรงอาหารอยู่ที่ไหน?",
        "ไม่สบายหรือเจ็บป่วย ห้องพยาบาลอยู่ที่ไหน?",
      ],
      externalQuickActions: [
        "วัดพระธาตุดอยสุเทพเปิดกี่โมง ค่าเข้าเท่าไร?",
        "ม่อนแจ่ม & อ.แม่ริม เดินทางจากแม่โจ้ยังไง?",
        "ประตูท่าแพ & เชียงใหม่ไนท์บาซาร์เปิดวันไหนบ้าง?",
        "กาดหน้ามอ & ของกินรอบมหาวิทยาลัยแม่โจ้",
      ],
    },
  },
  en: {
    student: {
      id: "student",
      label: "Student",
      shortLabel: "Student",
      badge: "Student Mode • Mock-up Pilot",
      greeting:
        "Hi! Ask about MJU registration (MJ.16), campus shuttle trams, scholarships (Campus Mock-up), or nearby cafés and Chiang Mai attractions.",
      campusQuickActions: [
        "How does course registration and Add/Drop (MJ.16) work?",
        "What are the 16-activity / 40-hour graduation rules?",
        "Where is the Green Campus Shuttle tram stop?",
        "When does Smart Library open on weekends?",
      ],
      externalQuickActions: [
        "Where can I find street food or cafes near MJU front gate?",
        "How do I visit Wat Phra That Doi Suthep and what is the fee?",
        "How far is Mon Jam & Mae Rim from Maejo?",
        "When does Tha Phae Sunday Walking Street open?",
      ],
    },
    staff: {
      id: "staff",
      label: "Staff / Faculty",
      shortLabel: "Staff",
      badge: "Staff Mode • Mock-up Pilot",
      greeting:
        "Hello! Ask about meeting room booking, MJU ERP/payroll, campus directory (Pilot Dataset), or surrounding Chiang Mai services.",
      campusQuickActions: [
        "Where do staff book central meeting rooms?",
        "Where can I access MJU ERP and payroll slips?",
        "Faculty & university Call Center phone directory",
        "Campus health clinic opening hours",
      ],
      externalQuickActions: [
        "Recommend Co-working cafes near Maejo University",
        "Doi Suthep & Chiang Mai attraction hours for guests",
        "Mon Jam scenic route near Maejo",
        "Night Bazaar & Tha Phae Gate hours",
      ],
    },
    visitor: {
      id: "visitor",
      label: "Visitor / Tourist",
      shortLabel: "Visitor",
      badge: "Visitor & Tourism Mode (EN)",
      greeting:
        "Welcome to Chiang Mai & MJU Pilot Hub! Ask about campus buildings, surrounding shops, Doi Suthep, Mon Jam, or snap any Thai sign for an instant English summary.",
      campusQuickActions: [
        "How do visitors get to Amnuay Yotsuk Building or park at MJU?",
        "Where is the main canteen (Thoed Kasikorn)?",
        "How does the free campus electric tram work?",
        "Where is the campus health clinic?",
      ],
      externalQuickActions: [
        "How to visit Doi Suthep Temple & entry fee for foreigners?",
        "When is Tha Phae Sunday Walking Street & Night Bazaar?",
        "Where is Kad Na Mor front-gate street food?",
        "How to get to Mon Jam & Mae Rim from Maejo?",
      ],
    },
  },
  zh: {
    student: {
      id: "student",
      label: "在校学生",
      shortLabel: "学生",
      badge: "学生模式 • 校园试点与周边扩展",
      greeting:
        "你好！你可以用中文询问梅州大学选课退课（MJ.16）、校园摆渡车、图书馆时间，或校门口美食街与清迈景点信息。",
      campusQuickActions: [
        "选课和退课申请（MJ.16）怎么办理？",
        "校园免费电动摆渡车路线与时间",
        "图书馆平时和周末几点开放？",
        "校医院/医务室在哪里、几点开门？",
      ],
      externalQuickActions: [
        "学校正门夜市和周边平价美食在哪里？",
        "清迈素贴山双龙寺开放时间与门票",
        "从梅州大学去蒙占山/湄林方便吗？",
        "塔佩门周日夜市和长康路夜市时间",
      ],
    },
    staff: {
      id: "staff",
      label: "教职员工",
      shortLabel: "教职工",
      badge: "教职工模式 • 校园试点",
      greeting:
        "您好！可查询校内会议室预约、MJU ERP 财务与工资单系统、各学院联系电话，以及校园周边接待地点。",
      campusQuickActions: [
        "校内公共会议室如何在线预约？",
        "MJU ERP 与工资单系统入口在哪里？",
        "梅州大学各学院及服务中心电话",
        "校内医务室与体育中心开放时间",
      ],
      externalQuickActions: [
        "校门口适合办公的自习咖啡厅",
        "素贴山双龙寺参观须知与着装要求",
        "蒙占山生态旅游路线",
        "塔佩门与清迈夜市信息",
      ],
    },
    visitor: {
      id: "visitor",
      label: "访客 / 游客",
      shortLabel: "访客游客",
      badge: "访客与清迈旅游模式（中文）",
      greeting:
        "欢迎来到清迈与梅州大学！支持用中文咨询校园建筑、校门口美食街、双龙寺、蒙占山和夜市攻略，也可以在“拍照”页面直接拍泰文公告翻译。",
      campusQuickActions: [
        "访客停车与校园内主行政楼在哪里？",
        "校园主食堂（Thoed Kasikorn）怎么走？",
        "校内电动摆渡车怎么乘坐？",
        "校医院急救在哪里？",
      ],
      externalQuickActions: [
        "素贴山双龙寺开放时间、门票与交通方式？",
        "塔佩门周日夜市和长康路夜市几点开放？",
        "梅州大学门口美食夜市（Kad Na Mor）在哪？",
        "蒙占山和湄林风景点怎么去？",
      ],
    },
  },
};

export function getLocalizedRoleMeta(
  role: UserRole,
  lang: AppLanguage,
  scope: ScopeZone
): RoleMetadata {
  const entry = ROLE_LABELS_I18N[lang]?.[role] ?? ROLE_LABELS_I18N.th[role];
  const quickActions =
    scope === "external"
      ? entry.externalQuickActions
      : scope === "campus"
        ? entry.campusQuickActions
        : [entry.campusQuickActions[0], entry.campusQuickActions[2], entry.externalQuickActions[0], entry.externalQuickActions[1]];

  return {
    id: entry.id,
    label: entry.label,
    shortLabel: entry.shortLabel,
    badge: entry.badge,
    greeting: entry.greeting,
    quickActions,
  };
}

export const UI_COPY: Record<AppLanguage, LocalizedUiCopy> = {
  th: {
    shareLabel: "แชร์",
    copiedLabel: "คัดลอกแล้ว",
    scopeOptions: [
      { id: "all", label: "ทั้งหมด" },
      { id: "campus", label: "ในมอ (Pilot)" },
      { id: "external", label: "รอบมอ & เที่ยว" },
    ],
    navLabels: {
      chat: "แชต",
      snap: "สแกน",
      map: "แผนที่",
      portal: "หลังบ้าน",
    },
    chat: {
      currentMode: "โหมดปัจจุบัน",
      suggestedLabel: "คำถามแนะนำสำหรับ",
      listenLabel: "ฟังเสียง",
      stopListenLabel: "หยุดฟัง",
      loadingLabel: "กำลังค้นหาข้อมูลจากชุดข้อมูลจำลอง & ระบบ...",
      listeningBanner: "กำลังฟังเสียง... พูดได้เลยครับ",
      inputPlaceholder: "พิมพ์ถามเรื่องในมอ ร้านค้ารอบมอ หรือที่เที่ยวเชียงใหม่...",
      openHoursPrefix: "เวลาทำการ",
      phonePrefix: "โทร",
      noticePrefix: "ประกาศ",
      viewOnMap: "ดูบนแผนที่",
      openGoogleMaps: "นำทาง Google Maps",
      speechTag: "th-TH",
      workspace: {
        studentTitle: "Student Action Hub (ติดตามจบ & งาน)",
        studentActivities: "กิจกรรมจบฯ",
        studentDeadlines: "งาน/Deadline",
        studentNextTask: "งานถัดไป",
        studentScanBtn: "สแกนประกาศ -> ลงปฏิทิน",
        studentPortalBtn: "เปิด Student Portal",
        staffTitle: "Operations Console (คุมระบบสด)",
        staffDocs: "คลังความรู้",
        staffQueue: "รออนุมัติ",
        staffGaps: "AI ยังตอบไม่ได้",
        staffIngestBtn: "AI ถอดประกาศด่วน",
        staffOpsBtn: "คิว & เวลาเปิดอาคาร",
        visitorTitle: "Live Local Ops & แปลป้าย 3 ภาษา",
        visitorLiveBoard: "สถานะเปิด-ปิดสดตอนนี้",
        visitorSnapSignBtn: "สแกนป้ายไทย -> แปล Action",
        visitorMapBtn: "ดูแผนที่ & รถราง",
      },
    },
    snap: {
      title: "Snap & Ask — ถ่ายรูปป้าย/เอกสารแปลงเป็น Action",
      subtitlePrefix: "ถ่ายภาพประกาศ ม.แม่โจ้ ป้ายร้านค้า หรือป้ายสถานที่ท่องเที่ยว ระบบจะสรุปเป็นขั้นตอนพร้อมปฏิทินสำหรับ",
      pdpaNotice: "Zero Retention (PDPA): ประมวลผลใน RAM ชั่วคราว ไม่เก็บรูปลงระบบ",
      takePhoto: "ถ่ายรูป",
      uploadPhoto: "อัปโหลดรูป",
      analyzing: "กำลังอ่านและสกัดขั้นตอนจากภาพด้วย Gemini Vision...",
      summaryTitle: "สรุปเข้าใจง่าย",
      listen: "ฟัง",
      stop: "หยุด",
      whatToDo: "1. สิ่งที่ต้องทำ",
      whereToSubmit: "2. สถานที่ติดต่อ / พิกัด",
      deadline: "3. กำหนดส่ง / เวลาทำการ",
      checklistTitle: "รายการสิ่งที่ต้องเตรียม (กดติ๊กเช็กได้)",
      addCalendar: "เพิ่มแจ้งเตือนลง Google Calendar",
      savePortal: "บันทึกลงรายการต้องทำ (Student Portal)",
      savedPortal: "บันทึกลง Student Portal แล้ว",
      openPortalLink: "เปิดดูรายการใน Student Portal →",
      openGoogleMaps: "นำทางไปสถานที่ใน Google Maps",
      openCampusMap: "เปิดแผนที่ในแอป",
    },
    map: {
      pilotBanner: "Mock-up Dataset: ข้อมูลภายใน ม.แม่โจ้ + ร้านค้ารอบมอ & ท่องเที่ยวเชียงใหม่ (พร้อมขยายสเกลระดับประเทศ)",
      liveSimTitle: "Live Simulation (True NB-IoT GPS Concept)",
      atStop: "กำลังจอดรับ-ส่งที่",
      nextStop: "จุดจอดถัดไป",
      boarding: "จอดรับผู้โดยสาร",
      etaPrefix: "ถึงในอีก ",
      etaSuffix: " นาที",
      noticePrefix: "ประกาศล่าสุด",
      openGoogleMaps: "นำทางด้วย Google Maps",
      viewPin: "ดูหมุด",
      categories: [
        { id: "all", label: "ทั้งหมด" },
        { id: "office", label: "สำนักงาน/ทะเบียน" },
        { id: "academic", label: "คณะ/ตึกเรียน" },
        { id: "library", label: "หอสมุด" },
        { id: "food", label: "ศูนย์อาหาร" },
        { id: "health", label: "พยาบาล" },
        { id: "sports", label: "กีฬา" },
        { id: "event", label: "งานเกษตร/ประชุม" },
        { id: "shop", label: "ร้านค้ารอบมอ" },
        { id: "tourism", label: "ท่องเที่ยวเชียงใหม่" },
      ],
    },
  },
  en: {
    shareLabel: "Share",
    copiedLabel: "Copied",
    scopeOptions: [
      { id: "all", label: "All Areas" },
      { id: "campus", label: "Campus (Pilot)" },
      { id: "external", label: "Shops & Tourism" },
    ],
    navLabels: {
      chat: "Chat",
      snap: "Snap",
      map: "Map",
      portal: "Portal",
    },
    chat: {
      currentMode: "Active Role",
      suggestedLabel: "Suggested prompts for ",
      listenLabel: "Listen",
      stopListenLabel: "Stop",
      loadingLabel: "Searching verified dataset...",
      listeningBanner: "Listening... Speak clearly now",
      inputPlaceholder: "Ask about MJU campus, nearby shops, or Chiang Mai tourism...",
      openHoursPrefix: "Hours",
      phonePrefix: "Tel",
      noticePrefix: "Notice",
      viewOnMap: "View on Map",
      openGoogleMaps: "Google Maps",
      speechTag: "en-US",
      workspace: {
        studentTitle: "Student Action Hub",
        studentActivities: "Activities",
        studentDeadlines: "Saved Tasks",
        studentNextTask: "Next deadline",
        studentScanBtn: "Snap Notice -> Calendar",
        studentPortalBtn: "Open Student Portal",
        staffTitle: "Operations Console (Live Control)",
        staffDocs: "Knowledge",
        staffQueue: "Pending Queue",
        staffGaps: "AI Gaps",
        staffIngestBtn: "AI Notice Ingest",
        staffOpsBtn: "Queue & Building Hours",
        visitorTitle: "Live Area Status & Thai Sign Snap",
        visitorLiveBoard: "Live Open/Closed Now",
        visitorSnapSignBtn: "Snap Thai Sign -> EN Action",
        visitorMapBtn: "Live Map & Shuttle",
      },
    },
    snap: {
      title: "Snap & Ask — Thai Signs & Notices to Actions",
      subtitlePrefix: "Upload or snap any Thai campus form, shop sign, or tourist notice for instant English action steps for ",
      pdpaNotice: "Zero Retention (PDPA): Processed in RAM only, images are never stored.",
      takePhoto: "Camera",
      uploadPhoto: "Upload Image",
      analyzing: "Extracting actions & translating with Gemini Vision...",
      summaryTitle: "Quick Summary",
      listen: "Listen",
      stop: "Stop",
      whatToDo: "1. What to Do",
      whereToSubmit: "2. Location / Counter",
      deadline: "3. Deadline / Hours",
      checklistTitle: "Interactive Preparation Checklist",
      addCalendar: "Add Reminder to Google Calendar",
      savePortal: "Save to Student Portal Tasks",
      savedPortal: "Saved to Student Portal",
      openPortalLink: "Open Student Portal →",
      openGoogleMaps: "Navigate in Google Maps",
      openCampusMap: "Open In-App Map",
    },
    map: {
      pilotBanner: "Mock-up Pilot Dataset: MJU Campus + Surrounding Shops & Chiang Mai Tourism (Scalable Architecture)",
      liveSimTitle: "Campus Shuttle Live Simulation",
      atStop: "Currently boarding at",
      nextStop: "Next stop",
      boarding: "Boarding now",
      etaPrefix: "~",
      etaSuffix: " min",
      noticePrefix: "Latest Notice",
      openGoogleMaps: "Navigate with Google Maps",
      viewPin: "Focus",
      categories: [
        { id: "all", label: "All" },
        { id: "office", label: "Offices" },
        { id: "academic", label: "Faculties" },
        { id: "library", label: "Library" },
        { id: "food", label: "Food" },
        { id: "health", label: "Clinic" },
        { id: "sports", label: "Sports" },
        { id: "event", label: "Events" },
        { id: "shop", label: "Around-MJU Shops" },
        { id: "tourism", label: "Tourism" },
      ],
    },
  },
  zh: {
    shareLabel: "分享",
    copiedLabel: "已复制",
    scopeOptions: [
      { id: "all", label: "全部区域" },
      { id: "campus", label: "校内试点" },
      { id: "external", label: "周边与旅游" },
    ],
    navLabels: {
      chat: "对话",
      snap: "拍照翻译",
      map: "地图",
      portal: "管理后台",
    },
    chat: {
      currentMode: "当前身份",
      suggestedLabel: "推荐问题：",
      listenLabel: "朗读",
      stopListenLabel: "停止",
      loadingLabel: "正在检索核实数据库...",
      listeningBanner: "正在聆听... 请说话",
      inputPlaceholder: "输入关于梅州大学、校门美食或清迈旅游的问题...",
      openHoursPrefix: "开放时间",
      phonePrefix: "电话",
      noticePrefix: "最新公告",
      viewOnMap: "在地图查看",
      openGoogleMaps: "Google 地图导航",
      speechTag: "zh-CN",
      workspace: {
        studentTitle: "学生行动中心",
        studentActivities: "毕业活动",
        studentDeadlines: "待办截止",
        studentNextTask: "最近任务",
        studentScanBtn: "拍照识图 -> 日历",
        studentPortalBtn: "打开学生后台",
        staffTitle: "运营管理控制台（实时同步）",
        staffDocs: "知识库",
        staffQueue: "待审核",
        staffGaps: "知识盲区",
        staffIngestBtn: "AI 录入公告",
        staffOpsBtn: "审核与营业时间",
        visitorTitle: "实时营业状态 & 泰文告示牌翻译",
        visitorLiveBoard: "当前实时开放状态",
        visitorSnapSignBtn: "拍泰文牌 -> 中文行动清单",
        visitorMapBtn: "实时地图与校车",
      },
    },
    snap: {
      title: "拍照识图 — 泰文告示牌转中文行动清单",
      subtitlePrefix: "拍摄泰文校园通知、店铺菜单或景点路牌，AI 将自动翻译并提取待办步骤与日历提醒，当前角色：",
      pdpaNotice: "隐私保护 (PDPA)：图片仅在内存即时处理，绝不保存原图。",
      takePhoto: "拍照",
      uploadPhoto: "上传图片",
      analyzing: "Gemini Vision 正在识别并翻译图片要点...",
      summaryTitle: "中文要点速览",
      listen: "播报",
      stop: "停止",
      whatToDo: "1. 需要做什么",
      whereToSubmit: "2. 办理地点 / 场所",
      deadline: "3. 截止日期 / 营业时间",
      checklistTitle: "准备事项清单（可勾选）",
      addCalendar: "添加到 Google 日历",
      savePortal: "保存到学生待办 (Student Portal)",
      savedPortal: "已保存至学生后台",
      openPortalLink: "前往学生后台查看 →",
      openGoogleMaps: "在 Google 地图导航",
      openCampusMap: "打开应用内地图",
    },
    map: {
      pilotBanner: "模拟试点数据：梅州大学校内场所 + 周边商业与清迈旅游景点（支持全国景区扩展）",
      liveSimTitle: "校内电动摆渡车实时模拟",
      atStop: "当前停靠站",
      nextStop: "下一站",
      boarding: "正在停靠",
      etaPrefix: "约 ",
      etaSuffix: " 分钟到达",
      noticePrefix: "临时公告",
      openGoogleMaps: "使用 Google 地图导航",
      viewPin: "查看",
      categories: [
        { id: "all", label: "全部" },
        { id: "office", label: "行政/教务" },
        { id: "academic", label: "学院/教学楼" },
        { id: "library", label: "图书馆" },
        { id: "food", label: "食堂" },
        { id: "health", label: "医务室" },
        { id: "sports", label: "体育场馆" },
        { id: "event", label: "会议中心" },
        { id: "shop", label: "周边商圈" },
        { id: "tourism", label: "清迈景点" },
      ],
    },
  },
};
